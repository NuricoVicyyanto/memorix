# Memorix — Play Store Kit

Semua yang dibutuhkan untuk mengunggah **Memorix** ke Google Play ada di folder ini:
teks listing, grafik, kebijakan, jawaban formulir, checklist, dan generator aset.

> Aplikasi ini **belum dipublikasikan** ke Google Play. Folder ini adalah paket
> persiapan rilis.

---

## 1. Identitas aplikasi

| Item | Nilai |
|---|---|
| Nama aplikasi | **Memorix** |
| Package / Application ID | **`com.memorix.flashcards`** |
| Version name | **1.0.0** |
| Version code | **1** (naik otomatis lewat EAS `autoIncrement`) |
| Kategori | Education |
| Harga | Gratis |
| Ads | Tidak ada |
| In-app purchases | Tidak ada |
| Akun | Tidak perlu |
| Bahasa default listing | `en-US` (tersedia juga `id-ID`) |
| Bahasa UI aplikasi | English |

Nilai tersebut harus sama dengan `app.json` di root proyek. Jika package diubah,
ubah juga `playstore/metadata/app.json` dan seluruh dokumen kebijakan.

---

## 2. Isi folder

```text
playstore/
├── README.md                         # dokumen ini
├── checklist.md                      # checklist rilis langkah demi langkah
│
├── metadata/
│   ├── app.json                      # identitas & status aplikasi
│   ├── en-US/
│   │   ├── title.txt                 # 27 karakter (maks 30)
│   │   ├── short-description.txt     # 73 karakter (maks 80)
│   │   ├── full-description.txt      # 1.160 karakter (maks 4.000)
│   │   └── release-notes.txt         # 94 karakter (maks 500)
│   └── id-ID/                        # terjemahan Indonesia (opsional)
│       ├── title.txt
│       ├── short-description.txt
│       ├── full-description.txt
│       └── release-notes.txt
│
├── graphics/
│   ├── icon-512.png                  # 512×512, ikon Play Store
│   ├── feature-graphic-1024x500.png  # 1024×500, banner fitur
│   ├── phone/
│   │   ├── 01-home.png               # 1080×1920
│   │   ├── 02-library.png
│   │   ├── 03-review.png
│   │   ├── 04-session.png
│   │   ├── 05-insights.png
│   │   ├── 06-settings.png
│   │   └── 07-onboarding.png
│   └── tablet/
│       ├── 7-inch/                   # 1200×1920
│       │   ├── 01-home.png
│       │   ├── 02-library.png
│       │   ├── 03-review.png
│       │   ├── 04-session.png
│       │   └── 05-insights.png
│       └── 10-inch/                  # 1600×2560
│           ├── 01-home.png
│           ├── 02-library.png
│           ├── 03-review.png
│           ├── 04-session.png
│           └── 05-insights.png
│
├── policy/
│   ├── privacy-policy.md             # versi Markdown
│   ├── privacy-policy.html           # siap di-host (GitHub Pages, dll.)
│   ├── data-safety.md                # jawaban formulir Data safety
│   ├── content-rating.md             # jawaban kuesioner rating
│   └── permissions.md                # daftar izin Android + hardening
│
├── scripts/
│   └── generate-assets.mjs           # regenerasi seluruh grafik
│
└── source/                           # SVG sumber (bisa diedit)
    ├── feature-graphic.svg
    ├── phone/*.svg
    └── tablet/*.svg
```

---

## 3. Teks listing

| Field Play Console | File | Batas |
|---|---|---|
| App name | `metadata/en-US/title.txt` | 30 karakter |
| Short description | `metadata/en-US/short-description.txt` | 80 karakter |
| Full description | `metadata/en-US/full-description.txt` | 4.000 karakter |
| Release notes | `metadata/en-US/release-notes.txt` | 500 karakter |

Terjemahan Indonesia ada di `metadata/id-ID/`. Play Console mendukung listing per
bahasa; `en-US` adalah default.

**Klaim yang harus tetap benar:** offline penuh, tanpa akun/iklan, data lokal, SM-2,
ekspor/impor JSON & CSV, pengingat lokal opsional.

---

## 4. Grafik

| Aset | Ukuran | Format | Batas Play |
|---|---|---|---|
| App icon | 512×512 | PNG 32-bit | ≤ 1 MB |
| Feature graphic | 1024×500 | PNG/JPEG | ≤ 15 MB |
| Phone screenshots | 1080×1920 (9:16) | PNG/JPEG | 2–8 gambar, sisi 320–3840 px |
| Tablet 7" screenshots | 1200×1920 (5:8) | PNG/JPEG | 2–8 gambar |
| Tablet 10" screenshots | 1600×2560 (5:8) | PNG/JPEG | 2–8 gambar |

Yang tersedia: 7 screenshot ponsel + **5 screenshot tablet 7" + 5 screenshot tablet 10"**
(Home, Library, Review, Session, Insights), ikon, dan feature graphic.

### Penting: screenshot adalah mockup
Tidak ada emulator/perangkat pada lingkungan build ini, jadi screenshot dibuat dari
design system aplikasi (bukan tangkapan layar perangkat). Isinya akurat dengan UI
sebenarnya, tetapi **sebelum rilis sebaiknya ganti dengan screenshot perangkat asli**:

```bash
# dengan perangkat/emulator terhubung
adb exec-out screencap -p > playstore/graphics/phone/01-home-real.png
```

Ambil minimal 4 layar: Home, Review, Session, Insights. Pertahankan rasio 9:16 untuk ponsel dan 5:8 untuk tablet.
Hapus gambar mockup yang diganti agar tidak ada duplikat.

### Regenerasi grafik
```bash
npm run store:assets
```
Script memakai `@resvg/resvg-js` (devDependency) dan font sistem **Segoe UI**
(Windows). Di Linux/macOS, sesuaikan `const F = 'Segoe UI'` di
`scripts/generate-assets.mjs` ke font yang tersedia (mis. `Inter` atau `Arial`) atau
daftarkan font melalui opsi `font` milik resvg. SVG sumber tersimpan di `source/`
sehingga bisa diedit dengan Figma/Inkscape lalu diekspor ulang.

Feature graphic dan ikon sebaiknya tidak mengandung teks kecil yang terpotong saat
Play menampilkannya di ukuran berbeda.

### Tablet 7" dan 10"
Tersedia masing-masing 5 screenshot (lebih dari minimum 3):

- `graphics/tablet/7-inch/` → 1200×1920, untuk slot **7-inch tablet screenshots**.
- `graphics/tablet/10-inch/` → 1600×2560, untuk slot **10-inch tablet screenshots**.

Layout tablet memakai grid dua kolom, kartu lebih besar, dan spacing berbeda dari
ponsel. Jika ingin versi nyata, ambil dari tablet/emulator dengan rasio 5:8 lalu ganti
file dengan nama yang sama.

---

## 5. Kebijakan & formulir Play Console

| Formulir | Dokumen | Ringkasan jawaban |
|---|---|---|
| Privacy policy | `policy/privacy-policy.md` / `.html` | Tidak ada data dikumpulkan; semua lokal |
| Data safety | `policy/data-safety.md` | No data collected, no data shared |
| Content rating | `policy/content-rating.md` | Everyone / PEGI 3; target 13+ |
| Ads | `policy/content-rating.md` | Tidak ada iklan |
| Permissions | `policy/permissions.md` | Notifikasi, vibrate, internet bawaan Expo |

**Wajib sebelum upload:** host `privacy-policy.html` di URL publik (GitHub Pages,
Netlify, situs sendiri) lalu tempel URL-nya di Play Console dan
`metadata/app.json`.

---

## 6. Placeholder yang harus diganti

Cari teks berikut di seluruh folder ini dan ganti dengan data asli:

| Placeholder | Lokasi |
|---|---|
| `https://your-domain.com/memorix/privacy` | `metadata/app.json`, kebijakan |
| `support@your-domain.com` | `metadata/app.json`, privacy policy |
| `Your Name / Your Studio` | privacy policy |

Nama developer di Play Console diambil dari akun developer, bukan dari file.

---

## 7. Build AAB & unggah

### Prasyarat
- Akun Google Play Console (sekali bayar $25).
- Akun Expo/EAS (gratis) atau JDK 17 + Android SDK untuk build lokal.
- `eas-cli` terpasang.

### Build
```bash
npm ci
npm run typecheck
npm test
npm run store:assets        # opsional, regenerasi grafik

eas login
eas build --platform android --profile production
```
Profil `production` di `eas.json` menghasilkan **AAB** (`buildType: app-bundle`) dan
menaikkan `versionCode` otomatis.

### Unggah manual
1. Play Console → **Create app**.
   - App name: `Memorix`
   - Default language: English (United States)
   - App or game: **App**
   - Free or paid: **Free**
2. **Store listing** → isi App name, Short description, Full description dari
   `metadata/en-US/`, lalu upload:
   - App icon → `graphics/icon-512.png`
   - Feature graphic → `graphics/feature-graphic-1024x500.png`
   - Phone screenshots → `graphics/phone/*.png` (urutkan 01 → 07)
   - (Opsional) tambahkan listing `id-ID` dari `metadata/id-ID/`.
3. **App content** → lengkapi:
   - Privacy policy URL
   - Ads: No
   - Content rating (gunakan `policy/content-rating.md`)
   - Target audience: 13+, not designed for children
   - Data safety (gunakan `policy/data-safety.md`)
   - Government apps / financial features: No
   - News app: No
   - Health: No
4. **Testing → Internal testing** → create release → upload AAB → tambahkan tester →
   review.
5. Uji di perangkat nyata: buka aplikasi, buat dek, tambah kartu, ulangi, cek
   pengingat, ekspor/impor, mode gelap.
6. **Production** → create release dari build yang sama → isi release notes →
   review → rollout bertahap (mis. 20% → 50% → 100%).

### Alternatif upload otomatis (fastlane)
Folder `metadata/` sudah menyerupai format fastlane. Jika ingin otomatis, buat
`metadata/android/en-US/` dan salin file (`title.txt`, `short_description.txt`,
`full_description.txt`, `changelogs/1.txt`) lalu gunakan `fastlane supply`.
Saat ini struktur manual di dokumen ini sudah cukup untuk upload Play Console.

---

## 8. Checklist singkat

Lihat **[`checklist.md`](./checklist.md)** untuk daftar lengkap sebelum menekan
tombol publish.

---

## 9. Catatan

- Folder ini bukan bukti aplikasi sudah tayang di Play Store.
- Kebijakan privasi harus benar-benar dipublikasikan sebelum submission.
- Jangan mengunggah screenshot mockup yang menampilkan fitur yang tidak ada.
- Semua data contoh di screenshot (Biology, Spanish, Chemistry, dll.) hanyalah
  ilustrasi.
