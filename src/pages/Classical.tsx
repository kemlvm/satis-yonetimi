import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PenLine, Eye, EyeOff, CheckCircle2, Circle, KeyRound, BookOpen } from 'lucide-react'
import { classical, TOPIC_NAMES, TOPIC_SHORT } from '../data'
import type { Classical } from '../data'
import { actions, useStore } from '../lib/store'
import { Badge, Card, Md, PageHeader, TopicBadge } from '../components/ui'

const DIFF_TR: Record<string, string> = { K: 'Kolay', O: 'Orta', Z: 'Zor' }

function keyConcepts(a: string): string[] {
  const out: string[] = []
  const re = /\*\*(.+?)\*\*/g
  let m: RegExpExecArray | null
  while ((m = re.exec(a))) {
    const t = m[1].replace(/[:.;]$/, '').trim()
    if (t.length >= 3 && t.length <= 60 && !out.includes(t)) out.push(t)
  }
  if (out.length < 3) {
    // Banka cevaplarında kalın işaret yok: cümle/öbek başlarından anahtar kavram çıkar
    const clean = a.replace(/\*\*/g, '')
    for (const seg of clean.split(/[.;:()\n]/)) {
      const t = seg.replace(/^\s*[-•\d.)]+\s*/, '').trim()
      if (t.length >= 4 && t.length <= 46 && !out.includes(t)) out.push(t)
      if (out.length >= 8) break
    }
  }
  return out.slice(0, 10)
}

export default function Classical() {
  const s = useStore()
  const [tab, setTab] = useState<'all' | 'deneme' | 'bank' | 'done'>('all')
  const [topic, setTopic] = useState('')
  const list = useMemo(() => classical.filter(c => {
    if (tab === 'deneme' && c.src !== 'deneme') return false
    if (tab === 'bank' && c.src !== 'bank') return false
    if (tab === 'done' && !s.classicalDone[c.id]) return false
    if (topic && c.topic !== topic) return false
    return true
  }), [tab, topic, s.classicalDone])
  const doneCount = Object.values(s.classicalDone).filter(Boolean).length

  return (
    <div className="fade-in">
      <PageHeader title="Klasik Sorular" sub={`${classical.length} klasik soru + akademik model cevaplar • çalışılan: ${doneCount}`} />

      <div className="mb-3 flex flex-wrap gap-2">
        {([['all', `Tümü (${classical.length})`], ['deneme', 'Deneme A + B (15)'], ['bank', 'Soru Bankası (25)'], ['done', `Çalıştıklarım (${doneCount})`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k as typeof tab)} className={`chip !px-3.5 !py-1.5 ${tab === k ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{l}</button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <button onClick={() => setTopic('')} className={`chip !px-3 !py-1.5 ${!topic ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>Tüm konular</button>
        {Object.keys(TOPIC_NAMES).filter(t => t !== 'ek').map(t => (
          <button key={t} onClick={() => setTopic(topic === t ? '' : t)} className={`chip !px-3 !py-1.5 ${topic === t ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{TOPIC_SHORT[t]}</button>
        ))}
      </div>

      <div className="space-y-4">
        {list.map(c => <ClassicalCard key={c.id} c={c} />)}
        {list.length === 0 && <div className="card p-8 text-center text-sm text-slate-500 dark:text-slate-400">Bu filtrede soru yok.</div>}
      </div>
    </div>
  )
}

function ClassicalCard({ c }: { c: Classical }) {
  const s = useStore()
  const [show, setShow] = useState(false)
  const [text, setText] = useState(s.notes['cl-' + c.id] ?? '')
  const done = !!s.classicalDone[c.id]
  const keys = useMemo(() => keyConcepts(c.a), [c.a])
  return (
    <Card className="p-5">
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {c.src === 'bank' ? <Badge tone="navy">Soru Bankası</Badge> : c.id.startsWith('a') ? <Badge tone="blue">Deneme A</Badge> : <Badge tone="amber">Deneme B</Badge>}
        <TopicBadge topic={c.topic} />
        {c.diff && <Badge tone={c.diff === 'K' ? 'green' : c.diff === 'O' ? 'amber' : 'red'}>{DIFF_TR[c.diff] ?? c.diff}</Badge>}
        {c.pages && <Badge>s. {c.pages}</Badge>}
        {done && <Badge tone="green">Çalışıldı</Badge>}
      </div>
      <div className="text-[15.5px] font-semibold leading-snug text-slate-900 dark:text-white"><Md text={c.q} /></div>

      <textarea
        value={text}
        onChange={e => { setText(e.target.value); actions.setNote('cl-' + c.id, e.target.value) }}
        rows={3}
        className="input mt-3 !text-sm"
        placeholder="Önce kendi cevabını yaz veya düşün (otomatik kaydedilir)…"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={() => setShow(v => !v)} className="btn-primary !py-2 text-xs">{show ? <EyeOff size={15} /> : <Eye size={15} />} {show ? 'Cevabı gizle' : 'Cevabı göster'}</button>
        <button onClick={() => actions.markClassical(c.id)} className={`btn !py-2 text-xs ${done ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'btn-ghost'}`}>
          {done ? <CheckCircle2 size={15} /> : <Circle size={15} />} {done ? 'Çalışıldı' : 'Çalıştım olarak işaretle'}
        </button>
        <Link to={`/notlar/${c.topic}`} className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#12345f] hover:underline dark:text-blue-300"><BookOpen size={13} /> {TOPIC_SHORT[c.topic]} notu</Link>
      </div>

      {show && (
        <div className="fade-in mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#12345f] dark:text-blue-300">Akademik model cevap</div>
          <Md text={c.a} />
          {keys.length > 0 && (
            <>
              <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"><KeyRound size={14} /> Beklenen anahtar kavramlar</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {keys.map(k => <span key={k} className="chip bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">{k}</span>)}
              </div>
            </>
          )}
          <div className="mt-3 rounded-xl bg-white/70 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
            <b>Kendini kontrol et:</b> Yazdığın cevapta yukarıdaki anahtar kavramların kaçı geçiyor? Cevaplar yalnızca senin karşılaştırman için gösterilir; otomatik puanlama yapılmaz. Eksik kavramlar için <Link to={`/notlar/${c.topic}`} className="font-semibold underline">ders notuna</Link> dön.
          </div>
        </div>
      )}
    </Card>
  )
}
