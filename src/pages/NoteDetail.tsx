import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Circle, Star, StarOff, Play, Save, Minus, Plus, Search, X } from 'lucide-react'
import { topics, mcqs, TOPIC_SHORT } from '../data'
import { actions, useStore } from '../lib/store'
import { Badge, Md } from '../components/ui'

function escapeHtml(s: string) {
  return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string))
}

export default function NoteDetail() {
  const { id = '' } = useParams()
  const s = useStore()
  const topic = topics.find(t => t.id === id)
  const [note, setNote] = useState(s.notes[id] ?? '')
  const [query, setQuery] = useState('')
  const [matchInfo, setMatchInfo] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)
  const matchIdx = useRef(0)

  useEffect(() => {
    if (topic) actions.setLastTopic(topic.id)
    setNote(s.notes[id] ?? '')
    setQuery('')
    matchIdx.current = 0
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    if (!contentRef.current) return
    const els = contentRef.current.querySelectorAll('h2')
    els.forEach((el, i) => { el.id = `sec-${id}-${i}` })
  }, [id, s.fontScale])

  const md = useMemo(() => {
    if (!topic) return ''
    const term = query.trim()
    if (!term) return topic.md
    // Arama terimini işaretlemek için geçici işaretleyici kullan (markdown'ı bozmamak için düz metinde ararız)
    const re = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu')
    return topic.md.replace(re, m => `==${m}==`)
  }, [topic, query])

  useEffect(() => {
    if (!contentRef.current) return
    const marks = contentRef.current.querySelectorAll('mark')
    setMatchInfo(marks.length ? `${Math.min(matchIdx.current + 1, marks.length)} / ${marks.length}` : (query.trim() ? '0 sonuç' : ''))
  }, [md, query])

  if (!topic) {
    return (
      <div className="card p-8 text-center">
        Konu bulunamadı. <Link to="/notlar" className="font-semibold underline">Ders notlarına dön</Link>
      </div>
    )
  }

  const done = s.completed.includes(topic.id)
  const fav = s.favTopics.includes(topic.id)
  const qCount = mcqs.filter(m => m.topic === topic.id).length
  const idx = topics.findIndex(t => t.id === id)
  const prev = topics[idx - 1]; const next = topics[idx + 1]

  function gotoMatch(dir: number) {
    if (!contentRef.current) return
    const marks = Array.from(contentRef.current.querySelectorAll('mark'))
    if (!marks.length) return
    matchIdx.current = (matchIdx.current + dir + marks.length) % marks.length
    marks.forEach(m => m.classList.remove('ring-2', 'ring-amber-400'))
    const el = marks[matchIdx.current] as HTMLElement
    el.classList.add('ring-2', 'ring-amber-400')
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setMatchInfo(`${matchIdx.current + 1} / ${marks.length}`)
  }

  // ==metin== işaretlerini <mark> olarak değiştir (Md çıktısı HTML olduğunda)
  const rendered = md
  return (
    <div className="fade-in" style={{ fontSize: `${s.fontScale}rem` }}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link to="/notlar" className="btn-ghost !py-2 text-xs"><ArrowLeft size={15} /> Ders Notları</Link>
        <div className="flex items-center gap-1.5">
          <button onClick={() => actions.setFontScale(s.fontScale - 0.08)} className="btn-ghost !h-9 !w-9 !p-0" aria-label="Yazıyı küçült"><Minus size={16} /></button>
          <span className="w-10 text-center text-xs font-medium text-slate-500 dark:text-slate-400">{Math.round(s.fontScale * 100)}%</span>
          <button onClick={() => actions.setFontScale(s.fontScale + 0.08)} className="btn-ghost !h-9 !w-9 !p-0" aria-label="Yazıyı büyüt"><Plus size={16} /></button>
          <button onClick={() => setShowSearch(v => !v)} className={`btn-ghost !h-9 !w-9 !p-0 ${showSearch ? '!bg-[#12345f] !text-white dark:!bg-blue-600' : ''}`} aria-label="Kelime ara"><Search size={16} /></button>
          <button onClick={() => actions.toggleFavTopic(topic.id)} className="btn-ghost !h-9 !w-9 !p-0" aria-label="Favori">
            {fav ? <Star size={16} className="fill-amber-400 text-amber-400" /> : <StarOff size={16} />}
          </button>
          <button
            onClick={() => actions.toggleTopic(topic.id)}
            className={`btn !py-2 text-xs ${done ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'btn-primary'}`}
          >
            {done ? <CheckCircle2 size={15} /> : <Circle size={15} />} {done ? 'Tamamlandı' : 'Tamamlandı işaretle'}
          </button>
        </div>
      </div>

      {showSearch && (
        <div className="card mb-3 flex items-center gap-2 p-2.5">
          <Search size={16} className="ml-1 shrink-0 text-slate-400" />
          <input
            autoFocus value={query} onChange={e => { setQuery(e.target.value); matchIdx.current = 0 }}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); gotoMatch(e.shiftKey ? -1 : 1) } }}
            className="w-full bg-transparent text-sm outline-none" placeholder="Bu konuda kelime ara… (Enter: sonraki)"
          />
          {matchInfo && <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">{matchInfo}</span>}
          <button onClick={() => gotoMatch(-1)} className="btn-ghost !px-2 !py-1 text-xs">‹</button>
          <button onClick={() => gotoMatch(1)} className="btn-ghost !px-2 !py-1 text-xs">›</button>
          <button onClick={() => { setQuery(''); setShowSearch(false) }} className="btn-ghost !h-8 !w-8 !p-0" aria-label="Kapat"><X size={15} /></button>
        </div>
      )}

      <div className="card p-5 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          <Badge tone="navy">{TOPIC_SHORT[topic.id]}</Badge>
          {topic.pages !== 'ders/tahta' && <Badge>Basılı s. {topic.pages}</Badge>}
          {topic.id === 'ek' && <Badge tone="amber">Ders eki — kitap dışı</Badge>}
        </div>
        <div ref={contentRef}>
          <Md text={rendered} />
        </div>
        {/* ==işaret== dönüşümü: Md bileşeni içinde yapılır */}
        <style>{`mark { background: #fde68a; color: #111; border-radius: 3px; padding: 0 2px; } .dark mark { background: #b45309; color: #fff; }`}</style>

        {/* Mini test */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
          <div>
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">Konuya özel mini test</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{qCount} soruluk havuzdan 5 soru • anında açıklamalı çözüm</div>
          </div>
          <Link to={`/pratik?topic=${topic.id}&auto=5`} className="btn-primary !py-2 text-xs"><Play size={15} /> Mini testi başlat</Link>
        </div>

        {/* Kişisel not */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-800 dark:text-slate-100">Kişisel notum</label>
            <span className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400"><Save size={13} /> Otomatik kaydedilir</span>
          </div>
          <textarea
            value={note}
            onChange={e => { setNote(e.target.value); actions.setNote(topic.id, e.target.value) }}
            rows={4}
            className="input !text-sm"
            placeholder="Bu konuyla ilgili kendi notunu, hatırlatıcılarını yaz…"
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        {prev ? <Link to={`/notlar/${prev.id}`} className="btn-ghost max-w-[48%] truncate text-xs"><ArrowLeft size={15} /> {prev.title}</Link> : <span />}
        {next ? <Link to={`/notlar/${next.id}`} className="btn-ghost max-w-[48%] truncate text-xs">{next.title} <ArrowLeft size={15} className="rotate-180" /></Link> : <span />}
      </div>
    </div>
  )
}
