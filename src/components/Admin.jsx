import { useMemo, useState } from 'react'
import { books as builtInBooks } from '../data/books.js'
import { LANGS } from '../i18n.js'
import { deleteAdminBook, saveAdminBook, saveBookFile } from '../lib/auth.js'
import { analyzePdf, compressPdf, deleteLocalPdf, isPasswordError, MAX_AUDIO_BYTES, MAX_PDF_BYTES, putLocalPdf } from '../lib/pdf.js'
import Cover from './Cover.jsx'
import { Icon } from './Icons.jsx'

const scenes = ['forest', 'lake', 'dawn', 'desert', 'meadow']

const labels = {
  uz: {
    admin: 'Admin',
    report: 'Hisobot',
    books: 'Kitoblar',
    comments: 'Izohlar',
    feedback: 'Fikrlar',
    add: 'Kitob qo‘shish',
    saveBook: 'Kitobni saqlash',
    hide: 'Yashirish',
    show: 'Ko‘rsatish',
    hidden: 'Yashirilgan',
    remove: 'O‘chirish',
    search: 'Kitob qidirish',
    export: 'Hisobotni yuklab olish',
    booksCount: 'Kitoblar',
    commentsCount: 'Izohlar',
    feedbackCount: 'Fikrlar',
    savesCount: 'Saqlangan',
    avg: 'O‘rtacha o‘qilgan',
    pages: 'Sahifalar, har satr alohida sahifa',
    scene: 'Fon',
    source: 'Manba',
    sourceUrl: 'Havola',
    saved: 'Kitob saqlandi.',
    needTitle: 'Uch tilda ham nom va muallifni yozing.',
    none: 'Hali yo‘q.',
    title: 'Nom',
    author: 'Muallif',
    quote: 'Iqtibos',
    pdfPick: 'PDF kitobni tanlang',
    pdfHint: 'Nom, muallif, muqova, matn va iqtibos avtomatik olinadi',
    pdfReading: 'PDF o‘qilmoqda',
    pdfFail: 'PDF’ni o‘qib bo‘lmadi. Boshqa fayl tanlang.',
    pdfBig: 'PDF juda katta (eng ko‘pi 100 MB).',
    pdfScanned: 'Bu PDF skaner qilingan rasm, matni yo‘q. PDF ko‘rinishi ishlaydi, lekin tinglash uchun matn bo‘lmaydi.',
    pdfPages: 'bet',
    savedCloud: 'Kitob saqlandi, fayllar hamma uchun yuklandi.',
    savedLocal: 'Kitob saqlandi, lekin PDF/audio faqat shu qurilmada. Firebase qoidalarini yangilang (README).',
    saving: 'Saqlanmoqda…',
    manual: 'Yoki qo‘lda yozing',
    compressLabel: 'Katta PDF’ni avtomatik siqish (25 MB dan katta bo‘lsa)',
    compressing: 'PDF siqilmoqda',
    compressed: 'Siqildi',
    pwNeed: 'Bu PDF parolli. Parolni kiriting, sayt uni ochib, parolsiz nusxasini saqlaydi.',
    pwWrong: 'Parol noto‘g‘ri. Qayta urinib ko‘ring.',
    pwPlaceholder: 'PDF paroli',
    pwOpen: 'Parolni olib tashlash va ochish',
    audioPick: 'MP3 audio qo‘shish (ixtiyoriy)',
    audioHint: 'Eng ko‘pi 100 MB. Reelsda «Tinglash» bosilganda shu audio ochiladi',
    audioBig: 'Audio juda katta (eng ko‘pi 100 MB).',
    audioBad: 'Faqat MP3 yoki boshqa audio fayl tanlang.',
    savedAudioLocal: 'Kitob saqlandi, lekin fayllar faqat shu qurilmada.',
    cloudErr: 'Firebase xatosi',
    needLogin: 'Avval Akkaunt bo‘limida Google bilan kiring.',
  },
  ru: {
    admin: 'Админ',
    report: 'Отчёт',
    books: 'Книги',
    comments: 'Комментарии',
    feedback: 'Отзывы',
    add: 'Добавить книгу',
    saveBook: 'Сохранить книгу',
    hide: 'Скрыть',
    show: 'Показать',
    hidden: 'Скрытые',
    remove: 'Удалить',
    search: 'Найти книгу',
    export: 'Скачать отчёт',
    booksCount: 'Книги',
    commentsCount: 'Комментарии',
    feedbackCount: 'Отзывы',
    savesCount: 'Сохранения',
    avg: 'Средний прогресс',
    pages: 'Страницы, каждая строка — отдельная страница',
    scene: 'Фон',
    source: 'Источник',
    sourceUrl: 'Ссылка',
    saved: 'Книга сохранена.',
    needTitle: 'Напишите название и автора на трёх языках.',
    none: 'Пока пусто.',
    title: 'Название',
    author: 'Автор',
    quote: 'Цитата',
    pdfPick: 'Выберите PDF книги',
    pdfHint: 'Название, автор, обложка, текст и цитата заполнятся сами',
    pdfReading: 'Читаю PDF',
    pdfFail: 'Не удалось прочитать PDF. Выберите другой файл.',
    pdfBig: 'PDF слишком большой (максимум 100 МБ).',
    pdfScanned: 'Это PDF-скан без текста. Просмотр PDF работает, но слушать будет нечего.',
    pdfPages: 'стр.',
    savedCloud: 'Книга сохранена, PDF загружен для всех.',
    savedLocal: 'Книга сохранена, но PDF/аудио только на этом устройстве. Обновите правила Firebase (README).',
    saving: 'Сохраняю…',
    manual: 'Или впишите вручную',
    compressLabel: 'Автоматически сжимать большой PDF (если больше 25 МБ)',
    compressing: 'Сжимаю PDF',
    compressed: 'Сжато',
    pwNeed: 'Этот PDF с паролем. Введите пароль: сайт откроет его и сохранит копию без пароля.',
    pwWrong: 'Пароль неверный. Попробуйте ещё раз.',
    pwPlaceholder: 'Пароль от PDF',
    pwOpen: 'Снять пароль и открыть',
    audioPick: 'Добавить MP3 аудио (по желанию)',
    audioHint: 'Максимум 100 МБ. В Reels кнопка «Слушать» откроет это аудио',
    audioBig: 'Аудио слишком большое (максимум 100 МБ).',
    audioBad: 'Выберите MP3 или другой аудиофайл.',
    savedAudioLocal: 'Книга сохранена, но файлы только на этом устройстве.',
    cloudErr: 'Ошибка Firebase',
    needLogin: 'Сначала войдите через Google во вкладке «Аккаунт».',
  },
  en: {
    admin: 'Admin',
    report: 'Report',
    books: 'Books',
    comments: 'Comments',
    feedback: 'Feedback',
    add: 'Add book',
    saveBook: 'Save book',
    hide: 'Hide',
    show: 'Show',
    hidden: 'Hidden',
    remove: 'Delete',
    search: 'Find a book',
    export: 'Download report',
    booksCount: 'Books',
    commentsCount: 'Comments',
    feedbackCount: 'Feedback',
    savesCount: 'Saves',
    avg: 'Average progress',
    pages: 'Pages, one page per line',
    scene: 'Background',
    source: 'Source',
    sourceUrl: 'Link',
    saved: 'Book saved.',
    needTitle: 'Write the title and author in all three languages.',
    none: 'Nothing here yet.',
    title: 'Title',
    author: 'Author',
    quote: 'Quote',
    pdfPick: 'Choose a book PDF',
    pdfHint: 'Title, author, cover, text and quote are filled in automatically',
    pdfReading: 'Reading PDF',
    pdfFail: 'Could not read this PDF. Choose another file.',
    pdfBig: 'This PDF is too large (100 MB max).',
    pdfScanned: 'This PDF is a scan without text. The PDF view works, but there is nothing to listen to.',
    pdfPages: 'pages',
    savedCloud: 'Book saved and the PDF is uploaded for everyone.',
    savedLocal: 'Book saved, but the PDF/audio is only on this device. Update the Firebase rules (README).',
    saving: 'Saving…',
    manual: 'Or type it by hand',
    compressLabel: 'Automatically compress big PDFs (over 25 MB)',
    compressing: 'Compressing PDF',
    compressed: 'Compressed',
    pwNeed: 'This PDF has a password. Enter it and the site will open it and keep a copy without the password.',
    pwWrong: 'Wrong password. Try again.',
    pwPlaceholder: 'PDF password',
    pwOpen: 'Remove password and open',
    audioPick: 'Add MP3 audio (optional)',
    audioHint: '100 MB max. The Listen button in Reels will open this audio',
    audioBig: 'This audio is too large (100 MB max).',
    audioBad: 'Choose an MP3 or another audio file.',
    savedAudioLocal: 'Book saved, but the files are only on this device.',
    cloudErr: 'Firebase error',
    needLogin: 'Sign in with Google in the Account tab first.',
  },
}

const blank = {
  scene: 'forest',
  source: 'Added in Tinglaaa',
  sourceUrl: '',
  title: { uz: '', ru: '', en: '' },
  author: { uz: '', ru: '', en: '' },
  quote: { uz: '', ru: '', en: '' },
  pagesText: '',
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || `book-${Date.now()}`
}

export default function Admin({ lang, library, state, update }) {
  const a = labels[lang] || labels.en
  const [section, setSection] = useState('report')
  const [form, setForm] = useState(blank)
  const [notice, setNotice] = useState('')
  const [bookQuery, setBookQuery] = useState('')
  const [pdfInfo, setPdfInfo] = useState(null)
  const [audioInfo, setAudioInfo] = useState(null)
  const [busy, setBusy] = useState('')
  const [pickMsg, setPickMsg] = useState('')
  const [autoCompress, setAutoCompress] = useState(true)
  const [pwFile, setPwFile] = useState(null)
  const [pwText, setPwText] = useState('')

  const report = useMemo(() => {
    const commentItems = Object.entries(state.comments || {}).flatMap(([bookId, items]) =>
      items.map((item) => ({ ...item, bookId })),
    )
    const feedbackItems = Object.entries(state.feedback || {}).flatMap(([bookId, items]) =>
      items.map((item) => ({ ...item, bookId })),
    )
    const saves = Object.values(state.saved || {}).filter(Boolean).length
    const progresses = library.map((book) => state.progress?.[book.id] || 0)
    const avg = progresses.length
      ? Math.round(progresses.reduce((sum, item) => sum + item, 0) / progresses.length)
      : 0
    return { commentItems, feedbackItems, saves, avg }
  }, [library, state])

  const hiddenBooks = [...builtInBooks, ...(state.customBooks || [])].filter((book) =>
    (state.hiddenBookIds || []).includes(book.id),
  )
  const shownBooks = library.filter((book) => {
    const hay = `${book.title[lang]} ${book.author[lang]} ${book.title.en}`.toLowerCase()
    return hay.includes(bookQuery.trim().toLowerCase())
  })

  function setField(path, value) {
    setForm((prev) => {
      const next = structuredClone(prev)
      const [group, key] = path.split('.')
      if (key) next[group][key] = value
      else next[group] = value
      return next
    })
    setNotice('')
  }

  async function pickPdf(event) {
    const input = event.target
    const file = input.files?.[0]
    input.value = ''
    if (file) await handlePdf(file, undefined)
  }

  async function handlePdf(file, password) {
    setPickMsg('')
    setNotice('')
    if (file.size > MAX_PDF_BYTES) {
      setPickMsg(`${a.pdfBig} (${(file.size / 1048576).toFixed(1)} MB)`)
      return
    }
    setBusy(`${a.pdfReading}…`)
    try {
      const info = await analyzePdf(file, (done, all) => setBusy(`${a.pdfReading} ${done}/${all}`), password)
      const big = file.size > 25 * 1024 * 1024
      if (password || (big && autoCompress)) {
        const small = await compressPdf(info.data, password, (done, all) => setBusy(`${a.compressing} ${done}/${all}`))
        if (password || small.byteLength < info.data.byteLength) info.data = small
      }
      setPwFile(null)
      setPwText('')
      setPdfInfo(info)
      const author = info.author || '—'
      setForm((prev) => ({
        ...prev,
        title: { uz: info.title, ru: info.title, en: info.title },
        author: { uz: author, ru: author, en: author },
        quote: { uz: info.quote, ru: info.quote, en: info.quote },
        pagesText: info.chunks.join('\n'),
        source: file.name,
      }))
      const sizes = `${(file.size / 1048576).toFixed(1)} → ${(info.data.byteLength / 1048576).toFixed(1)} MB`
      setPickMsg(info.scanned ? a.pdfScanned : `✓ ${file.name} · ${a.compressed}: ${sizes}`)
    } catch (error) {
      setPdfInfo(null)
      if (isPasswordError(error)) {
        setPwFile(file)
        setPickMsg(password ? a.pwWrong : a.pwNeed)
      } else {
        setPickMsg(`${a.pdfFail} (${error?.message || error})`)
      }
    } finally {
      setBusy('')
    }
  }

  async function pickAudio(event) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    setPickMsg('')
    setNotice('')
    if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name)) {
      setPickMsg(a.audioBad)
      input.value = ''
      return
    }
    if (file.size > MAX_AUDIO_BYTES) {
      setPickMsg(`${a.audioBig} (${(file.size / 1048576).toFixed(1)} MB)`)
      input.value = ''
      return
    }
    setBusy('…')
    try {
      const data = await file.arrayBuffer()
      setAudioInfo({ data, name: file.name, type: file.type || 'audio/mpeg' })
      setPickMsg(`✓ ${file.name}`)
    } catch (error) {
      setPickMsg(`${a.audioBad} (${error?.message || error})`)
    } finally {
      setBusy('')
      input.value = ''
    }
  }

  async function submitBook() {
    if (LANGS.some((item) => !form.title[item].trim() || !form.author[item].trim())) {
      setNotice(a.needTitle)
      return
    }
    const pages = form.pagesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    const book = {
      id: slug(form.title.en),
      scene: form.scene,
      source: form.source.trim() || 'Added in Tinglaaa',
      sourceUrl: form.sourceUrl.trim(),
      cover: form.title.en.trim().slice(0, 1).toUpperCase(),
      title: { ...form.title },
      author: { ...form.author },
      quote: {
        uz: form.quote.uz.trim() || form.title.uz,
        ru: form.quote.ru.trim() || form.title.ru,
        en: form.quote.en.trim() || form.title.en,
      },
      sceneName: {
        forest: { uz: 'O‘rmon', ru: 'Лес', en: 'Forest' },
        lake: { uz: 'Ko‘l', ru: 'Озеро', en: 'Lake' },
        dawn: { uz: 'Tonggi tog‘', ru: 'Горный рассвет', en: 'Mountain dawn' },
        desert: { uz: 'Cho‘l oqshomi', ru: 'Пустынный закат', en: 'Desert dusk' },
        meadow: { uz: 'Yaylov', ru: 'Луг', en: 'Meadow' },
      }[form.scene],
      pages: pages.length ? pages : [form.quote.en || form.title.en],
      custom: true,
      ...(audioInfo ? { audio: { name: audioInfo.name, type: audioInfo.type, size: audioInfo.data.byteLength } } : {}),
      ...(pdfInfo ? { pdf: { pages: pdfInfo.pageCount, size: pdfInfo.data.byteLength }, coverImg: pdfInfo.cover } : {}),
    }
    const customBooks = [...(state.customBooks || []).filter((item) => item.id !== book.id), book]
    update({ customBooks })
    const pdfData = pdfInfo?.data
    const audioData = audioInfo?.data
    setForm(blank)
    setPdfInfo(null)
    setAudioInfo(null)
    setBusy(a.saving)
    if (pdfData) await putLocalPdf(book.id, pdfData).catch(() => {})
    if (audioData) await putLocalPdf(`audio:${book.id}`, audioData).catch(() => {})
    let problem = ''
    try {
      const ok = await saveAdminBook(book)
      if (ok && pdfData) await saveBookFile(book.id, pdfData, 'pdf', (n, all) => setBusy(`PDF ${n}/${all}`))
      if (ok && audioData) await saveBookFile(book.id, audioData, 'audio', (n, all) => setBusy(`MP3 ${n}/${all}`))
      if (!ok) problem = 'no-firebase'
    } catch (error) {
      problem = error?.code || error?.message || 'unknown'
    }
    setBusy('')
    if (!problem) {
      setNotice(pdfData || audioData ? a.savedCloud : a.saved)
    } else if (problem === 'permission-denied') {
      setNotice(`${a.cloudErr}: permission-denied. ${a.needLogin} ${pdfData || audioData ? a.savedLocal : ''}`)
    } else {
      setNotice(`${a.cloudErr}: ${problem}. ${pdfData || audioData ? a.savedLocal : ''}`)
    }
  }

  function hideBook(id) {
    update({ hiddenBookIds: [...new Set([...(state.hiddenBookIds || []), id])] })
  }

  function showBook(id) {
    update({ hiddenBookIds: (state.hiddenBookIds || []).filter((item) => item !== id) })
  }

  function removeCustom(id) {
    deleteLocalPdf(id)
    deleteLocalPdf(`audio:${id}`)
    deleteAdminBook(id).catch(() => {})
    update({ customBooks: (state.customBooks || []).filter((book) => book.id !== id) })
  }

  function removeComment(bookId, at) {
    update({
      comments: {
        ...state.comments,
        [bookId]: (state.comments[bookId] || []).filter((item) => item.at !== at),
      },
    })
  }

  function removeFeedback(bookId, at) {
    update({
      feedback: {
        ...state.feedback,
        [bookId]: (state.feedback[bookId] || []).filter((item) => item.at !== at),
      },
    })
  }

  function downloadReport() {
    const payload = {
      books: library.map((book) => ({
        id: book.id,
        title: book.title,
        author: book.author,
        progress: state.progress?.[book.id] || 0,
        saved: Boolean(state.saved?.[book.id]),
      })),
      comments: report.commentItems,
      feedback: report.feedbackItems,
      averageProgress: report.avg,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'tinglaaa-report.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="screen admin">
      <header className="top">
        <div className="brand">
          <span className="logo">T</span>
          <strong>Tinglaaa</strong>
        </div>
        <div className="langs">
          {['report', 'books', 'comments', 'feedback'].map((item) => (
            <button key={item} type="button" className={section === item ? 'is-on' : ''} onClick={() => setSection(item)}>
              {a[item]}
            </button>
          ))}
        </div>
      </header>
      <div className="admin-body">
        {section === 'report' && (
          <>
            <div className="stats">
              <p><strong>{library.length}</strong>{a.booksCount}</p>
              <p><strong>{report.commentItems.length}</strong>{a.commentsCount}</p>
              <p><strong>{report.feedbackItems.length}</strong>{a.feedbackCount}</p>
              <p><strong>{report.saves}</strong>{a.savesCount}</p>
            </div>
            <p>{a.avg}: {report.avg}%</p>
            <button type="button" className="login" onClick={downloadReport}>{a.export}</button>
            <div className="list">
              {library.map((book) => (
                <div key={book.id} className="book-row static">
                  <Cover book={book} />
                  <span>
                    <strong>{book.title[lang]}</strong>
                    <small>
                      {state.progress?.[book.id] || 0}% · {(state.comments?.[book.id] || []).length} · {(state.feedback?.[book.id] || []).length}
                    </small>
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {section === 'books' && (
          <>
            <h2>{a.add}</h2>
            <label className="pdf-pick">
              <input type="file" accept="application/pdf,.pdf" onChange={pickPdf} disabled={Boolean(busy)} />
              <Icon.Upload size={30} />
              <strong>{busy || a.pdfPick}</strong>
              <small>{a.pdfHint}</small>
            </label>
            {pdfInfo && (
              <div className="pdf-preview">
                {pdfInfo.cover ? <img src={pdfInfo.cover} alt="" /> : <Icon.Pdf size={48} />}
                <div>
                  <strong>{pdfInfo.title}</strong>
                  <p>
                    {pdfInfo.pageCount} {a.pdfPages} · {(pdfInfo.data.byteLength / 1048576).toFixed(1)} MB
                  </p>
                </div>
              </div>
            )}
            <label className="pdf-pick audio-pick">
              <input type="file" accept="audio/*,.mp3" onChange={pickAudio} disabled={Boolean(busy)} />
              <Icon.Headphones size={26} />
              <strong>{audioInfo ? audioInfo.name : a.audioPick}</strong>
              <small>{audioInfo ? `${(audioInfo.data.byteLength / 1048576).toFixed(1)} MB` : a.audioHint}</small>
            </label>
            <label className="check">
              <input type="checkbox" checked={autoCompress} onChange={(event) => setAutoCompress(event.target.checked)} />
              {a.compressLabel}
            </label>
            {pwFile && (
              <div className="pw-box">
                <input
                  type="password"
                  autoComplete="off"
                  placeholder={a.pwPlaceholder}
                  value={pwText}
                  onChange={(event) => setPwText(event.target.value)}
                />
                <button type="button" className="login" disabled={Boolean(busy) || !pwText} onClick={() => handlePdf(pwFile, pwText)}>
                  {a.pwOpen}
                </button>
              </div>
            )}
            {pickMsg && <p className={`notice pick-msg ${pickMsg.startsWith('✓') ? 'ok' : 'bad'}`}>{pickMsg}</p>}
            <p className="kicker">{a.manual}</p>
            <label>
              {a.scene}
              <select value={form.scene} onChange={(event) => setField('scene', event.target.value)}>
                {scenes.map((scene) => (
                  <option key={scene} value={scene}>{scene}</option>
                ))}
              </select>
            </label>
            {LANGS.map((item) => (
              <div key={item} className="lang-fields">
                <strong>{item.toUpperCase()}</strong>
                <input placeholder={a.title} value={form.title[item]} onChange={(event) => setField(`title.${item}`, event.target.value)} />
                <input placeholder={a.author} value={form.author[item]} onChange={(event) => setField(`author.${item}`, event.target.value)} />
                <input placeholder={a.quote} value={form.quote[item]} onChange={(event) => setField(`quote.${item}`, event.target.value)} />
              </div>
            ))}
            <label>
              {a.source}
              <input value={form.source} onChange={(event) => setField('source', event.target.value)} />
            </label>
            <label>
              {a.sourceUrl}
              <input value={form.sourceUrl} onChange={(event) => setField('sourceUrl', event.target.value)} />
            </label>
            <label>
              {a.pages}
              <textarea value={form.pagesText} onChange={(event) => setField('pagesText', event.target.value)} rows={4} />
            </label>
            <button type="button" className="login" onClick={submitBook} disabled={Boolean(busy)}>{a.saveBook}</button>
            {notice && <p className="notice">{notice}</p>}
            <input placeholder={a.search} value={bookQuery} onChange={(event) => setBookQuery(event.target.value)} />
            <div className="list">
              {shownBooks.map((book) => (
                <div key={book.id} className="book-row static">
                  <Cover book={book} />
                  <span>
                    <strong>{book.title[lang]}</strong>
                    <small>{book.author[lang]}</small>
                  </span>
                  {book.custom ? (
                    <button type="button" onClick={() => removeCustom(book.id)}>{a.remove}</button>
                  ) : (
                    <button type="button" onClick={() => hideBook(book.id)}>{a.hide}</button>
                  )}
                </div>
              ))}
            </div>
            {hiddenBooks.length > 0 && (
              <>
                <h2>{a.hidden}</h2>
                <div className="list">
                  {hiddenBooks.map((book) => (
                    <div key={book.id} className="book-row static">
                      <span>
                        <strong>{book.title[lang]}</strong>
                        <small>{book.author[lang]}</small>
                      </span>
                      <button type="button" onClick={() => showBook(book.id)}>{a.show}</button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {section === 'comments' && (
          <div className="list">
            {report.commentItems.length === 0 && <p>{a.none}</p>}
            {report.commentItems.map((item) => (
              <div key={`${item.bookId}-${item.at}`} className="book-row static">
                <span>
                  <strong>{item.name}</strong>
                  <small>{item.text}</small>
                </span>
                <button type="button" onClick={() => removeComment(item.bookId, item.at)}>{a.remove}</button>
              </div>
            ))}
          </div>
        )}

        {section === 'feedback' && (
          <div className="list">
            {report.feedbackItems.length === 0 && <p>{a.none}</p>}
            {report.feedbackItems.map((item) => (
              <div key={`${item.bookId}-${item.at}`} className="book-row static">
                <span>
                  <strong>{item.bookId}</strong>
                  <small>{item.text}</small>
                </span>
                <button type="button" onClick={() => removeFeedback(item.bookId, item.at)}>{a.remove}</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
