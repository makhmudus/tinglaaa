import { useEffect, useMemo, useState } from 'react'
import NatureBg from './components/NatureBg.jsx'
import { books } from './data/books.js'
import { LANGS, t } from './i18n.js'
import { authConfig, signInWithGoogle, signOutUser } from './lib/auth.js'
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
  const [reelIndex, setReelIndex] = useState(() => {
    const start = books.findIndex((book) => book.id === loadState().lastBookId)
    return start >= 0 ? start : 0
  })
  const [sheet, setSheet] = useState(null)
  const [readerPage, setReaderPage] = useState(0)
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

  const visible = useMemo(
    () => books.filter((book) => matches(book, lang, query.trim().toLowerCase())),
    [lang, query],
  )

  const current = books[reelIndex] || books[0]
  const progress = state.progress[current.id] ?? 0
  const savedBooks = books.filter((book) => state.saved[book.id])
  const lastBook = books.find((book) => book.id === state.lastBookId) || books[0]

  function update(patch) {
    setState((prev) => ({ ...prev, ...patch }))
  }

  function openBook(book, nextTab = 'reels') {
    const index = books.findIndex((item) => item.id === book.id)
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
    const nextIndex = books.findIndex((book) => book.id === nextId)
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

  function openReader() {
    const page = Math.min(
      current.pages.length - 1,
      Math.round(((state.progress[current.id] || 0) / 100) * (current.pages.length - 1)),
    )
    setReaderPage(page)
    setSheet('read')
  }

  function changePage(dir) {
    const next = Math.min(current.pages.length - 1, Math.max(0, readerPage + dir))
    setReaderPage(next)
    const pct = Math.round(((next + 1) / current.pages.length) * 100)
    update({
      progress: { ...state.progress, [current.id]: pct },
      lastBookId: current.id,
    })
  }

  async function login(provider) {
    setLoginError('')
    try {
      const user = await signInWithGoogle(provider)
      update({ user })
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
                <span className={`cover cover-${lastBook.scene}`}>{lastBook.cover}</span>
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
                    <span className={`cover cover-${book.scene}`}>{book.cover}</span>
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
                    <span className={`cover cover-${book.scene}`}>{book.cover}</span>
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
                    ↑
                  </button>
                  <button type="button" onClick={() => step(1)} aria-label={c.nextPage}>
                    ↓
                  </button>
                </div>
              </article>
              <aside className="rail">
                <button type="button" onClick={() => setSheet('comments')}>
                  <span>💬</span>
                  {c.comment}
                </button>
                <button type="button" className={state.saved[current.id] ? 'is-on' : ''} onClick={toggleSave}>
                  <span>♥</span>
                  {c.save}
                </button>
                <button type="button" onClick={() => setSheet('more')}>
                  <span>＋</span>
                  {c.more}
                </button>
                <button type="button" onClick={openReader}>
                  <span>▤</span>
                  {c.read}
                </button>
                <button type="button" className={listening ? 'is-on' : ''} onClick={toggleListen}>
                  <span>{listening ? '❚❚' : '▶'}</span>
                  {listening ? c.pause : c.listen}
                </button>
              </aside>
            </div>
            <footer className="meta">
              <span className={`cover cover-${current.scene}`}>{current.cover}</span>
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

        {sheet && (
          <div className="sheet">
            <div className="sheet-head">
              <strong>
                {sheet === 'comments' && c.commentsTitle}
                {sheet === 'more' && c.moreTitle}
                {sheet === 'read' && c.readTitle}
              </strong>
              <button type="button" onClick={() => setSheet(null)} aria-label={c.close}>
                ×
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
                  {c.share}
                </button>
                <button type="button" className="login" onClick={copyPage}>
                  {c.copyPage}
                </button>
                <p>
                  {c.source}: {current.source}
                </p>
                {notice && <p className="notice">{notice}</p>}
              </div>
            )}
            {sheet === 'read' && (
              <div className="sheet-body reader">
                <p className="kicker">
                  {current.title[lang]} · {readerPage + 1}/{current.pages.length}
                </p>
                <p>{current.pages[readerPage]}</p>
                <div className="pager">
                  <button type="button" onClick={() => changePage(-1)}>
                    {c.prevPage}
                  </button>
                  <button type="button" onClick={() => changePage(1)}>
                    {c.nextPage}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <nav className="tabs">
          <button type="button" className={tab === 'home' ? 'is-on' : ''} onClick={() => setTab('home')}>
            ⌂ {c.home}
          </button>
          <button type="button" className={tab === 'reels' ? 'is-on' : ''} onClick={() => setTab('reels')}>
            ▶ {c.reels}
          </button>
          <button type="button" className={tab === 'account' ? 'is-on' : ''} onClick={() => setTab('account')}>
            ☺ {c.account}
          </button>
        </nav>
      </div>
    </div>
  )
}
