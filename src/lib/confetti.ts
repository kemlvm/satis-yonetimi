// Hafif konfeti (canvas, tek seferlik ~1 sn). Hareketi azaltma açıksa çalışmaz.
export function burstConfetti(origin?: { x: number; y: number }) {
  if (typeof window === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:95'
  document.body.appendChild(canvas)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const w = window.innerWidth, h = window.innerHeight
  canvas.width = w * dpr; canvas.height = h * dpr
  const ctx = canvas.getContext('2d')
  if (!ctx) { canvas.remove(); return }
  const g = ctx
  g.scale(dpr, dpr)
  const colors = ['#12345f', '#3b82f6', '#38bdf8', '#f59e0b', '#10b981', '#f43f5e']
  const ox = origin?.x ?? w / 2, oy = origin?.y ?? h * 0.28
  const n = 90
  const parts = Array.from({ length: n }, () => {
    const a = (-Math.PI / 2) + (Math.random() - 0.5) * Math.PI * 1.1
    const v = 7 + Math.random() * 9
    return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.5 + Math.random() * 3.5, c: colors[Math.floor(Math.random() * colors.length)], rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.35, life: 1 }
  })
  const t0 = performance.now()
  function frame(t: number) {
    const el = t - t0
    g.clearRect(0, 0, w, h)
    let alive = false
    for (const p of parts) {
      p.vy += 0.32; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.rot += p.vr
      p.life = Math.max(0, 1 - el / 1150)
      if (p.life > 0 && p.y < h + 20) alive = true
      g.globalAlpha = p.life
      g.fillStyle = p.c
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot)
      g.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2)
      g.restore()
    }
    if (alive && el < 1500) requestAnimationFrame(frame)
    else canvas.remove()
  }
  requestAnimationFrame(frame)
}
