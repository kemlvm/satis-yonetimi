export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const uid = () => Math.random().toString(36).slice(2, 10)
export const todayKey = () => {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
export function fmtDate(ts: number) {
  const d = new Date(ts)
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }) + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
}
export function fmtDuration(sec: number) {
  if (sec < 60) return `${Math.max(0, Math.round(sec))} sn`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  if (m < 60) return `${m} dk ${s} sn`
  return `${Math.floor(m / 60)} sa ${m % 60} dk`
}
export function fmtMinutes(sec: number) {
  const m = Math.round(sec / 60)
  if (m < 60) return `${m} dk`
  return `${Math.floor(m / 60)} sa ${m % 60} dk`
}

export type Choice = { text: string; correct: boolean }

/** Seçenekleri karıştırır; doğru cevabın yeni indeksini korur. */
export function shuffleOptions(options: string[], answer: number, doShuffle: boolean): { options: string[]; answer: number } {
  if (!doShuffle) return { options, answer }
  const idx = shuffle(options.map((_, i) => i))
  const newOptions = idx.map(i => options[i])
  const newAnswer = idx.indexOf(answer)
  return { options: newOptions, answer: newAnswer }
}

/** İki metni normalize edip karşılaştırır (Türkçe karakter duyarlı). */
export function normTr(s: string) {
  return s
    .toLocaleLowerCase('tr-TR')
    .replace(/[’']/g, '')
    .replace(/[^a-zçğıöşü0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
