import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Brain, RotateCcw, CheckCircle2, XCircle, RefreshCw, ArrowRight, BookOpen, Layers, BarChart3, Target, AlertTriangle, Play, Sparkles,
} from 'lucide-react'
import { mcqs, TOPIC_NAMES, TOPIC_SHORT } from '../data'
import { actions, getState, useStore } from '../lib/store'
import { withPreparing, toast } from '../components/Feedback'
import { shuffle, normTr, fmtDate, uid } from '../lib/utils'
import {
  confusionPairs, correctText, difficultyStats, dueLabel, last7, recallDue, recallMastered, recallScheduled, topicProfiles, weakSubs, wrongCardId, type Item, type RecallRow,
} from '../lib/learning'
import { Badge, Card, PageHeader, Progress, TopicBadge, Empty, DiffBadge } from '../components/ui'

type Tab = 'hatirla' | 'analiz' | 'profil' | 'kart'
const TABS: { id: Tab; label: string; icon: typeof Brain }[] = [
  { id: 'hatirla', label: 'Hatırla', icon: RotateCcw },
  { id: 'analiz', label: 'Hata Analizi', icon: BarChart3 },
  { id: 'profil', label: 'Öğrenme Profili', icon: Target },
  { id: 'kart', label: 'Yanlış Kartlarım', icon: Layers },
]

export default function Learning() {
  const s = useStore()
  const [tab, setTab] = useState<Tab>('hatirla')
  const due = recallDue(s)
  const sched = recallScheduled(s)
  const mastered = recallMastered(s)
  const profiles = topicProfiles(s)
  const weakCount = profiles.filter(p => p.pending > 0).length

  return (
    <div className="fade-in">
      <PageHeader
        title="Öğrenme Merkezi"
        sub="Yanlışlarından öğren: hatırlama zamanlaması (1 → 3 → 7 → 14 gün), hata analizi, konu profili ve yanlış kartları."
        right={<Link to="/pratik" className="btn-ghost text-sm"><Play size={15} /> Test çöz</Link>}
      />

      <div className="mb-4 grid grid-cols-3 gap-2 sm:max-w-xl">
        <div className="card p-3 text-center"><div className="text-2xl font-bold text-rose-600 dark:text-rose-400">{due.length}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">Şimdi hatırlanacak</div></div>
        <div className="card p-3 text-center"><div className="text-2xl font-bold text-amber-600 dark:text-amber-400">{sched.length}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">Randevulu yanlış</div></div>
        <div className="card p-3 text-center"><div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{mastered.length}</div><div className="text-[11px] text-slate-500 dark:text-slate-400">Öğrenildi</div></div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`chip !px-3.5 !py-1.5 ${tab === t.id ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
            <t.icon size={14} /> {t.label}{t.id === 'hatirla' && due.length > 0 ? ` (${due.length})` : ''}
          </button>
        ))}
      </div>

      {tab === 'hatirla' && <RecallTab />}
      {tab === 'analiz' && <AnalysisTab />}
      {tab === 'profil' && <ProfileTab weakCount={weakCount} />}
      {tab === 'kart' && <WrongCardsTab />}
    </div>
  )
}

/* ================= HATIRLA ================= */
function RecallTab() {
  const s = useStore()
  const due = recallDue(s)
  const sched = recallScheduled(s)
  const mastered = recallMastered(s)
  const [includeFuture, setIncludeFuture] = useState(false)
  const [running, setRunning] = useState(false)
  const [queue, setQueue] = useState<RecallRow[]>([])
  const [idx, setIdx] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [chosenTf, setChosenTf] = useState<boolean | null>(null)
  const [text, setText] = useState('')
  const [result, setResult] = useState<'idle' | 'ok' | 'no'>('idle')
  const [done, setDone] = useState<{ id: string; ok: boolean }[]>([])
  const [session] = useState(uid())

  const rows = includeFuture ? [...due, ...sched] : due

  function start() {
    const q = shuffle(rows)
    setQueue(q); setIdx(0); setSelected(null); setChosenTf(null); setText(''); setResult('idle'); setDone([]); setRunning(true)
  }

  const cur = queue[idx]
  const it = cur?.item

  function finishRecall() { setRunning(false) }

  function answerMcq(i: number) {
    if (!it || it.kind !== 'mcq' || result !== 'idle') return
    setSelected(i)
    const ok = i === it.a
    setResult(ok ? 'ok' : 'no')
    actions.recordAnswer(it.id, ok, session, i, it.o[i])
    setDone(d => [...d, { id: it.id, ok }])
    if (ok && getState().qstats[it.id]?.mastered) toast('Üst üste 3 doğru: bu soruyu öğrendin! 🎉', 'success')
  }
  function answerTf(v: boolean) {
    if (!it || it.kind !== 'tf' || result !== 'idle') return
    setChosenTf(v)
    const ok = v === it.a
    setResult(ok ? 'ok' : 'no')
    actions.recordAnswer(it.id, ok, session, v ? 0 : 1, v ? 'Doğru' : 'Yanlış')
    setDone(d => [...d, { id: it.id, ok }])
    if (ok && getState().qstats[it.id]?.mastered) toast('Üst üste 3 doğru: bu soruyu öğrendin! 🎉', 'success')
  }
  function answerBlank() {
    if (!it || it.kind !== 'blank' || result !== 'idle' || !text.trim()) return
    const n = normTr(text)
    const ok = normTr(it.a) === n || (n.length >= 3 && normTr(it.a).includes(n))
    setResult(ok ? 'ok' : 'no')
    actions.recordAnswer(it.id, ok, session, null, text)
    setDone(d => [...d, { id: it.id, ok }])
    if (ok && getState().qstats[it.id]?.mastered) toast('Üst üste 3 doğru: bu soruyu öğrendin! 🎉', 'success')
  }
  function next() {
    if (idx + 1 < queue.length) { setIdx(idx + 1); setSelected(null); setChosenTf(null); setText(''); setResult('idle') }
    else finishRecall()
  }

  if (running && cur && it) {
    const ok = result === 'ok'
    return (
      <div className="mx-auto max-w-2xl">
        <div className="mb-3 flex items-center justify-between text-sm">
          <button onClick={finishRecall} className="btn-ghost !py-2 text-xs">Çıkış</button>
          <span className="muted">Hatırlama <b>{idx + 1}</b> / {queue.length}</span>
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{done.filter(d => d.ok).length} doğru</span>
        </div>
        <Progress value={(idx / queue.length) * 100} className="mb-4" />
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <TopicBadge topic={it.topic} />
            <Badge>{it.sub}</Badge>
            <Badge tone="red">{cur.st.wrong} kez yanlış</Badge>
            {it.kind !== 'mcq' ? <Badge tone="amber">{it.kind === 'tf' ? 'Doğru–Yanlış' : 'Boşluk doldurma'}</Badge> : <Badge>{it.p}</Badge>}
          </div>
          <h2 className="mb-4 text-[17px] font-semibold leading-snug text-slate-900 dark:text-white">{it.q}</h2>

          {it.kind === 'mcq' && (
            <div className="space-y-2.5">
              {it.o.map((o, i) => {
                let cls = 'border-slate-200 bg-white hover:border-[#12345f] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-500'
                if (result !== 'idle') {
                  if (i === it.a) cls = 'border-emerald-500 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-500/10'
                  else if (i === selected) cls = 'border-rose-500 bg-rose-50 dark:border-rose-500 dark:bg-rose-500/10'
                  else cls = 'border-slate-200 opacity-60 dark:border-slate-800'
                }
                return (
                  <button key={i} disabled={result !== 'idle'} onClick={() => answerMcq(i)} className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[15px] leading-snug transition ${cls}`}>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{'ABCDE'[i]}</span>
                    <span>{o}</span>
                  </button>
                )
              })}
            </div>
          )}
          {it.kind === 'tf' && (
            <div className="grid grid-cols-2 gap-2">
              <button disabled={result !== 'idle'} onClick={() => answerTf(true)} className={`btn !py-3 font-semibold ${result !== 'idle' ? (it.a ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : 'btn-ghost opacity-50') : 'btn-ghost'}`}>Doğru</button>
              <button disabled={result !== 'idle'} onClick={() => answerTf(false)} className={`btn !py-3 font-semibold ${result !== 'idle' ? (!it.a ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : 'btn-ghost opacity-50') : 'btn-ghost'}`}>Yanlış</button>
            </div>
          )}
          {it.kind === 'blank' && (
            result === 'idle' ? (
              <div className="flex flex-wrap gap-2">
                <input autoFocus value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') answerBlank() }} className="input flex-1" placeholder="Boşluğu doldur…" />
                <button onClick={answerBlank} disabled={!text.trim()} className="btn-primary text-sm">Kontrol et</button>
              </div>
            ) : (
              <div className="text-sm">Senin cevabın: <b>{text}</b> • Doğru cevap: <b className="text-emerald-700 dark:text-emerald-300">{it.a}</b></div>
            )
          )}

          {result !== 'idle' && (
            <div className={`fade-in mt-4 rounded-xl border p-4 ${ok ? 'pulse-ok border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-500/10' : 'shake border-rose-200 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-500/10'}`}>
              <div className={`flex items-center gap-2 font-semibold ${ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                {ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                {ok ? 'Hatırladın! Aralık uzatıldı.' : `Unutmuşsun. Doğru cevap: ${correctText(it)}`}
              </div>
              <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-200">{it.e}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Badge>Kaynak: {it.p}</Badge>
                <span>{ok ? 'Sonraki hatırlama: ' + dueLabel(ok ? Math.max(Date.now() + 86400000, 0) : 0) : 'Bu soru tekrar kuyruğa eklendi (hemen).'}</span>
              </div>
              <button onClick={next} className="btn-primary mt-3 w-full sm:w-auto">{idx + 1 < queue.length ? 'Sonraki hatırlama' : 'Özeti gör'} <ArrowRight size={16} /></button>
            </div>
          )}
        </Card>
      </div>
    )
  }

  if (!running && done.length > 0) {
    const okN = done.filter(d => d.ok).length
    return (
      <Card className="mx-auto max-w-2xl p-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"><Brain size={28} /></div>
        <h2 className="h2">Hatırlama oturumu bitti</h2>
        <p className="muted mt-1 text-sm">{done.length} sorudan {okN} tanesini hatırladın.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button onClick={() => { setRunning(false); setDone([]) }} className="btn-primary text-sm"><RotateCcw size={15} /> Yeni oturum</button>
        </div>
      </Card>
    )
  }

  return (
    <div>
      {due.length === 0 && sched.length === 0 && mastered.length === 0 ? (
        <Empty icon={<Brain size={30} />} title="Henüz yanlışın yok" text="Test çözdükçe yanlışların buraya düşer; doğru hatırladıkça 1 → 3 → 7 → 14 gün aralıklarla tekrar gelir, üst üste 3 doğruda öğrenildi sayılır." action={<Link to="/pratik?auto=10" className="btn-primary mt-2 text-sm">10 soruluk test çöz</Link>} />
      ) : (
        <>
          <Card className="mb-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="h2 flex items-center gap-2"><RotateCcw size={18} /> Şimdi hatırlanacak yanlışlar ({due.length})</div>
                <p className="muted mt-1 text-sm">Yanlış yaptığın soruları tekrar çöz. Doğru cevapladıkça sonraki tekrar aralığı uzar: 1 → 3 → 7 → 14 gün. Üst üste 3 farklı oturumda doğru → öğrenildi.</p>
              </div>
              <div className="flex flex-col items-stretch gap-2">
                <button disabled={rows.length === 0} onClick={() => { void withPreparing('Hatırlama hazırlanıyor…', () => start()) }} className="btn-primary text-sm"><Play size={16} /> Hatırlamaya başla ({rows.length})</button>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={includeFuture} onChange={e => setIncludeFuture(e.target.checked)} className="h-4 w-4 accent-[#12345f]" /> Randevulu yanlışları da kat ({sched.length})
                </label>
              </div>
            </div>
          </Card>

          {rows.length > 0 && (
            <div className="mb-4 space-y-2">
              {rows.slice(0, 30).map(row => (
                <div key={row.id} className="card flex items-start gap-3 p-3.5">
                  <TopicBadge topic={row.item.topic} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{row.item.q}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{row.st.wrong} kez yanlış • son: {fmtDate(row.st.last)} • {(row.st.due ?? 0) <= Date.now() ? 'şimdi' : dueLabel(row.st.due)} • seri {Math.min(row.st.streak, 3)}/3</div>
                  </div>
                </div>
              ))}
              {rows.length > 30 && <div className="text-center text-xs text-slate-400">+ {rows.length - 30} soru daha</div>}
            </div>
          )}

          {sched.length > 0 && (
            <Card className="p-5">
              <div className="h2 mb-2 flex items-center gap-2"><RefreshCw size={18} /> Randevulu yanlışlar ({sched.length})</div>
              <p className="muted mb-3 text-xs">Zamanı gelince "Şimdi hatırlanacak" listesine otomatik taşınır.</p>
              <div className="space-y-1.5">
                {sched.slice(0, 12).map(r => (
                  <div key={r.id} className="flex items-center gap-2 text-xs">
                    <TopicBadge topic={r.item.topic} /><span className="min-w-0 flex-1 truncate text-slate-600 dark:text-slate-300">{r.item.q}</span>
                    <span className="shrink-0 text-slate-400">{dueLabel(r.st.due)}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {mastered.length > 0 && (
            <Card className="mt-4 p-5">
              <div className="h2 mb-2 flex items-center gap-2 text-emerald-700 dark:text-emerald-300"><Sparkles size={18} /> Öğrenilen yanlışlar ({mastered.length})</div>
              <div className="space-y-1.5">
                {mastered.slice(0, 15).map(r => (
                  <div key={r.id} className="flex items-center gap-2 text-xs"><TopicBadge topic={r.item.topic} /><span className="min-w-0 flex-1 truncate text-slate-600 dark:text-slate-300">{r.item.q}</span><Badge tone="green">3/3</Badge></div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  )
}

/* ================= HATA ANALİZİ ================= */
function AnalysisTab() {
  const s = useStore()
  const pairs = confusionPairs(s)
  const subs = weakSubs(s)
  const diffs = difficultyStats(s)
  const week = last7(s)
  const stats = Object.values(s.qstats)
  const wrongTotal = stats.reduce((a, q) => a + q.wrong, 0)
  const correctTotal = stats.reduce((a, q) => a + q.correct, 0)
  const acc = correctTotal + wrongTotal ? Math.round((correctTotal / (correctTotal + wrongTotal)) * 100) : 0
  const pending = stats.filter(q => q.wrong > 0 && !q.mastered).length
  const learned = stats.filter(q => q.wrong > 0 && q.mastered).length
  const weekMax = Math.max(1, ...week.map(w => w.solved))

  if (wrongTotal === 0) return <Empty icon={<BarChart3 size={30} />} title="Analiz için henüz veri yok" text="Birkaç test çözdükten sonra en çok karıştırdığın seçenekler, zayıf alt konular ve zorluk kırılımı burada çıkar." action={<Link to="/pratik" className="btn-primary mt-2 text-sm">Test çözmeye başla</Link>} />

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4"><div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Doğruluk</div><div className="text-2xl font-bold">%{acc}</div><div className="text-xs text-slate-500 dark:text-slate-400">{correctTotal} doğru • {wrongTotal} yanlış</div></div>
        <div className="card p-4"><div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Öğrenilmemiş yanlış</div><div className="text-2xl font-bold text-rose-600 dark:text-rose-400">{pending}</div><div className="text-xs text-slate-500 dark:text-slate-400">bunları hatırla</div></div>
        <div className="card p-4"><div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Öğrenilen yanlış</div><div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{learned}</div><div className="text-xs text-slate-500 dark:text-slate-400">3/3 doğru</div></div>
        <div className="card p-4"><div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Zorluk eğilimi</div><div className="text-sm font-semibold">{[...diffs].filter(d => d.total > 0).map(d => `${d.label}: %${d.acc}`).join(' • ') || '—'}</div><div className="text-xs text-slate-500 dark:text-slate-400">deneyime göre</div></div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="h2 mb-1 flex items-center gap-2"><AlertTriangle size={18} /> En çok karıştırdığın seçenekler</div>
          <p className="muted mb-3 text-xs">Bir soruda yanlış seçeneği seçtiğinde, doğrusu ile birlikte burada birikir.</p>
          {pairs.length === 0 ? <p className="text-sm text-slate-500">Yanlış seçim verisi yok (çoktan seçmeli sorularda yanlış yaptıkça oluşur).</p> : (
            <div className="space-y-2">
              {pairs.map((p, i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 shrink-0 text-rose-500"><XCircle size={15} /></span>
                    <span className="font-medium text-rose-700 line-through decoration-rose-300 dark:text-rose-300">{p.wrong}</span>
                  </div>
                  <div className="mt-1 flex items-start gap-2">
                    <span className="mt-0.5 shrink-0 text-emerald-600"><CheckCircle2 size={15} /></span>
                    <span className="font-semibold text-emerald-800 dark:text-emerald-300">{p.right}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5"><TopicBadge topic={p.topic} /><span className="text-[11px] text-slate-400">{p.n} kez</span></div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="h2 mb-3 flex items-center gap-2"><Target size={18} /> Zayıf alt konular</div>
            {subs.length === 0 ? <p className="text-sm text-slate-500">Yanlış yapılan alt konu yok.</p> : (
              <div className="space-y-3">
                {subs.map(x => (
                  <div key={x.topic + x.sub}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm"><span className="truncate font-medium text-slate-800 dark:text-slate-100">{TOPIC_SHORT[x.topic]} • {x.sub}</span><span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{x.wrong} yanlış • %{x.acc}</span></div>
                    <Progress value={x.acc} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="h2 mb-3">Zorluk seviyesine göre başarı</div>
            <div className="space-y-3">
              {diffs.map(d => (
                <div key={d.diff}>
                  <div className="mb-1 flex items-center justify-between text-sm"><span className="flex items-center gap-2 font-medium">{d.label} <DiffBadge diff={d.diff} /></span><span className="text-xs text-slate-500 dark:text-slate-400">{d.total ? `${d.correct}/${d.total} • %${d.acc}` : 'veri yok'}</span></div>
                  <Progress value={d.acc} />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="h2 mb-3">Son 7 gün — çözülen soru</div>
            <div className="flex h-20 items-end gap-2">
              {week.map((w, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex w-full flex-1 items-end"><div className={`w-full rounded-t-md ${w.solved ? 'bg-[#12345f] dark:bg-blue-500' : 'bg-slate-200 dark:bg-slate-800'}`} style={{ height: `${Math.max(4, (w.solved / weekMax) * 100)}%` }} title={`${w.solved} soru • %${w.acc}`} /></div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{w.label}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

/* ================= ÖĞRENME PROFİLİ ================= */
const LEVEL_TONE: Record<number, 'slate' | 'red' | 'amber' | 'blue' | 'green'> = { 0: 'slate', 1: 'red', 2: 'amber', 3: 'blue', 4: 'green' }

function ProfileTab({ weakCount }: { weakCount: number }) {
  const s = useStore()
  const profiles = topicProfiles(s)
  return (
    <div className="space-y-3">
      <div className="text-sm text-slate-500 dark:text-slate-400">
        Öğrenme seviyeleri denemelerine ve doğruluğuna göre hesaplanır: <b>Başlanmadı → Isınma/Zayıf → Gelişiyor → İyi → Usta</b>. {weakCount > 0 ? <span className="font-medium text-rose-600 dark:text-rose-400">{weakCount} konuda hatırlanmayı bekleyen yanlışın var.</span> : 'Şu an bekleyen yanlışın yok.'}
      </div>
      {profiles.map(p => (
        <Card key={p.topic} className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-1.5">
                <TopicBadge topic={p.topic} />
                <Badge tone={LEVEL_TONE[p.level]}>{p.label}</Badge>
                {p.pending > 0 && <Badge tone="red">{p.pending} yanlış bekliyor</Badge>}
              </div>
              <div className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">{TOPIC_NAMES[p.topic]}</div>
              <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{p.attempts ? `${p.attempts} deneme • %${p.acc} doğruluk • ${p.mastered} soru ustalaştı` : 'Henüz çözülmedi'}</div>
              <div className="mt-2"><Progress value={p.acc} /></div>
              <div className="mt-2 text-sm text-slate-700 dark:text-slate-200"><span className="font-semibold text-[#12345f] dark:text-blue-300">Öneri:</span> {p.rec}</div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {p.pending > 0 && <Link to="/tekrar" className="btn-primary !py-2 text-xs"><RotateCcw size={14} /> Yanlışları hatırla</Link>}
              <Link to={`/pratik?topic=${p.topic}&auto=5`} className="btn-ghost !py-2 text-xs"><Play size={14} /> 5 soru</Link>
              <Link to={`/notlar/${p.topic}`} className="btn-ghost !py-2 text-xs"><BookOpen size={14} /> Not</Link>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}

/* ================= YANLIŞ KARTLARIM ================= */
function WrongCardsTab() {
  const s = useStore()
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const rows = useMemo(() => {
    const stats = s.qstats
    return mcqs
      .filter(q => stats[q.id] && stats[q.id].wrong > 0)
      .map(q => ({ q, st: stats[q.id] }))
      .sort((a, b) => Number(a.st.mastered) - Number(b.st.mastered) || (a.st.due ?? 0) - (b.st.due ?? 0) || b.st.wrong - a.st.wrong)
  }, [s.qstats])

  if (rows.length === 0) return <Empty icon={<Layers size={30} />} title="Yanlış kartı yok" text="Yanlış yaptığın çoktan seçmeli sorular burada kartlaşır: önde soru, arkada doğru cevap ve açıklama. Bilmediklerin daha sık gelir." action={<Link to="/pratik?auto=10" className="btn-primary mt-2 text-sm">10 soruluk test çöz</Link>} />

  const cur = rows[Math.min(idx, rows.length - 1)]
  const cardId = wrongCardId(cur.q.id)
  const cst = s.cards[cardId]
  const learned = (cst?.box ?? 0) >= 3

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Kart {idx + 1} / {rows.length}</span>
        <span>Yanlış yaptığın sorular • aralıklı tekrar</span>
      </div>
      <div className="flip" style={{ minHeight: 320 }}>
        <div className={`flip-inner relative ${flipped ? 'flipped' : ''}`} style={{ minHeight: 320 }}>
          <button onClick={() => setFlipped(true)} className={`flip-face card absolute inset-0 flex w-full flex-col items-start justify-center gap-3 p-6 text-left ${flipped ? 'pointer-events-none' : ''}`}>
            <div className="flex flex-wrap items-center gap-1.5"><TopicBadge topic={cur.q.topic} /><Badge>{cur.q.sub}</Badge><Badge tone="red">{cur.st.wrong} kez yanlış</Badge>{learned && <Badge tone="green">Öğrenildi</Badge>}</div>
            <div className="text-[17px] font-semibold leading-snug text-slate-900 dark:text-white">{cur.q.q}</div>
            <div className="text-xs text-slate-400">Cevabı görmek için dokun • kendi cevabını düşün</div>
          </button>
          <div className={`flip-face flip-back card absolute inset-0 flex w-full flex-col items-start justify-center gap-2 overflow-y-auto p-6 ${flipped ? '' : 'pointer-events-none'}`}>
            <Badge tone="green">Doğru cevap: {'ABCDE'[cur.q.a]}) {cur.q.o[cur.q.a]}</Badge>
            <div className="text-sm leading-relaxed text-slate-700 dark:text-slate-200"><b>Açıklama:</b> {cur.q.e}</div>
            <div className="text-xs text-slate-400">Kaynak: {cur.q.p}</div>
            {cur.st.lastWrongText && <div className="text-xs text-rose-600 dark:text-rose-400">Senin seçtiğin: {cur.st.lastWrongText}</div>}
          </div>
        </div>
      </div>

      {!flipped ? (
        <button onClick={() => setFlipped(true)} className="btn-primary mt-4 w-full">Cevabı Göster</button>
      ) : (
        <div className="fade-in mt-4">
          <div className="mb-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400">Bu soruyu ne kadar hatırladın?</div>
          <div className="grid grid-cols-2 gap-2">
            {([['Bilmiyorum', 0, 'bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-500/15 dark:text-rose-300'], ['Zorlandım', 1, 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-500/15 dark:text-amber-300'], ['Biliyorum', 2, 'bg-sky-100 text-sky-700 hover:bg-sky-200 dark:bg-sky-500/15 dark:text-sky-300'], ['Çok iyi biliyorum', 3, 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300']] as const).map(([l, r, cls]) => (
              <button key={r} onClick={() => { actions.reviewCard(cardId, r); setFlipped(false); setIdx(i => (i + 1 < rows.length ? i + 1 : 0)) }} className={`rounded-xl px-3 py-3 text-sm font-semibold transition ${cls}`}>{l}</button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-3 text-center text-xs text-slate-400">Kart değerlendirmen aralıklı tekrara kaydedilir (kutu {cst?.box ?? 0}/4). Yanlış cevap geçmişi olan sorular "Hatırla" sekmesinde de takip edilir.</div>
    </div>
  )
}
