import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import {
  BookOpen, CheckCircle2, ListChecks, Target, Clock, Flame, ArrowRight, Play, Timer, XCircle, TrendingUp, AlertTriangle, Layers, Zap, Brain, RotateCcw,
} from 'lucide-react'
import { dueLabel, recallDue, recallMastered, recallScheduled } from '../lib/learning'
import { useStore } from '../lib/store'
import { mcqs, tfs, blankQs, classical, topics, TOPIC_NAMES } from '../data'
import { StatCard, Progress, PageHeader, topicName } from '../components/ui'
import { fmtMinutes, todayKey } from '../lib/utils'
import { getLastLocation, routeLabel, track } from '../lib/analytics'
import { Modal, toast, withPreparing } from '../components/Feedback'
import { burstConfetti } from '../lib/confetti'

export default function Dashboard() {
  const s = useStore()
  const nav = useNavigate()
  const day = s.daily[todayKey()] ?? { solved: 0, correct: 0, seconds: 0 }
  const [qtOpen, setQtOpen] = useState(false)
  const [qtCount, setQtCount] = useState(10)
  const prevSolved = useRef(day.solved)
  // Günlük hedef tamamlanınca konfeti + bildirim
  useEffect(() => {
    const prev = prevSolved.current
    prevSolved.current = day.solved
    if (s.goal > 0 && day.solved >= s.goal && prev < s.goal) {
      burstConfetti()
      toast(`Günlük hedef tamamlandı: ${day.solved}/${s.goal} 🎉`, 'success')
    }
  }, [day.solved, s.goal])
  async function startQuick() {
    setQtOpen(false)
    await withPreparing('Sorular hazırlanıyor…', () => nav(`/pratik?auto=${qtCount}`))
  }
  const totalSeconds = Object.values(s.daily).reduce((a, d) => a + d.seconds, 0)
  const completed = s.completed.length
  const poolTotal = mcqs.length + tfs.length + blankQs.length
  const stats = Object.values(s.qstats)
  const solvedUnique = stats.filter(q => q.seen > 0).length
  const correct = stats.reduce((a, q) => a + q.correct, 0)
  const wrong = stats.reduce((a, q) => a + q.wrong, 0)
  const attempts = correct + wrong
  const success = attempts ? Math.round((correct / attempts) * 100) : 0
  const progress = Math.round((completed / topics.length) * 100)
  const goalPct = Math.min(100, Math.round((day.solved / s.goal) * 100))
  const wrongOpen = stats.filter(q => q.wrong > 0 && !q.mastered).length
  const dueRecall = recallDue(s)
  const schedRecall = recallScheduled(s)
  const masteredRecall = recallMastered(s)
  const lastTopic = s.lastTopic ? topics.find(t => t.id === s.lastTopic) : null
  const lastLoc = getLastLocation()
  const contPath = lastLoc && lastLoc.path !== '/' && !lastLoc.path.startsWith('/admin') ? lastLoc.path : null

  // Zayıf konular: en az 3 denemesi olan konular içinde başarısı en düşük 3 konu
  const byTopic: Record<string, { c: number; w: number }> = {}
  for (const m of mcqs) {
    const q = s.qstats[m.id]
    if (!q) continue
    byTopic[m.topic] = byTopic[m.topic] || { c: 0, w: 0 }
    byTopic[m.topic].c += q.correct
    byTopic[m.topic].w += q.wrong
  }
  const weak = Object.entries(byTopic)
    .filter(([, v]) => v.c + v.w >= 3)
    .map(([t, v]) => ({ t, acc: Math.round((v.c / (v.c + v.w)) * 100), n: v.c + v.w }))
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 3)

  // Bu haftanın günleri
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i))
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const st = s.daily[k]
    return { key: k, label: d.toLocaleDateString('tr-TR', { weekday: 'short' }).slice(0, 2), solved: st?.solved ?? 0, isToday: i === 6 }
  })
  const weekMax = Math.max(s.goal, ...week.map(w => w.solved), 1)

  return (
    <div className="fade-in">
      <PageHeader
        title="Merhaba 👋"
        sub="Satış Yönetimi Akademi — sınav hazırlığına kaldığın yerden devam et."
        right={
          <>
            <button onClick={() => setQtOpen(true)} className="btn-primary press"><Play size={16} /> Hızlı Test</button>
            <Link to="/sinav" className="btn-ghost press"><Timer size={16} /> Deneme Sınavı</Link>
          </>
        }
      />

      {/* Kaldığın yerden devam (tarayıcıya özel, kalıcı) */}
      {contPath && (
        <Link
          to={contPath}
          onClick={() => track('click', '/', 'Kaldığın yerden devam et: ' + routeLabel(contPath))}
          className="card mb-4 flex items-center justify-between gap-3 border-[#12345f]/25 bg-[#12345f]/5 p-4 transition hover:bg-[#12345f]/10 dark:border-blue-500/30 dark:bg-blue-500/10 dark:hover:bg-blue-500/15"
        >
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#12345f] dark:text-blue-300">Kaldığın yerden devam et</div>
            <div className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">{routeLabel(contPath)}</div>
          </div>
          <span className="btn-primary shrink-0 !py-2 text-xs"><ArrowRight size={15} /> Devam et</span>
        </Link>
      )}

      {/* Bugünkü hedef */}
      <div className="aurora card mb-4 overflow-hidden bg-gradient-to-br from-[#12345f] to-[#1c4a80] p-5 text-white dark:from-slate-900 dark:to-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-blue-100"><Target size={16} /> Günlük çalışma hedefi</div>
            <div className="mt-1 text-3xl font-bold">{day.solved} <span className="text-lg font-medium text-blue-200">/ {s.goal} soru</span></div>
            <div className="mt-1 text-xs text-blue-200">{day.solved >= s.goal ? 'Hedef tamamlandı, harika! 🎉' : `Hedefe ${s.goal - day.solved} soru kaldı`} • Bugün {fmtMinutes(day.seconds)} çalışıldı</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative h-16 w-16">
              <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="3.5" />
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#7dd3fc" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${goalPct} 100`} />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold">{goalPct}%</span>
            </div>
            <div className="flex flex-col gap-1">
              <button className="rounded-lg bg-white/15 px-3 py-1.5 text-sm font-semibold hover:bg-white/25" onClick={() => nav('/pratik?auto=10')}>+10 soru çöz</button>
              <Link to="/istatistik" className="text-center text-[11px] text-blue-200 underline-offset-2 hover:underline">Hedefi değiştir</Link>
            </div>
          </div>
        </div>
      </div>

      {/* İstatistik kartları */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<BookOpen size={19} />} label="Konu" value={`${completed} / ${topics.length}`} sub="Tamamlanan ders notu" />
        <StatCard icon={<ListChecks size={19} />} label="Soru Havuzu" value={poolTotal} sub={`${mcqs.length} test + ${tfs.length} D/Y + ${blankQs.length} boşluk`} tone="slate" />
        <StatCard icon={<CheckCircle2 size={19} />} label="Çözülen Soru" value={solvedUnique} sub={`${attempts} toplam deneme`} tone="green" />
        <StatCard icon={<TrendingUp size={19} />} label="Genel Başarı" value={attempts ? `%${success}` : '—'} sub={attempts ? `${correct} doğru • ${wrong} yanlış` : 'Henüz soru çözülmedi'} tone="amber" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          {/* Ders çalışma ilerlemesi */}
          <div className="card p-5">
            <div className="mb-2 flex items-center justify-between">
              <div className="h2 flex items-center gap-2"><BookOpen size={18} /> Ders çalışma ilerlemesi</div>
              <span className="text-sm font-semibold text-[#12345f] dark:text-blue-300">%{progress}</span>
            </div>
            <Progress value={progress} />
            <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">{completed} konu tamamlandı, {topics.length - completed} konu kaldı.</div>

            {/* Kaldığın yerden devam */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
              {lastTopic ? (
                <>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Son çalışılan konu</div>
                    <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{lastTopic.title}</div>
                  </div>
                  <Link to={`/notlar/${lastTopic.id}`} className="btn-primary !py-2 text-xs"><ArrowRight size={15} /> Kaldığın yerden devam et</Link>
                </>
              ) : (
                <>
                  <div className="text-sm text-slate-600 dark:text-slate-300">Henüz bir konuya başlamadın. İlk konudan başlayalım mı?</div>
                  <Link to="/notlar/b02" className="btn-primary !py-2 text-xs"><ArrowRight size={15} /> Bölüm 2 ile başla</Link>
                </>
              )}
            </div>
          </div>

          {/* Haftalık aktivite */}
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="h2 flex items-center gap-2"><Flame size={18} /> Son 7 gün</div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Toplam çalışma: {fmtMinutes(totalSeconds)}</span>
            </div>
            <div className="flex h-28 items-end gap-2">
              {week.map(w => (
                <div key={w.key} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={`w-full rounded-t-md transition-all ${w.isToday ? 'bg-[#12345f] dark:bg-blue-500' : 'bg-slate-300 dark:bg-slate-700'}`}
                      style={{ height: `${Math.max(4, (w.solved / weekMax) * 100)}%` }}
                      title={`${w.solved} soru`}
                    />
                  </div>
                  <div className={`text-[11px] font-medium ${w.isToday ? 'text-[#12345f] dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'}`}>{w.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Zayıf konular */}
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="h2 flex items-center gap-2"><AlertTriangle size={18} /> Zayıf olduğun konular</div>
              <Link to="/yanlislar" className="text-xs font-medium text-[#12345f] hover:underline dark:text-blue-300">Yanlışlarım ({wrongOpen})</Link>
            </div>
            {weak.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Konu bazlı analiz için en az birkaç soru çözmelisin. Test çözerek başla.</p>
            ) : (
              <div className="space-y-2.5">
                {weak.map(w => (
                  <div key={w.t} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{TOPIC_NAMES[w.t]}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{w.n} soruda %{w.acc} başarı</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="hidden w-28 sm:block"><Progress value={w.acc} /></div>
                      <Link to={`/pratik?topic=${w.t}`} className="btn-ghost !px-3 !py-1.5 text-xs">Çalış</Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sağ kolon */}
        <div className="space-y-4">
          <div className="card p-5">
            <div className="h2 mb-3">Hızlı başla</div>
            <div className="space-y-2">
              <Link to="/pratik?auto=10" className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 lift hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><Zap size={18} /></div>
                <div>
                  <div className="text-sm font-semibold">Hızlı test — 10 soru</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Karma, anında açıklamalı</div>
                </div>
              </Link>
              <Link to="/pratik" className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 lift hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#12345f]/10 text-[#12345f] dark:bg-blue-500/15 dark:text-blue-300"><ListChecks size={18} /></div>
                <div>
                  <div className="text-sm font-semibold">Filtreli test oluştur</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Konu, zorluk, yanlışlar, favoriler</div>
                </div>
              </Link>
              <Link to="/sinav" className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 lift hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"><Timer size={18} /></div>
                <div>
                  <div className="text-sm font-semibold">Deneme sınavı</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Süreli, 10–100 soru, rapor</div>
                </div>
              </Link>
              <Link to="/kartlar" className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 lift hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"><Layers size={18} /></div>
                <div>
                  <div className="text-sm font-semibold">Kavram kartları</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">46 tanım • aralıklı tekrar</div>
                </div>
              </Link>
            </div>
          </div>

          <div className="card p-5">
            <div className="mb-2 flex items-center justify-between">
              <div className="h2 flex items-center gap-2"><Brain size={18} /> Öğrenme Merkezi</div>
              <Link to="/tekrar" className="text-xs font-medium text-[#12345f] hover:underline dark:text-blue-300">Aç</Link>
            </div>
            {dueRecall.length > 0 ? (
              <>
                <p className="text-sm text-slate-600 dark:text-slate-300"><b className="text-rose-600 dark:text-rose-400">{dueRecall.length} yanlış</b> şimdi hatırlanmayı bekliyor. Doğru hatırladıkça tekrar aralığı 1 → 3 → 7 → 14 gün uzar.</p>
                <Link to="/tekrar" className="btn-primary mt-3 w-full !py-2 text-xs"><RotateCcw size={14} /> Yanlışları hatırla ({dueRecall.length})</Link>
              </>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {schedRecall.length > 0 ? `${schedRecall.length} yanlış randevulu bekliyor (en yakın tekrar: ${dueLabel(schedRecall[0].st.due)}).` : 'Şu an hatırlanacak yanlış yok. Test çözdükçe yanlışların buraya düşer.'}
              </p>
            )}
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Randevulu: <b>{schedRecall.length}</b> • Öğrenilen: <b className="text-emerald-600 dark:text-emerald-400">{masteredRecall.length}</b></span>
              <Link to="/tekrar" className="font-medium text-[#12345f] hover:underline dark:text-blue-300">Hata analizi →</Link>
            </div>
          </div>

          <div className="card p-5">
            <div className="h2 mb-2 flex items-center gap-2"><XCircle size={18} /> Doğru / Yanlış</div>
            {attempts === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">İlk testini çözdüğünde burada doğru-yanlış dağılımın görünecek.</p>
            ) : (
              <>
                <div className="flex justify-between text-sm font-medium"><span className="text-emerald-600 dark:text-emerald-400">{correct} doğru</span><span className="text-rose-600 dark:text-rose-400">{wrong} yanlış</span></div>
                <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="bg-emerald-500" style={{ width: `${(correct / attempts) * 100}%` }} />
                  <div className="bg-rose-500" style={{ width: `${(wrong / attempts) * 100}%` }} />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60"><div className="text-lg font-bold">{s.exams.length}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">sınav/test kaydı</div></div>
                  <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60"><div className="text-lg font-bold">{fmtMinutes(day.seconds)}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">bugünkü süre</div></div>
                </div>
              </>
            )}
          </div>

          <div className="card p-5">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Kapsam</div>
            <div className="text-sm text-slate-700 dark:text-slate-200">Bölüm 2–9, 11 + ders ekleri</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{topics.length} konu • {mcqs.length} çoktan seçmeli • {classical.length} klasik soru • 5 vaka • 12 eşleştirme • 10 sıralama</div>
            <Link to="/notlar" className="btn-soft mt-3 w-full !py-2 text-xs">Tüm ders notlarına git</Link>
          </div>
        </div>
      </div>
      <div className="mt-6 text-center text-[11px] text-slate-400 dark:text-slate-500">
        Kaynak: Satış ve Satış Yönetimi — İslamoğlu &amp; Altunışık (2014) • Notlar özgün özetlerdir • Veriler cihazında (LocalStorage) saklanır
      </div>

      {/* Hızlı Test kurulum modalı */}
      <Modal
        open={qtOpen} onClose={() => setQtOpen(false)} title="Hızlı Test" sheet
        footer={<>
          <button onClick={() => setQtOpen(false)} className="btn-ghost text-sm">Vazgeç</button>
          <button onClick={() => { void startQuick() }} className="btn-primary text-sm"><Play size={15} /> Başla</button>
        </>}
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">Karma sorulardan hızlı bir test oluştur. Her soruda anında açıklamalı çözüm, kaynak sayfa ve ders notu bağlantısı görürsün.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[10, 20, 30].map(n => (
            <button key={n} onClick={() => setQtCount(n)} className={`chip press !px-4 !py-2 text-sm ${qtCount === n ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{n} soru</button>
          ))}
        </div>
        <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">Klavye: <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">1–5</kbd> seçim, <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">Enter</kbd> sonraki soru.</div>
      </Modal>
    </div>
  )
}
