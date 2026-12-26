import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Zap, Clock, ListChecks, Table2, Eye, EyeOff, Brain } from 'lucide-react'
import { flashcards, quick, cases } from '../data'
import { Badge, Card, PageHeader } from '../components/ui'

type TabId = '5' | '15' | '30' | '60' | 'kavram' | 'ezber' | 'karistir' | 'karsilastir' | 'soru50'

const TABS: { id: TabId; label: string; icon: typeof Zap }[] = [
  { id: '5', label: 'Son 5 dk', icon: Clock },
  { id: '15', label: 'Son 15 dk', icon: Clock },
  { id: '30', label: 'Son 30 dk', icon: Clock },
  { id: '60', label: 'Son 1 saat', icon: Clock },
  { id: 'kavram', label: 'En önemli kavramlar', icon: Brain },
  { id: 'ezber', label: 'Ezber maddeleri', icon: ListChecks },
  { id: 'karistir', label: 'Karıştırılan kavramlar', icon: Table2 },
  { id: 'karsilastir', label: 'Kritik karşılaştırmalar', icon: Table2 },
  { id: 'soru50', label: 'En önemli 50 soru', icon: ListChecks },
]

const defs = flashcards.filter(c => c.id.startsWith('fa'))

export default function Quick() {
  const [tab, setTab] = useState<TabId>('5')
  const [showAns, setShowAns] = useState(true)
  const [open, setOpen] = useState<number | null>(null)

  const DefList = () => (
    <div className="space-y-2">
      {defs.map(d => (
        <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-sm font-semibold text-slate-900 dark:text-white">{d.front}</div>
          <div className="mt-0.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{d.back} {d.pages && <span className="text-xs text-slate-400">({d.pages})</span>}</div>
        </div>
      ))}
    </div>
  )

  const Numbers = () => (
    <Card className="bg-amber-50/70 dark:bg-amber-500/5">
      <div className="mb-1 text-sm font-semibold text-amber-800 dark:text-amber-300">Kritik sayılar</div>
      <p className="text-sm leading-relaxed text-amber-900 dark:text-amber-200">{quick.numbers}</p>
    </Card>
  )

  const QA = ({ list }: { list: { n: number; q: string; a: string; pages: string }[] }) => (
    <div className="space-y-2">
      {list.map(item => (
        <div key={item.n} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-sm font-medium text-slate-900 dark:text-white">{item.n}. {item.q}</div>
          {showAns
            ? <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.a} <span className="text-xs text-slate-400">({item.pages})</span></div>
            : <div className="mt-1 select-none text-sm text-slate-300 dark:text-slate-600">Cevap gizli — göster'e bas</div>}
        </div>
      ))}
    </div>
  )

  const Confuse = () => (
    <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <tr><th className="px-3 py-2.5">Kavram çifti</th><th className="px-3 py-2.5">Ayırt edici tek cümle</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
          {quick.confuse.map((c, i) => (
            <tr key={i}><td className="px-3 py-2.5 font-semibold text-slate-800 dark:text-slate-100">{c.pair}</td><td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{c.note}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const CaseBox = () => (
    <Card>
      <div className="mb-2 text-sm font-semibold">Garanti vaka — 30 saniyelik özet</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60"><b>Elif</b> — takdir/tanınma yok → <b>Herzberg motivatörleri + Maslow saygı</b> → takdir, takdirname.</div>
        <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60"><b>Mert</b> — istekli, deneyimsiz (itiraz/kapama) → <b>beceri açığı</b> → eğitim + saha koçluğu.</div>
        <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60"><b>Zeynep</b> — prim adaletsiz → <b>Eşitlik Teorisi</b> → objektif, şeffaf kriter + açık görüşme.</div>
        <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60"><b>Can</b> — reddedilince güven kaybı → <b>"hayır"ı kişiselleştirme</b> → çerçeveleme, destek, kademeli hedef.</div>
      </div>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300"><b>Eşit prim çözmez:</b> eşitlik algısını bozar, performans–ödül bağı kopar, ihtiyaçlar farklıdır (para hijyen faktörüdür).</p>
      <Link to="/modlar" className="btn-soft mt-3 !py-2 text-xs">Vaka analizinin tamamı</Link>
    </Card>
  )

  return (
    <div className="fade-in">
      <PageHeader title="Hızlı Tekrar" sub="Sınav öncesi son dakikalar: en önemli tanımlar, sayılar, sorular ve karşılaştırmalar." right={
        <button onClick={() => setShowAns(v => !v)} className="btn-ghost text-sm">{showAns ? <EyeOff size={15} /> : <Eye size={15} />} {showAns ? 'Cevapları gizle' : 'Cevapları göster'}</button>
      } />

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`chip !px-3.5 !py-1.5 ${tab === t.id ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {tab === '5' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#12345f]/20 bg-[#12345f]/5 p-3 text-sm text-[#12345f] dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200">
            <b>5 dakikalık protokol:</b> Aşağıdaki 18 tanımı yüksek sesle oku. Sonra hedeflerini kapatıp kendini yokla.
          </div>
          <DefList />
        </div>
      )}
      {tab === '15' && (
        <div className="space-y-4"><DefList /><Numbers /><CaseBox /></div>
      )}
      {tab === '30' && (
        <div className="space-y-5">
          <Numbers />
          <CaseBox />
          <div>
            <div className="h2 mb-2">En önemli 30 soru</div>
            <QA list={quick.qa30} />
          </div>
        </div>
      )}
      {tab === '60' && (
        <div className="space-y-5">
          <DefList />
          <Numbers />
          <CaseBox />
          <div>
            <div className="h2 mb-2">Karıştırılan kavramlar</div>
            <Confuse />
          </div>
          <div>
            <div className="h2 mb-2">En önemli 50 soru</div>
            <QA list={quick.qa50} />
          </div>
        </div>
      )}
      {tab === 'kavram' && (
        <div className="space-y-4">
          <div className="text-sm text-slate-500 dark:text-slate-400">Tanımlar listesi — {defs.length} temel kavram. Kart çalışmak için <Link to="/kartlar" className="font-semibold underline">Kavram Kartları</Link>.</div>
          <DefList />
        </div>
      )}
      {tab === 'ezber' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#12345f]/20 bg-[#12345f]/5 p-3 text-sm text-[#12345f] dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200">
            <b>Ezberlenmesi gereken maddeler:</b> tanımlar + sayılar + 30 kısa soru-cevap.
          </div>
          <DefList />
          <Numbers />
          <QA list={quick.qa30} />
        </div>
      )}
      {tab === 'karistir' && <Confuse />}
      {tab === 'karsilastir' && (
        <div className="space-y-4">
          <div className="text-sm text-slate-500 dark:text-slate-400">Karşılaştırma sorusu gelirse bu cümleleri yazman yeterli:</div>
          <Confuse />
        </div>
      )}
      {tab === 'soru50' && (
        <div className="space-y-4">
          <div className="text-sm text-slate-500 dark:text-slate-400">30 hızlı soru + soru bankasından 20 kısa cevaplı klasik soru.</div>
          <QA list={quick.qa50} />
        </div>
      )}

      <div className="mt-5 text-center text-xs text-slate-400 dark:text-slate-500">
        {cases.length} vaka • {defs.length} temel tanım • {quick.confuse.length} karıştırılan kavram • {quick.qa50.length} hızlı soru
      </div>
    </div>
  )
}
