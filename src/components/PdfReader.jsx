import { useEffect, useRef, useState } from 'react'
import { loadBookFile } from '../lib/auth.js'
import { getLocalPdf, openPdf, putLocalPdf, renderPageToCanvas } from '../lib/pdf.js'
import { Icon } from './Icons.jsx'

// Shows the real PDF page by page (rendered with pdf.js), like opening the file itself.
export default function PdfReader({ book, page, onPage, labels }) {
  const wrap = useRef(null)
  const canvas = useRef(null)
  const [doc, setDoc] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let alive = true
    let loaded = null
    ;(async () => {
      try {
        let data = await getLocalPdf(book.id)
        if (!data) {
          data = await loadBookFile(book.id, 'pdf')
          if (data) putLocalPdf(book.id, data).catch(() => {})
        }
        if (!data) throw new Error('no-pdf')
        loaded = await openPdf(data)
        if (alive) {
          setDoc(loaded)
          setStatus('ready')
        }
      } catch {
        if (alive) setStatus('error')
      }
    })()
    return () => {
      alive = false
      loaded?.destroy?.()
    }
  }, [book.id])

  const total = doc?.numPages || book.pdfPages || 1
  const current = Math.min(Math.max(page, 0), total - 1)

  useEffect(() => {
    if (!doc || !canvas.current || !wrap.current) return
    let cancelled = false
    const width = Math.max(240, wrap.current.clientWidth - 2)
    renderPageToCanvas(doc, current + 1, canvas.current, width).catch(() => {
      if (!cancelled) setStatus('error')
    })
    return () => {
      cancelled = true
    }
  }, [doc, current])

  if (status === 'error') return <p className="pdf-note">{labels.pdfMissing}</p>

  return (
    <div className="pdf-reader">
      <div className="pdf-stage" ref={wrap}>
        {status === 'loading' && <p className="pdf-note">{labels.pdfLoading}</p>}
        <canvas ref={canvas} className="pdf-canvas" />
      </div>
      <div className="pdf-bar">
        <button type="button" onClick={() => onPage(current - 1, total)} disabled={current <= 0} aria-label={labels.prevPage}>
          <Icon.Left size={20} />
        </button>
        <span>
          {current + 1} / {total}
        </span>
        <button type="button" onClick={() => onPage(current + 1, total)} disabled={current >= total - 1} aria-label={labels.nextPage}>
          <Icon.Right size={20} />
        </button>
      </div>
    </div>
  )
}
