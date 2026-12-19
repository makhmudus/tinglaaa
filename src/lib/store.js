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
  localStorage.setItem(KEY, JSON.stringify(state))
}
