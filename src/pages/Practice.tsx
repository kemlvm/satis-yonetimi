import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle, Star, RotateCcw, Play, BookOpen, ListChecks, Shuffle } from 'lucide-react'
import { mcqs, TOPIC_NAMES, TOPIC_SHORT } from '../data'
import type { MCQ } from '../data'
import { actions, useStore } from '../lib/store'
import { shuffle, shuffleOptions, uid } from '../lib/utils'
import { Badge, Card, DiffBadge, PageHeader, Progress, TopicBadge } from '../components/ui'
import { confirmDialog, withPreparing } from '../components/Feedback'

type RunQ = MCQ & { order: number[]; answerIdx: number }
type Phase = 'setup' | 'run' | 'done'
type Status = 'all' | 'unseen' | 'wrong' | 'unmastered' | 'fav'
const LETTERS = ['A', 'B', 'C', 'D', 'E']

function buildQuestions(pool: MCQ[], shuffleOpts: boolean): RunQ[] {
  return pool.map(q => {
    const { options, answer } = shuffleOptions(q.o, q.a, shuffleOpts)
    return { ...q, o: options, answerIdx: answer, order: [] }
  })
}

export default function Practice() {
  const s = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const [phase, setPhase] = useState<Phase>('setup')
  const [topicsSel, setTopicsSel] = useState<string[]>([])
  const [diff, setDiff] = useState<0 | 1 | 2 | 3>(0)
  const [status, setStatus] = useState<Status>('all')
  const [count, setCount] = useState(10)
  const [pool, setPool] = useState<RunQ[]>([])
  const [idx, setIdx] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [results, setResults] = useState<{ id: string; correct: boolean; chosen: number }[]>([])
  const sessionRef = useRef(uid())
  const startedFromQuery = useRef(false)

  const filtered = useMemo(() => {
    return mcqs.filter(q => {
      if (topicsSel.length && !topicsSel.includes(q.topic)) return false
      if (diff && q.diff !== diff) return false
      const st = s.qstats[q.id]
      if (status === 'unseen' && st && st.seen > 0) return false
      if (status === 'wrong' && !(st && st.wrong > 0)) return false
      if (status === 'unmastered' && !(st && st.wrong > 0 && !st.mastered)) return false
      if (status === 'fav' && !s.favQ.includes(q.id)) return false
      return true
    })
  }, [topicsSel, diff, status, s.qstats, s.favQ])

  function start(poolOverride?: MCQ[], n?: number) {
    const src = poolOverride ?? filtered
    const want = n ?? count
    if (src.length === 0) return
    const picked = shuffle(src).slice(0, Math.min(want, src.length))
    const qs = buildQuestions(picked, s.shuffleOpts)
    sessionRef.current = uid()
    setPool(qs); setIdx(0); setSelected(null); setResults([]); setPhase('run')
  }

  // URL ile hızlı başlangıç: /pratik?auto=10 veya /pratik?topic=b07&auto=5
  useEffect(() => {
    if (startedFromQuery.current) return
    const auto = Number(params.get('auto') || 0)
    const t = params.get('topic')
    if (auto > 0) {
      startedFromQuery.current = true
      const src = t ? mcqs.filter(q => q.topic === t) : (status === 'all' && !topicsSel.length ? mcqs.filter(q => { const st = s.qstats[q.id]; return true }) : filtered)
      const picked = shuffle(src).slice(0, Math.min(auto, src.length))
      const qs = buildQuestions(picked, s.shuffleOpts)
      setTopicsSel(t ? [t] : [])
      setPool(qs); setIdx(0); setSelected(null); setResults([]); setPhase('run')
      setParams({}, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cur = pool[idx]

  function choose(i: number) {
    if (selected !== null || !cur) return
    setSelected(i)
    const correct = i === cur.answerIdx
    actions.recordAnswer(cur.id, correct, sessionRef.current, i, cur.o[i])
    setResults(r => [...r, { id: cur.id, correct, chosen: i }])
  }

  function next() {
    if (!cur) return
    if (idx + 1 < pool.length) { setIdx(idx + 1); setSelected(null) }
    else {
      setPhase('done')
      const correct = results.filter(r => r.correct).length
      const wrong = results.length - correct
      actions.recordExam({
        id: uid(), date: Date.now(), type: 'test', total: pool.length, correct, wrong, blank: 0,
        score: Math.round((correct / pool.length) * 100), duration: 0,
        topics: Array.from(new Set(pool.map(q => q.topic))),
      })
    }
  }

  // Klavye desteği
  useEffect(() => {
    if (phase !== 'run') return
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const k = e.key.toUpperCase()
      if (selected === null) {
        const n = Number(e.key)
        if (n >= 1 && n <= 5) { choose(n - 1); return }
        const li = LETTERS.indexOf(k)
        if (li >= 0) { choose(li); return }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, selected, idx, pool])

  // ---------- KURULUM ----------
  if (phase === 'setup') {
    const counts = { total: filtered.length }
    return (
      <div className="fade-in">
        <PageHeader title="Soru Çöz" sub="Filtreleri seç, testini oluştur. Her soruda anında açıklamalı çözüm ve kaynak sayfa." />
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">1. Konu seçimi</div>
            <div className="mb-5 flex flex-wrap gap-2">
              <button onClick={() => setTopicsSel([])} className={`chip !px-3 !py-1.5 ${topicsSel.length === 0 ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>Tüm konular</button>
              {Object.keys(TOPIC_NAMES).filter(t => t !== 'ek').map(t => {
                const on = topicsSel.includes(t)
                return (
                  <button key={t} onClick={() => setTopicsSel(v => on ? v.filter(x => x !== t) : [...v, t])}
                    className={`chip !px-3 !py-1.5 ${on ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                    {TOPIC_SHORT[t]} — {TOPIC_NAMES[t].split('— ')[1]}
                  </button>
                )
              })}
              <button onClick={() => setTopicsSel(v => v.includes('ek') ? v.filter(x => x !== 'ek') : [...v, 'ek'])} className={`chip !px-3 !py-1.5 ${topicsSel.includes('ek') ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>Ek — Tahta Konuları</button>
            </div>

            <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">2. Zorluk</div>
            <div className="mb-5 flex flex-wrap gap-2">
              {([[0, 'Tümü'], [1, 'Kolay'], [2, 'Orta'], [3, 'Zor']] as const).map(([d, l]) => (
                <button key={d} onClick={() => setDiff(d)} className={`chip !px-3 !py-1.5 ${diff === d ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{l}</button>
              ))}
            </div>

            <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">3. Soru durumu</div>
            <div className="mb-5 flex flex-wrap gap-2">
              {([['all', 'Tümü'], ['unseen', 'Çözülmemişler'], ['wrong', 'Yanlış cevaplananlar'], ['unmastered', 'Öğrenilmemiş yanlışlar'], ['fav', 'Favori sorular']] as const).map(([k, l]) => (
                <button key={k} onClick={() => setStatus(k)} className={`chip !px-3 !py-1.5 ${status === k ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{l}</button>
              ))}
            </div>

            <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">4. Soru sayısı</div>
            <div className="flex flex-wrap gap-2">
              {[5, 10, 20, 30, 50].map(n => (
                <button key={n} onClick={() => setCount(n)} className={`chip !px-4 !py-1.5 ${count === n ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{n} soru</button>
              ))}
            </div>
          </Card>

          <div>
            <Card>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"><ListChecks size={17} /> Test özeti</div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-[#12345f] dark:text-blue-300">{Math.min(count, counts.total)}</span>
                <span className="muted text-sm">/ {counts.total} uygun soru</span>
              </div>
              {counts.total === 0 && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">Bu filtrelere uygun soru yok. Filtreleri gevşet.</p>}
              {counts.total > 0 && counts.total < count && <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">Havuzda yalnız {counts.total} soru var; test {counts.total} soruyla oluşturulacak (tekrarsız).</p>}
              <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={s.shuffleOpts} onChange={e => actions.setShuffleOpts(e.target.checked)} className="h-4 w-4 accent-[#12345f]" />
                Seçenekleri karıştır
              </label>
              <button disabled={counts.total === 0} onClick={() => { void withPreparing('Sorular hazırlanıyor…', () => start()) }} className="btn-primary mt-4 w-full"><Play size={16} /> Testi Başlat</button>
              <div className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Öğrenme modu: bir seçeneğe bastığında doğru/yanlış anında gösterilir, açıklama ve kaynak sayfa açılır. Klavye: <b>1–5</b> seçim, <b>Enter</b> sonraki soru.
              </div>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // ---------- TEST AKIŞI ----------
  if (phase === 'run' && cur) {
    const correctCount = results.filter(r => r.correct).length
    const correct = selected === cur.answerIdx
    return (
      <div className="fade-in">
        <div className="mb-3 flex items-center justify-between gap-2">
          <button onClick={async () => { if (await confirmDialog({ title: 'Testten çıkılsın mı?', message: 'Cevapladığın sorular kaydedilir; kalan sorular boş sayılır.', confirmText: 'Çık', cancelText: 'Devam et' })) setPhase('done') }} className="btn-ghost !py-2 text-xs"><ArrowLeft size={15} /> Çıkış</button>
          <div className="text-sm font-medium text-slate-600 dark:text-slate-300">Soru <b>{idx + 1}</b> / {pool.length}</div>
          <div className="flex items-center gap-1 text-xs">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">{correctCount} doğru</span>
          </div>
        </div>
        <Progress value={((idx + (selected !== null ? 1 : 0)) / pool.length) * 100} className="mb-4" />

        <div className="card p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <TopicBadge topic={cur.topic} />
            <Badge>{cur.sub}</Badge>
            <DiffBadge diff={cur.diff} />
            {cur.p !== 'Ders/tahta (kitap dışı)' && <Badge>{cur.p}</Badge>}
            <button onClick={() => actions.toggleFavQ(cur.id)} className="ml-auto rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Favori">
              <Star size={17} className={s.favQ.includes(cur.id) ? 'fill-amber-400 text-amber-400' : 'text-slate-400'} />
            </button>
          </div>
          <h2 className="mb-4 text-[17px] font-semibold leading-snug text-slate-900 dark:text-white">{cur.q}</h2>
          <div className="space-y-2.5">
            {cur.o.map((opt, i) => {
              let cls = 'border-slate-200 bg-white hover:border-[#12345f] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-500 dark:hover:bg-slate-800/60'
              if (selected !== null) {
                if (i === cur.answerIdx) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-500/10 dark:text-emerald-100'
                else if (i === selected) cls = 'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-500/10 dark:text-rose-100'
                else cls = 'border-slate-200 bg-white opacity-60 dark:border-slate-800 dark:bg-slate-900'
              }
              return (
                <button key={i} disabled={selected !== null} onClick={() => choose(i)}
                  className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[15px] leading-snug transition ${cls}`}>
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${selected !== null && i === cur.answerIdx ? 'bg-emerald-500 text-white' : selected !== null && i === selected ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{LETTERS[i]}</span>
                  <span>{opt}</span>
                </button>
              )
            })}
          </div>

          {selected !== null && (
            <div className={`fade-in mt-5 rounded-2xl border p-4 ${correct ? 'pulse-ok border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-500/10' : 'shake border-rose-200 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-500/10'}`}>
              <div className={`flex items-center gap-2 font-semibold ${correct ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                {correct ? <CheckCircle2 size={19} /> : <XCircle size={19} />}
                {correct ? 'Doğru cevap!' : `Yanlış. Doğru cevap: ${LETTERS[cur.answerIdx]} — ${cur.o[cur.answerIdx]}`}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200"><b>Açıklama:</b> {cur.e}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Link to={`/notlar/${cur.topic}`} className="btn-ghost !py-1.5 text-xs"><BookOpen size={14} /> Ders notu: {TOPIC_SHORT[cur.topic]}</Link>
                {cur.p !== 'Ders/tahta (kitap dışı)' && <Badge>Kaynak: {cur.p}</Badge>}
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Konu: {TOPIC_NAMES[cur.topic]}</span>
              </div>
              <button onClick={next} className="btn-primary mt-4 w-full sm:w-auto">
                {idx + 1 < pool.length ? 'Sonraki soru' : 'Sonuçları gör'} <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
        <div className="mt-3 text-center text-[11px] text-slate-400 dark:text-slate-500">Klavye: 1–5 veya A–E ile seç • Enter ile ilerle</div>
      </div>
    )
  }

  // ---------- SONUÇ ----------
  const correct = results.filter(r => r.correct).length
  const wrongList = results.filter(r => !r.correct)
  const pct = pool.length ? Math.round((correct / pool.length) * 100) : 0
  return (
    <div className="fade-in mx-auto max-w-2xl">
      <Card className="p-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#12345f]/10 text-[#12345f] dark:bg-blue-500/15 dark:text-blue-300"><ListChecks size={28} /></div>
        <h1 className="h1">Test tamamlandı</h1>
        <p className="muted mt-1 text-sm">{pool.length} soru • Başarı %{pct}</p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-500/10"><div className="text-2xl font-bold text-emerald-600 dark:text-emerald-300">{correct}</div><div className="text-xs text-emerald-700 dark:text-emerald-400">Doğru</div></div>
          <div className="rounded-xl bg-rose-50 p-3 dark:bg-rose-500/10"><div className="text-2xl font-bold text-rose-600 dark:text-rose-300">{results.length - correct}</div><div className="text-xs text-rose-700 dark:text-rose-400">Yanlış</div></div>
          <div className="col-span-2 rounded-xl bg-slate-50 p-3 sm:col-span-1 dark:bg-slate-800/60"><div className="text-2xl font-bold">{pct}</div><div className="text-xs text-slate-500 dark:text-slate-400">Puan (100)</div></div>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {wrongList.length > 0 && <button onClick={() => { nav('/yanlislar') }} className="btn-primary text-sm"><RotateCcw size={16} /> Yanlışları tekrar et ({wrongList.length})</button>}
          <button onClick={() => { setPhase('setup'); setPool([]); setResults([]); setIdx(0); setSelected(null) }} className="btn-ghost text-sm"><ListChecks size={16} /> Yeni test</button>
          <Link to="/" className="btn-ghost text-sm">Ana sayfa</Link>
        </div>
      </Card>

      {wrongList.length > 0 && (
        <div className="mt-4 space-y-3">
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">Yanlış cevapladıkların</div>
          {wrongList.map(r => {
            const q = pool.find(p => p.id === r.id)!
            return (
              <Card key={r.id} className="p-4">
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5"><TopicBadge topic={q.topic} /><Badge>{q.sub}</Badge></div>
                <div className="text-sm font-medium text-slate-800 dark:text-slate-100">{q.q}</div>
                <div className="mt-2 text-xs text-rose-600 dark:text-rose-400">Senin cevabın: {LETTERS[r.chosen]} — {q.o[r.chosen]}</div>
                <div className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">Doğru: {LETTERS[q.answerIdx]} — {q.o[q.answerIdx]}</div>
                <div className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{q.e} <span className="text-slate-400">({q.p})</span></div>
                <Link to={`/notlar/${q.topic}`} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#12345f] hover:underline dark:text-blue-300"><BookOpen size={13} /> Ders notuna git</Link>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
