import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock, RefreshCw, Users, Activity, MousePointerClick, Eye, Clock, Globe, LogOut, Radio, ShieldCheck } from 'lucide-react'
import { ADMIN_KEY, fetchStats, routeLabel, type StatsData } from '../lib/analytics'

const PERIODS = [
  { id: '24h', label: 'Son 24 saat', ms: 24 * 3600 * 1000 },
  { id: '7d', label: 'Son 7 gün', ms: 7 * 24 * 3600 * 1000 },
  { id: 'all', label: 'Tüm zamanlar', ms: 0 },
] as const

const time = (ts: number) => new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
const dateTime = (ts: number) => new Date(ts).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const shortVid = (v: string) => v.replace(/^v-?/, '').slice(0, 6)
const ago = (ts: number, now: number) => {
  const s = Math.max(0, Math.round((now - ts) / 1000))
  if (s < 60) return `${s} sn önce`
  if (s < 3600) return `${Math.round(s / 60)} dk önce`
  if (s < 86400) return `${Math.round(s / 3600)} sa önce`
  return `${Math.round(s / 86400)} gün önce`
}

export default function Admin() {
  const [unlocked, setUnlocked] = useState(() => { try { return sessionStorage.getItem('sya-admin') === '1' } catch { return false } })
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [shake, setShake] = useState(false)

  function submit(e?: React.FormEvent) {
    e?.preventDefault()
    if (pin === ADMIN_KEY) {
      try { sessionStorage.setItem('sya-admin', '1') } catch { /* yok */ }
      setUnlocked(true); setErr('')
    } else {
      setErr('Hatalı şifre. Tekrar deneyin.')
      setShake(true); setTimeout(() => setShake(false), 450)
      setPin('')
    }
  }

  if (!unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b1220] px-4">
        <form onSubmit={submit} className={`w-full max-w-sm rounded-3xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl ${shake ? 'shake' : ''}`}>
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600/20 text-blue-300"><Lock size={26} /></div>
          <h1 className="text-xl font-bold text-white">Yönetim Paneli</h1>
          <p className="mt-1 text-sm text-slate-400">Devam etmek için 6 haneli şifreyi girin</p>
          <input
            autoFocus type="password" inputMode="numeric" pattern="[0-9]*" maxLength={6} value={pin}
            onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="mt-5 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-white outline-none focus:border-blue-500"
            placeholder="••••••" aria-label="Admin şifresi"
          />
          {err && <div className="mt-2 text-xs font-medium text-rose-400">{err}</div>}
          <button type="submit" disabled={pin.length !== 6} className="mt-4 w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-40">Giriş Yap</button>
          <Link to="/" className="mt-3 block text-xs text-slate-400 hover:text-slate-200">← Siteye dön</Link>
        </form>
        <style>{`@keyframes shk{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}} .shake{animation:shk .4s ease}`}</style>
      </div>
    )
  }
  return <AdminPanel onLogout={() => { try { sessionStorage.removeItem('sya-admin') } catch { /* yok */ } setUnlocked(false) }} />
}

function AdminPanel({ onLogout }: { onLogout: () => void }) {
  const [period, setPeriod] = useState<'24h' | '7d' | 'all'>('24h')
  const [data, setData] = useState<StatsData | null>(null)
  const [remote, setRemote] = useState(true)
  const [loading, setLoading] = useState(false)
  const [updatedAt, setUpdatedAt] = useState(0)

  const since = useMemo(() => {
    const p = PERIODS.find(x => x.id === period)!
    return p.ms ? Date.now() - p.ms : 0
  }, [period])

  const load = useCallback(async () => {
    setLoading(true)
    const r = await fetchStats(since)
    setData(r.data); setRemote(r.remote); setUpdatedAt(Date.now()); setLoading(false)
  }, [since])

  useEffect(() => {
    load()
    const t = setInterval(load, 10000)
    return () => clearInterval(t)
  }, [load])

  const t = data?.totals
  const maxPage = Math.max(1, ...(data?.pages.map(p => p.views) ?? [1]))
  const maxClick = Math.max(1, ...(data?.clicks.map(c => c.n) ?? [1]))
  const activeSince = (data?.now ?? Date.now()) - 5 * 60 * 1000

  return (
    <div className="min-h-screen bg-[#f4f6fa] pb-12 dark:bg-[#0b1220]">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#12345f] text-white dark:bg-blue-600"><ShieldCheck size={19} /></div>
            <div>
              <div className="text-[15px] font-bold text-slate-900 dark:text-white">Yönetim Paneli — Site Analizi</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Satış Yönetimi Akademi • canlı ziyaretçi ve tıklama takibi</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} className="btn-ghost !py-2 text-xs"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Yenile</button>
            <button onClick={onLogout} className="btn-ghost !py-2 text-xs"><LogOut size={14} /> Çıkış</button>
            <Link to="/" className="btn-primary !py-2 text-xs">Siteye git</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {PERIODS.map(p => (
              <button key={p.id} onClick={() => setPeriod(p.id)} className={`chip !px-3.5 !py-1.5 ${period === p.id ? 'bg-[#12345f] text-white dark:bg-blue-600' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'}`}>{p.label}</button>
            ))}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Son güncelleme: {updatedAt ? time(updatedAt) : '—'} • her 10 sn otomatik yenilenir</div>
        </div>

        {!remote && (
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
            <b>Canlı analitik sunucusuna ulaşılamadı.</b> Şu an yalnızca <b>bu tarayıcının</b> yerel kayıtları gösteriliyor (ör. statik önizleme/çevrimdışı). Cloudflare Workers üzerinde yayındayken tüm ziyaretçilerin verisi burada görünür.
          </div>
        )}

        {/* KPI */}
        <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <Kpi icon={<Users size={18} />} label="Ziyaretçi" value={t?.visitors ?? 0} tone="navy" />
          <Kpi icon={<Radio size={18} />} label="Şu an aktif" value={t?.active ?? 0} tone="green" sub="son 5 dk" />
          <Kpi icon={<Eye size={18} />} label="Sayfa görüntüleme" value={t?.pageviews ?? 0} tone="slate" />
          <Kpi icon={<MousePointerClick size={18} />} label="Tıklama" value={t?.clicks ?? 0} tone="amber" />
          <Kpi icon={<Activity size={18} />} label="Toplam olay" value={t?.events ?? 0} tone="slate" />
          <Kpi icon={<Clock size={18} />} label="Oturum" value={t?.sessions ?? 0} tone="slate" />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Sayfalar */}
          <Panel title="En çok görüntülenen sayfalar" icon={<Eye size={17} />}>
            {(data?.pages.length ?? 0) === 0 ? <EmptyRow /> : (
              <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-400"><th className="pb-2">Sayfa</th><th className="pb-2 text-right">Görüntüleme</th><th className="pb-2 text-right">Ziyaretçi</th></tr></thead>
                <tbody>
                  {data!.pages.map(p => (
                    <tr key={p.path} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="py-2 pr-2">
                        <div className="truncate font-medium text-slate-800 dark:text-slate-100" title={p.path}>{p.path === '/' ? 'Ana Sayfa (/)' : p.path}</div>
                        <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-[#12345f] dark:bg-blue-500" style={{ width: `${(p.views / maxPage) * 100}%` }} /></div>
                      </td>
                      <td className="py-2 text-right font-semibold tabular-nums">{p.views}</td>
                      <td className="py-2 text-right tabular-nums text-slate-500 dark:text-slate-400">{p.visitors}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </Panel>

          {/* Tıklamalar */}
          <Panel title="En çok tıklananlar" icon={<MousePointerClick size={17} />}>
            {(data?.clicks.length ?? 0) === 0 ? <EmptyRow /> : (
              <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-400"><th className="pb-2">Tıklanan öğe</th><th className="pb-2">Sayfa</th><th className="pb-2 text-right">Tıklama</th></tr></thead>
                <tbody>
                  {data!.clicks.map((c, i) => (
                    <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="py-2 pr-2">
                        <div className="max-w-[230px] truncate font-medium text-slate-800 dark:text-slate-100" title={c.label}>{c.label}</div>
                        <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-amber-500" style={{ width: `${(c.n / maxClick) * 100}%` }} /></div>
                      </td>
                      <td className="max-w-[130px] truncate py-2 pr-2 text-xs text-slate-500 dark:text-slate-400">{c.path}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">{c.n}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </Panel>

          {/* Tarayıcılar */}
          <Panel title="Tarayıcılar ve cihazlar" icon={<Globe size={17} />}>
            {(data?.browsers.length ?? 0) === 0 ? <EmptyRow /> : (
              <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-400"><th className="pb-2">Tarayıcı</th><th className="pb-2">İşletim sistemi</th><th className="pb-2">Cihaz</th><th className="pb-2 text-right">Ziyaretçi</th><th className="pb-2 text-right">Son</th></tr></thead>
                <tbody>
                  {data!.browsers.map((b, i) => (
                    <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="py-2 font-medium text-slate-800 dark:text-slate-100">{b.browser || '—'}</td>
                      <td className="py-2 text-slate-600 dark:text-slate-300">{b.os || '—'}</td>
                      <td className="py-2 text-slate-600 dark:text-slate-300">{b.device || '—'}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">{b.visitors}</td>
                      <td className="py-2 text-right text-xs text-slate-500 dark:text-slate-400">{ago(b.last, data!.now)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </Panel>

          {/* Canlı akış */}
          <Panel title="Canlı akış (son olaylar)" icon={<Radio size={17} />}>
            {(data?.recent.length ?? 0) === 0 ? <EmptyRow /> : (
              <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
                {data!.recent.map((e, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-lg border border-slate-100 px-2.5 py-1.5 text-xs dark:border-slate-800">
                    <span className="w-16 shrink-0 tabular-nums text-slate-400">{time(e.ts)}</span>
                    <span className={`chip shrink-0 ${e.type === 'pageview' ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'}`}>{e.type === 'pageview' ? 'sayfa' : 'tık'}</span>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-400">{shortVid(e.vid)}</span>
                    <span className="min-w-0 flex-1 truncate text-slate-700 dark:text-slate-200" title={`${e.path} ${e.label}`}>
                      <b>{e.type === 'pageview' ? routeLabel(e.path) : e.label}</b> <span className="text-slate-400">· {e.path}</span>
                    </span>
                    <span className="hidden shrink-0 text-slate-400 sm:block">{e.browser}/{e.os}</span>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        {/* Ziyaretçiler */}
        <div className="mt-4">
          <Panel title={`Ziyaretçiler (${data?.visitors.length ?? 0})`} icon={<Users size={17} />}>
            {(data?.visitors.length ?? 0) === 0 ? <EmptyRow /> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="pb-2">Ziyaretçi</th><th className="pb-2">Tarayıcı / Cihaz</th><th className="pb-2">İlk görülme</th><th className="pb-2">Son görülme</th><th className="pb-2 text-right">Sayfa</th><th className="pb-2 text-right">Tık</th><th className="pb-2">Son sayfa</th>
                  </tr></thead>
                  <tbody>
                    {data!.visitors.map(v => {
                      const live = v.last >= activeSince
                      return (
                        <tr key={v.vid} className="border-t border-slate-100 dark:border-slate-800">
                          <td className="py-2 pr-2">
                            <div className="flex items-center gap-1.5">
                              <span className={`h-2 w-2 rounded-full ${live ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                              <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-100">{shortVid(v.vid)}</span>
                              {live && <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">CANLI</span>}
                            </div>
                          </td>
                          <td className="py-2 pr-2 text-xs text-slate-600 dark:text-slate-300">{v.browser} · {v.os} · {v.device}</td>
                          <td className="py-2 pr-2 text-xs text-slate-500 dark:text-slate-400">{dateTime(v.first)}</td>
                          <td className="py-2 pr-2 text-xs text-slate-500 dark:text-slate-400">{ago(v.last, data!.now)}</td>
                          <td className="py-2 text-right tabular-nums">{v.pageviews}</td>
                          <td className="py-2 text-right tabular-nums">{v.clicks}</td>
                          <td className="max-w-[170px] truncate py-2 text-xs text-slate-600 dark:text-slate-300" title={v.lastPath}>{v.lastPath || '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
          Not: Ziyaretçiler rastgele bir kimlikle (çerez + localStorage) sayılır; kişisel veri toplanmaz. Son 6.000 olay saklanır. Bu sayfa /admin adresinden PIN ile açılır (istemci tarafı kapı + API anahtarı); amaç pratik bir kullanım içgörüsüdür, kurumsal güvenlik değildir.
        </p>
      </main>
    </div>
  )
}

function Kpi({ icon, label, value, tone, sub }: { icon: React.ReactNode; label: string; value: number; tone: 'navy' | 'green' | 'amber' | 'slate'; sub?: string }) {
  const bg: Record<string, string> = {
    navy: 'bg-[#12345f]/10 text-[#12345f] dark:bg-blue-500/15 dark:text-blue-300',
    green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  }
  return (
    <div className="card flex items-center gap-3 p-3.5">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${bg[tone]}`}>{icon}</div>
      <div className="min-w-0">
        <div className="truncate text-[10.5px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
        <div className="text-xl font-bold leading-tight text-slate-900 dark:text-white">{value.toLocaleString('tr-TR')}{sub && <span className="ml-1 text-[10px] font-normal text-slate-400">{sub}</span>}</div>
      </div>
    </div>
  )
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="card min-w-0 p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">{icon}{title}</div>
      {children}
    </div>
  )
}
function EmptyRow() { return <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">Bu dönemde veri yok.</div> }
