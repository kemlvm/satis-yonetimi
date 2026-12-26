import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, CheckCircle2, Circle, Search, Star, StarOff, ArrowRight, Clock } from 'lucide-react'
import { topics, mcqs, TOPIC_SHORT } from '../data'
import { actions, useStore } from '../lib/store'
import { PageHeader, Progress, Badge } from '../components/ui'

export default function Notes() {
  const s = useStore()
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const term = q.trim().toLocaleLowerCase('tr-TR')
    return topics.filter(t => !term || t.title.toLocaleLowerCase('tr-TR').includes(term) || t.md.toLocaleLowerCase('tr-TR').includes(term))
  }, [q])
  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const m of mcqs) c[m.topic] = (c[m.topic] || 0) + 1
    return c
  }, [])

  return (
    <div className="fade-in">
      <PageHeader
        title="Ders Notları"
        sub={`${topics.length} konu • ${s.completed.length} tamamlandı • kaynak sayfa referanslı özgün notlar`}
        right={<Link to="/hizli" className="btn-ghost"><Clock size={16} /> Hızlı Tekrar</Link>}
      />
      <div className="relative mb-4">
        <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={e => setQ(e.target.value)} className="input !pl-10" placeholder="Konu başlığı veya not içeriğinde ara…" />
      </div>
      <div className="mb-4">
        <Progress value={(s.completed.length / topics.length) * 100} />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {list.map(t => {
          const done = s.completed.includes(t.id)
          const fav = s.favTopics.includes(t.id)
          return (
            <div key={t.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-3">
                <Link to={`/notlar/${t.id}`} className="group min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone="navy">{TOPIC_SHORT[t.id]}</Badge>
                    {t.pages !== 'ders/tahta' && <Badge>Basılı s. {t.pages}</Badge>}
                    {t.id === 'ek' && <Badge tone="amber">Ders eki — kitap dışı</Badge>}
                    {done && <Badge tone="green">Tamamlandı</Badge>}
                  </div>
                  <div className="text-[15px] font-semibold leading-snug text-slate-900 group-hover:text-[#12345f] dark:text-white dark:group-hover:text-blue-300">{t.title}</div>
                </Link>
                <button onClick={() => actions.toggleFavTopic(t.id)} className="btn-ghost !h-9 !w-9 shrink-0 !p-0" aria-label="Favori">
                  {fav ? <Star size={17} className="fill-amber-400 text-amber-400" /> : <StarOff size={17} />}
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">{counts[t.id] ?? 0} test sorusu</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => actions.toggleTopic(t.id)}
                    className={`btn !px-3 !py-1.5 text-xs ${done ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'btn-soft'}`}
                  >
                    {done ? <CheckCircle2 size={15} /> : <Circle size={15} />} {done ? 'Tamamlandı' : 'Tamamlandı işaretle'}
                  </button>
                  <Link to={`/notlar/${t.id}`} className="btn-primary !px-3 !py-1.5 text-xs">Oku <ArrowRight size={14} /></Link>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {list.length === 0 && (
        <div className="card flex flex-col items-center p-8 text-center text-slate-500 dark:text-slate-400">
          <BookOpen size={28} className="mb-2" /> "{q}" için sonuç bulunamadı.
        </div>
      )}
    </div>
  )
}
