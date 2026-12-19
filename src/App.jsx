import { useEffect, useMemo, useState } from 'react'
import Admin from './components/Admin.jsx'
import AudioPlayer from './components/AudioPlayer.jsx'
import Cover from './components/Cover.jsx'
import { Icon } from './components/Icons.jsx'
import PdfReader from './components/PdfReader.jsx'
import NatureBg from './components/NatureBg.jsx'
import { books as builtInBooks } from './data/books.js'
import { LANGS, t } from './i18n.js'
import { authConfig, firebaseReady, isAdminEmail, loadCloudBooks, signInWithGoogle, signOutUser } from './lib/auth.js'
import { loadState, saveState } from './lib/store.js'
import './App.css'

function matches(book, lang, query) {
  if (!query) return true
  const hay = `${book.title[lang]} ${book.author[lang]} ${book.quote[lang]} ${book.title.en} ${book.author.en}`.toLowerCase()
  return hay.includes(query)
}

function speak(text, lang) {
  if (!window.speechSynthesis) return false
  window.speechSynthesis.cancel()
  const utter = new SpeechSynthesisUtterance(text)
  utter.lang = lang === 'uz' ? 'uz-UZ' : lang === 'ru' ? 'ru-RU' : 'en-US'
  window.speechSynthesis.speak(utter)
  return true
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [tab, setTab] = useState('home')
  const [query, setQuery] = useState('')
  const library = useMemo(() => {
    const hidden = new Set(state.hiddenBookIds || [])
    return [...builtInBooks, ...(state.customBooks || [])].filter((book) => !hidden.has(book.id))
  }, [state.hiddenBookIds, state.customBooks])
  const showAdmin = firebaseReady()
    ? Boolean(state.user && (state.user.admin || isAdminEmail(state.user.email)))
    : true
  const [reelIndex, setReelIndex] = useState(() => {
    const saved = loadState()
    const hidden = new Set(saved.hiddenBookIds || [])
    const all = [...builtInBooks, ...(saved.customBooks || [])].filter((book) => !hidden.has(book.id))
    const start = all.findIndex((book) => book.id === saved.lastBookId)
    return start >= 0 ? start : 0
  })
  const [sheet, setSheet] = useState(null)
  const [readerPage, setReaderPage] = useState(0)
  const [readerView, setReaderView] = useState('pdf')
  const [commentText, setCommentText] = useState('')
  const [feedbackText, setFeedbackText] = useState('')
  const [notice, setNotice] = useState('')
  const [listening, setListening] = useState(false)
  const [loginError, setLoginError] = useState('')
  const lang = state.lang
  const c = t(lang)
  const auth = authConfig()

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    if (tab === 'admin' && !showAdmin) setTab('account')
  }, [tab, showAdmin])

  useEffect(() => {
    if (!firebaseReady()) return
    loadCloudBooks()
      .then((books) => {
        if (!books.length) return
        setState((prev) => {
          const known = new Set((prev.customBooks || []).map((book) => book.id))
          const extra = books.filter((book) => book.id && !known.has(book.id))
          if (!extra.length) return prev
          return { ...prev, customBooks: [...(prev.customBooks || []), ...extra] }
        })
      })
      .catch(() => {})
  }, [])

  const visible = useMemo(
    () => library.filter((book) => matches(book, lang, query.trim().toLowerCase())),
    [library, lang, query],
  )

  const current = library[reelIndex] || library[0] || builtInBooks[0]
  const progress = state.progress[current.id] ?? 0
  const savedBooks = library.filter((book) => state.saved[book.id])
  const lastBook = library.find((book) => book.id === state.lastBookId) || library[0] || builtInBooks[0]

  function update(patch) {
    setState((prev) => ({ ...prev, ...patch }))
  }

  function openBook(book, nextTab = 'reels') {
    const index = library.findIndex((item) => item.id === book.id)
    setReelIndex(index)
    update({ lastBookId: book.id })
    setTab(nextTab)
    setSheet(null)
    setQuery('')
  }

  function step(dir) {
    if (!visible.length) return
    const ids = visible.map((book) => book.id)
    const pos = Math.max(0, ids.indexOf(current.id))
    const nextId = ids[(pos + dir + ids.length) % ids.length]
    const nextIndex = library.findIndex((book) => book.id === nextId)
    setReelIndex(nextIndex)
    update({ lastBookId: nextId })
    setListening(false)
    window.speechSynthesis?.cancel()
    setSheet(null)
    setNotice('')
  }

  function toggleSave() {
    update({ saved: { ...state.saved, [current.id]: !state.saved[current.id] } })
  }

  function toggleListen() {
    if (current.audio) {
      window.speechSynthesis?.cancel()
      setListening(false)
      setSheet('audio')
      return
    }
    if (listening) {
      window.speechSynthesis?.cancel()
      setListening(false)
      return
    }
    const ok = speak(current.quote[lang], lang)
    if (!ok) {
      setNotice(c.listenUnsupported)
      return
    }
    setListening(true)
    setNotice(c.listenOn)
  }

  function addComment() {
    const text = commentText.trim()
    if (!text) {
      setNotice(c.needComment)
      return
    }
    const list = state.comments[current.id] || []
    update({
      comments: {
        ...state.comments,
        [current.id]: [...list, { text, at: Date.now(), name: state.user?.name || c.guest }],
      },
    })
    setCommentText('')
    setNotice('')
  }

  function sendFeedback() {
    const text = feedbackText.trim()
    if (!text) {
      setNotice(c.needFeedback)
      return
    }
    const list = state.feedback[current.id] || []
    update({
      feedback: {
        ...state.feedback,
        [current.id]: [...list, { text, at: Date.now() }],
      },
    })
    setFeedbackText('')
    setNotice(c.sent)
  }

  async function shareQuote() {
    const text = `${current.quote[lang]} — ${current.author[lang]}, ${current.title[lang]}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Tinglaaa', text })
        setNotice(c.shared)
      } else {
        await navigator.clipboard.writeText(text)
        setNotice(c.copied)
      }
    } catch {
      setNotice(c.shareFail)
    }
  }

  async function copyPage() {
    try {
      await navigator.clipboard.writeText(current.pages[readerPage] || current.quote[lang])
      setNotice(c.copied)
    } catch {
      setNotice(c.shareFail)
    }
  }

  const hasPdf = Boolean(current.pdf)

  function openReader() {
    const count = hasPdf && readerView === 'pdf' ? current.pdf.pages : current.pages.length
    const page = Math.min(
      count - 1,
      Math.round(((state.progress[current.id] || 0) / 100) * (count - 1)),
    )
    setReaderPage(Math.max(0, page))
    setSheet('read')
  }

  function changePage(dir, total = current.pages.length) {
    const next = Math.min(total - 1, Math.max(0, readerPage + dir))
    setReaderPage(next)
    const pct = Math.round(((next + 1) / total) * 100)
    update({
      progress: { ...state.progress, [current.id]: pct },
      lastBookId: current.id,
    })
  }

  function switchView(view) {
    const oldTotal = readerView === 'pdf' && hasPdf ? current.pdf.pages : current.pages.length
    const newTotal = view === 'pdf' && hasPdf ? current.pdf.pages : current.pages.length
    setReaderView(view)
    setReaderPage(Math.round((readerPage / Math.max(1, oldTotal - 1)) * (newTotal - 1)) || 0)
  }

  async function login(provider) {
    setLoginError('')
    try {
      const user = await signInWithGoogle(provider)
      update({ user: { ...user, admin: isAdminEmail(user.email) } })
    } catch (error) {
      if (error.code === 'missing-google-key') setLoginError(c.cloudNeed)
      else setLoginError(c.loginFail)
    }
  }

  async function logout() {
    await signOutUser()
    update({ user: null })
  }

  return (
    <div className={`app scene-${tab === 'reels' ? current.scene : 'home'}`} data-tab={tab}>
      <div className="phone">
        {tab === 'reels' && <NatureBg scene={current.scene} />}

        {tab === 'home' && (
          <section className="screen home">
            <header className="top">
              <div className="brand">
                <span className="logo">T</span>
                <strong>Tinglaaa</strong>
              </div>
              <div className="langs" role="radiogroup" aria-label={c.language}>
                {LANGS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={lang === item ? 'is-on' : ''}
                    onClick={() => update({ lang: item })}
                  >
                    {item.toUpperCase()}
                  </button>
                ))}
              </div>
              <label className="search">
                <span className="sr">{c.search}</span>
                <input
                  type="search"
                  value={query}
                  placeholder={c.search}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
            </header>
            <div className="home-body">
              <p className="kicker">{c.continue}</p>
              <button type="button" className="continue" onClick={() => openBook(lastBook)}>
                <Cover book={lastBook} />
                <span>
                  <strong>{lastBook.title[lang]}</strong>
                  <small>
                    {lastBook.author[lang]} · {state.progress[lastBook.id] || 0}%
                  </small>
                </span>
              </button>
              <p className="kicker">{c.library}</p>
              <div className="list">
                {visible.length === 0 && <p className="empty">{c.emptySearch}</p>}
                {visible.map((book) => (
                  <button key={book.id} type="button" className="book-row" onClick={() => openBook(book)}>
                    <Cover book={book} />
                    <span>
                      <strong>{book.title[lang]}</strong>
                      <small>{book.author[lang]}</small>
                    </span>
                    <em>{state.progress[book.id] || 0}%</em>
                  </button>
                ))}
              </div>
              <p className="kicker">{c.saved}</p>
              <div className="list">
                {savedBooks.length === 0 && <p className="empty">{c.emptySaved}</p>}
                {savedBooks.map((book) => (
                  <button key={book.id} type="button" className="book-row" onClick={() => openBook(book)}>
                    <Cover book={book} />
                    <span>
                      <strong>{book.title[lang]}</strong>
                      <small>{book.author[lang]}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {tab === 'reels' && (
          <section className="screen reels">
            <header className="top">
              <div className="brand">
                <span className="logo">T</span>
                <strong>Tinglaaa</strong>
              </div>
              <label className="search">
                <span className="sr">{c.search}</span>
                <input
                  type="search"
                  value={query}
                  placeholder={c.search}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <div className="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}>
                <span>
                  {c.progress} {progress}%
                </span>
                <i>
                  <b style={{ width: `${progress}%` }} />
                </i>
              </div>
            </header>
            <div className="feed">
              <article className="quote">
                <p className="kicker">{c.kicker}</p>
                <blockquote>{visible.length ? current.quote[lang] : c.emptySearch}</blockquote>
                <p className="scene-name">{visible.length ? current.sceneName[lang] : ''}</p>
                <div className="pager">
                  <button type="button" onClick={() => step(-1)} aria-label={c.prevPage}>
                    <Icon.Up size={22} />
                  </button>
                  <button type="button" onClick={() => step(1)} aria-label={c.nextPage}>
                    <Icon.Down size={22} />
                  </button>
                </div>
              </article>
              <aside className="rail">
                <button type="button" onClick={() => setSheet('comments')}>
                  <span>
                    <Icon.Comment size={24} />
                  </span>
                  {c.comment}
                </button>
                <button type="button" className={state.saved[current.id] ? 'is-on is-heart' : ''} onClick={toggleSave}>
                  <span>
                    <Icon.Heart size={24} filled={Boolean(state.saved[current.id])} />
                  </span>
                  {c.save}
                </button>
                <button type="button" onClick={shareQuote}>
                  <span>
                    <Icon.Share size={24} />
                  </span>
                  {c.share}
                </button>
                <button type="button" onClick={openReader}>
                  <span>
                    <Icon.Book size={24} />
                  </span>
                  {c.read}
                </button>
                <button type="button" className={listening ? 'is-on' : ''} onClick={toggleListen}>
                  <span>{listening ? <Icon.Pause size={24} /> : <Icon.Headphones size={24} />}</span>
                  {listening ? c.pause : c.listen}
                </button>
                <button type="button" onClick={() => setSheet('more')}>
                  <span>
                    <Icon.More size={24} />
                  </span>
                  {c.more}
                </button>
              </aside>
            </div>
            <footer className="meta">
              <Cover book={current} />
              <span>
                <strong>{current.title[lang]}</strong>
                <small>{current.author[lang]}</small>
              </span>
            </footer>
            <div className="feedback">
              <label>
                {c.feedback}
                <span className="row">
                  <input
                    value={feedbackText}
                    placeholder={c.placeholder}
                    onChange={(event) => setFeedbackText(event.target.value)}
                  />
                  <button type="button" onClick={sendFeedback}>
                    {c.send}
                  </button>
                </span>
              </label>
              {notice && <p className="notice">{notice}</p>}
            </div>
          </section>
        )}

        {tab === 'account' && (
          <section className="screen account">
            <header className="top">
              <div className="brand">
                <span className="logo">T</span>
                <strong>Tinglaaa</strong>
              </div>
              <div className="langs" role="radiogroup" aria-label={c.language}>
                {LANGS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={lang === item ? 'is-on' : ''}
                    onClick={() => update({ lang: item })}
                  >
                    {item.toUpperCase()}
                  </button>
                ))}
              </div>
            </header>
            <div className="account-body">
              {state.user ? (
                <>
                  <div className="avatar">{state.user.name.slice(0, 1)}</div>
                  <h1>{state.user.name}</h1>
                  <p>{state.user.email}</p>
                  <p>{state.user.provider === 'google' ? c.viaGoogle : c.viaGmail}</p>
                  <p>{state.user.cloud ? c.cloudReady : c.cloud}</p>
                  <button type="button" className="login out" onClick={logout}>
                    {c.logout}
                  </button>
                </>
              ) : (
                <>
                  <div className="avatar">T</div>
                  <h1>{c.accountTitle}</h1>
                  <p>{c.accountCopy}</p>
                  <button type="button" className="login gmail" onClick={() => login('gmail')}>
                    {c.gmail}
                  </button>
                  <button type="button" className="login google" onClick={() => login('google')}>
                    {c.google}
                  </button>
                  <p>{auth.cloudReady ? c.cloudReady : c.cloud}</p>
                  {loginError && <p className="error">{loginError}</p>}
                </>
              )}
            </div>
          </section>
        )}

        {tab === 'admin' && showAdmin && (
          <Admin lang={lang} library={library} state={state} update={update} />
        )}

        {sheet && (
          <div className="sheet">
            <div className="sheet-head">
              <strong>
                {sheet === 'comments' && c.commentsTitle}
                {sheet === 'more' && c.moreTitle}
                {sheet === 'read' && c.readTitle}
                {sheet === 'audio' && c.audioTitle}
              </strong>
              <button type="button" onClick={() => setSheet(null)} aria-label={c.close}>
                <Icon.Close size={18} />
              </button>
            </div>
            {sheet === 'comments' && (
              <div className="sheet-body">
                {(state.comments[current.id] || []).length === 0 && <p>{c.noComments}</p>}
                {(state.comments[current.id] || []).map((item) => (
                  <p key={item.at}>
                    <strong>{item.name}: </strong>
                    {item.text}
                  </p>
                ))}
                <label>
                  {c.commentPlaceholder}
                  <span className="row">
                    <input value={commentText} onChange={(event) => setCommentText(event.target.value)} />
                    <button type="button" onClick={addComment}>
                      {c.addComment}
                    </button>
                  </span>
                </label>
                {notice && <p className="notice">{notice}</p>}
              </div>
            )}
            {sheet === 'more' && (
              <div className="sheet-body">
                <button type="button" className="login" onClick={shareQuote}>
                  <Icon.Share size={18} /> {c.share}
                </button>
                <button type="button" className="login" onClick={copyPage}>
                  <Icon.Copy size={18} /> {c.copyPage}
                </button>
                <p>
                  {c.source}: {current.source}
                </p>
                {notice && <p className="notice">{notice}</p>}
              </div>
            )}
            {sheet === 'audio' && (
              <div className="sheet-body">
                <AudioPlayer book={current} labels={c} />
              </div>
            )}
            {sheet === 'read' && (
              <div className="sheet-body reader">
                {hasPdf && (
                  <div className="seg" role="tablist">
                    <button type="button" className={readerView === 'pdf' ? 'is-on' : ''} onClick={() => switchView('pdf')}>
                      <Icon.Pdf size={16} /> {c.pdfView}
                    </button>
                    <button type="button" className={readerView === 'text' ? 'is-on' : ''} onClick={() => switchView('text')}>
                      <Icon.Text size={16} /> {c.textView}
                    </button>
                  </div>
                )}
                {hasPdf && readerView === 'pdf' ? (
                  <PdfReader
                    book={current}
                    page={readerPage}
                    onPage={(next, total) => changePage(next - readerPage, total)}
                    labels={c}
                  />
                ) : (
                  <>
                    <p className="kicker">
                      {current.title[lang]} · {readerPage + 1}/{current.pages.length}
                    </p>
                    <p>{current.pages[readerPage]}</p>
                    <div className="pager">
                      <button type="button" onClick={() => changePage(-1)} aria-label={c.prevPage}>
                        <Icon.Left size={20} />
                      </button>
                      <button type="button" onClick={() => changePage(1)} aria-label={c.nextPage}>
                        <Icon.Right size={20} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        <nav className={`tabs ${showAdmin ? 'tabs-4' : 'tabs-3'}`}>
          <button type="button" className={tab === 'home' ? 'is-on' : ''} onClick={() => setTab('home')}>
            <Icon.Home size={22} />
            <span>{c.home}</span>
          </button>
          <button type="button" className={tab === 'reels' ? 'is-on' : ''} onClick={() => setTab('reels')}>
            <Icon.Reels size={22} />
            <span>{c.reels}</span>
          </button>
          <button type="button" className={tab === 'account' ? 'is-on' : ''} onClick={() => setTab('account')}>
            <Icon.User size={22} />
            <span>{c.account}</span>
          </button>
          {showAdmin && (
            <button type="button" className={tab === 'admin' ? 'is-on' : ''} onClick={() => setTab('admin')}>
              <Icon.Admin size={22} />
              <span>{c.admin}</span>
            </button>
          )}
        </nav>
      </div>
    </div>
  )
}
