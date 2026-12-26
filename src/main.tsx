import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { registerSW } from 'virtual:pwa-register'
import { actions, getState } from './lib/store'

// Tema başlangıç
document.documentElement.classList.toggle('dark', getState().theme === 'dark')

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() { window.dispatchEvent(new Event('sya:update-ready')) },
})
window.addEventListener('sya:apply-update', () => { void updateSW(true) })

// Çalışma süresi sayacı: sayfa görünürken her 10 saniyede bir ekle
let lastTick = Date.now()
setInterval(() => {
  const now = Date.now()
  const delta = Math.min(15, Math.round((now - lastTick) / 1000))
  lastTick = now
  if (document.visibilityState === 'visible' && delta > 0) actions.addTime(delta)
}, 10000)
document.addEventListener('visibilitychange', () => { lastTick = Date.now() })

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)
