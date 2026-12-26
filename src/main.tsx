import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { actions, getState } from './lib/store'

// Tema başlangıç
document.documentElement.classList.toggle('dark', getState().theme === 'dark')

// ---- Service worker: kontrollü güncelleme (ASLA kendiliğinden reload yok) ----
// Yeni sürüm bulunursa yalnızca "Yeni sürüm hazır — Yenile" çubuğu gösterilir.
// Kullanıcı "Yenile"ye basınca bekleyen SW etkinleştirilir ve sayfa TAM BİR KEZ yeniden yüklenir.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(reg => {
      const notify = () => { if (reg.waiting) window.dispatchEvent(new Event('sya:update-ready')) }
      let applying = false

      notify()
      reg.addEventListener('updatefound', () => {
        const sw = reg.installing
        if (!sw) return
        sw.addEventListener('statechange', () => {
          // İlk kurulumda controller yoktur → bildirim gösterme; yalnızca gerçek güncellemede göster
          if (sw.state === 'installed' && navigator.serviceWorker.controller) notify()
        })
      })

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (applying) window.location.reload()
      })

      window.addEventListener('sya:apply-update', () => {
        const w = reg.waiting
        if (!w) return
        applying = true
        w.postMessage({ type: 'SKIP_WAITING' })
      })

      // Periyodik kontrol (10 dk): yalnızca güncellemeyi arar, sayfayı yenilemez
      window.setInterval(() => { reg.update().catch(() => { /* çevrimdışı */ }) }, 10 * 60 * 1000)
    }).catch(() => { /* SW desteklenmiyor */ })
  })
}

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
