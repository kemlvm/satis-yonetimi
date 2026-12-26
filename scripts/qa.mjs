// Uçtan uca QA: gerçek Chrome ile akışlar, localStorage kalıcılığı, PWA, konsol hataları
import { chromium } from 'playwright-core'

const BASE = 'http://localhost:4173'
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } })
const errors = []
await ctx.addInitScript(() => { try { localStorage.setItem('sya-onboarded', '1') } catch { /* yok */ } })
const page = await ctx.newPage()
page.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push('console: ' + m.text().slice(0, 160)) })
page.on('pageerror', e => errors.push('pageerror: ' + String(e).slice(0, 160)))
page.on('dialog', d => d.accept())
const results = []
const ok = (name, cond, info = '') => { results.push({ name, pass: !!cond, info }); console.log(cond ? 'PASS' : 'FAIL', name, info) }

// 1. Dashboard
await page.goto(BASE + '/', { waitUntil: 'networkidle' })
ok('Dashboard yüklendi', await page.getByText('Günlük çalışma hedefi').first().isVisible())
ok('Soru havuzu 402', (await page.locator('body').innerText()).includes('402'))

// 2. Pratik (learn mode) — 5 soru, klavye ile
await page.goto(BASE + '/pratik?auto=5', { waitUntil: 'networkidle' })
await page.getByText('Soru 1 / 5').waitFor({ timeout: 5000 })
ok('Pratik otomatik başladı', true)
for (let i = 0; i < 5; i++) {
  await page.keyboard.press('1')
  await page.getByText(i === 4 ? 'Sonuçları gör' : 'Sonraki soru').waitFor({ timeout: 4000 })
  await page.keyboard.press('Enter')
}
await page.getByText('Test tamamlandı').waitFor({ timeout: 5000 })
ok('Pratik tamamlandı, sonuç ekranı', true)
let st = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')))
ok('qstats kaydedildi (5)', Object.keys(st.qstats).length === 5, `qstats=${Object.keys(st.qstats).length}`)
ok('daily solved arttı', Object.values(st.daily)[0].solved >= 5)

// 3. Sayfa yenileme sonrası kalıcılık
await page.reload({ waitUntil: 'networkidle' })
st = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')))
ok('Yenileme sonrası veri korunuyor', Object.keys(st.qstats).length === 5)
ok('Dashboard çözülen soru yansıdı', (await page.locator('body').innerText()).includes('5'))

// 4. Yanlışlarım
await page.goto(BASE + '/yanlislar', { waitUntil: 'networkidle' })
const wrongCount = Object.values(st.qstats).filter(q => q.wrong > 0).length
const bodyW = await page.locator('body').innerText()
ok('Yanlışlarım sayfası açıldı', bodyW.includes('Yanlışlarım'))
if (wrongCount > 0) {
  ok('Yanlış kayıtları listelendi', bodyW.includes('kez yanlış') || bodyW.includes('Öğrenildi'))
  await page.getByRole('button', { name: /Tekrar çöz/ }).first().click()
  await page.waitForTimeout(200)
  ok('Tekrar çöz paneli açıldı', (await page.locator('body').innerText()).includes('Doğru cevap'))
} else {
  ok('Yanlış kayıtları listelendi', bodyW.includes('Öğrenilmemiş yanlışın yok'), 'şans eseri hepsi doğru')
}

// 5. Deneme sınavı — 20 soru (varsayılan)
await page.goto(BASE + '/sinav', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: /Sınavı Başlat/ }).click()
await page.getByText('Soru 1 / 20').waitFor({ timeout: 5000 })
await page.keyboard.press('1')
await page.getByRole('button', { name: /Sonraki/ }).click()
await page.getByText('Soru 2 / 20').waitFor()
await page.keyboard.press('2')
// işaretle
await page.getByRole('button', { name: /Sonra bak/ }).click()
ok('Sınavda işaretleme', (await page.locator('body').innerText()).includes('İşaretlendi'))
// önceki soruya dön
await page.getByRole('button', { name: /Önceki/ }).click()
await page.getByText('Soru 1 / 20').waitFor()
ok('Sınavda geri gezinme', true)
const before = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')).exams.length)
await page.getByRole('button', { name: /Sınavı Bitir/ }).first().click()
await page.getByRole('dialog').getByRole('button', { name: 'Sınavı bitir', exact: true }).click()
await page.getByText('Deneme Sınavı Sonucu').waitFor({ timeout: 6000 })
const resText = await page.locator('body').innerText()
ok('Sınav sonucu: puan/konu/çözümler', resText.includes('Konulara göre başarı') && resText.includes('Tüm soruların açıklamalı çözümleri') && /\/ 100/.test(resText))
const after = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')))
ok('Sınav geçmişe kaydedildi', after.exams.length === before + 1)
ok('Sonuç doğru hesaplandı (D+Y+B=20)', after.lastExam.correct + after.lastExam.wrong + after.lastExam.blank === 20, `D=${after.lastExam.correct} Y=${after.lastExam.wrong} B=${after.lastExam.blank} puan=${after.lastExam.score}`)
ok('Puan = doğru/toplam*100', after.lastExam.score === Math.round(after.lastExam.correct / 20 * 100))

// 6. Notlar: tamamla, not yaz, ara, yenile
await page.goto(BASE + '/notlar/b02', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: /Tamamlandı işaretle/ }).click()
await page.getByRole('button', { name: 'Tamamlandı', exact: true }).waitFor({ timeout: 3000 })
await page.locator('textarea').fill('Sınav notu: ÖAF = özellik-avantaj-fayda')
await page.getByRole('button', { name: 'Kelime ara' }).click()
await page.getByPlaceholder(/Bu konuda kelime ara/).fill('bohçacılık')
await page.keyboard.press('Enter')
await page.waitForTimeout(300)
const markTxt = await page.locator('mark').first().textContent()
ok('Kelime arama vurgusu', /bohçacılık/i.test(markTxt ?? ''), `mark=${markTxt}`)
await page.reload({ waitUntil: 'networkidle' })
ok('Kişisel not kalıcı', await page.locator('textarea').inputValue() === 'Sınav notu: ÖAF = özellik-avantaj-fayda')
ok('Konu tamamlandı kalıcı', (await page.locator('body').innerText()).includes('Tamamlandı'))
const tfont0 = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')).fontScale)
await page.getByRole('button', { name: 'Yazıyı büyüt' }).click()
const tfont1 = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')).fontScale)
ok('Yazı boyutu değişiyor', tfont1 > tfont0, `${tfont0} → ${tfont1}`)

// 7. Notlar listesi + arama
await page.goto(BASE + '/notlar', { waitUntil: 'networkidle' })
await page.getByPlaceholder(/Konu başlığı veya not içeriğinde ara/).fill('franchising')
await page.waitForTimeout(200)
ok('Not aramada Ek dersi bulundu', (await page.locator('body').innerText()).toUpperCase().includes('TAHTADA İŞLENEN'))

// 8. Kavram kartları
await page.goto(BASE + '/kartlar', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: /Cevabı Göster/ }).click()
await page.getByRole('button', { name: /Biliyorum/ }).click()
await page.waitForTimeout(300)
const cards = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')).cards)
ok('Kart değerlendirmesi kaydedildi', Object.keys(cards).length >= 1, `kart=${Object.keys(cards).length}`)

// 9. Klasik sorular
await page.goto(BASE + '/klasik', { waitUntil: 'networkidle' })
ok('40 klasik soru listelendi', (await page.locator('body').innerText()).includes('40 klasik soru'))
await page.getByRole('button', { name: /Cevabı göster/ }).first().click()
const klTxt = (await page.locator('body').innerText()).toUpperCase()
ok('Model cevap + anahtar kavramlar', klTxt.includes('AKADEMİK MODEL CEVAP') && klTxt.includes('BEKLENEN ANAHTAR KAVRAMLAR'))

// 10. Diğer modlar
await page.goto(BASE + '/modlar', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: 'Doğru', exact: true }).click()
await page.waitForTimeout(200)
ok('Doğru-Yanlış geri bildirimi', /Doğru!|Yanlış — doğru cevap/.test(await page.locator('body').innerText()))
await page.getByRole('button', { name: /Boşluk Doldurma/ }).click()
await page.getByPlaceholder('Boşluğu doldur…').fill('deneme')
await page.getByRole('button', { name: 'Kontrol et' }).click()
ok('Boşluk doldurma geri bildirimi', /Doğru!|Yanlış — doğru cevap/.test(await page.locator('body').innerText()))
await page.getByRole('button', { name: /Kavram Eşleştirme/ }).click()
await page.waitForTimeout(200)
ok('Eşleştirme tablosu geldi', (await page.locator('body').innerText()).includes('eşleşti'))
await page.getByRole('button', { name: /^Sıralama/ }).click()
await page.getByRole('button', { name: 'Kontrol et' }).click()
ok('Sıralama kontrolü', /Sıralama doğru|Sıralama yanlış/.test(await page.locator('body').innerText()))
await page.getByRole('button', { name: /Tanım Bulma/ }).click()
await page.getByText('Bu tanım hangi kavrama aittir?').waitFor()
ok('Tanım bulma modu açıldı', true)
await page.getByRole('button', { name: /Vaka Analizi/ }).click()
await page.getByRole('button', { name: 'Vakayı aç' }).first().click()
ok('Vaka analizi açıldı', (await page.locator('body').innerText()).includes('Model analiz'))

// 11. Hızlı tekrar
await page.goto(BASE + '/hizli', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: /Son 30 dk/ }).click()
ok('Hızlı tekrar 30 dk içeriği', (await page.locator('body').innerText()).includes('En önemli 30 soru'))
await page.getByRole('button', { name: /En önemli 50 soru/ }).click()
ok('50 soru sekmesi', (await page.locator('body').innerText()).includes('50 hızlı soru'))

// 12. İstatistik + tema + hedef
await page.goto(BASE + '/istatistik', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: /Koyu tema/ }).click()
ok('Koyu tema uygulandı', await page.evaluate(() => document.documentElement.classList.contains('dark')))
await page.screenshot({ path: '/tmp/sya/desktop_stats_dark.png' })
await page.getByRole('button', { name: /Açık tema/ }).click()
const g0 = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')).goal)
await page.locator('button', { hasText: /^\+$/ }).first().click()
const g1 = await page.evaluate(() => JSON.parse(localStorage.getItem('sya-state-v1')).goal)
ok('Günlük hedef değişiyor', g1 === g0 + 5, `${g0} → ${g1}`)

// 13. PWA: SW + cache + manifest
const pwa = await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.ready
  const keys = await caches.keys()
  let cached = 0
  for (const k of keys) { const c = await caches.open(k); cached += (await c.keys()).length }
  return { sw: !!reg.active, keys, cached, manifest: document.querySelector('link[rel="manifest"]')?.getAttribute('href') }
})
ok('Service worker aktif', pwa.sw, JSON.stringify(pwa.keys))
ok('Precache dolu (offline için)', pwa.cached >= 8, `cached=${pwa.cached}`)
ok('Manifest bağlı', !!pwa.manifest)

// 14. Mobil görünüm: taşma + ekran görüntüleri
const m = await ctx.newPage()
await m.setViewportSize({ width: 390, height: 844 })
const merr = []
m.on('pageerror', e => merr.push(String(e)))
for (const [name, path] of [['home', '/'], ['notes', '/notlar'], ['note', '/notlar/b11'], ['practice', '/pratik'], ['exam', '/sinav'], ['cards', '/kartlar'], ['stats', '/istatistik']]) {
  await m.goto(BASE + path, { waitUntil: 'networkidle' })
  const sw = await m.evaluate(() => document.documentElement.scrollWidth)
  ok(`Mobil taşma yok: ${path}`, sw <= 390, `scrollWidth=${sw}`)
  if (sw > 390) {
    const off = await m.evaluate(() => { const o = []; document.querySelectorAll('*').forEach(el => { const r = el.getBoundingClientRect(); if (r.right > window.innerWidth + 1 && r.width > 0) o.push(`${el.tagName}.${String(el.className).slice(0, 70)} right=${Math.round(r.right)} w=${Math.round(r.width)} "${(el.textContent || '').trim().slice(0, 50)}"`) }); return o.slice(0, 6) })
    console.log('  OFFENDERS:', off.join('\n   '))
  }
  if (['home', 'note', 'practice', 'exam', 'cards'].includes(name)) await m.screenshot({ path: `/tmp/sya/m_${name}.png`, fullPage: false })
}
ok('Mobil sayfa hatası yok', merr.length === 0, merr.join('; '))

ok('Konsol/sayfa hatası yok', errors.length === 0, errors.slice(0, 3).join(' | '))

const failed = results.filter(r => !r.pass)
console.log(`\n=== QA ÖZET: ${results.length - failed.length}/${results.length} PASS ===`)
if (failed.length) { console.log('FAILED:', failed.map(f => `${f.name} (${f.info})`).join('\n')); process.exitCode = 1 }
await b.close()
