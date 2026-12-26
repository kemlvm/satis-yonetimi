# Satış Yönetimi Akademi v1.0

**İnteraktif Eğitim ve Sınav Hazırlık Platformu** — Satış ve Satış Yönetimi (İslamoğlu & Altunışık, Genişletilmiş 3. Baskı, 2014) dersi için Bölüm 2–9, 11 ve ders eklerini kapsayan, tamamen statik çalışan bir web uygulaması.

> React + Vite + TypeScript + Tailwind CSS + Lucide + React Router + LocalStorage + PWA. Backend, veritabanı, ücretli servis veya harici AI servisi yoktur. Cloudflare Pages'e doğrudan yüklenebilir.

## Özellikler

- **Ana Sayfa (Dashboard):** Konu ilerlemesi, soru havuzu, çözülen/doğru/yanlış, genel başarı %, günlük hedef, bugün çözülen, çalışma süresi, son çalışılan konu + kaldığın yerden devam, zayıf konular, haftalık aktivite, hızlı test ve deneme kısayolları.
- **Ders Notları:** 10 konu (B2–B9, B11 + ders eki), okuma modu, kelime arama + vurgulama, yazı boyutu, favori, kişisel not, tamamlandı işaretleme, konuya özel mini test.
- **Soru Çöz (Öğrenme Modu):** 326 çoktan seçmeli soru; konu, zorluk, durum (çözülmemiş / yanlışlar / öğrenilmemiş yanlışlar / favoriler) filtreleri; 5–50 soru; seçenek karıştırma (doğru cevap eşleştirmesi korunur); anında yeşil/kırmızı geri bildirim, açıklama, kaynak sayfa, ders notu bağlantısı; klavye ile çözme (1–5, Enter).
- **Deneme Sınavı:** 10/20/25/40/50/100 soru, süreli/süresiz, konu ve zorluk seçimi, rastgele seçim, ileri/geri gezinme, işaretleme, soru haritası, sayaç; sonuçta doğru/yanlış/boş, puan, süre, konu bazlı başarı, tüm soruların açıklamalı çözümleri, tekrar çalışılacak konular. Yetersiz soru varsa bilgilendirir ve tekrarsız mevcut kapasiteyle sınav oluşturur.
- **Yanlışlarım:** Yanlış cevaplanan tüm sorular otomatik kaydedilir; kaç kez yanlış, son çözülme, seçilen yanlış cevap, doğru cevap, açıklama, kaynak, tekrar çözme. **Farklı oturumlarda üst üste 3 doğru → "Öğrenildi".**
- **Kavram Kartları:** 46 kart, çevirme animasyonu, 4 kademeli değerlendirme (Bilmiyorum / Zorlandım / Biliyorum / Çok iyi biliyorum), basit aralıklı tekrar (kutu 0–4, 0/1/3/7/16 gün), "bilmiyorum" kartı oturum sonunda tekrar gelir.
- **Klasik Sorular:** 40 soru (Deneme A 10 + Deneme B 5 + 25 soruluk banka), kendi cevabını yazma, model cevap, anahtar kavramlar, "çalıştım" işareti.
- **Diğer Modlar:** Doğru–Yanlış (44), Boşluk Doldurma (32), Kavram Eşleştirme (12 set, 60 çift), Sıralama (10 süreç), Tanım Bulma (46 karttan), Vaka Analizi (5 vaka; garanti motivasyon vakası dâhil).
- **Hızlı Tekrar:** Son 5/15/30 dk ve son 1 saat programları, en önemli kavramlar, ezber maddeleri, karıştırılan kavramlar, kritik karşılaştırmalar, en önemli 50 soru.
- **İlerleme ve Ayarlar:** Konu bazlı başarı grafikleri, sınav geçmişi, gün serisi, günlük hedef, açık/koyu tema, yazı boyutu, **JSON yedek indir / geri yükle**, onaylı tam sıfırlama.
- **PWA:** Manifest, service worker (Workbox precache), uygulama ikonları (192/512/apple-touch), otomatik güncelleme (`autoUpdate`), **çevrimdışı çalışma** (ilk yüklemeden sonra notlar, sorular, test sonuçları kaydı dâhil).
- **Tasarım:** Beyaz–füme–lacivert palet, Notion/Linear/Quizlet sadeliği; masaüstünde sol sidebar, mobilde alt navigasyon + "Daha Fazla" sayfası; iOS güvenli alan desteği; erişilebilir kontrast; yumuşak geçişler.
- **v1.1 Tasarım & Hareket Sistemi (sıfır bağımlılık):** View Transitions API ile sayfa geçişleri (sidebar/alt bar sabit), lazy route + iskelet + üst ilerleme çubuğu, "Sorular hazırlanıyor…" overlay'i, özel modal/onay pencereleri (native `confirm` yok), toast bildirimleri (konu tamamlandı, hedef tamamlandı, öğrenildi, yedek, PWA "Yeni sürüm hazır — Yenile", çevrimdışı göstergesi), ilk girişte 3 adımlı tanıtım, `?` ile klavye kısayolları, hızlı test kurulum modalı, hedef/sınav başarısında hafif konfeti. Not okumada: HAFIZA/SINAV/DİKKAT callout kutuları, okuma ilerleme çubuğu, süre tahmini, masaüstü içindekiler rayı + mobil içindekiler sayfası, odak modu (sidebar gizle), satır aralığı, başa dön. Animasyonlar yalnızca `transform/opacity`, `prefers-reduced-motion` tam destekli (240 Hz'e kadar akıcı, GPU dostu).
- **Öğrenme Merkezi (`/tekrar`):** Yanlışlardan öğrenme modülleri. **Hatırla:** yanlış yapılan sorular hatırlama kuyruğuna girer; doğru cevaplandıkça tekrar aralığı 1 → 3 → 7 → 14 gün uzar, üst üste 3 farklı oturumda doğru → "öğrenildi"; randevulu bekleyenler ve öğrenilenler listelenir. **Hata Analizi:** en çok karıştırılan seçenek çiftleri ("yanlış seçtiğin → doğrusu"), en çok yanlış yapılan alt konular, zorluk seviyesine göre başarı, son 7 gün grafiği. **Öğrenme Profili:** konu başına seviye (Başlanmadı → Isınma/Zayıf → Gelişiyor → İyi → Usta), doğruluk, bekleyen yanlışlar ve kişisel öneri + aksiyon butonları. **Yanlış Kartlarım:** yanlış yapılan sorulardan üretilen aralıklı tekrar kartları. Dashboard'da "Öğrenme Merkezi" kartı (bugün hatırlanacaklar) ve Yanlışlarım'da sonraki hatırlama zamanı gösterilir. JSON yedek/geri yükleme bu verileri içerir.
- **Yönetim Paneli (`/admin`):** 6 haneli PIN kapısı (**213900**); tüm ziyaretçilerin sayfa görüntüleme, tıklama, tarayıcı/işletim sistemi/cihaz dağılımı, "şu an aktif" ziyaretçi, ziyaretçi listesi (ilk/son görülme, sayfa, tık, son sayfa, CANLI) ve canlı olay akışı; 24 saat / 7 gün / tüm zamanlar; 10 saniyede otomatik yenileme. Veriler Cloudflare Worker + Durable Object (SQLite) içinde toplanır (`/api/track`, `/api/stats?key=...`); statik önizlemede API yoksa yalnızca bu tarayıcının yerel kayıtları gösterilir.
- **Tarayıcıya özel kalıcı ilerleme:** İlerleme LocalStorage'da, ziyaretçi kimliği hem çerezde (`sya_vid`, 1 yıl) hem LocalStorage'da tutulur; çerezler/veriler silinene kadar aynı tarayıcı aynı kullanıcı ve aynı kaldığı yer olarak devam eder. Ana sayfada "Kaldığın yerden devam et" kartıyla son açtığın sayfaya dönersin.

## Akademik İçerik (Gerçek Sayılar)

| İçerik | Sayı |
|---|---|
| Konu (ders notu) | 10 (B2, B3, B4, B5, B6, B7, B8, B9, B11, Ek) |
| Çoktan seçmeli soru | **326** (B2: 38, B3: 34, B4: 38, B5: 34, B6: 34, B7: 38, B8: 32, B9: 30, B11: 36, Ek: 12) |
| Doğru–Yanlış | 44 |
| Boşluk doldurma | 32 |
| Klasik soru + model cevap | 40 |
| Vaka analizi | 5 |
| Kavram kartı / tanım | 46 |
| Eşleştirme seti | 12 (60 çift) |
| Sıralama seti | 10 |
| Hızlı soru (kısa cevaplı) | 30 + 50 |
| Karıştırılan kavram | 25 |

Sorular özgün olarak mevcut akademik çalışma notlarından üretilmiştir; her soruda konu, alt konu, zorluk, 5 seçenek, doğru cevap, açıklamalı çözüm ve **basılı kaynak sayfa numarası** bulunur. Kitabın tarama PDF'i veya orijinal sayfaları projeye/pakete dâhil edilmemiştir. "Ek" bölümü (Franchising–Bayilik, Yalın Girişimcilik) kitap dışı ders içeriği olduğu açıkça etiketlenmiştir.

## Kurulum ve Yerel Çalıştırma

Gereksinim: Node.js 20+ (test: Node 22).

```bash
cd satis-akademi
npm install
npm run dev        # http://localhost:5173
```

## Production Build ve Önizleme

```bash
npm run build      # tsc -b && vite build → dist/
npm run preview    # dist/ önizlemesi → http://localhost:4173
```

## Doğrulama ve Testler

```bash
npm run verify              # veri doğrulama: 326+ MCQ, cevap indeksleri, tekrar kontrolü, Türkçe
python3 scripts/build-data.py   # (isteğe bağlı) Markdown kaynaklarından JSON verilerini yeniden üretir
```

Uçtan uca testler (Playwright, sistemdeki Google Chrome'u kullanır; önce `npm run preview` çalışıyor olmalı):

```bash
node scripts/qa.mjs          # 47 kontrol: dashboard, pratik, sınav, yanlışlar, notlar, kartlar, klasik, modlar, PWA, mobil taşma
node scripts/qa-offline.mjs  # service worker + çevrimdışı test (4 kontrol)
node scripts/qa-admin.mjs    # /admin + Worker API + ziyaretçi kimliği + devam et (wrangler dev gerekir: npx wrangler dev --port 8787)
node scripts/qa-learn.mjs    # Öğrenme Merkezi: yanlış üret → hatırla → aralık ilerlemesi → analiz/profil/kartlar (wrangler dev gerekir)
node scripts/qa-ui.mjs       # v1.1 tasarım & hareket: onboarding, callout, okuma, modal, toast, confirm, preparing, kısayollar, offline, reduced-motion, mobil
```

## Yönetim Paneli ve Analitik (`/admin`)

- Adres: `https://<yayin-adresi>/admin` → 6 haneli PIN: **213900** (giriş oturumluk `sessionStorage`'da tutulur; "Çıkış" ile kapanır).
- Toplanan olaylar: `pageview` (her sayfa geçişi) ve `click` (buton/bağlantı tıklamaları; etiket + sayfa). İstemci tarafı `src/lib/analytics.ts`, toplama `workers/worker.ts` + `Analytics` Durable Object (SQLite). Son 6.000 olay tutulur.
- Ziyaretçi kimliği: rastgele `v-…` (çerez `sya_vid` 1 yıl + LocalStorage). Kişisel veri toplanmaz.
- API: `POST /api/track` (olay kaydı), `GET /api/stats?key=213900&since=<ms>` (özet). Yanlış anahtar 403 döner.
- Not: PIN istemci tarafında kontrol edilir ve API anahtarı pakette yer alır; amaç pratik kullanım içgörüsüdür, kurumsal güvenlik değildir. Daha güçlü koruma için Cloudflare Access önerilir.

Yerel test: `npx wrangler dev --port 8787` (dist + Worker + DO'yu birlikte çalıştırır) → `http://127.0.0.1:8787/admin`.

## Cloudflare Pages ile Ücretsiz Yayınlama

### Yöntem 1 — Bağlantı (GitHub) ile (önerilen)
1. Projeyi GitHub'a push edin (aşağıya bakın).
2. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git** → depoyu seçin.
3. Ayarlar:
   - **Framework preset:** Vite
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Node version:** 20+ (ortam değişkeni: `NODE_VERSION=20`)
4. **Save and Deploy.** Her push'ta otomatik yayınlanır. (Not: Workers static assets `_redirects` kuralı kullanmaz; SPA yönlendirmesi `wrangler.jsonc` içindeki `not_found_handling: single-page-application` ile yapılır.)

### Yöntem 2 — Workers Builds (Cloudflare'deki "Set up your application / Configure your Worker project" ekranı)
Repo'da `wrangler.jsonc` vardır: `assets.directory = ./dist` ve `not_found_handling = single-page-application` (SPA rotaları için). Ayarlar:

| Alan | Değer |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` (varsayılan) |
| Root directory | `/` (varsayılan) |
| Build output directory | `dist` (alan varsa; `wrangler.jsonc` zaten `./dist`'i gösterir) |
| Ortam değişkeni (isteğe bağlı) | `NODE_VERSION=20` |

`Save and Deploy` → yayın adresi: `https://satis-yonetimi.<hesap-alt-alani>.workers.dev`

### Yöntem 3 — Doğrudan yükleme (Wrangler CLI)
```bash
npm run build
npx wrangler deploy
```

### Yöntem 4 — Cloudflare Pages (klasik)
Workers & Pages → **Create → Pages → Connect to Git** → Build command `npm run build`, Build output directory `dist`. (Pages kullanılırsa SPA fallback için `public/_redirects` dosyasına `/* /index.html 200` satırı yeniden eklenmelidir; Workers'ta gerekmez, hatta hata verir.)

## GitHub'a Push

```bash
cd satis-akademi
git init
git add .
git commit -m "Satış Yönetimi Akademi v1.0"
git branch -M main
git remote add origin https://github.com/<kullanici>/satis-akademi.git
git push -u origin main
```

## Proje Yapısı

```
satis-akademi/
├─ workers/
│  └─ worker.ts               # Cloudflare Worker: /api/track, /api/stats + Analytics Durable Object (SQLite)
├─ wrangler.jsonc             # Cloudflare Workers static assets (dist + SPA fallback + DO binding)
├─ public/
│  └─ icons/                  # PWA ikonları (192, 512, apple-touch)
├─ scripts/
│  ├─ build-data.py           # CALISMA_NOTLARI Markdown → src/data/*.json
│  ├─ verify-data.mjs         # veri bütünlüğü kontrolü
│  ├─ qa.mjs                  # uçtan uca fonksiyonel testler
│  └─ qa-offline.mjs          # PWA / çevrimdışı testi
├─ src/
│  ├─ data/                   # JSON (konular, klasik, vaka, kartlar, hızlı tekrar) + TS soru bankası
│  │  ├─ q02.ts … q11.ts, qek.ts   # 326 MCQ
│  │  ├─ other.ts                  # doğru-yanlış, boşluk, eşleştirme, sıralama
│  │  └─ core.ts, mcq.ts, index.ts
│  ├─ lib/store.ts            # LocalStorage durumu + tüm eylemler
│  ├─ lib/utils.ts            # karıştırma, seçenek karıştırma, tarih, yedek indirme
│  ├─ components/             # Layout (sidebar + alt nav), ui.tsx (Md, kartlar, rozetler)
│  ├─ pages/                  # Dashboard, Notes, NoteDetail, Practice, Exam, Wrong,
│  │                          # Flashcards, Classical, Modes, Quick, Stats
│  ├─ App.tsx, main.tsx, index.css
├─ index.html
├─ vite.config.ts             # Vite + Tailwind v4 + vite-plugin-pwa
├─ package.json
└─ README.md
```

## Veri Yapısı (özet)

- `MCQ`: `{ id, topic, sub, diff (1–3), q, o[5], a (0–4), e (açıklama), p (kaynak sayfa) }`
- `State` (LocalStorage `sya-state-v1`): `completed, favTopics, notes, favQ, qstats{seen,correct,wrong,last,lastWrong,streak,mastered,session}, exams[], cards{box,due,reps}, classicalDone, daily{solved,correct,seconds}, goal, theme, fontScale, shuffleOpts, lastTopic, lastExam`.
- Yanlışlarım kuralı: doğru cevap farklı oturumlarda üst üste 3 kez → `mastered=true`; yanlışta seri sıfırlanır.
- Aralıklı tekrar: kutu aralıkları 0/1/3/7/16 gün.

## Notlar

- Tüm veriler yalnızca cihazın tarayıcısında (LocalStorage) tutulur; sunucuya hiçbir şey gönderilmez. Cihaz değiştirirken İlerleme → **Yedeği JSON indir** / **Yedekten geri yükle**.
- Offline kullanım: ilk başarılı yüklemeden sonra service worker tüm uygulamayı önbelleğe alır; internet olmasa da notlar ve sorular açılır, sonuçlar kaydedilir.
- Klavye: test/sınavda `1–5` veya `A–E` seçenek, `Enter`/`Space` sonraki soru (sınavda `←/→` gezinme), kartlarda `Space` çevir + `1–4` puanla.
