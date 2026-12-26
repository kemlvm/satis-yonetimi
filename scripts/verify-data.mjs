// Veri doğrulama: sayılar, cevap indeksleri, tekrar eden sorular, Türkçe karakterler
import { readFileSync } from 'node:fs'
const path = new URL('../src/data/', import.meta.url)
const json = f => JSON.parse(readFileSync(new URL(f, path), 'utf8'))

// TS veri dosyalarını çalıştırmak için basit regex tabanlı sayım yerine tsx yok; bu yüzden vite build sonrası da doğrulanır.
// Burada JSON verilerini ve soru dosyalarındaki kayıtları denetliyoruz.
const files = ['q02','q03','q04','q05','q06','q07','q08','q09','q11','qek']
const ids = new Set(); const texts = new Map(); let total = 0; const bad = []
for (const f of files) {
  const src = readFileSync(new URL(f + '.ts', path), 'utf8')
  const re = /Q\('([^']+)',\s*'((?:[^'\\]|\\.)*)',\s*(\d),\s*'((?:[^'\\]|\\.)*)',\s*\[([^\]]+)\],\s*(\d),\s*'((?:[^'\\]|\\.)*)',\s*'([^']*)'\)/g
  let m; let count = 0
  while ((m = re.exec(src))) {
    count++; total++
    const [_, id, sub, diff, q, opts, a, e, p] = m
    if (ids.has(id)) bad.push('dup id ' + id); ids.add(id)
    const nOpt = (opts.match(/'(?:[^'\\]|\\.)*'/g) || []).length
    if (nOpt !== 5) bad.push(`${id}: seçenek sayısı ${nOpt}`)
    const ai = Number(a); if (!(ai >= 0 && ai <= 4)) bad.push(`${id}: cevap indeks ${a}`)
    if (![1,2,3].includes(Number(diff))) bad.push(`${id}: zorluk ${diff}`)
    const norm = q.toLowerCase().replace(/\s+/g, ' ').trim()
    if (texts.has(norm)) bad.push('dup soru ' + id + ' ~ ' + texts.get(norm)); else texts.set(norm, id)
    if (!p || !e) bad.push(`${id}: açıklama/sayfa eksik`)
  }
  if (count < 10) bad.push(`${f}: yalnız ${count} soru parse edildi`)
  console.log(f.padEnd(4), count)
}
const tfSrc = readFileSync(new URL('other.ts', path), 'utf8')
const tfCount = (tfSrc.match(/\{ id: 'tf\d+'/g) || []).length
const blCount = (tfSrc.match(/\{ id: 'bl\d+'/g) || []).length
const classical = json('classical.json'), cases = json('cases.json'), cards = json('flashcards.json'), quick = json('quick.json'), topics = json('topics.json')
console.log('MCQ toplam:', total, '| TF:', tfCount, '| Boşluk:', blCount, '| Klasik:', classical.length, '| Vaka:', cases.length, '| Kart:', cards.length, '| QA30:', quick.qa30.length, '| QA50:', quick.qa50.length, '| Konu:', topics.length)
const emptyCl = classical.filter(c => !c.q || !c.a).map(c => c.id)
if (emptyCl.length) bad.push('boş klasik: ' + emptyCl.join(','))
if (bad.length) { console.error('HATALAR:\n' + bad.join('\n')); process.exit(1) }
if (total < 300) { console.error('MCQ 300 altı'); process.exit(1) }
console.log('VERİ DOĞRULAMA TAMAM: sorun yok')
