// Yanlışlardan öğrenme: hatırlama kuyruğu, hata analizi, konu profili
import { mcqs, tfs, blankQs, TOPIC_NAMES } from '../data'
import type { State, QStat } from './store'

export type Item =
  | { kind: 'mcq'; id: string; topic: string; sub: string; q: string; o: string[]; a: number; e: string; p: string }
  | { kind: 'tf'; id: string; topic: string; sub: string; q: string; a: boolean; e: string; p: string }
  | { kind: 'blank'; id: string; topic: string; sub: string; q: string; a: string; e: string; p: string }

let cache: Map<string, Item> | null = null
export function itemMap(): Map<string, Item> {
  if (cache) return cache
  const m = new Map<string, Item>()
  mcqs.forEach(x => m.set(x.id, { kind: 'mcq', ...x }))
  tfs.forEach(x => m.set(x.id, { kind: 'tf', id: x.id, topic: x.topic, sub: 'Doğru–Yanlış', q: x.q, a: x.a, e: x.e, p: x.p }))
  blankQs.forEach(x => m.set(x.id, { kind: 'blank', id: x.id, topic: x.topic, sub: 'Boşluk doldurma', q: x.q, a: x.a, e: x.e, p: x.p }))
  cache = m
  return m
}

export function correctText(it: Item): string {
  if (it.kind === 'mcq') return it.o[it.a]
  if (it.kind === 'tf') return it.a ? 'Doğru' : 'Yanlış'
  return it.a
}

export type RecallRow = { id: string; st: QStat; item: Item }

/** Şu an hatırlanması gereken (vadesi gelmiş) yanlışlar. */
export function recallDue(s: State, now = Date.now()): RecallRow[] {
  const map = itemMap()
  const out: RecallRow[] = []
  for (const [id, st] of Object.entries(s.qstats)) {
    if (st.wrong <= 0 || st.mastered) continue
    const item = map.get(id)
    if (!item) continue
    if ((st.due ?? 0) <= now) out.push({ id, st, item })
  }
  return out.sort((a, b) => (a.st.due ?? 0) - (b.st.due ?? 0) || b.st.wrong - a.st.wrong)
}

/** Vadesi ileri tarihli olan (henüz zamanı gelmemiş) öğrenilmemiş yanlışlar. */
export function recallScheduled(s: State, now = Date.now()): RecallRow[] {
  const map = itemMap()
  const out: RecallRow[] = []
  for (const [id, st] of Object.entries(s.qstats)) {
    if (st.wrong <= 0 || st.mastered) continue
    const item = map.get(id)
    if (!item) continue
    if ((st.due ?? 0) > now) out.push({ id, st, item })
  }
  return out.sort((a, b) => (a.st.due ?? 0) - (b.st.due ?? 0))
}

/** Öğrenilmiş (üst üste 3 doğru) yanlışlar. */
export function recallMastered(s: State): RecallRow[] {
  const map = itemMap()
  const out: RecallRow[] = []
  for (const [id, st] of Object.entries(s.qstats)) {
    if (st.wrong <= 0 || !st.mastered) continue
    const item = map.get(id)
    if (item) out.push({ id, st, item })
  }
  return out
}

/** En çok karıştırılan seçenekler: "yanlış seçilen ifade" yerine "doğru ifade" */
export function confusionPairs(s: State): { wrong: string; right: string; topic: string; n: number }[] {
  const map = itemMap()
  const acc = new Map<string, { wrong: string; right: string; topic: string; n: number }>()
  for (const [id, st] of Object.entries(s.qstats)) {
    if (st.wrong <= 0) continue
    const it = map.get(id)
    if (!it || it.kind !== 'mcq') continue
    const right = it.o[it.a]
    let wtxt = st.lastWrongText ?? ''
    if (!wtxt && st.lastWrong !== null && st.lastWrong >= 0 && it.o[st.lastWrong]) wtxt = it.o[st.lastWrong]
    if (!wtxt || wtxt === right) continue
    const key = wtxt + '→' + right
    const cur = acc.get(key) ?? { wrong: wtxt, right, topic: it.topic, n: 0 }
    cur.n += 1
    acc.set(key, cur)
  }
  return Array.from(acc.values()).sort((a, b) => b.n - a.n).slice(0, 12)
}

/** En çok yanlış yapılan alt konular */
export function weakSubs(s: State): { sub: string; topic: string; wrong: number; total: number; acc: number }[] {
  const acc = new Map<string, { sub: string; topic: string; wrong: number; correct: number }>()
  for (const q of mcqs) {
    const st = s.qstats[q.id]
    if (!st) continue
    const key = q.topic + '|' + q.sub
    const cur = acc.get(key) ?? { sub: q.sub, topic: q.topic, wrong: 0, correct: 0 }
    cur.wrong += st.wrong; cur.correct += st.correct
    acc.set(key, cur)
  }
  return Array.from(acc.values())
    .filter(x => x.wrong > 0)
    .map(x => ({ sub: x.sub, topic: x.topic, wrong: x.wrong, total: x.wrong + x.correct, acc: Math.round((x.correct / (x.wrong + x.correct)) * 100) }))
    .sort((a, b) => b.wrong - a.wrong || a.acc - b.acc)
    .slice(0, 10)
}

/** Zorluk seviyesine göre başarı */
export function difficultyStats(s: State): { diff: number; label: string; correct: number; wrong: number; acc: number; total: number }[] {
  const labels: Record<number, string> = { 1: 'Kolay', 2: 'Orta', 3: 'Zor' }
  return [1, 2, 3].map(d => {
    let c = 0, w = 0
    for (const q of mcqs) {
      if (q.diff !== d) continue
      const st = s.qstats[q.id]
      if (!st) continue
      c += st.correct; w += st.wrong
    }
    return { diff: d, label: labels[d], correct: c, wrong: w, total: c + w, acc: c + w ? Math.round((c / (c + w)) * 100) : 0 }
  })
}

/** Son 7 günün günlük doğruluk grafiği */
export function last7(s: State): { label: string; solved: number; acc: number }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i))
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const st = s.daily[k]
    return { label: d.toLocaleDateString('tr-TR', { weekday: 'short' }).slice(0, 2), solved: st?.solved ?? 0, acc: st && st.solved ? Math.round((st.correct / st.solved) * 100) : 0 }
  })
}

export type TopicProfile = {
  topic: string; attempts: number; correct: number; wrong: number; acc: number; mastered: number; pending: number
  level: 0 | 1 | 2 | 3 | 4; label: string; rec: string
}

/** Konu bazlı öğrenme profili ve öneri */
export function topicProfiles(s: State): TopicProfile[] {
  const rows: TopicProfile[] = Object.keys(TOPIC_NAMES).map(t => {
    const qs = mcqs.filter(q => q.topic === t)
    let correct = 0, wrong = 0, mastered = 0, pending = 0
    for (const q of qs) {
      const st = s.qstats[q.id]
      if (st) { correct += st.correct; wrong += st.wrong; if (st.mastered) mastered++; if (st.wrong > 0 && !st.mastered) pending++ }
    }
    const attempts = correct + wrong
    const acc = attempts ? Math.round((correct / attempts) * 100) : 0
    let level: TopicProfile['level'] = 0
    let label = 'Başlanmadı'
    if (attempts > 0 && attempts < 3) { level = 1; label = 'Isınma' }
    else if (attempts >= 3) {
      if (acc < 50) { level = 1; label = 'Zayıf' }
      else if (acc < 75) { level = 2; label = 'Gelişiyor' }
      else if (acc < 90 || attempts < 6) { level = 3; label = 'İyi' }
      else { level = 4; label = 'Usta' }
    }
    let rec = 'Notu oku ve 5 soruluk mini test çöz.'
    if (attempts === 0) rec = 'Konuyu oku, ardından mini testle başla.'
    else if (level === 1) rec = pending > 0 ? 'Önce yanlışlarını hatırla, sonra notu tekrar oku.' : 'Notu tekrar oku ve 10 soruluk test çöz.'
    else if (level === 2) rec = pending > 0 ? `${pending} yanlışını hatırla; ardından 10 yeni soru çöz.` : '10 soruluk karma testle pekiştir.'
    else if (level === 3) rec = pending > 0 ? `${pending} yanlışını hatırla; deneme sınavında bu konuyu dene.` : 'Deneme sınavına odaklan, ara ara tekrar et.'
    else rec = 'Ustalaştın: haftalık kısa tekrarlarla koru.'
    return { topic: t, attempts, correct, wrong, acc, mastered, pending, level, label, rec }
  })
  return rows
}

/** Yanlışlardan üretilen hatırlama kartı kimliği */
export const wrongCardId = (qid: string) => 'wq-' + qid

/** Hatırlama zamanı etiketi */
export function dueLabel(due: number | undefined, now = Date.now()): string {
  if (!due || due <= now) return 'şimdi'
  const diff = due - now
  const h = Math.round(diff / 3600000)
  if (h < 24) return `${h} saat sonra`
  return `${Math.round(h / 24)} gün sonra`
}
