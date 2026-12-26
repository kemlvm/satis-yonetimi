import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { XCircle, RotateCcw, CheckCircle2, BookOpen, RefreshCw, Trophy } from 'lucide-react'
import { mcqs, tfs, blankQs, TOPIC_NAMES, TOPIC_SHORT } from '../data'
import { actions, useStore } from '../lib/store'
import { fmtDate, normTr, uid } from '../lib/utils'
import { dueLabel } from '../lib/learning'
import { Badge, Card, PageHeader, TopicBadge, Empty } from '../components/ui'

const LETTERS = ['A', 'B', 'C', 'D', 'E']

type Item =
  | { kind: 'mcq'; id: string; topic: string; sub: string; q: string; o: string[]; a: number; e: string; p: string }
  | { kind: 'tf'; id: string; topic: string; q: string; a: boolean; e: string; p: string }
  | { kind: 'blank'; id: string; topic: string; q: string; a: string; e: string; p: string }

export default function Wrong() {
  const s = useStore()
  const [tab, setTab] = useState<'open' | 'mastered' | 'all'>('open')
  const [reviewId, setReviewId] = useState<string | null>(null)
  const [session] = useState(uid())

  const items = useMemo(() => {
    const map = new Map<string, Item>()
    mcqs.forEach(m => map.set(m.id, { kind: 'mcq', ...m }))
    tfs.forEach(t => map.set(t.id, { kind: 'tf', id: t.id, topic: t.topic, q: t.q, a: t.a, e: t.e, p: t.p }))
    blankQs.forEach(b => map.set(b.id, { kind: 'blank', id: b.id, topic: b.topic, q: b.q, a: b.a, e: b.e, p: b.p }))
    const list: { item: Item; st: NonNullable<ReturnType<typeof getStat>> }[] = []
    for (const [id, st] of Object.entries(s.qstats)) {
      if (st.wrong === 0) continue
      const it = map.get(id)
      if (!it) continue
      list.push({ item: it, st })
    }
    return list
      .filter(({ st }) => tab === 'all' ? true : tab === 'open' ? !st.mastered : st.mastered)
      .sort((a, b) => Number(a.st.mastered) - Number(b.st.mastered) || b.st.wrong - a.st.wrong || b.st.last - a.st.last)
  }, [s.qstats, tab])

  function getStat(id: string) { return s.qstats[id] }

  const openCount = Object.values(s.qstats).filter(q => q.wrong > 0 && !q.mastered).length
  const masteredCount = Object.values(s.qstats).filter(q => q.wrong > 0 && q.mastered).length

  return (
    <div className="fade-in">
      <PageHeader
        title="Yanlışlarım"
        sub="Yanlış cevapladığın sorular otomatik kaydedilir. Bir soruyu üst üste 3 farklı oturumda doğru cevaplarsan 'öğrenildi' sayılır."
      />

      <div className="mb-4 grid grid-cols-3 gap-2 sm:max-w-xl">
        <button onClick={() => setTab('open')} className={`card flex flex-col items-center p-3 text-center transition ${tab === 'open' ? 'ring-2 ring-[#12345f] dark:ring-blue-500' : ''}`}>
          <XCircle size={18} className="text-rose-500" /><div className="mt-1 text-xl font-bold">{openCount}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">Öğrenilmemiş</div>
        </button>
        <button onClick={() => setTab('mastered')} className={`card flex flex-col items-center p-3 text-center transition ${tab === 'mastered' ? 'ring-2 ring-[#12345f] dark:ring-blue-500' : ''}`}>
          <Trophy size={18} className="text-emerald-500" /><div className="mt-1 text-xl font-bold">{masteredCount}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">Öğrenildi</div>
        </button>
        <button onClick={() => setTab('all')} className={`card flex flex-col items-center p-3 text-center transition ${tab === 'all' ? 'ring-2 ring-[#12345f] dark:ring-blue-500' : ''}`}>
          <RefreshCw size={18} className="text-slate-500" /><div className="mt-1 text-xl font-bold">{openCount + masteredCount}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">Tümü</div>
        </button>
      </div>

      {items.length === 0 ? (
        <Empty icon={<CheckCircle2 size={30} />} title={tab === 'open' ? 'Öğrenilmemiş yanlışın yok' : 'Bu listede soru yok'} text="Soru çözdükçe yanlışların burada birikir; tekrar çözerek öğrenebilirsin." action={<Link to="/pratik" className="btn-primary mt-2 text-sm">Soru çözmeye başla</Link>} />
      ) : (
        <div className="space-y-3">
          {items.map(({ item, st }) => (
            <Card key={item.id} className="p-4">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <TopicBadge topic={item.topic} />
                {item.kind === 'mcq' && <Badge>{item.sub}</Badge>}
                <Badge tone={item.kind === 'mcq' ? 'blue' : item.kind === 'tf' ? 'amber' : 'slate'}>{item.kind === 'mcq' ? 'Çoktan seçmeli' : item.kind === 'tf' ? 'Doğru-Yanlış' : 'Boşluk doldurma'}</Badge>
                {st.mastered ? <Badge tone="green">Öğrenildi</Badge> : <Badge tone="red">{st.wrong} kez yanlış</Badge>}
                <span className="ml-auto text-[11px] text-slate-500 dark:text-slate-400">Son: {fmtDate(st.last)}</span>
              </div>
              <div className="text-[15px] font-medium leading-snug text-slate-900 dark:text-white">{item.q}</div>

              <div className="mt-2 grid gap-1 text-xs sm:grid-cols-2">
                <div className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                  <b>Senin yanlış cevabın:</b>{' '}
                  {item.kind === 'mcq' ? (st.lastWrong !== null && st.lastWrong >= 0 ? `${LETTERS[st.lastWrong]}) ${item.o[st.lastWrong]}` : '—') : item.kind === 'tf' ? (st.lastWrong === 0 ? 'Doğru' : 'Yanlış') : 'Yazılı cevap'}
                </div>
                <div className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <b>Doğru cevap:</b>{' '}{item.kind === 'mcq' ? `${LETTERS[item.a]}) ${item.o[item.a]}` : item.kind === 'tf' ? (item.a ? 'Doğru' : 'Yanlış') : item.a}
                </div>
              </div>
              <div className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300"><b>Açıklama:</b> {item.e} <span className="text-slate-400">({item.p})</span></div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button onClick={() => setReviewId(reviewId === item.id ? null : item.id)} className="btn-primary !py-1.5 text-xs"><RotateCcw size={14} /> {reviewId === item.id ? 'Kapat' : 'Tekrar çöz'}</button>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Öğrenme serisi: {Math.min(st.streak, 3)}/3 doğru • {st.mastered ? 'öğrenildi' : 'sonraki hatırlama: ' + dueLabel(st.due)}</span>
                <Link to="/tekrar" className="text-xs font-medium text-[#12345f] hover:underline dark:text-blue-300">Hatırla →</Link>
                <Link to={`/notlar/${item.topic}`} className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#12345f] hover:underline dark:text-blue-300"><BookOpen size={13} /> {TOPIC_SHORT[item.topic]} notu</Link>
              </div>

              {reviewId === item.id && <Review item={item} session={session} />}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

function Review({ item, session }: { item: Item; session: string }) {
  const [chosen, setChosen] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const [text, setText] = useState('')

  if (item.kind === 'mcq') {
    return (
      <div className="fade-in mt-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
        <div className="space-y-1.5">
          {item.o.map((o, i) => {
            const isAns = i === item.a
            let cls = 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
            if (done) cls = isAns ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : i === chosen ? 'border-rose-500 bg-rose-50 dark:bg-rose-500/10' : 'border-slate-200 opacity-60 dark:border-slate-800'
            return (
              <button key={i} disabled={done} onClick={() => { setChosen(i); setDone(true); actions.recordAnswer(item.id, i === item.a, session, i, item.o[i]) }}
                className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-sm ${cls}`}>
                <b className="text-xs">{LETTERS[i]})</b> {o}
              </button>
            )
          })}
        </div>
        {done && <div className={`mt-2 text-sm font-semibold ${chosen === item.a ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{chosen === item.a ? 'Doğru! Seri ilerledi.' : 'Yine yanlış. Açıklamayı tekrar oku, ders notuna dön.'}</div>}
      </div>
    )
  }
  if (item.kind === 'tf') {
    const pick = (v: boolean) => { if (done) return; setChosen(v ? 1 : 0); setDone(true); actions.recordAnswer(item.id, v === item.a, session, v ? 0 : 1, v ? 'Doğru' : 'Yanlış') }
    return (
      <div className="fade-in mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
        <button disabled={done} onClick={() => pick(true)} className="btn-ghost text-sm">Doğru</button>
        <button disabled={done} onClick={() => pick(false)} className="btn-ghost text-sm">Yanlış</button>
        {done && <span className={`text-sm font-semibold ${(chosen === 1) === item.a ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{(chosen === 1) === item.a ? 'Doğru!' : 'Yanlış — doğru cevap: ' + (item.a ? 'Doğru' : 'Yanlış')}</span>}
      </div>
    )
  }
  const check = () => {
    if (done) return
    const ok = item.a.toLocaleLowerCase('tr-TR').split('/').some(alt => normTr(text) === normTr(alt) || normTr(text).includes(normTr(alt)))
    setDone(true); setChosen(ok ? 1 : 0); actions.recordAnswer(item.id, ok, session, null)
  }
  return (
    <div className="fade-in mt-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <div className="flex flex-wrap gap-2">
        <input value={text} onChange={e => setText(e.target.value)} disabled={done} onKeyDown={e => { if (e.key === 'Enter') check() }} className="input !w-auto flex-1" placeholder="Cevabını yaz…" />
        <button onClick={check} disabled={done || !text.trim()} className="btn-primary text-sm">Kontrol et</button>
      </div>
      {done && <div className={`mt-2 text-sm font-semibold ${chosen === 1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{chosen === 1 ? 'Doğru! Seri ilerledi.' : 'Yanlış — doğru cevap: ' + item.a}</div>}
    </div>
  )
}
