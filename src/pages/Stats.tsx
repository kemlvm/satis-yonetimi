import { useRef, useState } from 'react'
import { BarChart3, Download, Upload, Trash2, Target, Sun, Moon, Clock, Trophy, Flame } from 'lucide-react'
import { mcqs, TOPIC_NAMES, TOPIC_SHORT } from '../data'
import { actions, useStore, getState, defaultState } from '../lib/store'
import { downloadJson, fmtDate, fmtMinutes, fmtDuration, todayKey } from '../lib/utils'
import { Badge, Card, PageHeader, Progress } from '../components/ui'
import { confirmDialog, toast } from '../components/Feedback'

export default function Stats() {
  const s = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const stats = Object.values(s.qstats)
  const correct = stats.reduce((a, q) => a + q.correct, 0)
  const wrong = stats.reduce((a, q) => a + q.wrong, 0)
  const attempts = correct + wrong
  const success = attempts ? Math.round((correct / attempts) * 100) : 0
  const totalSeconds = Object.values(s.daily).reduce((a, d) => a + d.seconds, 0)
  const day = todayKey()

  // Gün serisi
  let streak = 0
  for (let i = 0; i < 365; i++) {
    const d = new Date(); d.setDate(d.getDate() - i)
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if ((s.daily[k]?.solved ?? 0) > 0) streak++
    else if (i > 0) break
  }

  // Konu bazlı başarı
  const byTopic = Object.keys(TOPIC_NAMES).map(t => {
    const qs = mcqs.filter(m => m.topic === t)
    let c = 0, w = 0
    qs.forEach(m => { const q = s.qstats[m.id]; if (q) { c += q.correct; w += q.wrong } })
    return { t, c, w, total: c + w, acc: c + w ? Math.round((c / (c + w)) * 100) : 0 }
  })

  function exportBackup() {
    const data = { app: 'satis-akademi', exportedAt: new Date().toISOString(), state: getState() }
    downloadJson(`satis-akademi-yedek-${todayKey()}.json`, data)
    setMsg('Yedek indirildi. Dosyayı güvenli bir yerde saklayabilirsin.')
    toast('Yedek indirildi', 'success')
  }
  function importBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        const st = parsed.state ?? parsed
        if (!st || typeof st !== 'object' || !st.qstats) throw new Error('bad')
        const ok = await confirmDialog({ title: 'Yedek geri yüklensin mi?', message: 'Yedek içe aktarılacak ve mevcut ilerlemenin üzerine yazılacak. Devam edilsin mi?', confirmText: 'Geri yükle', cancelText: 'Vazgeç' })
        if (fileRef.current) fileRef.current.value = ''
        if (!ok) return
        actions.importState(st)
        setMsg('Yedek başarıyla geri yüklendi.')
        toast('Yedek başarıyla geri yüklendi', 'success')
        window.setTimeout(() => window.location.reload(), 600)
      } catch { setMsg('Hata: Geçersiz yedek dosyası.'); toast('Geçersiz yedek dosyası', 'error'); if (fileRef.current) fileRef.current.value = '' }
    }
    reader.readAsText(f)
  }
  async function resetAll() {
    const ok = await confirmDialog({ title: 'Tüm veriler sıfırlansın mı?', message: 'İlerleme, yanlışlar, favoriler, notlar, kartlar ve sınav geçmişi silinecek. Bu işlem geri alınamaz.', confirmText: 'Evet, sıfırla', cancelText: 'Vazgeç', danger: true })
    if (!ok) return
    actions.resetAll()
    setMsg('Tüm veriler sıfırlandı.')
    toast('Tüm veriler sıfırlandı', 'info')
  }

  return (
    <div className="fade-in">
      <PageHeader title="İlerleme ve Ayarlar" sub="Tüm istatistikler cihazındaki gerçek aktivitelerinden hesaplanır. Yedekle, geri yükle veya sıfırla." />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4"><div className="flex items-center gap-1.5 text-xs font-medium uppercase text-slate-500 dark:text-slate-400"><BarChart3 size={14} /> Çözülen Soru</div><div className="mt-1 text-2xl font-bold">{stats.filter(q => q.seen > 0).length}</div><div className="text-xs text-slate-500 dark:text-slate-400">{attempts} deneme • %{success} başarı</div></div>
        <div className="card p-4"><div className="flex items-center gap-1.5 text-xs font-medium uppercase text-slate-500 dark:text-slate-400"><Clock size={14} /> Çalışma Süresi</div><div className="mt-1 text-2xl font-bold">{fmtMinutes(totalSeconds)}</div><div className="text-xs text-slate-500 dark:text-slate-400">Bugün: {fmtMinutes(s.daily[day]?.seconds ?? 0)}</div></div>
        <div className="card p-4"><div className="flex items-center gap-1.5 text-xs font-medium uppercase text-slate-500 dark:text-slate-400"><Trophy size={14} /> Deneme / Test</div><div className="mt-1 text-2xl font-bold">{s.exams.length}</div><div className="text-xs text-slate-500 dark:text-slate-400">En yüksek sınav: %{s.exams.filter(e => e.type === 'exam').reduce((a, e) => Math.max(a, e.score), 0)}</div></div>
        <div className="card p-4"><div className="flex items-center gap-1.5 text-xs font-medium uppercase text-slate-500 dark:text-slate-400"><Flame size={14} /> Gün Serisi</div><div className="mt-1 text-2xl font-bold">{streak} gün</div><div className="text-xs text-slate-500 dark:text-slate-400">Bugün hedef: {s.daily[day]?.solved ?? 0}/{s.goal}</div></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="h2 mb-3">Konulara göre başarı</div>
          <div className="space-y-3">
            {byTopic.map(b => (
              <div key={b.t}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800 dark:text-slate-100">{TOPIC_NAMES[b.t]}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{b.total ? `${b.c}/${b.total} • %${b.acc}` : 'Henüz çözülmedi'}</span>
                </div>
                <Progress value={b.acc} />
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="h2 mb-3 flex items-center gap-2"><Target size={18} /> Ayarlar</div>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm">Günlük soru hedefi</div>
              <div className="flex items-center gap-2">
                <button onClick={() => actions.setGoal(s.goal - 5)} className="btn-ghost !h-8 !w-8 !p-0">−</button>
                <span className="w-8 text-center text-sm font-bold">{s.goal}</span>
                <button onClick={() => actions.setGoal(s.goal + 5)} className="btn-ghost !h-8 !w-8 !p-0">+</button>
              </div>
            </div>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm">Tema</div>
              <button onClick={() => actions.setTheme(s.theme === 'dark' ? 'light' : 'dark')} className="btn-ghost !py-1.5 text-xs">{s.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />} {s.theme === 'dark' ? 'Açık tema' : 'Koyu tema'}</button>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm">Yazı boyutu</div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => actions.setFontScale(s.fontScale - 0.08)} className="btn-ghost !h-8 !w-8 !p-0">−</button>
                <span className="w-10 text-center text-sm font-medium">{Math.round(s.fontScale * 100)}%</span>
                <button onClick={() => actions.setFontScale(s.fontScale + 0.08)} className="btn-ghost !h-8 !w-8 !p-0">+</button>
              </div>
            </div>
          </Card>

          <Card>
            <div className="h2 mb-3">Yedekleme</div>
            <div className="space-y-2">
              <button onClick={exportBackup} className="btn-primary w-full text-sm"><Download size={16} /> Yedeği JSON indir</button>
              <button onClick={() => fileRef.current?.click()} className="btn-ghost w-full text-sm"><Upload size={16} /> Yedekten geri yükle</button>
              <input ref={fileRef} type="file" accept="application/json,.json" onChange={importBackup} className="hidden" />
              <button onClick={resetAll} className="btn w-full border border-rose-200 bg-rose-50 text-sm text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-500/10 dark:text-rose-300"><Trash2 size={15} /> Tüm verileri sıfırla</button>
            </div>
            {msg && <div className="mt-3 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">{msg}</div>}
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">Veriler yalnızca bu cihazın tarayıcısında (LocalStorage) tutulur. Cihaz değiştirirken yedeği indirip yeni cihazda geri yükle.</p>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <div className="h2 mb-3">Sınav ve test geçmişi</div>
        {s.exams.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">Henüz kayıt yok. Bir test veya deneme sınavı tamamladığında burada listelenir.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400"><tr><th className="py-2 pr-3">Tarih</th><th className="py-2 pr-3">Tür</th><th className="py-2 pr-3">Soru</th><th className="py-2 pr-3">D / Y / B</th><th className="py-2 pr-3">Puan</th><th className="py-2">Süre</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {s.exams.slice(0, 20).map(e => (
                  <tr key={e.id}>
                    <td className="py-2 pr-3 text-xs text-slate-500 dark:text-slate-400">{fmtDate(e.date)}</td>
                    <td className="py-2 pr-3"><Badge tone={e.type === 'exam' ? 'navy' : 'slate'}>{e.type === 'exam' ? 'Deneme' : 'Test'}</Badge></td>
                    <td className="py-2 pr-3">{e.total}</td>
                    <td className="py-2 pr-3">{e.correct} / {e.wrong} / {e.blank}</td>
                    <td className="py-2 pr-3 font-semibold">{e.type === 'exam' ? `${e.score}/100` : `%${e.score}`}</td>
                    <td className="py-2 text-xs text-slate-500 dark:text-slate-400">{e.duration ? fmtDuration(e.duration) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <div className="mt-4 text-center text-[11px] text-slate-400 dark:text-slate-500">Kayıtlı konu: {s.completed.length}/10 • Favori soru: {s.favQ.length} • Klasik çalışılan: {Object.values(s.classicalDone).filter(Boolean).length} • Kart tekrarı: {Object.keys(s.cards).length}</div>
    </div>
  )
}
