// Ziyaretçi kimliği, oturum ve olay takibi (çerez + localStorage kalıcı; çerezler silinene kadar aynı kalır)
export type EvType = 'pageview' | 'click'
export type LocalEvent = { ts: number; vid: string; sid: string; type: EvType; path: string; label: string; device: string; browser: string; os: string }

export type StatsData = {
  ok: boolean; now: number
  totals: { visitors: number; events: number; pageviews: number; clicks: number; sessions: number; active: number }
  pages: { path: string; views: number; visitors: number }[]
  clicks: { label: string; path: string; n: number; visitors: number }[]
  browsers: { browser: string; os: string; device: string; visitors: number; events: number; last: number }[]
  visitors: { vid: string; first: number; last: number; events: number; pageviews: number; clicks: number; sid: string; device: string; browser: string; os: string; lastPath: string }[]
  recent: { ts: number; vid: string; type: string; path: string; label: string; device: string; browser: string; os: string }[]
}

const VID_KEY = 'sya-vid'
const LOCAL_EV = 'sya-local-events'
const LAST_LOC = 'sya-last-loc'
export const ADMIN_KEY = '213900'

function readCookie(name: string): string {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
  return m ? decodeURIComponent(m[1]) : ''
}
function setCookie(name: string, value: string, days: number) {
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${days * 86400}; path=/; SameSite=Lax`
}
function randomId(prefix: string) {
  const a = new Uint8Array(8)
  crypto.getRandomValues(a)
  return prefix + Array.from(a).map(x => x.toString(16).padStart(2, '0')).join('')
}

/** Aynı tarayıcıda kalıcı kimlik: localStorage veya 1 yıllık çerez. Çerez/localStorage silinene kadar aynı kalır. */
export function getVisitorId(): string {
  try {
    let vid = localStorage.getItem(VID_KEY) || ''
    if (!vid) {
      const ck = readCookie('sya_vid')
      if (ck) { vid = ck; localStorage.setItem(VID_KEY, vid) }
    }
    if (!vid) { vid = randomId('v'); localStorage.setItem(VID_KEY, vid) }
    setCookie('sya_vid', vid, 365)
    return vid
  } catch { return 'v-anonim' }
}

export function getSessionId(): string {
  try {
    let sid = sessionStorage.getItem('sya-sid')
    if (!sid) { sid = randomId('s'); sessionStorage.setItem('sya-sid', sid) }
    return sid
  } catch { return 's-anonim' }
}

export function detectClient(): { device: string; browser: string; os: string } {
  const ua = navigator.userAgent
  let os = 'Diğer'
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS'
  else if (/Android/i.test(ua)) os = 'Android'
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS'
  else if (/Windows/i.test(ua)) os = 'Windows'
  else if (/Linux/i.test(ua)) os = 'Linux'
  let browser = 'Diğer'
  if (/Edg\//i.test(ua) || /EdgA\//i.test(ua) || /EdgiOS\//i.test(ua)) browser = 'Edge'
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera'
  else if (/SamsungBrowser/i.test(ua)) browser = 'Samsung Internet'
  else if (/CriOS|Chrome\//i.test(ua)) browser = 'Chrome'
  else if (/FxiOS|Firefox\//i.test(ua)) browser = 'Firefox'
  else if (/Safari\//i.test(ua)) browser = 'Safari'
  let device = 'Masaüstü'
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) device = 'Tablet'
  else if (/Mobi|iPhone|Android/i.test(ua)) device = 'Mobil'
  return { device, browser, os }
}

function pushLocal(ev: LocalEvent) {
  try {
    const arr = JSON.parse(localStorage.getItem(LOCAL_EV) || '[]') as LocalEvent[]
    arr.push(ev)
    while (arr.length > 300) arr.shift()
    localStorage.setItem(LOCAL_EV, JSON.stringify(arr))
  } catch { /* yok */ }
}

/** Olayı yerel günlüğe ve (varsa) Cloudflare Worker API'sine gönderir. */
export function track(type: EvType, path: string, label: string) {
  if (path.startsWith('/admin')) return
  const { device, browser, os } = detectClient()
  const ev: LocalEvent = { ts: Date.now(), vid: getVisitorId(), sid: getSessionId(), type, path: path.slice(0, 120), label: label.slice(0, 80), device, browser, os }
  pushLocal(ev)
  try {
    void fetch('/api/track', {
      method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(ev),
    }).catch(() => { /* statik önizleme / çevrimdışı: yerel kayıt yeter */ })
  } catch { /* yok */ }
}

export function saveLastLocation(path: string) {
  if (path.startsWith('/admin')) return
  if (path === '/' || path === '') return // ana sayfa, kaldığın yeri ezmesin
  try { localStorage.setItem(LAST_LOC, JSON.stringify({ path, at: Date.now() })) } catch { /* yok */ }
}
export function getLastLocation(): { path: string; at: number } | null {
  try {
    const raw = localStorage.getItem(LAST_LOC)
    if (!raw) return null
    const o = JSON.parse(raw)
    if (typeof o?.path === 'string') return o
  } catch { /* yok */ }
  return null
}

/** Son olaylardan yerel (bu tarayıcıya ait) istatistik üretir — API yoksa /admin yedeği. */
export function buildLocalStats(since: number): StatsData {
  let evs: LocalEvent[] = []
  try { evs = (JSON.parse(localStorage.getItem(LOCAL_EV) || '[]') as LocalEvent[]).filter(e => e.ts >= since) } catch { /* yok */ }
  const now = Date.now()
  const activeSince = now - 5 * 60 * 1000
  const vids = new Set(evs.map(e => e.vid)); const sids = new Set(evs.map(e => e.sid))
  const pageviews = evs.filter(e => e.type === 'pageview'); const clicks = evs.filter(e => e.type === 'click')
  const group = <T>(arr: LocalEvent[], key: (e: LocalEvent) => string, init: () => T, add: (t: T, e: LocalEvent) => void) => {
    const m = new Map<string, T>()
    for (const e of arr) { const k = key(e); if (!m.has(k)) m.set(k, init()); add(m.get(k)!, e) }
    return m
  }
  const pages = Array.from(group(pageviews, e => e.path, () => ({ path: '', views: 0, vids: new Set<string>() }), (t, e) => { t.path = e.path; t.views++; t.vids.add(e.vid) }).values())
    .map(p => ({ path: p.path, views: p.views, visitors: p.vids.size })).sort((a, b) => b.views - a.views)
  const clickRows = Array.from(group(clicks, e => e.label + '||' + e.path, () => ({ label: '', path: '', n: 0, vids: new Set<string>() }), (t, e) => { t.label = e.label; t.path = e.path; t.n++; t.vids.add(e.vid) }).values())
    .map(c => ({ label: c.label || '(etiket yok)', path: c.path, n: c.n, visitors: c.vids.size })).sort((a, b) => b.n - a.n)
  const brRows = Array.from(group(evs, e => `${e.browser}||${e.os}||${e.device}`, () => ({ browser: '', os: '', device: '', vids: new Set<string>(), events: 0, last: 0 }), (t, e) => { t.browser = e.browser; t.os = e.os; t.device = e.device; t.vids.add(e.vid); t.events++; t.last = Math.max(t.last, e.ts) }).values())
    .map(b => ({ browser: b.browser, os: b.os, device: b.device, visitors: b.vids.size, events: b.events, last: b.last })).sort((a, b) => b.visitors - a.visitors)
  const visMap = new Map<string, StatsData['visitors'][number]>()
  for (const e of evs) {
    const v = visMap.get(e.vid) ?? { vid: e.vid, first: e.ts, last: e.ts, events: 0, pageviews: 0, clicks: 0, sid: e.sid, device: e.device, browser: e.browser, os: e.os, lastPath: '' }
    v.first = Math.min(v.first, e.ts); v.last = Math.max(v.last, e.ts); v.events++
    if (e.type === 'pageview') { v.pageviews++; v.lastPath = e.path; v.sid = e.sid }
    else v.clicks++
    visMap.set(e.vid, v)
  }
  return {
    ok: true, now,
    totals: { visitors: vids.size, events: evs.length, pageviews: pageviews.length, clicks: clicks.length, sessions: sids.size, active: new Set(evs.filter(e => e.ts >= activeSince).map(e => e.vid)).size },
    pages, clicks: clickRows, browsers: brRows,
    visitors: Array.from(visMap.values()).sort((a, b) => b.last - a.last),
    recent: [...evs].reverse().slice(0, 60),
  }
}

export async function fetchStats(since: number): Promise<{ remote: boolean; data: StatsData }> {
  try {
    const r = await fetch(`/api/stats?key=${ADMIN_KEY}&since=${since}`, { cache: 'no-store' })
    if (r.ok) {
      const ct = r.headers.get('content-type') || ''
      if (ct.includes('application/json')) {
        const d = await r.json() as StatsData
        if (d && d.ok) return { remote: true, data: d }
      }
    }
  } catch { /* yok */ }
  return { remote: false, data: buildLocalStats(since) }
}

export function routeLabel(path: string): string {
  if (path === '/') return 'Ana Sayfa'
  if (path.startsWith('/notlar/')) return 'Ders Notu: ' + path.split('/')[2].toUpperCase()
  if (path.startsWith('/notlar')) return 'Ders Notları'
  if (path.startsWith('/pratik')) return 'Soru Çöz'
  if (path.startsWith('/sinav')) return 'Deneme Sınavı'
  if (path.startsWith('/yanlislar')) return 'Yanlışlarım'
  if (path.startsWith('/kartlar')) return 'Kavram Kartları'
  if (path.startsWith('/klasik')) return 'Klasik Sorular'
  if (path.startsWith('/modlar')) return 'Diğer Modlar'
  if (path.startsWith('/hizli')) return 'Hızlı Tekrar'
  if (path.startsWith('/istatistik')) return 'İlerleme'
  return path
}
