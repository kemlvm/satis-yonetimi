import { useSyncExternalStore } from 'react'
import { todayKey } from './utils'

export type QStat = {
  seen: number; correct: number; wrong: number; last: number; lastWrong: number | null; streak: number; mastered: boolean; session: string | null
  lastWrongText?: string | null; box?: number; due?: number
}
export const RECALL_DAYS = [0, 1, 3, 7, 14]
const DAY_MS = 24 * 3600 * 1000
export type ExamRecord = { id: string; date: number; type: 'exam' | 'test'; total: number; correct: number; wrong: number; blank: number; score: number; duration: number; topics: string[] }
export type CardStat = { box: number; due: number; reps: number; last: number; rating: number }
export type DayStat = { solved: number; correct: number; seconds: number }
export type ExamDetail = { qid: string; chosen: number | null; correct: boolean }

export type State = {
  v: number
  completed: string[]
  favTopics: string[]
  notes: Record<string, string>
  favQ: string[]
  qstats: Record<string, QStat>
  exams: ExamRecord[]
  cards: Record<string, CardStat>
  classicalDone: Record<string, boolean>
  daily: Record<string, DayStat>
  goal: number
  lineHeight: number
  theme: 'light' | 'dark'
  fontScale: number
  shuffleOpts: boolean
  lastTopic: string | null
  lastAt: number
  lastExam: { id: string; date: number; type: string; total: number; correct: number; wrong: number; blank: number; score: number; duration: number; topics: Record<string, { total: number; correct: number }>; details: ExamDetail[]; qids: string[]; optionOrders?: number[][] } | null
}

const KEY = 'sya-state-v1'

export const defaultState: State = {
  v: 1, completed: [], favTopics: [], notes: {}, favQ: [], qstats: {}, exams: [], cards: {}, classicalDone: {}, daily: {},
  goal: 20, lineHeight: 1.7, theme: 'light', fontScale: 1, shuffleOpts: true, lastTopic: null, lastAt: 0, lastExam: null,
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...defaultState }
    const parsed = JSON.parse(raw)
    return { ...defaultState, ...parsed }
  } catch { return { ...defaultState } }
}

let state: State = load()
const listeners = new Set<() => void>()
function emit() { listeners.forEach(l => l()) }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* kotu dolu */ }
}
export function setState(updater: (s: State) => State) {
  state = updater(state)
  save()
  emit()
}
export function getState() { return state }
export function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
export function useStore(): State {
  return useSyncExternalStore(subscribe, getState, getState)
}

export function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  try { localStorage.setItem('sya-theme', theme) } catch { /* yok */ }
}

// ---- Eylemler ----
export const actions = {
  toggleTopic(id: string) {
    setState(s => ({ ...s, completed: s.completed.includes(id) ? s.completed.filter(x => x !== id) : [...s.completed, id] }))
  },
  toggleFavTopic(id: string) {
    setState(s => ({ ...s, favTopics: s.favTopics.includes(id) ? s.favTopics.filter(x => x !== id) : [...s.favTopics, id] }))
  },
  setNote(id: string, text: string) {
    setState(s => ({ ...s, notes: { ...s.notes, [id]: text } }))
  },
  toggleFavQ(id: string) {
    setState(s => ({ ...s, favQ: s.favQ.includes(id) ? s.favQ.filter(x => x !== id) : [...s.favQ, id] }))
  },
  setLastTopic(id: string) {
    setState(s => ({ ...s, lastTopic: id, lastAt: Date.now() }))
  },
  /** Soru cevabını kaydeder. Doğru cevap farklı oturumlarda üst üste 3 kez ise öğrenildi sayılır. */
  recordAnswer(id: string, correct: boolean, sessionId: string, wrongChoice?: number | null, wrongText?: string | null) {
    const day = todayKey()
    const now = Date.now()
    setState(s => {
      const prev: QStat = s.qstats[id] ?? { seen: 0, correct: 0, wrong: 0, last: 0, lastWrong: null, streak: 0, mastered: false, session: null }
      const cur: QStat = { ...prev, seen: prev.seen + 1, last: now }
      const prevBox = prev.box ?? 0
      if (correct) {
        cur.correct = prev.correct + 1
        if (prev.session !== sessionId) { cur.streak = prev.streak + 1; cur.session = sessionId } else { cur.streak = Math.max(prev.streak, 1); cur.session = sessionId }
        cur.mastered = cur.streak >= 3
        // Hatırlama zamanlaması: daha önce yanlış yapılmış soru doğru cevaplanınca aralık uzar (1 → 3 → 7 → 14 gün)
        if (prev.wrong > 0) {
          const nb = Math.min(4, prevBox + 1)
          cur.box = nb
          cur.due = now + RECALL_DAYS[nb] * DAY_MS
        }
      } else {
        cur.wrong = prev.wrong + 1
        cur.streak = 0
        cur.mastered = false
        cur.session = sessionId
        cur.lastWrong = wrongChoice ?? null
        cur.lastWrongText = wrongText ?? null
        cur.box = 0
        cur.due = now // yanlış yapılan soru hemen "hatırla" kuyruğuna girer
      }
      const d = s.daily[day] ?? { solved: 0, correct: 0, seconds: 0 }
      return {
        ...s,
        qstats: { ...s.qstats, [id]: cur },
        daily: { ...s.daily, [day]: { ...d, solved: d.solved + 1, correct: d.correct + (correct ? 1 : 0) } },
      }
    })
  },
  addTime(seconds: number) {
    const day = todayKey()
    setState(s => {
      const d = s.daily[day] ?? { solved: 0, correct: 0, seconds: 0 }
      return { ...s, daily: { ...s.daily, [day]: { ...d, seconds: d.seconds + seconds } } }
    })
  },
  recordExam(rec: ExamRecord) {
    setState(s => ({ ...s, exams: [rec, ...s.exams].slice(0, 100) }))
  },
  setLastExam(ex: State['lastExam']) {
    setState(s => ({ ...s, lastExam: ex }))
  },
  reviewCard(id: string, rating: number) { // 0 bilmiyorum, 1 zorlandım, 2 biliyorum, 3 çok iyi
    const intervals = [0, 1, 3, 7, 16] // gün (box 0..4)
    setState(s => {
      const prev = s.cards[id]
      const prevBox = prev?.box ?? 0
      let box: number
      if (rating <= 0) box = 1
      else if (rating === 1) box = Math.max(1, Math.min(prevBox, 2))
      else if (rating === 2) box = Math.min(4, Math.max(prevBox + 1, 2))
      else box = Math.min(4, Math.max(prevBox + 2, 3))
      const due = Date.now() + intervals[box] * 24 * 3600 * 1000
      return { ...s, cards: { ...s.cards, [id]: { box, due, reps: (prev?.reps ?? 0) + 1, last: Date.now(), rating } } }
    })
  },
  markClassical(id: string) {
    setState(s => ({ ...s, classicalDone: { ...s.classicalDone, [id]: true } }))
  },
  setGoal(n: number) { setState(s => ({ ...s, goal: Math.max(5, Math.min(200, n)) })) },
  setTheme(t: 'light' | 'dark') { applyTheme(t); setState(s => ({ ...s, theme: t })) },
  setFontScale(n: number) { setState(s => ({ ...s, fontScale: Math.max(0.85, Math.min(1.4, Math.round(n * 100) / 100)) })) },
  setLineHeight(n: number) { setState(s => ({ ...s, lineHeight: Math.max(1.4, Math.min(2.2, Math.round(n * 10) / 10)) })) },
  setShuffleOpts(v: boolean) { setState(s => ({ ...s, shuffleOpts: v })) },
  importState(obj: Partial<State>) {
    const merged: State = { ...defaultState, ...obj, v: 1 }
    if (!Array.isArray(merged.completed) || typeof merged.qstats !== 'object' || merged.qstats === null) throw new Error('Geçersiz yedek dosyası')
    state = merged
    save()
    applyTheme(merged.theme)
    emit()
  },
  resetAll() {
    state = { ...defaultState, theme: state.theme, goal: state.goal }
    save()
    emit()
  },
}
