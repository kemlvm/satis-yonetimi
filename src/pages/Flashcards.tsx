import { useEffect, useMemo, useState } from 'react'
import { Layers, RotateCcw, Eye, Brain, ThumbsDown, ThumbsUp, Sparkles, CheckCircle2 } from 'lucide-react'
import { flashcards } from '../data'
import { actions, useStore } from '../lib/store'
import { shuffle, uid } from '../lib/utils'
import { Badge, Card, PageHeader, Progress } from '../components/ui'

const RATINGS = [
  { r: 0, label: 'Bilmiyorum', cls: 'bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-500/15 dark:text-rose-300', icon: ThumbsDown },
  { r: 1, label: 'Zorlandım', cls: 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-500/15 dark:text-amber-300', icon: Brain },
  { r: 2, label: 'Biliyorum', cls: 'bg-sky-100 text-sky-700 hover:bg-sky-200 dark:bg-sky-500/15 dark:text-sky-300', icon: ThumbsUp },
  { r: 3, label: 'Çok iyi biliyorum', cls: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300', icon: Sparkles },
]

export default function Flashcards() {
  const s = useStore()
  const [mode, setMode] = useState<'due' | 'all'>('due')
  const [queue, setQueue] = useState<string[]>([])
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [doneCount, setDoneCount] = useState(0)
  const [session, setSession] = useState(uid())
  const [finished, setFinished] = useState(false)

  const now = Date.now()
  const due = useMemo(() => flashcards.filter(c => { const st = s.cards[c.id]; return !st || st.due <= now }), [s.cards, now, session])
  const mastered = Object.values(s.cards).filter(c => c.box >= 3).length
  const seen = Object.keys(s.cards).length

  function start(m: 'due' | 'all') {
    const src = m === 'due' ? flashcards.filter(c => { const st = s.cards[c.id]; return !st || st.due <= Date.now() }) : flashcards
    // Yeni kartlar önce, sonra düşük kutudakiler
    const ordered = src
      .map(c => ({ c, st: s.cards[c.id] }))
      .sort((a, b) => (a.st ? a.st.box : -1) - (b.st ? b.st.box : -1) || (a.st?.due ?? 0) - (b.st?.due ?? 0))
      .map(x => x.c.id)
    setQueue(ordered); setIdx(0); setFlipped(false); setDoneCount(0); setFinished(false); setSession(uid()); setMode(m)
  }

  useEffect(() => { start('due') }, [])

  const cur = flashcards.find(c => c.id === queue[idx])

  function rate(r: number) {
    if (!cur) return
    actions.reviewCard(cur.id, r)
    setDoneCount(d => d + 1)
    let nextQueue = queue
    if (r === 0) nextQueue = [...queue, cur.id] // bilmiyorum: oturum sonunda tekrar sor
    setQueue(nextQueue)
    if (idx + 1 < nextQueue.length) { setIdx(idx + 1); setFlipped(false) } else { setFinished(true) }
  }

  // Klavye: boşluk/enter çevir, 1-4 puanla
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (!cur || finished) return
      if (!flipped && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); setFlipped(true); return }
      if (flipped && ['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); rate(Number(e.key) - 1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const total = queue.length

  return (
    <div className="fade-in mx-auto max-w-2xl">
      <PageHeader
        title="Kavram Kartları"
        sub="Ön yüzde kavram, arka yüzde tanım. Aralıklı tekrar: zorlandığın kartlar daha sık, öğrendiklerin daha seyrek gelir."
        right={<button onClick={() => start(mode)} className="btn-ghost text-sm"><RotateCcw size={15} /> Yeni oturum</button>}
      />

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="card p-3 text-center"><div className="text-xl font-bold">{flashcards.length}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">Toplam kart</div></div>
        <div className="card p-3 text-center"><div className="text-xl font-bold text-[#12345f] dark:text-blue-300">{total - queue.length + (cur ? 0 : 0) || due.length}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">Tekrar zamanı gelen</div></div>
        <div className="card p-3 text-center"><div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{mastered}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">Öğrenilen (kutu ≥3)</div></div>
        <div className="card p-3 text-center"><div className="text-xl font-bold">{flashcards.length - seen}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">Yeni kart</div></div>
      </div>

      <div className="mb-4 flex gap-2">
        <button onClick={() => start('due')} className={`chip !px-3 !py-1.5 ${mode === 'due' ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>Tekrar zamanı gelenler ({due.length})</button>
        <button onClick={() => start('all')} className={`chip !px-3 !py-1.5 ${mode === 'all' ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>Tüm kartlar ({flashcards.length})</button>
      </div>

      {finished || !cur ? (
        <Card className="p-8 text-center">
          <CheckCircle2 size={36} className="mx-auto mb-2 text-emerald-500" />
          <div className="h2">Oturum tamamlandı!</div>
          <p className="muted mt-1 text-sm">Bu oturumda {doneCount} kart çalışıldı. {due.length > 0 ? `${due.length} kart hâlâ tekrar bekliyor.` : 'Şimdilik tüm kartlar öğrenilmiş görünüyor.'}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button onClick={() => start('due')} className="btn-primary text-sm"><Layers size={16} /> Tekrar zamanı gelenleri çalış</button>
            <button onClick={() => start('all')} className="btn-ghost text-sm">Tüm kartları karışık çalış</button>
          </div>
        </Card>
      ) : (
        <>
          <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Kart {idx + 1} / {queue.length}</span>
            <span>{flipped ? 'Kendini değerlendir (1–4)' : 'Boşluk/Enter: çevir'}</span>
          </div>
          <Progress value={(idx / queue.length) * 100} className="mb-4" />

          <div className="flip" style={{ minHeight: 300 }}>
            <div className={`flip-inner relative ${flipped ? 'flipped' : ''}`} style={{ minHeight: 300 }}>
              {/* ÖN */}
              <button onClick={() => setFlipped(true)} className={`flip-face card absolute inset-0 flex w-full flex-col items-center justify-center gap-3 p-8 text-center ${flipped ? 'pointer-events-none' : ''}`}>
                <Badge tone="navy">Kavram</Badge>
                <div className="text-2xl font-bold leading-snug text-slate-900 dark:text-white">{cur.front}</div>
                <div className="muted mt-2 flex items-center gap-1.5 text-xs"><Eye size={14} /> Cevabı görmek için dokun</div>
              </button>
              {/* ARKA */}
              <div className={`flip-face flip-back card absolute inset-0 flex w-full flex-col items-center justify-center gap-3 overflow-y-auto p-8 text-center ${flipped ? '' : 'pointer-events-none'}`}>
                <Badge tone="green">Tanım / Açıklama</Badge>
                <div className="text-[15px] font-medium leading-relaxed text-slate-800 dark:text-slate-100">{cur.back}</div>
                {cur.pages && <div className="text-xs text-slate-400 dark:text-slate-500">Kaynak: s. {cur.pages}</div>}
              </div>
            </div>
          </div>

          {!flipped ? (
            <button onClick={() => setFlipped(true)} className="btn-primary mt-5 w-full"><Eye size={17} /> Cevabı Göster</button>
          ) : (
            <div className="fade-in mt-5">
              <div className="mb-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400">Bu kartı ne kadar bildin?</div>
              <div className="grid grid-cols-2 gap-2">
                {RATINGS.map(({ r, label, cls, icon: Icon }) => (
                  <button key={r} onClick={() => rate(r)} className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition ${cls}`}>
                    <Icon size={16} /> {label}
                  </button>
                ))}
              </div>
              <div className="mt-2 text-center text-[11px] text-slate-400 dark:text-slate-500">"Bilmiyorum" dersen kart oturumun sonunda tekrar gelir.</div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
