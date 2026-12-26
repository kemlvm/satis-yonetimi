import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Timer, Flag, ChevronLeft, ChevronRight, CheckCircle2, XCircle, MinusCircle, ListChecks, BookOpen, Play } from 'lucide-react'
import { mcqs, TOPIC_NAMES, TOPIC_SHORT } from '../data'
import type { MCQ } from '../data'
import { actions, getState, useStore } from '../lib/store'
import { burstConfetti } from '../lib/confetti'
import { confirmDialog, toast, withPreparing } from '../components/Feedback'
import { fmtDuration, shuffle, shuffleOptions, uid } from '../lib/utils'
import { Badge, Card, PageHeader, Progress, TopicBadge } from '../components/ui'

type RunQ = MCQ & { answerIdx: number }
type Phase = 'setup' | 'result'
const LETTERS = ['A', 'B', 'C', 'D', 'E']
const DURATIONS: Record<number, number> = { 10: 15, 20: 25, 25: 30, 40: 50, 50: 60, 100: 120 }

export default function Exam() {
  const s = useStore()
  const [phase, setPhase] = useState<Phase>('setup')
  const [count, setCount] = useState(20)
  const [timed, setTimed] = useState(true)
  const [topicsSel, setTopicsSel] = useState<string[]>([])
  const [diff, setDiff] = useState<0 | 1 | 2 | 3>(0)
  const [running, setRunning] = useState(false)
  const [pool, setPool] = useState<RunQ[]>([])
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [flags, setFlags] = useState<Set<number>>(new Set())
  const [idx, setIdx] = useState(0)
  const [remaining, setRemaining] = useState(0)
  const [startedAt, setStartedAt] = useState(0)
  const [endedAt, setEndedAt] = useState(0)
  const [notice, setNotice] = useState('')
  const sessionRef = useRef(uid())
  const answersRef = useRef<(number | null)[]>([])

  const filtered = useMemo(() => mcqs.filter(q => {
    if (topicsSel.length && !topicsSel.includes(q.topic)) return false
    if (diff && q.diff !== diff) return false
    return true
  }), [topicsSel, diff])

  const wantCount = Math.min(count, filtered.length)

  function start() {
    if (filtered.length === 0) return
    const picked = shuffle(filtered).slice(0, Math.min(count, filtered.length))
    const qs: RunQ[] = picked.map(q => {
      const { options, answer } = shuffleOptions(q.o, q.a, s.shuffleOpts)
      return { ...q, o: options, answerIdx: answer }
    })
    sessionRef.current = uid()
    answersRef.current = Array(qs.length).fill(null)
    setPool(qs); setAnswers(Array(qs.length).fill(null)); setFlags(new Set()); setIdx(0)
    setRemaining(timed ? DURATIONS[Math.min(100, Object.keys(DURATIONS).map(Number).reduce((a, b) => Math.abs(b - count) < Math.abs(a - count) ? b : a))] * 60 : 0)
    setStartedAt(Date.now()); setNotice(''); setRunning(true)
  }

  // Sayaç
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => {
      setRemaining(r => {
        if (r <= 1) { clearInterval(t); finish(true); return 0 }
        return r - 1
      })
    }, 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  function finish(auto = false) {
    if (!running && !auto) return
    setRunning(false)
    const end = Date.now()
    setEndedAt(end)
    let correct = 0, wrong = 0, blank = 0
    const topics: Record<string, { total: number; correct: number }> = {}
    pool.forEach((q, i) => {
      const ch = answersRef.current[i]
      const t = topics[q.topic] ?? { total: 0, correct: 0 }
      t.total++
      if (ch === null || ch === undefined) blank++
      else if (ch === q.answerIdx) { correct++; t.correct++; actions.recordAnswer(q.id, true, sessionRef.current) }
      else { wrong++; actions.recordAnswer(q.id, false, sessionRef.current, ch, q.o[ch]) }
      topics[q.topic] = t
    })
    const score = pool.length ? Math.round((correct / pool.length) * 100) : 0
    const duration = Math.round((end - startedAt) / 1000)
    const rec = { id: uid(), date: end, type: 'exam' as const, total: pool.length, correct, wrong, blank, score, duration, topics: Object.keys(topics) }
    actions.recordExam(rec)
    actions.setLastExam({ ...rec, topics, details: pool.map((q, i) => ({ qid: q.id, chosen: answersRef.current[i] ?? null, correct: answersRef.current[i] === q.answerIdx })), qids: pool.map(q => q.id) })
    setPhase('result')
  }

  function choose(i: number) {
    if (!running) return
    const next = answersRef.current.map((v, k) => k === idx ? i : v)
    answersRef.current = next
    setAnswers(next)
  }

  async function askFinish(lastQuestion = false) {
    const blank = answersRef.current.filter(a => a === null).length
    const ok = await confirmDialog({
      title: lastQuestion ? 'Son soru. Sınav bitirilsin mi?' : 'Sınav bitirilsin mi?',
      message: blank > 0 ? `${blank} soru boş kaldı. Bitirdiğinde cevapların değerlendirilir ve açıklamalı çözümler gösterilir.` : 'Tüm soruları cevapladın. Sınavı bitirip sonucu görelim mi?',
      confirmText: 'Sınavı bitir', cancelText: 'Devam et', danger: blank > 0,
    })
    if (ok) finish()
  }

  // Sonuç ekranı: konfeti + kısa değerlendirme bildirimi
  const celebrated = useRef(false)
  useEffect(() => {
    if (phase !== 'result' || celebrated.current) return
    const le = getState().lastExam
    if (le && le.type === 'exam' && le.total > 0) {
      celebrated.current = true
      if (le.score >= 80) { burstConfetti(); toast(`Harika! ${le.score} puan 🎉`, 'success') }
      else if (le.score >= 50) toast(`${le.score} puan — eksik konulara dönmek için iyi bir noktadasın.`, 'info')
      else toast(`${le.score} puan — yanlışlarını Öğrenme Merkezi'nde hatırla.`, 'info')
    }
  }, [phase])

  // Klavye
  useEffect(() => {
    if (!running) return
    function onKey(e: KeyboardEvent) {
      const k = e.key.toUpperCase()
      const n = Number(e.key)
      if (n >= 1 && n <= 5) choose(n - 1)
      else if (LETTERS.includes(k) && k.length === 1) choose(LETTERS.indexOf(k))
      else if (e.key === 'ArrowRight') setIdx(i => Math.min(pool.length - 1, i + 1))
      else if (e.key === 'ArrowLeft') setIdx(i => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, idx, pool])

  // ---------- KURULUM ----------
  if (!running && phase === 'setup') {
    return (
      <div className="fade-in">
        <PageHeader title="Deneme Sınavı" sub="Gerçek sınav provası: süreli veya süresiz, konu ve zorluk seçilebilir. Sınav sırasında cevap gösterilmez." />
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">1. Soru sayısı</div>
            <div className="mb-5 flex flex-wrap gap-2">
              {[10, 20, 25, 40, 50, 100].map(n => (
                <button key={n} onClick={() => setCount(n)} className={`chip !px-4 !py-1.5 ${count === n ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{n} soru</button>
              ))}
            </div>

            <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">2. Süre</div>
            <div className="mb-5 flex flex-wrap gap-2">
              <button onClick={() => setTimed(true)} className={`chip !px-4 !py-1.5 ${timed ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>Süreli ({Math.round(((DURATIONS[Math.min(100, Object.keys(DURATIONS).map(Number).reduce((a, b) => Math.abs(b - count) < Math.abs(a - count) ? b : a))] || 15)))} dk)</button>
              <button onClick={() => setTimed(false)} className={`chip !px-4 !py-1.5 ${!timed ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>Süresiz</button>
            </div>

            <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">3. Konular</div>
            <div className="mb-5 flex flex-wrap gap-2">
              <button onClick={() => setTopicsSel([])} className={`chip !px-3 !py-1.5 ${topicsSel.length === 0 ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>Bütün konular</button>
              {Object.keys(TOPIC_NAMES).filter(t => t !== 'ek').map(t => {
                const on = topicsSel.includes(t)
                return (
                  <button key={t} onClick={() => setTopicsSel(v => on ? v.filter(x => x !== t) : [...v, t])}
                    className={`chip !px-3 !py-1.5 ${on ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{TOPIC_SHORT[t]} — {TOPIC_NAMES[t].split('— ')[1]}</button>
                )
              })}
            </div>

            <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">4. Zorluk</div>
            <div className="flex flex-wrap gap-2">
              {([[0, 'Tümü'], [1, 'Kolay'], [2, 'Orta'], [3, 'Zor']] as const).map(([d, l]) => (
                <button key={d} onClick={() => setDiff(d)} className={`chip !px-3 !py-1.5 ${diff === d ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{l}</button>
              ))}
            </div>
          </Card>

          <div>
            <Card>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"><Timer size={17} /> Sınav özeti</div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-[#12345f] dark:text-blue-300">{wantCount}</span>
                <span className="muted text-sm">/ {count} soru • havuz {filtered.length}</span>
              </div>
              {filtered.length === 0 && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">Bu filtrelerle soru yok. Konu/zorluk seçimini değiştir.</p>}
              {filtered.length > 0 && filtered.length < count && <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">Yetersiz soru: havuzda {filtered.length} soru var. Sınav tekrarsız {filtered.length} soruyla oluşturulacak.</p>}
              <ul className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <li>• Sorular rastgele seçilir, seçenekler karıştırılır.</li>
                <li>• Sorular arasında ileri/geri gidebilir, işaretleyebilirsin.</li>
                <li>• Sınav sırasında doğru cevap gösterilmez.</li>
                <li>• Bitince tüm soruların açıklamalı çözümü ve konu raporu açılır.</li>
              </ul>
              <button disabled={filtered.length === 0} onClick={() => { void withPreparing('Sınav hazırlanıyor…', () => start()) }} className="btn-primary mt-4 w-full"><Play size={16} /> Sınavı Başlat</button>
              {notice && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{notice}</p>}
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // ---------- SINAV AKIŞI ----------
  if (running) {
    const q = pool[idx]
    const answered = answers.filter(a => a !== null).length
    const mins = Math.floor(remaining / 60); const secs = remaining % 60
    return (
      <div className="fade-in">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">Soru {idx + 1} / {pool.length}</div>
          <div className="flex items-center gap-2">
            {timed && (
              <span className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums ${remaining < 120 ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>
                <Timer size={15} /> {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </span>
            )}
            <button onClick={() => { void askFinish() }} className="btn-primary !py-2 text-xs">Sınavı Bitir</button>
          </div>
        </div>
        <Progress value={(answered / pool.length) * 100} className="mb-4" />

        <div className="grid gap-4 lg:grid-cols-[1fr_240px]">
          <div>
            <div className="card p-5 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                <TopicBadge topic={q.topic} />
                <Badge>{q.sub}</Badge>
                <button
                  onClick={() => setFlags(f => { const n = new Set(f); n.has(idx) ? n.delete(idx) : n.add(idx); return n })}
                  className={`ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium ${flags.has(idx) ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`}
                ><Flag size={14} /> {flags.has(idx) ? 'İşaretlendi' : 'Sonra bak'}</button>
              </div>
              <h2 className="mb-4 text-[17px] font-semibold leading-snug text-slate-900 dark:text-white">{q.q}</h2>
              <div className="space-y-2.5">
                {q.o.map((opt, i) => {
                  const on = answers[idx] === i
                  return (
                    <button key={i} onClick={() => choose(i)}
                      className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[15px] leading-snug transition ${on ? 'border-[#12345f] bg-[#12345f]/5 ring-1 ring-[#12345f] dark:border-blue-500 dark:bg-blue-500/10 dark:ring-blue-500' : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-500'}`}>
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${on ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{LETTERS[i]}</span>
                      <span>{opt}</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <button disabled={idx === 0} onClick={() => setIdx(i => i - 1)} className="btn-ghost text-sm"><ChevronLeft size={16} /> Önceki</button>
              {idx + 1 < pool.length
                ? <button onClick={() => setIdx(i => i + 1)} className="btn-primary text-sm">Sonraki <ChevronRight size={16} /></button>
                : <button onClick={() => { void askFinish(true) }} className="btn-primary text-sm">Sınavı Bitir</button>}
            </div>
          </div>

          {/* Soru navigasyonu */}
          <div className="card h-fit p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Soru haritası</div>
            <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-6">
              {pool.map((_, i) => {
                const isAns = answers[i] !== null
                const isCur = i === idx
                const isFlag = flags.has(i)
                return (
                  <button key={i} onClick={() => setIdx(i)}
                    className={`relative flex h-8 items-center justify-center rounded-lg text-xs font-semibold transition ${isCur ? 'ring-2 ring-[#12345f] dark:ring-blue-400' : ''} ${isAns ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                    {i + 1}
                    {isFlag && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-400" />}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <div><span className="mr-1 inline-block h-2.5 w-2.5 rounded bg-[#12345f] align-middle dark:bg-blue-600" /> Cevaplanan: {answered}</div>
              <div><span className="mr-1 inline-block h-2.5 w-2.5 rounded bg-amber-400 align-middle" /> İşaretli: {flags.size}</div>
              <div><span className="mr-1 inline-block h-2.5 w-2.5 rounded bg-slate-200 align-middle dark:bg-slate-700" /> Boş: {pool.length - answered}</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ---------- SONUÇ ----------
  const le = s.lastExam
  if (!le || le.type !== 'exam') return <div className="card p-6">Sonuç bulunamadı. <Link to="/sinav" className="underline">Yeni sınav</Link></div>
  const qm = new Map(mcqs.map(q => [q.id, q]))
  const weakTopics = Object.entries(le.topics).filter(([, v]) => v.total >= 2 && v.correct / v.total < 0.6).map(([t]) => t)
  const optCache = new Map(pool.map(q => [q.id, q]))
  return (
    <div className="fade-in space-y-4">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Deneme Sınavı Sonucu</div>
            <h1 className="h1 mt-1">{le.score} / 100</h1>
            <p className="muted text-sm">{le.total} soru • Süre {fmtDuration(le.duration)}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl bg-emerald-50 px-4 py-3 text-center dark:bg-emerald-500/10"><div className="text-2xl font-bold text-emerald-600 dark:text-emerald-300">{le.correct}</div><div className="text-xs text-emerald-700 dark:text-emerald-400">Doğru</div></div>
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-center dark:bg-rose-500/10"><div className="text-2xl font-bold text-rose-600 dark:text-rose-300">{le.wrong}</div><div className="text-xs text-rose-700 dark:text-rose-400">Yanlış</div></div>
            <div className="rounded-xl bg-slate-100 px-4 py-3 text-center dark:bg-slate-800"><div className="text-2xl font-bold">{le.blank}</div><div className="text-xs text-slate-500 dark:text-slate-400">Boş</div></div>
            <div className="rounded-xl bg-[#12345f]/10 px-4 py-3 text-center dark:bg-blue-500/10"><div className="text-2xl font-bold text-[#12345f] dark:text-blue-300">%{le.total ? Math.round((le.correct / le.total) * 100) : 0}</div><div className="text-xs text-[#12345f] dark:text-blue-300">Başarı</div></div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={() => { setPhase('setup'); setPool([]); setAnswers([]); setFlags(new Set()); setIdx(0) }} className="btn-primary text-sm"><ListChecks size={16} /> Yeni sınav</button>
          <Link to="/yanlislar" className="btn-ghost text-sm">Yanlışlarım</Link>
          <Link to="/" className="btn-ghost text-sm">Ana sayfa</Link>
        </div>
      </Card>

      {/* Konu bazlı başarı */}
      <Card>
        <div className="h2 mb-3">Konulara göre başarı</div>
        <div className="space-y-3">
          {Object.entries(le.topics).map(([t, v]) => {
            const pct = Math.round((v.correct / v.total) * 100)
            return (
              <div key={t}>
                <div className="mb-1 flex items-center justify-between text-sm"><span className="font-medium">{TOPIC_NAMES[t]}</span><span className="text-slate-500 dark:text-slate-400">{v.correct}/{v.total} • %{pct}</span></div>
                <Progress value={pct} />
              </div>
            )
          })}
        </div>
        {weakTopics.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-500/10">
            <div className="font-semibold text-amber-800 dark:text-amber-300">Tekrar çalışılması gereken konular</div>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {weakTopics.map(t => <Link key={t} to={`/notlar/${t}`} className="btn-ghost !py-1.5 text-xs"><BookOpen size={14} /> {TOPIC_SHORT[t]} — {TOPIC_NAMES[t].split('— ')[1]}</Link>)}
            </div>
          </div>
        )}
      </Card>

      {/* Tüm soruların çözümleri */}
      <div>
        <div className="h2 mb-2">Tüm soruların açıklamalı çözümleri</div>
        <div className="space-y-3">
          {le.details.map((d, i) => {
            const q = optCache.get(d.qid) ?? qm.get(d.qid)
            if (!q) return null
            const ansIdx = optCache.has(d.qid) ? (optCache.get(d.qid) as RunQ).answerIdx : q.a
            const chosen = d.chosen
            const letters = LETTERS
            return (
              <Card key={d.qid} className="p-4">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">#{i + 1}</span>
                  <TopicBadge topic={q.topic} /><Badge>{q.sub}</Badge>
                  {chosen === null ? <Badge>Boş</Badge> : d.correct ? <Badge tone="green">Doğru</Badge> : <Badge tone="red">Yanlış</Badge>}
                </div>
                <div className="text-sm font-medium leading-snug text-slate-800 dark:text-slate-100">{q.q}</div>
                <div className="mt-2 space-y-1 text-xs">
                  {q.o.map((o, k) => (
                    <div key={k} className={`rounded-md px-2 py-1 ${k === ansIdx ? 'bg-emerald-50 font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : k === chosen ? 'bg-rose-50 text-rose-800 line-through dark:bg-rose-500/10 dark:text-rose-200' : 'text-slate-500 dark:text-slate-400'}`}>
                      {letters[k]}) {o}
                    </div>
                  ))}
                </div>
                <div className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300"><b>Açıklama:</b> {q.e} <span className="text-slate-400">({q.p})</span></div>
                <Link to={`/notlar/${q.topic}`} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#12345f] hover:underline dark:text-blue-300"><BookOpen size={13} /> İlgili ders notu</Link>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
