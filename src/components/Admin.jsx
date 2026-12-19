import { useMemo, useState } from 'react'
import { books as builtInBooks } from '../data/books.js'
import { LANGS } from '../i18n.js'
import { saveAdminBook } from '../lib/auth.js'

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
    }
    const customBooks = [...(state.customBooks || []).filter((item) => item.id !== book.id), book]
    update({ customBooks })
    setForm(blank)
    setNotice(a.saved)
    try {
      await saveAdminBook(book)
    } catch {
      /* local copy is already saved */
    }
  }

  function hideBook(id) {
    update({ hiddenBookIds: [...new Set([...(state.hiddenBookIds || []), id])] })
  }

  function showBook(id) {
    update({ hiddenBookIds: (state.hiddenBookIds || []).filter((item) => item !== id) })
  }

  function removeCustom(id) {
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
                  <span className={`cover cover-${book.scene}`}>{book.cover}</span>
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
            <button type="button" className="login" onClick={submitBook}>{a.saveBook}</button>
            {notice && <p className="notice">{notice}</p>}
            <input placeholder={a.search} value={bookQuery} onChange={(event) => setBookQuery(event.target.value)} />
            <div className="list">
              {shownBooks.map((book) => (
                <div key={book.id} className="book-row static">
                  <span className={`cover cover-${book.scene}`}>{book.cover}</span>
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
