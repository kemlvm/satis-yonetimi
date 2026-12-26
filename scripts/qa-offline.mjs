// Offline testi: SW kurulduktan sonra internet kesilir, sayfa yenilenir ve ders notu/test açılır
import { chromium } from 'playwright-core'
const BASE = 'http://localhost:4173'
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } })
await ctx.addInitScript(() => { try { localStorage.setItem('sya-onboarded', '1') } catch { /* yok */ } })
const p = await ctx.newPage()
let fails = 0
const ok = (n, c, i = '') => { console.log(c ? 'PASS' : 'FAIL', n, i); if (!c) fails++ }

await p.goto(BASE + '/', { waitUntil: 'networkidle' })
await p.evaluate(async () => { await navigator.serviceWorker.ready })
await p.reload({ waitUntil: 'networkidle' }) // SW kontrolü altında yükle
const controlled = await p.evaluate(() => !!navigator.serviceWorker.controller)
ok('Sayfa SW tarafından kontrol ediliyor', controlled)

await ctx.setOffline(true)
await p.reload({ waitUntil: 'domcontentloaded' }).catch(e => console.log('reload hata:', String(e).slice(0, 80)))
await p.waitForTimeout(800)
let txt = await p.locator('body').innerText()
ok('Offline: Ana sayfa açıldı', txt.includes('Günlük çalışma hedefi'))

await p.goto(BASE + '/notlar/b07', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(600)
txt = await p.locator('body').innerText()
ok('Offline: Ders notu açıldı (Bölüm 7)', txt.includes('İTİRAZ') || txt.includes('İtiraz'))

// Offline test çözme + kayıt
await p.goto(BASE + '/pratik?auto=5', { waitUntil: 'domcontentloaded' })
await p.getByText('Soru 1 / 5').waitFor({ timeout: 6000 })
for (let i = 0; i < 5; i++) { await p.keyboard.press('1'); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(150) }
await p.getByText('Test tamamlandı').waitFor({ timeout: 5000 })
const st = await p.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')))
ok('Offline: Test tamamlandı ve sonuç kaydedildi', Object.keys(st.qstats).length >= 5 && st.exams.length >= 1, `qstats=${Object.keys(st.qstats).length}`)

await ctx.setOffline(false)
await b.close()
console.log(fails ? `\n${fails} offline testi başarısız` : '\nTÜM OFFLINE TESTLERİ PASS')
process.exitCode = fails ? 1 : 0
