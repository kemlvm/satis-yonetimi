import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import Admin from './pages/Admin'
import Learning from './pages/Learning'
import Dashboard from './pages/Dashboard'
import Notes from './pages/Notes'
import NoteDetail from './pages/NoteDetail'
import Practice from './pages/Practice'
import Exam from './pages/Exam'
import Wrong from './pages/Wrong'
import Flashcards from './pages/Flashcards'
import Classical from './pages/Classical'
import Modes from './pages/Modes'
import Quick from './pages/Quick'
import Stats from './pages/Stats'

export default function App() {
  const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <Routes>
      <Route path="/admin" element={<Admin />} />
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
  )
}
