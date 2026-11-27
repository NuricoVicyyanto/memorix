# Memorix — Play Store release checklist

Checklist ini mengikuti urutan menu di Google Play Console.

## A. Sebelum build

- [ ] Ganti `https://your-domain.com/memorix/privacy` dengan URL kebijakan privasi asli.
- [ ] Ganti `support@your-domain.com` dengan email dukungan asli.
- [ ] Ganti `Your Name / Your Studio` di dokumen kebijakan.
- [ ] Pastikan `app.json` dan `playstore/metadata/app.json` sama:
  - [ ] `name` = Memorix
  - [ ] `android.package` = `com.memorix.flashcards`
  - [ ] `version` = 1.0.0
  - [ ] `versionCode` = 1 (EAS menaikkan otomatis untuk build berikutnya)
- [ ] Nama package belum dipakai aplikasi lain di Play (cek Play Console).
- [ ] Ikon & splash sudah sesuai: `assets/icon.png`, `assets/android-icon-*.png`,
      `assets/splash-icon.png`.
- [ ] Screenshot mockup sudah diganti screenshot perangkat asli (disarankan).
- [ ] Tidak ada placeholder/teks uji di aplikasi.

## B. Quality gates

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run export:android
npx expo-doctor
```
- [ ] Semua perintah lolos (saat ini: 94 test / 13 suite, doctor 20/20).
- [ ] Smoke test di perangkat:
  - [ ] Buat/edit/hapus dek & kartu
  - [ ] Ulangi kartu, nilai Again/Hard/Good/Easy
  - [ ] Tutup-buka aplikasi, data tetap ada
  - [ ] Ekspor JSON & CSV, impor kembali
  - [ ] Aktifkan pengingat (Android 13+: izin notifikasi)
  - [ ] Mode terang & gelap
  - [ ] Mode pesawat: semua fitur tetap berjalan

## C. Build

- [ ] `eas login`
- [ ] `eas build --platform android --profile production`
- [ ] Unduh AAB, simpan arsip build + mapping file (jika ada).
- [ ] Catat versionCode build.

## D. Play Console — setup aplikasi

- [ ] Create app: Memorix, English (US), App, Free.
- [ ] Isi **Store settings**: category Education, contact email, website (opsional).
- [ ] Isi **Store listing** (en-US):
  - [ ] App name → `metadata/en-US/title.txt`
  - [ ] Short description → `metadata/en-US/short-description.txt`
  - [ ] Full description → `metadata/en-US/full-description.txt`
  - [ ] App icon → `graphics/icon-512.png`
  - [ ] Feature graphic → `graphics/feature-graphic-1024x500.png`
  - [ ] Phone screenshots → `graphics/phone/01-home.png` … `07-onboarding.png`
- [ ] Tablet 7" screenshots → `graphics/tablet/7-inch/01-home.png` … `05-insights.png`
- [ ] Tablet 10" screenshots → `graphics/tablet/10-inch/01-home.png` … `05-insights.png`
- [ ] Tambahkan listing `id-ID` (opsional) dari `metadata/id-ID/`.
- [ ] Cek pratinjau di berbagai ukuran layar.

## E. Play Console — App content

- [ ] Privacy policy URL aktif dan dapat dibuka tanpa login.
- [ ] Ads: **No**.
- [ ] Content rating: isi kuesioner sesuai `policy/content-rating.md`.
- [ ] Target audience: 13+, not designed for children.
- [ ] Data safety: No data collected, no data shared (`policy/data-safety.md`).
- [ ] Government apps: No.
- [ ] Financial features: No.
- [ ] Health: No.
- [ ] News: No.
- [ ] App access: all functionality available without restrictions.
- [ ] Permissions declaration: tidak ada izin sensitif (lokasi/kamera/mikrofon).

## F. Testing

- [ ] Internal testing → upload AAB → tambahkan tester.
- [ ] Pasang dari Play (bukan sideload) di minimal 2 perangkat / 1 emulator.
- [ ] Ulangi smoke test bagian B.
- [ ] Periksa crash/ANR di Play Console (Android vitals).
- [ ] Minta 1–2 orang mencoba dan menilai kejelasan UI.

## G. Production

- [ ] Promote build yang sudah lolos internal testing.
- [ ] Release notes:
  - [ ] en-US → `metadata/en-US/release-notes.txt`
  - [ ] id-ID → `metadata/id-ID/release-notes.txt`
- [ ] Review semua deklarasi & peringatan Play Console.
- [ ] Rollout bertahap (20% → 50% → 100%).
- [ ] Pantau crash, rating, dan ulasan 48 jam pertama.

## H. Setelah rilis

- [ ] Jawab ulasan pengguna.
- [ ] Arsipkan AAB + screenshot + teks listing per versi.
- [ ] Siapkan alur update: naikkan versionName/versionCode, perbarui release notes.
- [ ] Jika mengubah kebijakan privasi, perbarui tanggal dan URL.

## Risiko umum ditolak

- Privacy policy URL kosong/tidak dapat diakses.
- Data safety tidak konsisten dengan perilaku aplikasi.
- Screenshot menampilkan fitur yang tidak ada.
- Klaim "offline" tetapi aplikasi meminta login.
- Ikon bukan 512×512 atau feature graphic bukan 1024×500.
- Target audience anak-anak tanpa memenuhi Families policy.
- Meminta izin sensitif yang tidak dijelaskan.

## Status saat ini

- Aplikasi: siap build, belum diuji di perangkat pada environment ini.
- AAB: belum digenerate (tidak ada JDK/Android SDK; gunakan EAS).
- Play Store: **belum dipublikasikan**.
