const KEY = 'tinglaaa-state-v1'

const empty = {
  lang: 'ru',
  saved: {},
  comments: {},
  feedback: {},
  progress: {},
  lastBookId: 'walden',
  user: null,
  customBooks: [],
  hiddenBookIds: [],
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...empty }
    return { ...empty, ...JSON.parse(raw) }
  } catch {
    return { ...empty }
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Storage is full: keep the app working, books still load from the cloud.
    try {
      const light = {
        ...state,
        customBooks: (state.customBooks || []).map((book) => ({ ...book, pages: (book.pages || []).slice(0, 12) })),
      }
      localStorage.setItem(KEY, JSON.stringify(light))
    } catch {
      /* ignore */
    }
  }
}
