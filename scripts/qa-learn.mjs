// Öğrenme Merkezi E2E: yanlış üret → hatırla (doğru cevaplarla) → aralık ilerlesin → analiz/profil/kartlar
import { chromium } from 'playwright-core'
const BASE = process.env.QA_BASE || 'http://127.0.0.1:8787'
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } })
await ctx.addInitScript(() => { try { localStorage.setItem('sya-onboarded', '1') } catch { /* yok */ } })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', e => errors.push(String(e).slice(0, 140)))
const results = []
const ok = (n, c, i = '') => { results.push({ n, pass: !!c, i }); console.log(c ? 'PASS' : 'FAIL', n, i) }

// 1) 10 soruluk test: karma cevaplarla yanlış üret
await page.goto(BASE + '/pratik?auto=10', { waitUntil: 'domcontentloaded' })
await page.getByText('Soru 1 / 10').waitFor({ timeout: 8000 })
for (let i = 0; i < 10; i++) { await page.keyboard.press(i % 2 ? '1' : '2'); await page.waitForTimeout(110); await page.keyboard.press('Enter'); await page.waitForTimeout(130) }
await page.getByText('Test tamamlandı').waitFor({ timeout: 6000 })
let st = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')))
const wrongCount = Object.values(st.qstats).filter(q => q.wrong > 0).length
ok('Test sonrası yanlış kaydı oluştu', wrongCount >= 1, `yanlış=${wrongCount}`)

// 2) Yanlışlarım sayfasından doğru cevap eşlemesini topla (soru → doğru cevap metni)
await page.goto(BASE + '/yanlislar', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(500)
const wTxt = await page.locator('body').innerText()
ok('Yanlışlarım sayfasında hatırlama bilgisi', wTxt.includes('sonraki hatırlama') || wTxt.includes('öğrenildi') || wTxt.includes('şimdi'))
const correctMap = await page.evaluate(() => {
  const out = {}
  document.querySelectorAll('div.card').forEach(card => {
    const q = card.querySelector('.text-\\[15px\\]')?.textContent?.trim()
    const dv = Array.from(card.querySelectorAll('div')).find(d => (d.textContent || '').startsWith('Doğru cevap:'))
    if (q && dv) out[q] = dv.textContent.replace('Doğru cevap:', '').trim().replace(/^[A-E]\)\s*/, '')
  })
  return out
})
ok('Doğru cevap eşlemesi toplandı', Object.keys(correctMap).length >= 1, `n=${Object.keys(correctMap).length}`)

// 3) Dashboard: Öğrenme Merkezi kartı
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(400)
const home = await page.locator('body').innerText()
ok('Dashboard: Öğrenme Merkezi kartı', home.includes('Öğrenme Merkezi') && (home.includes('Yanlışları hatırla') || home.includes('randevulu')))
await page.getByRole('link', { name: /Yanlışları hatırla/ }).first().click()
await page.waitForURL('**/tekrar')
await page.waitForTimeout(400)
ok('/tekrar açıldı (Hatırla sekmesi)', (await page.locator('body').innerText()).includes('Şimdi hatırlanacak yanlışlar'))

// 4) Hatırlama oturumu: doğru cevaplarla
const startBtn = page.getByRole('button', { name: /Hatırlamaya başla/ })
ok('Hatırlamaya başla butonu var', await startBtn.isVisible())
await startBtn.click()
await page.waitForTimeout(500)
let steps = 0
try {
for (let k = 0; k < 30; k++) {
  steps++
  const q = await page.locator('h2').first().innerText({ timeout: 5000 })
  const correct = correctMap[q]
  const optBtns = page.locator('button.flex.w-full.items-start')
  const nOpt = await optBtns.count()
  if (nOpt > 0) {
    let clicked = false
    for (let i = 0; i < nOpt; i++) {
      const t = (await optBtns.nth(i).innerText()).replace(/^[A-E]\s*\n?\s*/, '').trim()
      if (correct && t === correct) { await optBtns.nth(i).click(); clicked = true; break }
    }
    if (!clicked) await optBtns.first().click()
  } else if (await page.getByRole('button', { name: 'Doğru', exact: true }).count() > 0) {
    if (correct === 'Yanlış') await page.getByRole('button', { name: 'Yanlış', exact: true }).click()
    else await page.getByRole('button', { name: 'Doğru', exact: true }).click()
  } else {
    const inp = page.getByPlaceholder('Boşluğu doldur…')
    if (await inp.count() > 0) { await inp.fill(correct || 'x'); await page.getByRole('button', { name: 'Kontrol et' }).click() }
  }
  await page.waitForTimeout(200)
  const fb = await page.locator('body').innerText()
  if (!fb.includes('Hatırladın!') && !fb.includes('Unutmuşsun')) { ok('Geri bildirim görünmedi', false); break }
  const nxt = page.getByRole('button', { name: /Sonraki hatırlama|Özeti gör/ })
  await nxt.click()
  await page.waitForTimeout(250)
  if ((await page.locator('body').innerText()).includes('Hatırlama oturumu bitti')) break
}
} catch (e) { console.log('DBG hata adım', steps, 'h2:', await page.locator('h2').count(), 'body:', (await page.locator('body').innerText()).slice(-260).replace(/\n/g, ' | ')); throw e }
const endTxt = await page.locator('body').innerText()
ok('Hatırlama oturumu tamamlandı', endTxt.includes('Hatırlama oturumu bitti'), `adım=${steps}`)
st = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')))
const future = Object.values(st.qstats).filter(q => q.wrong > 0 && !q.mastered && (q.due ?? 0) > Date.now())
const boxes = Object.values(st.qstats).filter(q => q.wrong > 0).map(q => q.box ?? 0)
ok('Doğru hatırlananların aralığı ilerledi (due > now, box ≥ 1)', future.length >= 1, `randevulu=${future.length} kutular=${boxes.join(',')}`)

// 5) Hata Analizi sekmesi
await page.getByRole('button', { name: /Hata Analizi/ }).click()
await page.waitForTimeout(300)
const anTxt = await page.locator('body').innerText()
ok('Hata Analizi: karıştırılan seçenekler', anTxt.includes('En çok karıştırdığın seçenekler') && anTxt.includes('kez'))
ok('Hata Analizi: zayıf alt konular + zorluk', anTxt.includes('Zayıf alt konular') && anTxt.includes('Zorluk seviyesine göre başarı'))
const confCount = await page.locator('span.line-through').count()
ok('Karıştırılan yanlış seçenek listelendi (üstü çizili)', confCount >= 1, `adet=${confCount}`)
await page.screenshot({ path: '/tmp/sya/learn_analiz.png' })

// 6) Öğrenme Profili
await page.getByRole('button', { name: /Öğrenme Profili/ }).click()
await page.waitForTimeout(300)
const profTxt = await page.locator('body').innerText()
ok('Profil: seviye + öneri + aksiyonlar', profTxt.includes('Öneri:') && /Başlanmadı|Isınma|Zayıf|Gelişiyor|Usta/.test(profTxt) && profTxt.includes('5 soru'))

// 7) Yanlış Kartlarım
await page.getByRole('button', { name: /Yanlış Kartlarım/ }).click()
await page.waitForTimeout(300)
ok('Yanlış kartı ön yüzü', (await page.locator('body').innerText()).includes('Cevabı görmek için dokun'))
await page.getByRole('button', { name: 'Cevabı Göster' }).click()
await page.waitForTimeout(300)
const cardTxt = await page.locator('body').innerText()
ok('Kart arka yüzü: doğru cevap + açıklama', cardTxt.includes('Doğru cevap:') && cardTxt.includes('Açıklama:'))
await page.screenshot({ path: '/tmp/sya/learn_kart.png' })
await page.getByRole('button', { name: 'Biliyorum', exact: true }).click()
await page.waitForTimeout(300)
st = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')))
ok('Yanlış kartı değerlendirmesi kaydedildi (wq-)', Object.keys(st.cards).some(k => k.startsWith('wq-')))

// 8) Mobil taşma (tüm sekmeler)
const m = await ctx.newPage()
await m.setViewportSize({ width: 390, height: 844 })
for (const t of ['Hatırla', 'Hata Analizi', 'Öğrenme Profili', 'Yanlış Kartlarım']) {
  await m.goto(BASE + '/tekrar', { waitUntil: 'domcontentloaded' })
  await m.waitForTimeout(350)
  if (t !== 'Hatırla') { await m.getByRole('button', { name: new RegExp(t) }).click(); await m.waitForTimeout(250) }
  const sw = await m.evaluate(() => document.documentElement.scrollWidth)
  ok(`Mobil taşma yok: /tekrar → ${t}`, sw <= 390, `scrollWidth=${sw}`)
}
await m.screenshot({ path: '/tmp/sya/learn_mobile.png' })

ok('Sayfa hatası yok', errors.length === 0, errors.join(' | '))
const fail = results.filter(r => !r.pass)
console.log(`\n=== ÖĞRENME QA: ${results.length - fail.length}/${results.length} PASS ===`)
if (fail.length) { console.log(fail.map(f => `- ${f.n} ${f.i}`).join('\n')); process.exitCode = 1 }
await b.close()
