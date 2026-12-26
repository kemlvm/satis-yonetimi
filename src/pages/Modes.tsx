import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, XCircle, ArrowUp, ArrowDown, Shuffle, RotateCcw, BookOpen, Layers, ListOrdered, Scale, FileText, Type } from 'lucide-react'
import { tfs, blankQs, matches, orders, cases, flashcards, TOPIC_NAMES, TOPIC_SHORT } from '../data'
import { actions, useStore } from '../lib/store'
import { normTr, shuffle, uid } from '../lib/utils'
import { Badge, Card, Empty, Md, PageHeader, TopicBadge } from '../components/ui'

type Tab = 'tf' | 'blank' | 'match' | 'order' | 'case' | 'def'
const TABS: { id: Tab; label: string; icon: typeof Scale }[] = [
  { id: 'tf', label: 'Doğru–Yanlış', icon: Scale },
  { id: 'blank', label: 'Boşluk Doldurma', icon: Type },
  { id: 'match', label: 'Kavram Eşleştirme', icon: Layers },
  { id: 'order', label: 'Sıralama', icon: ListOrdered },
  { id: 'def', label: 'Tanım Bulma', icon: Shuffle },
  { id: 'case', label: 'Vaka Analizi', icon: FileText },
]

export default function Modes() {
  const [tab, setTab] = useState<Tab>('tf')
  return (
    <div className="fade-in">
      <PageHeader title="Diğer Soru Türleri" sub="Farklı formatta çalış: doğru-yanlış, boşluk doldurma, eşleştirme, sıralama, tanım bulma ve vaka analizi." />
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`chip !px-3.5 !py-1.5 ${tab === t.id ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}><t.icon size={14} /> {t.label}</button>
        ))}
      </div>
      {tab === 'tf' && <TFMode />}
      {tab === 'blank' && <BlankMode />}
      {tab === 'match' && <MatchMode />}
      {tab === 'order' && <OrderMode />}
      {tab === 'def' && <DefMode />}
      {tab === 'case' && <CaseMode />}
    </div>
  )
}

/* ---------- DOĞRU–YANLIŞ ---------- */
function TFMode() {
  const [queue, setQueue] = useState(() => shuffle(tfs))
  const [idx, setIdx] = useState(0)
  const [chosen, setChosen] = useState<boolean | null>(null)
  const [session] = useState(uid())
  const [correct, setCorrect] = useState(0)
  const q = queue[idx]

  function pick(v: boolean) {
    if (chosen !== null) return
    setChosen(v)
    const ok = v === q.a
    if (ok) setCorrect(c => c + 1)
    actions.recordAnswer(q.id, ok, session, v ? 0 : 1, v ? 'Doğru' : 'Yanlış')
  }
  function next() { setChosen(null); setIdx(i => (i + 1 < queue.length ? i + 1 : 0)) }
  function restart() { setQueue(shuffle(tfs)); setIdx(0); setChosen(null); setCorrect(0) }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="muted">Soru {idx + 1} / {queue.length}</span>
        <button onClick={restart} className="btn-ghost !py-1.5 text-xs"><RotateCcw size={14} /> Karıştır</button>
      </div>
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center gap-1.5"><TopicBadge topic={q.topic} /><Badge>Doğru–Yanlış</Badge><Badge>{q.p}</Badge></div>
        <div className="text-[16px] font-medium leading-relaxed text-slate-900 dark:text-white">{q.q}</div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button disabled={chosen !== null} onClick={() => pick(true)} className={`btn !py-3 font-semibold ${chosen !== null ? (q.a ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : chosen === true ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' : 'btn-ghost opacity-50') : 'btn-ghost'}`}>Doğru</button>
          <button disabled={chosen !== null} onClick={() => pick(false)} className={`btn !py-3 font-semibold ${chosen !== null ? (!q.a ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : chosen === false ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' : 'btn-ghost opacity-50') : 'btn-ghost'}`}>Yanlış</button>
        </div>
        {chosen !== null && (
          <div className={`fade-in mt-4 rounded-xl border p-4 ${chosen === q.a ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-500/10' : 'border-rose-200 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-500/10'}`}>
            <div className={`flex items-center gap-2 font-semibold ${chosen === q.a ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>{chosen === q.a ? <CheckCircle2 size={18} /> : <XCircle size={18} />}{chosen === q.a ? 'Doğru!' : `Yanlış — doğru cevap: ${q.a ? 'Doğru' : 'Yanlış'}`}</div>
            <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-200">{q.e}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={next} className="btn-primary !py-2 text-xs">Sonraki soru</button>
              <Link to={`/notlar/${q.topic}`} className="btn-ghost !py-2 text-xs"><BookOpen size={14} /> {TOPIC_SHORT[q.topic]} notu</Link>
            </div>
          </div>
        )}
      </Card>
      <div className="mt-2 text-center text-xs text-slate-400">Bu oturumda doğru: {correct}</div>
    </div>
  )
}

/* ---------- BOŞLUK DOLDURMA ---------- */
function BlankMode() {
  const [queue, setQueue] = useState(() => shuffle(blankQs))
  const [idx, setIdx] = useState(0)
  const [text, setText] = useState('')
  const [state, setState] = useState<'idle' | 'ok' | 'no'>('idle')
  const [session] = useState(uid())
  const q = queue[idx]

  function check() {
    if (state !== 'idle' || !text.trim()) return
    const n = normTr(text)
    const ok = [q.a, ...q.alt].some(a => normTr(a) === n || (n.length >= 3 && normTr(a).includes(n)))
    setState(ok ? 'ok' : 'no')
    actions.recordAnswer(q.id, ok, session, null)
  }
  function next() { setText(''); setState('idle'); setIdx(i => (i + 1 < queue.length ? i + 1 : 0)) }
  function restart() { setQueue(shuffle(blankQs)); setIdx(0); setText(''); setState('idle') }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="muted">Soru {idx + 1} / {queue.length}</span>
        <button onClick={restart} className="btn-ghost !py-1.5 text-xs"><RotateCcw size={14} /> Karıştır</button>
      </div>
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center gap-1.5"><TopicBadge topic={q.topic} /><Badge>Boşluk doldurma</Badge><Badge>{q.p}</Badge></div>
        <div className="text-[16px] font-medium leading-relaxed text-slate-900 dark:text-white">{q.q}</div>
        <div className="mt-4 flex flex-wrap gap-2">
          <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') state === 'idle' ? check() : next() }} disabled={state !== 'idle'} className="input flex-1" placeholder="Boşluğu doldur…" autoFocus />
          {state === 'idle' ? <button onClick={check} disabled={!text.trim()} className="btn-primary text-sm">Kontrol et</button> : <button onClick={next} className="btn-primary text-sm">Sonraki soru</button>}
        </div>
        {state !== 'idle' && (
          <div className={`fade-in mt-4 rounded-xl border p-4 ${state === 'ok' ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-500/10' : 'border-rose-200 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-500/10'}`}>
            <div className={`flex items-center gap-2 font-semibold ${state === 'ok' ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>{state === 'ok' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}{state === 'ok' ? 'Doğru!' : `Yanlış — doğru cevap: ${q.a}`}</div>
            <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-200">{q.e}</p>
            <Link to={`/notlar/${q.topic}`} className="btn-ghost mt-3 !py-2 text-xs"><BookOpen size={14} /> {TOPIC_SHORT[q.topic]} notu</Link>
          </div>
        )}
      </Card>
    </div>
  )
}

/* ---------- EŞLEŞTİRME ---------- */
function MatchMode() {
  const [setId, setSetId] = useState(matches[0].id)
  const set = matches.find(m => m.id === setId)!
  const [rights, setRights] = useState<string[]>(() => shuffle(set.pairs.map(p => p.r)))
  const [selL, setSelL] = useState<number | null>(null)
  const [matched, setMatched] = useState<number[]>([])
  const [wrongPair, setWrongPair] = useState<number | null>(null)

  function load(id: string) {
    const s = matches.find(m => m.id === id)!
    setSetId(id); setRights(shuffle(s.pairs.map(p => p.r))); setSelL(null); setMatched([]); setWrongPair(null)
  }
  function pickRight(r: string) {
    if (selL === null) return
    if (set.pairs[selL].r === r) { setMatched(m => [...m, selL]); setSelL(null); setWrongPair(null) }
    else { setWrongPair(selL); setTimeout(() => { setWrongPair(null); setSelL(null) }, 700) }
  }
  const complete = matched.length === set.pairs.length

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {matches.map(m => <button key={m.id} onClick={() => load(m.id)} className={`chip !px-3 !py-1.5 ${setId === m.id ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{m.title}</button>)}
      </div>
      <Card className="p-5">
        <div className="mb-1 flex items-center justify-between"><div className="h2">{set.title}</div><Badge tone="navy">{matched.length}/{set.pairs.length} eşleşti</Badge></div>
        <p className="muted mb-4 text-sm">Soldaki kavramı seç, sağdaki açıklamasına tıkla.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            {set.pairs.map((p, i) => {
              const ok = matched.includes(i)
              const sel = selL === i
              const wrong = wrongPair === i
              return (
                <button key={i} disabled={ok} onClick={() => setSelL(i)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition ${ok ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200' : wrong ? 'border-rose-400 bg-rose-50 dark:bg-rose-500/10' : sel ? 'border-[#12345f] bg-[#12345f]/5 ring-1 ring-[#12345f] dark:border-blue-500 dark:bg-blue-500/10' : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'}`}>
                  {ok && <CheckCircle2 size={14} className="mr-1.5 inline" />}{p.l}
                </button>
              )
            })}
          </div>
          <div className="space-y-2">
            {rights.map(r => {
              const used = matched.some(i => set.pairs[i].r === r)
              return (
                <button key={r} disabled={used || selL === null} onClick={() => pickRight(r)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left text-sm transition ${used ? 'border-emerald-200 bg-emerald-50/60 text-emerald-700 opacity-60 dark:border-emerald-800 dark:bg-emerald-500/5 dark:text-emerald-300' : 'border-slate-200 bg-slate-50 hover:border-[#12345f] dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-500'}`}>
                  {r}
                </button>
              )
            })}
          </div>
        </div>
        {complete && (
          <div className="fade-in mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
            <span className="flex items-center gap-1.5 font-semibold"><CheckCircle2 size={17} /> Tüm eşleştirmeler doğru!</span>
            <div className="flex gap-2">
              <button onClick={() => load(setId)} className="btn-ghost !py-1.5 text-xs"><RotateCcw size={14} /> Tekrar</button>
              <button onClick={() => { const i = matches.findIndex(m => m.id === setId); load(matches[(i + 1) % matches.length].id) }} className="btn-primary !py-1.5 text-xs">Sonraki set</button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

/* ---------- SIRALAMA ---------- */
function OrderMode() {
  const [setId, setSetId] = useState(orders[0].id)
  const set = orders.find(o => o.id === setId)!
  const [items, setItems] = useState<string[]>(() => shuffle(set.items))
  const [checked, setChecked] = useState(false)

  function load(id: string) {
    const s = orders.find(o => o.id === id)!
    setSetId(id); setItems(shuffle(s.items)); setChecked(false)
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir
    if (j < 0 || j >= items.length || checked) return
    const a = [...items]; [a[i], a[j]] = [a[j], a[i]]; setItems(a)
  }
  const correct = checked && items.every((it, i) => it === set.items[i])

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {orders.map(o => <button key={o.id} onClick={() => load(o.id)} className={`chip !px-3 !py-1.5 ${setId === o.id ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{o.title}</button>)}
      </div>
      <Card className="p-5">
        <div className="h2 mb-1">{set.title}</div>
        <p className="muted mb-4 text-sm">Öğeleri doğru sıraya diz (ok tuşlarıyla taşı), sonra kontrol et.</p>
        <div className="space-y-2">
          {items.map((it, i) => (
            <div key={it} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${checked ? (it === set.items[i] ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-500/10' : 'border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-500/10') : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'}`}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold dark:bg-slate-800">{i + 1}</span>
              <span className="flex-1">{it}</span>
              {!checked && (
                <>
                  <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800" aria-label="Yukarı"><ArrowUp size={15} /></button>
                  <button onClick={() => move(i, 1)} disabled={i === items.length - 1} className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800" aria-label="Aşağı"><ArrowDown size={15} /></button>
                </>
              )}
            </div>
          ))}
        </div>
        {!checked ? (
          <button onClick={() => setChecked(true)} className="btn-primary mt-4 text-sm">Kontrol et</button>
        ) : (
          <div className={`fade-in mt-4 rounded-xl border p-4 ${correct ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-500/10' : 'border-rose-200 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-500/10'}`}>
            <div className={`font-semibold ${correct ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>{correct ? 'Sıralama doğru!' : 'Sıralama yanlış. Doğru sıra:'}</div>
            {!correct && <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">{set.items.map(i => <li key={i}>{i}</li>)}</ol>}
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{set.e} <span className="text-xs text-slate-400">({set.p})</span></p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => load(setId)} className="btn-ghost !py-1.5 text-xs"><RotateCcw size={14} /> Tekrar dene</button>
              <Link to={`/notlar/${set.topic}`} className="btn-ghost !py-1.5 text-xs"><BookOpen size={14} /> {TOPIC_SHORT[set.topic]} notu</Link>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

/* ---------- TANIM BULMA ---------- */
function DefMode() {
  const [queue, setQueue] = useState(() => shuffle(flashcards))
  const [idx, setIdx] = useState(0)
  const [chosen, setChosen] = useState<string | null>(null)
  const card = queue[idx]
  const options = useMemo(() => {
    const others = shuffle(flashcards.filter(c => c.id !== card.id)).slice(0, 3).map(c => c.front)
    return shuffle([card.front, ...others])
  }, [card])
  const ok = chosen === card.front

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="muted">Tanım {idx + 1} / {queue.length}</span>
        <button onClick={() => { setQueue(shuffle(flashcards)); setIdx(0); setChosen(null) }} className="btn-ghost !py-1.5 text-xs"><RotateCcw size={14} /> Karıştır</button>
      </div>
      <Card className="p-5">
        <Badge tone="navy">Bu tanım hangi kavrama aittir?</Badge>
        <div className="mt-3 text-[16px] font-medium leading-relaxed text-slate-900 dark:text-white">{card.back} {card.pages && <span className="text-xs text-slate-400">(s. {card.pages})</span>}</div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {options.map(o => {
            let cls = 'border-slate-200 bg-white hover:border-[#12345f] dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-500'
            if (chosen) cls = o === card.front ? 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : o === chosen ? 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-200' : 'border-slate-200 opacity-55 dark:border-slate-800'
            return <button key={o} disabled={!!chosen} onClick={() => setChosen(o)} className={`rounded-xl border px-3 py-2.5 text-left text-sm transition ${cls}`}>{o}</button>
          })}
        </div>
        {chosen && (
          <div className="fade-in mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className={`flex items-center gap-1.5 text-sm font-semibold ${ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{ok ? <CheckCircle2 size={17} /> : <XCircle size={17} />}{ok ? 'Doğru!' : `Doğru cevap: ${card.front}`}</span>
            <button onClick={() => { setChosen(null); setIdx(i => (i + 1 < queue.length ? i + 1 : 0)) }} className="btn-primary !py-2 text-xs">Sonraki tanım</button>
          </div>
        )}
      </Card>
    </div>
  )
}

/* ---------- VAKA ANALİZİ ---------- */
function CaseMode() {
  const [openId, setOpenId] = useState<string | null>(null)
  return (
    <div className="space-y-3">
      {cases.map(c => {
        const open = openId === c.id
        return (
          <Card key={c.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">{c.id === 'v1' && <Badge tone="red">Garanti vaka</Badge>}<span className="font-semibold text-slate-900 dark:text-white">{c.title}</span></div>
              </div>
              <button onClick={() => setOpenId(open ? null : c.id)} className="btn-primary !py-2 text-xs">{open ? 'Kapat' : 'Vakayı aç'}</button>
            </div>
            {open && <div className="fade-in mt-4"><Md text={c.md} /></div>}
          </Card>
        )
      })}
    </div>
  )
}
