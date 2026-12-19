// PDF helpers. pdf.js is big, so it is loaded only when a PDF is actually used.
let pdfjsPromise

export function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([lib, worker]) => {
      lib.GlobalWorkerOptions.workerSrc = worker.default
      return lib
    })
  }
  return pdfjsPromise
}

export const MAX_PDF_BYTES = 100 * 1024 * 1024
export const MAX_AUDIO_BYTES = 100 * 1024 * 1024

export async function openPdf(data, password) {
  const lib = await loadPdfjs()
  // pdf.js takes ownership of the buffer, so always hand it a copy.
  return lib.getDocument({ data: new Uint8Array(data.slice(0)), password }).promise
}

export function isPasswordError(error) {
  return error?.name === 'PasswordException'
}

// Re-draws every page as a JPEG into a brand-new PDF: much smaller for scans,
// and the new file has no password or restrictions.
export async function compressPdf(data, password, onProgress = () => {}) {
  const doc = await openPdf(data, password)
  const { PDFDocument } = await import('pdf-lib')
  const out = await PDFDocument.create()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  for (let i = 1; i <= doc.numPages; i += 1) {
    const page = await doc.getPage(i)
    const base = page.getViewport({ scale: 1 })
    const scale = Math.min(1200 / base.width, 3)
    const viewport = page.getViewport({ scale })
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: ctx, viewport }).promise
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.6))
    const image = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()))
    const target = out.addPage([base.width, base.height])
    target.drawImage(image, { x: 0, y: 0, width: base.width, height: base.height })
    page.cleanup()
    onProgress(i, doc.numPages)
  }
  const bytes = await out.save()
  doc.destroy?.()
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
}

export async function renderPageToCanvas(doc, pageNumber, canvas, cssWidth) {
  const page = await doc.getPage(pageNumber)
  const base = page.getViewport({ scale: 1 })
  const ratio = Math.min(window.devicePixelRatio || 1, 2.5)
  const scale = (cssWidth / base.width) * ratio
  const viewport = page.getViewport({ scale })
  canvas.width = Math.floor(viewport.width)
  canvas.height = Math.floor(viewport.height)
  canvas.style.width = `${Math.floor(viewport.width / ratio)}px`
  canvas.style.height = `${Math.floor(viewport.height / ratio)}px`
  const task = page.render({ canvasContext: canvas.getContext('2d'), viewport })
  await task.promise
}

async function coverFromPage(doc) {
  const canvas = document.createElement('canvas')
  await renderPageToCanvas(doc, 1, canvas, 220)
  const small = document.createElement('canvas')
  const w = 160
  small.width = w
  small.height = Math.round((canvas.height / canvas.width) * w)
  small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height)
  return small.toDataURL('image/jpeg', 0.72)
}

function chunkText(text, size = 900) {
  const sentences = text.split(/(?<=[.!?…»”])\s+/)
  const out = []
  let line = ''
  for (const s of sentences) {
    if ((line + ' ' + s).length > size && line) {
      out.push(line.trim())
      line = s
    } else {
      line = `${line} ${s}`
    }
    while (line.length > size * 1.6) {
      out.push(line.slice(0, size).trim())
      line = line.slice(size)
    }
  }
  if (line.trim()) out.push(line.trim())
  return out
}

function pickQuote(chunks) {
  for (const chunk of chunks) {
    const parts = chunk.split(/(?<=[.!?…])\s+/)
    for (const s of parts) {
      if (s.length >= 70 && s.length <= 220 && /[a-zA-Zа-яА-ЯёЁ]/.test(s)) return s.trim()
    }
  }
  return (chunks[0] || '').slice(0, 200).trim()
}

// Reads a PDF file: page count, title/author, cover image, reading text and a quote.
export async function analyzePdf(file, onProgress = () => {}, password) {
  const data = await file.arrayBuffer()
  const doc = await openPdf(data, password)
  const meta = await doc.getMetadata().catch(() => null)
  const info = meta?.info || {}
  let cover = ''
  try {
    cover = await coverFromPage(doc)
  } catch {
    /* no cover is fine */
  }
  const maxPages = Math.min(doc.numPages, 150)
  let text = ''
  for (let i = 1; i <= maxPages; i += 1) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    text += ` ${content.items.map((item) => item.str).join(' ')}`
    onProgress(i, maxPages)
    if (text.length > 160000) break
  }
  const clean = text.replace(/\s+/g, ' ').trim()
  const chunks = chunkText(clean).slice(0, 80)
  const guessTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim()
  return {
    data,
    pageCount: doc.numPages,
    title: String(info.Title || '').trim() || guessTitle,
    author: String(info.Author || '').trim(),
    cover,
    chunks,
    quote: pickQuote(chunks),
    scanned: clean.length < 40,
  }
}

// ---- Local copy of PDF files (IndexedDB), so an opened book is instant next time. ----
function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('tinglaaa-pdf', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('files')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function putLocalPdf(id, data) {
  const db = await idb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite')
    tx.objectStore('files').put(data, id)
    tx.oncomplete = () => resolve(true)
    tx.onerror = () => reject(tx.error)
  })
}

export async function getLocalPdf(id) {
  try {
    const db = await idb()
    return await new Promise((resolve, reject) => {
      const req = db.transaction('files').objectStore('files').get(id)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  } catch {
    return null
  }
}

export async function deleteLocalPdf(id) {
  try {
    const db = await idb()
    db.transaction('files', 'readwrite').objectStore('files').delete(id)
  } catch {
    /* ignore */
  }
}
