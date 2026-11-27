# Memorix — Flashcard Offline dengan Spaced Repetition

Memorix adalah aplikasi Android untuk membuat, mengelola, dan mengulang kartu belajar
(flashcard) dengan algoritma **SuperMemo SM-2**. Seluruh data, jadwal ulangan, statistik,
dan pengingat tersimpan serta dihitung **di perangkat**. Tidak ada backend, akun, iklan,
analitik, atau koneksi internet yang dibutuhkan.

- **Versi:** 1.0.0 (edisi gratis)
- **Platform:** Android (fokus); iOS secara teknis ikut ter-build dari sumber yang sama
- **UI language:** English
- **Expo SDK:** 58 · React Native 0.88 · React 19.3 · TypeScript 6
- **Database:** SQLite (`expo-sqlite`) dengan Drizzle ORM
- **Status rilis:** siap build, belum dipublikasikan ke Google Play

---

## 1. Ringkasan Fitur

### Home
- Sapaan berdasarkan waktu, tanggal lokal lengkap.
- Jumlah dek, total kartu, kartu jatuh tempo, dan streak hari beruntun — semuanya dari SQLite.
- Tombol mulai ulangan harian dan daftar dek yang terakhir dipelajari.
- Progres target harian, akurasi hari ini, dan grafik aktivitas 7 hari.

### Library
- Daftar dek dengan warna, deskripsi, jumlah kartu, jumlah jatuh tempo, dan progres.
- Pencarian dek (nama/deskripsi), buat, edit, hapus (dengan konfirmasi).
- Detail dek: statistik, daftar kartu, pencarian kartu/tag, tambah/edit/hapus kartu.
- Tag kartu dinormalisasi otomatis (huruf kecil, unik, maksimal 10 per kartu).

### Ulangan
- Sesi harian lintas dek atau per dek, hanya kartu yang jatuh tempo.
- Alur: pertanyaan → tampilkan jawaban → nilai dengan **Again / Hard / Good / Easy**.
- Interval berikutnya ditampilkan pada setiap tombol.
- Ringkasan akhir sesi: jumlah kartu, berhasil diingat, perlu latihan, durasi,
  rincian penilaian, dan tanggal ulangan berikutnya.
- Getaran halus (haptics) saat membuka jawaban dan menilai; pengaman double-tap.

### Insights
- Total kartu, jatuh tempo, kartu berhasil diingat, total ulangan.
- Akurasi ingatan, streak saat ini, rekor streak, jumlah hari aktif.
- Grafik aktivitas 14 hari (benar vs perlu latihan).
- Progres per dek (kartu dikuasai, pernah diulang, rata-rata interval).
- Riwayat ulangan terbaru lengkap dengan perubahan interval.

### Settings & services
- Tema **Sistem / Terang / Gelap** (tersimpan di SQLite).
- Target harian yang dapat diatur.
- Pengingat harian lokal dengan jam dan menit kustom (izin notifikasi ditangani).
- Ekspor **JSON** (backup lengkap dengan jadwal SM-2) dan **CSV** (kartu).
- Impor JSON/CSV dengan validasi, deteksi baris rusak, dan pencegahan duplikat.
- Onboarding singkat pada peluncuran pertama.

### Non-fungsional
- 100% offline; tidak ada SDK analitik/iklan/telemetri.
- Seluruh angka dihitung dari record SQLite, bukan data contoh.
- Semua aksi destruktif memakai dialog konfirmasi.
- Aksesibilitas: role/label pada tombol, progres, dan input; ukuran sentuh memadai.
- Mendukung mode gelap, edge-to-edge, dan ukuran layar Android yang berbeda.

---

## 2. Menjalankan Aplikasi

### Prasyarat
- Node.js 20 LTS atau lebih baru (diuji dengan Node 24).
- npm 10+.
- Android Studio (SDK 35/36, emulator) **atau** aplikasi Expo Go di perangkat
  **atau** development build untuk notifikasi yang paling andal.

### Instalasi
```bash
npm install
```

### Menjalankan
```bash
npm start          # Expo dev server (pindai QR dengan Expo Go / development build)
npm run android    # buka di emulator/perangkat Android
npm run start:clear # bersihkan cache Metro jika ada masalah transform
```

Aplikasi memakai `expo-router` dan SQLite native, sehingga **Expo Go SDK 58** cukup untuk
menjalankan semua fitur inti. Untuk pengalaman paling mendekati produksi, gunakan
development build (`npx expo run:android`).

### Perintah lain
| Perintah | Fungsi |
|---|---|
| `npm test` | Menjalankan seluruh unit/integration test |
| `npm run test:watch` | Test mode watch |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run lint` | ESLint (config Expo) |
| `npm run export:android` | Bundel JS Android (validasi build) |
| `npm run db:generate` | Generate SQL migrasi baru dari schema Drizzle |

---

## 3. Arsitektur

```text
memorix/
├── app/                      # Route Expo Router
│   ├── _layout.tsx           # Boot database, tema, stack root
│   ├── index.tsx             # Redirect onboarding / beranda
│   ├── onboarding.tsx
│   ├── settings.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx       # 4 tab bottom navigation
│   │   ├── home.tsx
│   │   ├── library.tsx
│   │   ├── review.tsx
│   │   └── insights.tsx
│   ├── deck/
│   │   ├── new.tsx
│   │   └── [id]/
│   │       ├── index.tsx     # Detail dek
│   │       ├── edit.tsx
│   │       └── card/new.tsx, card/[cardId].tsx
│   └── review/session.tsx    # Sesi ulangan (layar penuh, tanpa tab bar)
│
├── src/
│   ├── algorithms/sm2.ts     # Algoritma SM-2 murni + unit-testable
│   ├── components/           # Komponen UI kustom & komponen fitur
│   ├── constants/
│   ├── database/
│   │   ├── schema.ts         # Schema Drizzle (sumber tipe)
│   │   ├── migrations.ts     # Migrasi SQL + runner (user_version)
│   │   ├── driver.ts         # Kontrak driver + factory Drizzle
│   │   ├── expo-sqlite-driver.ts
│   │   ├── client.ts         # Singleton koneksi, PRAGMA, bootstrap
│   │   └── repositories/     # Dek, kartu, ulangan, statistik, setting, backup
│   ├── features/             # Form deck & kartu
│   ├── hooks/useQuery.ts     # Refresh otomatis saat layar fokus
│   ├── services/             # CSV, backup/zod, portability, notifikasi
│   ├── store/settingsStore.ts# Zustand (tema, target, pengingat)
│   ├── theme/                # Design token light/dark
│   ├── types/
│   └── utils/                # Tanggal lokal, ID, sapaan
│
├── tests/                    # Jest: algoritma, utils, DB, service, komponen
├── playstore/                # Paket upload Play Store (teks, grafik, kebijakan)
├── assets/                   # Ikon & splash Memorix
├── drizzle.config.ts
├── eas.json
└── app.json
```

Lapisan presentasi tidak pernah menulis SQL. Semua akses data lewat repository yang
menerima instance Drizzle, dan logika penjadwalan hanya ada di `src/algorithms/sm2.ts`.

### Driver database yang dapat diuji
`expo-sqlite` tidak tersedia di Node. Karena itu repository berbicara pada kontrak
`SqliteDriver`:

- **App:** `expo-sqlite` (`executeForRawResultAsync` mengembalikan array posisional).
- **Test:** `better-sqlite3` di `tests/support/testDatabase.ts`.

Keduanya menjalankan SQL, migrasi, relasi foreign key, dan query Drizzle yang sama.
Test tidak memakai mock database, sehingga hasil CRUD/penjadwalan benar-benar
dieksekusi oleh SQLite.

### Konvensi tanggal (penting)
- `created_at`, `updated_at`, `last_reviewed_at`, `reviewed_at`: epoch milidetik (instan).
- `next_review_at`: **tanggal kalender lokal** `YYYY-MM-DD`.

SM-2 bekerja pada granularitas hari. Menyimpan tanggal kalender lokal membuat “jatuh
tempo hari ini” tetap benar walau perangkat berpindah zona waktu atau ulangan dilakukan
dekat tengah malam. Perbandingan `next_review_at <= hari_ini` juga ramah indeks.

### Migrasi
Migrasi berurutan ada di `src/database/migrations.ts` dan diterapkan otomatis saat boot.
Versi disimpan pada `PRAGMA user_version`; seluruh migrasi berjalan dalam satu transaksi
(`BEGIN … COMMIT`, rollback saat gagal). Migrasi idempoten (`CREATE TABLE IF NOT EXISTS`).
Untuk perubahan schema berikutnya:

```bash
# 1. ubah src/database/schema.ts
npm run db:generate      # menghasilkan SQL referensi di ./drizzle
# 2. tambahkan migrasi baru (versi berikutnya) ke src/database/migrations.ts
```

---

## 4. Algoritma SM-2

Implementasi: `src/algorithms/sm2.ts` (fungsi murni, tanpa dependensi UI/DB).

Pemetaan penilaian:

| Tombol | Quality |
|---|---:|
| Again | 0 |
| Hard | 3 |
| Good | 4 |
| Easy | 5 |

Rumus ease factor:

```text
EF' = max(1.3, EF + (0.1 − (5 − q) × (0.08 + (5 − q) × 0.02)))
```

Aturan interval:
- `q < 3`: repetitions = 0, interval = 1 hari (kartu kembali besok).
- `q >= 3`, repetitions = 0 → 1 hari.
- `q >= 3`, repetitions = 1 → 6 hari.
- selanjutnya → `round(interval × EF')`, minimal 1 hari.

Setiap review memperbarui `repetitions`, `easeFactor`, `intervalDays`,
`lastReviewedAt`, `nextReviewAt`, `reviewCount`, dan `correctCount`, lalu menulis satu
baris `review_logs` — semuanya dalam satu transaksi. Pengiriman ganda dalam 2 detik
dengan nilai sama diabaikan agar tidak membuat record duplikat.

---

## 5. Database

### Tabel
| Tabel | Isi |
|---|---|
| `decks` | id, name, description, color, created_at, updated_at |
| `flashcards` | id, deck_id, front, back, notes, repetitions, ease_factor, interval_days, last_reviewed_at, next_review_at, review_count, correct_count, created_at, updated_at |
| `review_logs` | id, flashcard_id, deck_id, quality, previous_interval, new_interval, reviewed_at |
| `tags` | id, name (unik) |
| `flashcard_tags` | flashcard_id, tag_id (PK komposit) |
| `settings` | key, value |

- Foreign key aktif (`PRAGMA foreign_keys = ON`), `ON DELETE CASCADE` untuk kartu,
  tautan tag, dan riwayat ulangan.
- Indeks: `decks(name)`, `decks(updated_at)`, `flashcards(deck_id)`,
  `flashcards(next_review_at)`, `flashcards(deck_id, next_review_at)`,
  `review_logs(flashcard_id)`, `review_logs(reviewed_at)`, `review_logs(deck_id)`,
  `flashcard_tags(tag_id)`.
- WAL + `busy_timeout` untuk penulisan yang responsif.

> Catatan: menghapus dek/kartu juga menghapus riwayat ulangannya (cascade). Statistik
> historis ikut menyesuaikan; ini keputusan sadar agar tidak ada data yatim.

---

## 6. Format Impor/Ekspor

### JSON (backup lengkap)
```json
{
  "app": "memorix",
  "schemaVersion": 1,
  "exportedAt": "2026-05-15T09:30:00.000Z",
  "decks": [
    { "id": "deck_x", "name": "Biologi", "description": "Sel", "color": "#1F3A5F",
      "createdAt": 1778831400000, "updatedAt": 1778831400000 }
  ],
  "flashcards": [
    {
      "id": "card_x",
      "deckId": "deck_x",
      "deck": "Biologi",
      "front": "Apa itu sel?",
      "back": "Unit terkecil kehidupan",
      "notes": "",
      "tags": ["dasar"],
      "scheduling": {
        "repetitions": 2, "easeFactor": 2.5, "intervalDays": 6,
        "reviewCount": 2, "correctCount": 2,
        "lastReviewedAt": 1778831400000, "nextReviewAt": "2026-05-22"
      },
      "createdAt": 1778831400000, "updatedAt": 1778831400000
    }
  ]
}
```
- Divalidasi dengan Zod: versi schema, warna `#RRGGBB`, panjang field, tanggal valid.
- Impor bersifat **merge**: dek dicocokkan berdasarkan nama (case-insensitive), kartu
  duplikat (dek + depan + belakang) dilewati. Jadwal SM-2 ikut dipulihkan.
- Versi backup yang lebih baru dari aplikasi ditolak dengan pesan jelas.

### CSV (kartu)
```csv
deck,front,back,notes,tags
Biologi,Apa itu sel?,Unit terkecil kehidupan,,dasar; sel
```
- Urutan kolom baku; header opsional (alias `dek/depan/belakang/catatan/tag` dikenali).
- Tanpa header: 2 kolom = `front,back`; 3 kolom = `deck,front,back`, dst.
- Pemisah tag: `;` atau `|` di dalam sel. Mendukung tanda kutip, koma, dan newline.
- Baris tidak valid dilaporkan dengan nomor baris; baris valid tetap diimpor.

Berkas dibuat di cache aplikasi lalu dibagikan lewat dialog sistem (`expo-sharing`).
Impor memakai document picker Android tanpa mengunggah apa pun ke internet.

---

## 7. Notifikasi

- Pengingat harian lokal (`DAILY` trigger) dengan jam/menit yang dapat diatur.
- Kanal Android `memorix-reminders`, izin `POST_NOTIFICATIONS` diminta saat diaktifkan.
- Jika izin ditolak, seluruh fitur lain tetap berjalan dan status pengingat tetap nonaktif.
- Tidak ada push token, server, atau layanan eksternal.

---

## 8. Testing

```bash
npm test
```

Cakupan saat ini: **94 test, 13 suite** (lihat output Jest). Yang diuji:

**Algoritma (`tests/algorithms/sm2.test.ts`)**
- Nilai awal kartu, setiap hasil evaluasi (Again/Hard/Good/Easy), pembaruan EF,
  pembatasan minimum 1.3, interval 1/6 hari dan perkalian EF, reset repetisi,
  hitungan review/benar, batas bulan/tahun/kabisat, `isDue`, preview interval, mastery.

**Tanggal (`tests/utils/date.test.ts`)**
- Format `YYYY-MM-DD` lokal, parsing, validasi tanggal nyata (29 Feb), penambahan hari
  lintas bulan/tahun/kabisat, selisih hari, format tanggal Indonesia, durasi.

**Database (`tests/database/*`)**
- Bootstrap & versi migrasi, penegakan foreign key.
- CRUD dek, penghitung kartu/jatuh tempo/baru, pencarian.
- CRUD kartu, normalisasi/penghapusan tag, cascade delete.
- Submit review: persistensi jadwal, log, dedupe double-tap, reset saat gagal,
  antrean jatuh tempo berdasarkan tanggal, riwayat.
- Statistik: overview, aktivitas harian per tanggal lokal, streak/rekor, progres dek.
- Settings key-value.
- Rollback transaksi.
- Backup JSON: ekspor, restore ke DB kosong, idempoten, merge nama dek.
- Impor CSV: pembuatan dek, validasi, dedupe.
- **Persistensi setelah restart**: file SQLite ditutup lalu dibuka kembali, data dan
  jadwal tetap ada.

**Service (`tests/services/*`)**
- Parser/serializer CSV (kutip, koma, newline, header alias, baris invalid).
- Validasi payload backup (versi, warna, tanggal, field wajib).

**Komponen & alur (`tests/components/*`)**
- Render `EmptyState`, aksi tombol, aksesibilitas role/label.
- Tema gelap dipaksakan lewat store.
- Alur sesi ulangan penuh: memuat kartu, membuka jawaban, menilai “Good”, menampilkan
  ringkasan; empty state; kegagalan simpan tidak mengakhiri sesi.
- Navigasi 4 tab dengan `expo-router/testing-library` + empty state tiap tab.
- Dashboard Home terisi: hero due count, ring target harian, logo, dan kartu dek.

> Catatan kejujuran: test dijalankan di Node/React test renderer. Aplikasi **belum**
> dijalankan di emulator/perangkat fisik pada lingkungan ini karena tidak tersedia
> JDK/Android SDK. Bundel JS Android telah diverifikasi dengan `expo export`.

---

## 9. Build Android & Rilis

### Opsi A — EAS Build (disarankan, menghasilkan AAB)
```bash
npm install -g eas-cli
eas login                       # akun Expo (gratis)
eas build:configure             # sekali saja, memakai eas.json yang sudah ada
eas build --platform android --profile production
```
Profil `production` di `eas.json` memakai `buildType: app-bundle` dan
`autoIncrement` untuk `versionCode`. Hasilnya berkas `.aab` yang siap diunggah ke
Google Play Console. Kredensial signing dikelola EAS (atau gunakan keystore sendiri).

### Opsi B — Build lokal
Prasyarat: JDK 17, Android SDK + platform tools, `ANDROID_HOME` diset.
```bash
npx expo prebuild --platform android --clean
cd android
./gradlew assembleRelease   # APK
./gradlew bundleRelease     # AAB -> android/app/build/outputs/bundle/release/
```
Tambahkan keystore rilis di `android/app/build.gradle` atau lewat `~/.gradle/gradle.properties`
(`MYAPP_UPLOAD_STORE_FILE`, `..._PASSWORD`, `..._KEY_ALIAS`, `..._KEY_PASSWORD`).
Jangan commit keystore/password.

### Konfigurasi identitas
| Item | Nilai |
|---|---|
| Nama aplikasi | Memorix |
| Package Android | `com.memorix.flashcards` |
| Version | `1.0.0` (versionCode 1, naik otomatis via EAS) |
| Ikon adaptif | `assets/android-icon-foreground.png` + warna `#1F3A5F` |
| Splash | `assets/splash-icon.png` (terang/gelap) |
| Skema URL | `memorix://` |

Sebelum unggah: ganti `com.memorix.flashcards` jika sudah dipakai, siapkan ikon
512×512 untuk Play Store, minimal 2 screenshot, deskripsi, klasifikasi konten, dan
kebijakan privasi (boleh menyatakan “tidak ada data dikumpulkan”).

### Checklist Google Play
1. Build AAB bertanda tangan (EAS production).
2. Unggah ke jalur **Internal testing**, uji di perangkat nyata.
3. Isi **Data safety**: tidak ada data dikumpulkan/dibagikan; tidak ada enkripsi
   transfer (tidak ada transfer); data pengguna dihapus saat uninstall.
4. Klasifikasi konten & target audiens.
5. Isi kebijakan privasi (wajib karena menyebut akses notifikasi).
6. Promosikan ke production setelah review.

Aplikasi **belum dipublikasikan** ke Google Play.

---

## 10. Play Store Kit

Semua kebutuhan unggah Play Store ada di folder [`playstore/`](./playstore/README.md):
judul & deskripsi (en-US/id-ID), ikon 512, feature graphic, 7 screenshot ponsel,
5 screenshot tablet 7", 5 screenshot tablet 10", privacy
policy siap host, jawaban Data safety, content rating, permissions, dan checklist.
Regenerasi grafik dengan `npm run store:assets`.

## 11. Batasan yang Diketahui

1. **Belum diuji di perangkat/emulator** pada lingkungan pengembangan ini (tidak ada
   JDK/Android SDK). Yang sudah diverifikasi: TypeScript strict, ESLint, `expo-doctor`
   20/20, 94 test, bundling Android (`expo export`), dan `expo prebuild` (manifest,
   ikon adaptif, ikon notifikasi, splash tergenerasi benar). Lakukan smoke test di
   perangkat sebelum rilis.
2. **AAB belum digenerate** di sini (butuh JDK/Android SDK atau akun EAS).
3. Notifikasi lokal bersifat *best effort*; penghemat baterai OEM dapat menundanya.
   Tidak memakai exact alarm.
4. “Again” menjadwalkan kartu kembali **besok**, bukan diulang di sesi yang sama
   (mengikuti spesifikasi SM-2 pada brief).
5. Menghapus dek/kartu menghapus riwayat ulangannya (cascade), sehingga statistik
   historis ikut berkurang.
6. Impor bersifat merge, bukan restore penuh; tidak ada opsi “hapus semua lalu impor”.
7. Tag bersifat global dan disimpan huruf kecil; tidak ada manajemen tag terpusat.
8. Ekspor CSV tidak menyertakan riwayat ulangan atau jadwal SM-2 (gunakan JSON).
9. Target utama Android. Web tidak diaktifkan karena SQLite web memerlukan setup
   WASM/COOP-COEP tambahan.
10. Tidak ada enkripsi database lokal (SQLite biasa di sandbox aplikasi). Untuk data
    sangat sensitif, pertimbangkan enkripsi tingkat aplikasi di masa depan.

---

## 12. Troubleshooting

| Gejala | Solusi |
|---|---|
| `Unable to resolve module` setelah ubah dependency | `npm run start:clear` |
| Error “Gagal menyiapkan basis data lokal” | Tutup buka aplikasi; jika tetap, uninstall lalu install ulang (data lokal terhapus) |
| Notifikasi tidak muncul | Pastikan izin Android diaktifkan; matikan penghemat baterai untuk Memorix; buka Pengaturan → Pengingat → Terapkan jadwal |
| Test database gagal build `better-sqlite3` | Gunakan Node 20/22/24 dengan build tools; atau `npm rebuild better-sqlite3` |
| Ikon/ splash tidak berubah | Jalankan `npx expo prebuild --clean` atau build ulang development client |

---

## 13. Lisensi & Privasi

Kode ini dibuat untuk keperluan aplikasi Memorix. Data pengguna tidak pernah
dikirim ke mana pun: tidak ada API, SDK analitik, crash reporter, atau iklan.
