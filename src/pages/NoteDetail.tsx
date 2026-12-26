import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUp, CheckCircle2, Circle, Star, StarOff, Play, Save, Minus, Plus, Search, X, List, Maximize2, Minimize2, Clock3, ArrowUpDown } from 'lucide-react'
import { topics, mcqs, TOPIC_SHORT } from '../data'
import { actions, useStore } from '../lib/store'
import { Badge, Md } from '../components/ui'
import { Modal, toast } from '../components/Feedback'
import { burstConfetti } from '../lib/confetti'

export default function NoteDetail() {
  const { id = '' } = useParams()
  const s = useStore()
  const topic = topics.find(t => t.id === id)
  const [note, setNote] = useState(s.notes[id] ?? '')
  const [query, setQuery] = useState('')
  const [matchInfo, setMatchInfo] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [progress, setProgress] = useState(0)
  const [toc, setToc] = useState<{ id: string; text: string }[]>([])
  const [activeId, setActiveId] = useState('')
  const [tocOpen, setTocOpen] = useState(false)
  const [focus, setFocus] = useState(() => { try { return localStorage.getItem('sya-focus') === '1' } catch { return false } })
  const contentRef = useRef<HTMLDivElement>(null)
  const matchIdx = useRef(0)

  useEffect(() => {
    if (topic) actions.setLastTopic(topic.id)
    setNote(s.notes[id] ?? '')
    setQuery('')
    matchIdx.current = 0
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // Odak modu sınıfı
  useEffect(() => {
    document.documentElement.classList.toggle('focus-mode', focus)
    try { localStorage.setItem('sya-focus', focus ? '1' : '0') } catch { /* yok */ }
    return () => { document.documentElement.classList.remove('focus-mode') }
  }, [focus])

  // Okuma ilerleme çubuğu
  useEffect(() => {
    let raf = 0
    function onScroll() {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const h = document.documentElement.scrollHeight - window.innerHeight
        setProgress(h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0)
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => { window.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf) }
  }, [id])

  // Başlıklara id ver + içindekileri ve aktif başlığı çıkar
  useEffect(() => {
    if (!contentRef.current) return
    const els = Array.from(contentRef.current.querySelectorAll('h2')) as HTMLElement[]
    els.forEach((el, i) => { el.id = `sec-${id}-${i}` })
    const items = els.map(el => ({ id: el.id, text: (el.textContent || '').replace(/\s+/g, ' ').trim() })).filter(x => x.text.length > 1)
    setToc(items)
    if (!els.length || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(entries => {
      for (const en of entries) { if (en.isIntersecting) { setActiveId((en.target as HTMLElement).id); break } }
    }, { rootMargin: '-80px 0px -70% 0px', threshold: 0 })
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [id, s.fontScale, s.lineHeight, query])

  const md = useMemo(() => {
    if (!topic) return ''
    const term = query.trim()
    if (!term) return topic.md
    const re = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu')
    return topic.md.replace(re, m => `==${m}==`)
  }, [topic, query])

  useEffect(() => {
    if (!contentRef.current) return
    const marks = contentRef.current.querySelectorAll('mark')
    setMatchInfo(marks.length ? `${Math.min(matchIdx.current + 1, marks.length)} / ${marks.length}` : (query.trim() ? '0 sonuç' : ''))
  }, [md, query])

  const scrollTo = useCallback((sid: string) => {
    const el = document.getElementById(sid)
    if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    setActiveId(sid)
    setTocOpen(false)
  }, [])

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
  const readMin = Math.max(1, Math.round(topic.md.split(/\s+/).length / 200))

  function toggleDone() {
    const willComplete = !done
    actions.toggleTopic(id)
    if (willComplete) {
      toast('Konu tamamlandı ✓', 'success')
      burstConfetti({ x: window.innerWidth - 70, y: 90 })
    }
  }

  function gotoMatch(dir: number) {
    if (!contentRef.current) return
    const marks = Array.from(contentRef.current.querySelectorAll('mark'))
    if (!marks.length) return
    matchIdx.current = (matchIdx.current + dir + marks.length) % marks.length
    marks.forEach(m => m.classList.remove('ring-2', 'ring-amber-400'))
    const el = marks[matchIdx.current]
    el.classList.add('ring-2', 'ring-amber-400')
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setMatchInfo(`${matchIdx.current + 1} / ${marks.length}`)
  }

  const TOC_LIST = (
    <div className="space-y-1">
      {toc.map(item => (
        <button
          key={item.id} onClick={() => scrollTo(item.id)}
          className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-[12.5px] leading-snug transition ${activeId === item.id ? 'bg-[#12345f]/10 font-semibold text-[#12345f] dark:bg-blue-500/15 dark:text-blue-300' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
        >
          {item.text}
        </button>
      ))}
      {toc.length === 0 && <div className="px-2 text-xs text-slate-400">Bu konuda başlık bulunamadı.</div>}
    </div>
  )

  return (
    <div className="fade-in relative" style={{ fontSize: `${s.fontScale}rem` }}>
      {/* Okuma ilerleme çubuğu */}
      <div className="read-bar no-print" aria-hidden="true"><div style={{ transform: `scaleX(${progress})` }} /></div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link to="/notlar" className="btn-ghost !py-2 text-xs"><ArrowLeft size={15} /> Ders Notları</Link>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button onClick={() => setTocOpen(true)} className="btn-ghost !h-9 !px-2.5 !py-0 text-xs xl:hidden" aria-label="İçindekiler"><List size={16} /></button>
          <button onClick={() => actions.setFontScale(s.fontScale - 0.08)} className="btn-ghost !h-9 !w-9 !p-0" aria-label="Yazıyı küçült"><Minus size={16} /></button>
          <span className="w-9 text-center text-xs font-medium text-slate-500 dark:text-slate-400">{Math.round(s.fontScale * 100)}%</span>
          <button onClick={() => actions.setFontScale(s.fontScale + 0.08)} className="btn-ghost !h-9 !w-9 !p-0" aria-label="Yazıyı büyüt"><Plus size={16} /></button>
          <button onClick={() => actions.setLineHeight(s.lineHeight >= 2.05 ? 1.55 : Math.round((s.lineHeight + 0.25) * 10) / 10)} className="btn-ghost !h-9 !px-2 !py-0 text-[11px] font-medium" aria-label="Satır aralığı" title={`Satır aralığı: ${s.lineHeight}`}><ArrowUpDown size={14} /> {s.lineHeight.toFixed(1)}</button>
          <button onClick={() => setFocus(v => !v)} className="btn-ghost !h-9 !w-9 !p-0" aria-label="Odak modu" title="Odak modu (kenar çubuğunu gizle)">{focus ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
          <button onClick={() => setShowSearch(v => !v)} className={`btn-ghost !h-9 !w-9 !p-0 ${showSearch ? '!bg-[#12345f] !text-white dark:!bg-blue-600' : ''}`} aria-label="Kelime ara"><Search size={16} /></button>
          <button onClick={() => actions.toggleFavTopic(topic.id)} className="btn-ghost !h-9 !w-9 !p-0" aria-label="Favori">
            {fav ? <Star size={16} className="fill-amber-400 text-amber-400" /> : <StarOff size={16} />}
          </button>
          <button
            onClick={toggleDone}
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
          <button onClick={() => gotoMatch(-1)} className="btn-ghost !px-2 !py-1 text-xs" aria-label="Önceki eşleşme">‹</button>
          <button onClick={() => gotoMatch(1)} className="btn-ghost !px-2 !py-1 text-xs" aria-label="Sonraki eşleşme">›</button>
          <button onClick={() => { setQuery(''); setShowSearch(false) }} className="btn-ghost !h-8 !w-8 !p-0" aria-label="Kapat"><X size={15} /></button>
        </div>
      )}

      <div className="flex items-start gap-6">
        <div className="min-w-0 flex-1">
          <div className="card p-5 sm:p-8">
            <div className="mb-4 flex flex-wrap items-center gap-1.5">
              <Badge tone="navy">{TOPIC_SHORT[topic.id]}</Badge>
              {topic.pages !== 'ders/tahta' && <Badge>Basılı s. {topic.pages}</Badge>}
              {topic.id === 'ek' && <Badge tone="amber">Ders eki — kitap dışı</Badge>}
              <Badge tone="slate"><Clock3 size={12} /> ~{readMin} dk okuma</Badge>
              {progress > 0.02 && <Badge tone="green">%{Math.round(progress * 100)} okundu</Badge>}
            </div>
            <div ref={contentRef} style={{ lineHeight: s.lineHeight }}>
              <Md text={md} />
            </div>
            <style>{`mark { background: #fde68a; color: #111; border-radius: 3px; padding: 0 2px; } .dark mark { background: #b45309; color: #fff; }`}</style>

            {/* Mini test */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
              <div>
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">Konuya özel mini test</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{qCount} soruluk havuzdan 5 soru • anında açıklamalı çözüm</div>
              </div>
              <Link to={`/pratik?topic=${topic.id}&auto=5`} className="btn-primary lift !py-2 text-xs"><Play size={15} /> Mini testi başlat</Link>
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

        {/* Masaüstü içindekiler rayı */}
        <aside className="toc-rail sticky top-8 hidden w-56 shrink-0 xl:block">
          <div className="card max-h-[calc(100vh-5rem)] overflow-y-auto p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"><List size={14} /> İçindekiler</div>
            {TOC_LIST}
          </div>
        </aside>
      </div>

      {/* Mobil içindekiler sayfası */}
      <Modal open={tocOpen} onClose={() => setTocOpen(false)} title="İçindekiler" sheet>
        {TOC_LIST}
      </Modal>

      {/* Başa dön */}
      {progress > 0.3 && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="no-print fade-in press fixed bottom-24 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-lg hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 lg:bottom-8 lg:right-8"
          aria-label="Başa dön"
        ><ArrowUp size={18} /></button>
      )}
    </div>
  )
}
