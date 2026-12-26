// Admin panel + kalıcı ziyaretçi kimliği + devam et akışı (wrangler dev: http://127.0.0.1:8787)
import { chromium } from 'playwright-core'

const BASE = process.env.QA_BASE || 'http://127.0.0.1:8787'
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })
const results = []
const ok = (n, c, i = '') => { results.push({ n, pass: !!c, i }); console.log(c ? 'PASS' : 'FAIL', n, i) }
const errors = []

// --- Tarayıcı 1: Chrome masaüstü ---
const c1 = await b.newContext({ viewport: { width: 1280, height: 900 } })
await c1.addInitScript(() => { try { localStorage.setItem('sya-onboarded', '1') } catch { /* yok */ } })
const p1 = await c1.newPage()
p1.on('pageerror', e => errors.push('p1: ' + String(e).slice(0, 120)))
await p1.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await p1.waitForTimeout(400)
const vid1 = await p1.evaluate(() => localStorage.getItem('sya-vid'))
const ck1 = await p1.evaluate(() => document.cookie.includes('sya_vid='))
ok('Ziyaretçi kimliği oluştu (localStorage + çerez)', !!vid1 && ck1, vid1 ?? '')

// Nota git, tıklama yap, ana sayfaya dön → "Kaldığın yerden devam et"
await p1.goto(BASE + '/notlar/b07', { waitUntil: 'domcontentloaded' })
await p1.getByRole('button', { name: /Tamamlandı işaretle/ }).waitFor({ timeout: 6000 })
await p1.getByRole('button', { name: /Tamamlandı işaretle/ }).click()
await p1.waitForTimeout(250)
await p1.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await p1.getByText('Kaldığın yerden devam et').first().waitFor({ timeout: 6000 }).catch(() => {})
await p1.waitForTimeout(150)
const homeTxt = await p1.locator('body').innerText()
ok('Ana sayfada "Kaldığın yerden devam et" kartı', homeTxt.includes('Kaldığın yerden devam et') && homeTxt.includes('B07'))
await p1.getByRole('link', { name: /Kaldığın yerden devam et/ }).first().click()
await p1.waitForTimeout(400)
ok('Devam et → son sayfaya döndü', p1.url().endsWith('/notlar/b07'))

// Aynı tarayıcıda kimlik kalıcı (yeni sayfa, aynı context)
const p1b = await c1.newPage()
await p1b.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
const vid1b = await p1b.evaluate(() => localStorage.getItem('sya-vid'))
ok('Aynı tarayıcıda kimlik aynı kaldı', vid1b === vid1)
await p1b.close()

// --- Tarayıcı 2: iPhone Safari (farklı UA) ---
const c2 = await b.newContext({
  viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
})
await c2.addInitScript(() => { try { localStorage.setItem('sya-onboarded', '1') } catch { /* yok */ } })
const p2 = await c2.newPage()
await p2.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await p2.waitForTimeout(400)
const vid2 = await p2.evaluate(() => localStorage.getItem('sya-vid'))
ok('Farklı tarayıcı farklı kimlik aldı', !!vid2 && vid2 !== vid1)
await p2.getByRole('button', { name: /Hızlı Test/ }).first().click()
await p2.waitForTimeout(300)
await p2.getByRole('dialog').getByRole('button', { name: 'Başla', exact: true }).click()
await p2.waitForTimeout(600)
await p2.getByText('Soru 1 / 10').waitFor({ timeout: 5000 }).catch(() => {})
await p2.keyboard.press('1'); await p2.waitForTimeout(200)
ok('Tarayıcı 2 test akışını açtı', (await p2.locator('body').innerText()).includes('Soru 1 / 10'))

// --- Admin: yanlış PIN ---
const p3 = await c1.newPage()
await p3.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' })
ok('Admin PIN kapısı açıldı', (await p3.locator('body').innerText()).includes('Yönetim Paneli'))
await p3.getByLabel('Admin şifresi').fill('111111')
await p3.getByRole('button', { name: 'Giriş Yap' }).click()
await p3.waitForTimeout(200)
ok('Yanlış PIN reddedildi', (await p3.locator('body').innerText()).includes('Hatalı şifre'))
// --- Admin: doğru PIN ---
await p3.getByLabel('Admin şifresi').fill('213900')
await p3.getByRole('button', { name: 'Giriş Yap' }).click()
await p3.getByText('Yönetim Paneli — Site Analizi').waitFor({ timeout: 5000 })
await p3.waitForTimeout(1200)
const adminTxt = await p3.locator('body').innerText()
ok('Admin panel açıldı (canlı veri, uyarı yok)', adminTxt.includes('Ziyaretçi') && !adminTxt.includes('Canlı analitik sunucusuna ulaşılamadı'))
const mVis = adminTxt.toLocaleUpperCase('tr-TR').match(/ZİYARETÇİLER \((\d+)\)/)
ok('Ziyaretçi sayısı ≥ 2', !!mVis && Number(mVis[1]) >= 2, mVis ? `panel=${mVis[1]}` : '')
ok('Tarayıcılar: Safari/iOS/Mobil göründü', adminTxt.includes('Safari') && adminTxt.includes('iOS') && adminTxt.includes('Mobil'))
ok('Tarayıcılar: Chrome göründü', adminTxt.includes('Chrome'))
ok('Sayfa listesinde /notlar/b07 var', adminTxt.includes('/notlar/b07'))
ok('Tıklamalarda "Tamamlandı işaretle" ve "Hızlı Test (10)" var', adminTxt.includes('Tamamlandı işaretle') && adminTxt.includes('Hızlı Test (10)'))
ok('Canlı akış olayları listelendi', adminTxt.includes('Canlı akış') && adminTxt.includes('sayfa'))
const upAdmin = adminTxt.toLocaleUpperCase('tr-TR')
ok('Şu an aktif ziyaretçi var', upAdmin.includes('ŞU AN AKTİF') && !/ŞU AN AKTİF\s*\n?\s*0\s*\n/.test(upAdmin), (upAdmin.match(/ŞU AN AKTİF\s*\n?\s*(\d+)/) || [])[1] ?? '')
await p3.screenshot({ path: '/tmp/sya/admin_desktop.png', fullPage: false })

// --- API doğrudan kontrol ---
const api = await p3.evaluate(async () => {
  const r1 = await fetch('/api/stats?key=213900'); const j1 = await r1.json()
  const r2 = await fetch('/api/stats?key=000000')
  const r3 = await fetch('/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ vid: 'v-api', sid: 's-api', type: 'pageview', path: '/api-test', label: '', device: 'Masaüstü', browser: 'Test', os: 'Test' }) })
  return { status: r1.status, visitors: j1.visitors?.length, totals: j1.totals, bad: r2.status, track: r3.status }
})
ok('API: /api/stats 200 + veri', api.status === 200 && api.visitors >= 2, JSON.stringify(api.totals))
ok('API: yanlış anahtar 403', api.bad === 403)
ok('API: /api/track 200', api.track === 200)

// --- Mobil admin görünüm ---
const pm = await c2.newPage()
await pm.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' })
await pm.getByLabel('Admin şifresi').fill('213900')
await pm.getByRole('button', { name: 'Giriş Yap' }).click()
await pm.getByText('Yönetim Paneli — Site Analizi').waitFor({ timeout: 5000 })
await pm.waitForTimeout(800)
const sw = await pm.evaluate(() => document.documentElement.scrollWidth)
ok('Mobil admin taşma yok', sw <= 390, `scrollWidth=${sw}`)
await pm.screenshot({ path: '/tmp/sya/admin_mobile.png', fullPage: false })

ok('Sayfa hatası yok', errors.length === 0, errors.join(' | '))
const fail = results.filter(r => !r.pass)
console.log(`\n=== ADMIN QA: ${results.length - fail.length}/${results.length} PASS ===`)
if (fail.length) { console.log(fail.map(f => `- ${f.n} ${f.i}`).join('\n')); process.exitCode = 1 }
await b.close()
