import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { routeLabel, saveLastLocation, track } from '../lib/analytics'
import {
  LayoutDashboard, BookOpen, ListChecks, Timer, XCircle, Layers, PenLine, Shapes, Zap, BarChart3, Moon, Sun, MoreHorizontal, X, GraduationCap, Brain,
} from 'lucide-react'
import { actions, useStore } from '../lib/store'

const NAV = [
  { to: '/', label: 'Ana Sayfa', icon: LayoutDashboard, end: true },
  { to: '/notlar', label: 'Ders Notları', icon: BookOpen },
  { to: '/pratik', label: 'Soru Çöz', icon: ListChecks },
  { to: '/sinav', label: 'Deneme Sınavı', icon: Timer },
  { to: '/yanlislar', label: 'Yanlışlarım', icon: XCircle },
  { to: '/tekrar', label: 'Öğrenme Merkezi', icon: Brain },
  { to: '/kartlar', label: 'Kavram Kartları', icon: Layers },
  { to: '/klasik', label: 'Klasik Sorular', icon: PenLine },
  { to: '/modlar', label: 'Diğer Modlar', icon: Shapes },
  { to: '/hizli', label: 'Hızlı Tekrar', icon: Zap },
  { to: '/istatistik', label: 'İlerleme', icon: BarChart3 },
]

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#12345f] text-white shadow-sm dark:bg-blue-600">
        <GraduationCap size={20} />
      </div>
      <div className="leading-tight">
        <div className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">Satış Yönetimi</div>
        <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">Akademi</div>
      </div>
    </div>
  )
}

function ThemeButton() {
  const s = useStore()
  return (
    <button
      onClick={() => actions.setTheme(s.theme === 'dark' ? 'light' : 'dark')}
      className="btn-ghost !h-9 !w-9 !p-0"
      aria-label="Tema değiştir"
      title="Tema değiştir"
    >
      {s.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}

const MORE = NAV.slice(4)

export default function Layout() {
  const [sheet, setSheet] = useState(false)
  const loc = useLocation()
  const moreActive = MORE.some(n => loc.pathname.startsWith(n.to))

  // Analitik: sayfa görüntüleme + son konum (kaldığın yerden devam)
  useEffect(() => {
    saveLastLocation(loc.pathname)
    track('pageview', loc.pathname, routeLabel(loc.pathname))
  }, [loc.pathname])

  // Analitik: tıklama takibi (buton ve bağlantılar)
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const t = e.target
      if (!(t instanceof Element)) return
      const el = t.closest('button, a, [role="button"], label, input[type="checkbox"]') as HTMLElement | null
      if (!el) return
      const label = (el.getAttribute('aria-label') || el.getAttribute('title') || (el as HTMLElement).innerText || el.getAttribute('placeholder') || el.textContent || '')
        .replace(/\s+/g, ' ').trim().slice(0, 60)
      if (label) track('click', loc.pathname, label)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [loc.pathname])

  return (
    <div className="min-h-full">
      {/* Masaüstü sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200 bg-white px-3 py-4 dark:border-slate-800 dark:bg-slate-950 lg:flex">
        <Brand />
        <nav className="mt-6 flex flex-1 flex-col gap-1">
          {NAV.map(n => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#12345f] text-white shadow-sm dark:bg-blue-600'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                }`
              }
            >
              <n.icon size={17} />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <div className="font-semibold text-slate-700 dark:text-slate-200">Satış ve Satış Yönetimi</div>
          İslamoğlu &amp; Altunışık • Bölüm 2–9, 11
        </div>
      </aside>

      {/* Üst bar (mobil) */}
      <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85 lg:hidden">
        <Brand />
        <ThemeButton />
      </header>

      {/* İçerik */}
      <main className="px-4 pb-28 pt-4 sm:px-6 lg:pb-10 lg:pl-[15rem] lg:pr-10 lg:pt-8">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>

      {/* Mobil alt navigasyon */}
      <nav className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.slice(0, 4).map(n => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-1 pb-1.5 pt-2 text-[10.5px] font-medium transition ${isActive ? 'text-[#12345f] dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`
              }
            >
              <n.icon size={20} strokeWidth={2.1} />
              {n.label === 'Deneme Sınavı' ? 'Sınav' : n.label === 'Ders Notları' ? 'Notlar' : n.label}
            </NavLink>
          ))}
          <button
            onClick={() => setSheet(true)}
            className={`flex flex-col items-center gap-0.5 px-1 pb-1.5 pt-2 text-[10.5px] font-medium transition ${moreActive ? 'text-[#12345f] dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <MoreHorizontal size={20} strokeWidth={2.1} />
            Daha Fazla
          </button>
        </div>
      </nav>

      {/* Mobil "Daha fazla" sayfası */}
      {sheet && (
        <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px] lg:hidden" onClick={() => setSheet(false)}>
          <div className="fade-in w-full max-w-lg rounded-t-3xl bg-white p-4 pb-8 shadow-2xl dark:bg-slate-900" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <div className="font-semibold text-slate-900 dark:text-white">Tüm Modüller</div>
              <button className="btn-ghost !h-9 !w-9 !p-0" onClick={() => setSheet(false)} aria-label="Kapat"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MORE.map(n => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  onClick={() => setSheet(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-xl border px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? 'border-[#12345f] bg-[#12345f] text-white dark:border-blue-500 dark:bg-blue-600'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`
                  }
                >
                  <n.icon size={18} />
                  {n.label}
                </NavLink>
              ))}
              <button onClick={() => { actions.setTheme(useStoreTheme()) }} className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">
                <Moon size={18} /> Tema Değiştir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function useStoreTheme() { return useStore().theme === 'dark' ? 'light' : 'dark' }
