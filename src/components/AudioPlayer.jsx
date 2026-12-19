import { useEffect, useState } from 'react'
import { loadBookFile } from '../lib/auth.js'
import { getLocalPdf, putLocalPdf } from '../lib/pdf.js'

// Plays the book's MP3. The file is fetched once from Firebase and kept on the device.
export default function AudioPlayer({ book, labels }) {
  const [url, setUrl] = useState('')
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let alive = true
    let made = ''
    ;(async () => {
      try {
        const key = `audio:${book.id}`
        let data = await getLocalPdf(key)
        if (!data) {
          data = await loadBookFile(book.id, 'audio')
          if (data) putLocalPdf(key, data).catch(() => {})
        }
        if (!data) throw new Error('no-audio')
        made = URL.createObjectURL(new Blob([data], { type: book.audio?.type || 'audio/mpeg' }))
        if (alive) {
          setUrl(made)
          setStatus('ready')
        }
      } catch {
        if (alive) setStatus('error')
      }
    })()
    return () => {
      alive = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [book.id, book.audio?.type])

  if (status === 'error') return <p className="pdf-note">{labels.audioMissing}</p>
  if (status === 'loading') return <p className="pdf-note">{labels.audioLoading}</p>
  return (
    <div className="audio-player">
      <p className="kicker">{book.audio?.name || book.title.en}</p>
      <audio controls autoPlay src={url} preload="auto" />
    </div>
  )
}
