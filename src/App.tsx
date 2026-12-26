import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { flushSync } from 'react-dom'
import Layout from './components/Layout'
import { FeedbackHost, Onboarding } from './components/Feedback'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Notes = lazy(() => import('./pages/Notes'))
const NoteDetail = lazy(() => import('./pages/NoteDetail'))
const Practice = lazy(() => import('./pages/Practice'))
const Exam = lazy(() => import('./pages/Exam'))
const Wrong = lazy(() => import('./pages/Wrong'))
const Flashcards = lazy(() => import('./pages/Flashcards'))
const Classical = lazy(() => import('./pages/Classical'))
const Modes = lazy(() => import('./pages/Modes'))
const Quick = lazy(() => import('./pages/Quick'))
const Stats = lazy(() => import('./pages/Stats'))
const Learning = lazy(() => import('./pages/Learning'))
const Admin = lazy(() => import('./pages/Admin'))

/** İç bağlantı tıklamalarını View Transitions API ile sarar (destekleyen tarayıcılarda). */
function RouteBridge() {
  const nav = useNavigate()
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const t = e.target
      if (!(t instanceof Element)) return
      const a = t.closest('a[href]') as HTMLAnchorElement | null
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return
      const href = a.getAttribute('href') || ''
      if (!href.startsWith('/') || href.startsWith('//') || href.startsWith('/api')) return
      const start = (document as Document & { startViewTransition?: (cb: () => void) => unknown }).startViewTransition
      if (!start) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      e.preventDefault()
      document.documentElement.classList.add('vt-active')
      try { start.call(document, () => { flushSync(() => nav(href)) }) } catch { nav(href) }
      window.setTimeout(() => document.documentElement.classList.remove('vt-active'), 450)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [nav])
  return null
}

export default function App() {
  const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <>
      <RouteBridge />
      <Routes>
        <Route path="/admin" element={<Suspense fallback={<div className="min-h-screen bg-[#f4f6fa] dark:bg-[#0b1220]" />}><Admin /></Suspense>} />
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/notlar" element={<Notes />} />
          <Route path="/notlar/:id" element={<NoteDetail />} />
          <Route path="/pratik" element={<Practice />} />
          <Route path="/sinav" element={<Exam />} />
          <Route path="/yanlislar" element={<Wrong />} />
          <Route path="/tekrar" element={<Learning />} />
          <Route path="/kartlar" element={<Flashcards />} />
          <Route path="/klasik" element={<Classical />} />
          <Route path="/modlar" element={<Modes />} />
          <Route path="/hizli" element={<Quick />} />
          <Route path="/istatistik" element={<Stats />} />
          <Route path="*" element={<Dashboard />} />
        </Route>
      </Routes>
      <FeedbackHost />
      <Onboarding />
    </>
  )
}
