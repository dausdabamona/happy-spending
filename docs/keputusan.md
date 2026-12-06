# Dokumen Keputusan — Happy Spending

Versi: 2 (6 Des 2026) — keputusan teknis dikunci (React)
Status: Versi 0.1.1 terbit — semua tahap versi pertama selesai

## 1. Tujuan

Happy Spending adalah aplikasi latihan rasa berlimpah. Setiap hari pengguna menerima saldo uang khayalan dan membelanjakannya sampai habis dalam imajinasi. Saldo naik setiap hari, sehingga pengguna terbiasa memegang, merencanakan, dan mensyukuri uang dalam jumlah makin besar.

## 2. Keputusan yang dikunci

| No | Keputusan | Isi |
|----|-----------|-----|
| K-01 | Jenis uang | Uang khayalan. Tidak terhubung ke rekening atau aplikasi keuangan mana pun. |
| K-02 | Pola saldo | Dipilih di Pengaturan: **Tambah tetap** (saldo = dasar × nomor hari) atau **Berlipat ganda** (saldo = dasar × pengali^(nomor hari − 1)). |
| K-03 | Dasar & pengali | Bisa diubah. Bawaan: dasar Rp1.000.000, pengali 2. |
| K-04 | Wajib habis | Hari berikutnya terkunci sampai sisa saldo hari ini tepat Rp0. Belanja tidak boleh melebihi sisa saldo. |
| K-05 | Satuan hari | Hari kalender. Satu tanggal hanya membuka satu hari belanja. Hari ke-N+1 terbuka pada tanggal berikutnya, setelah hari ke-N habis. |
| K-06 | Tanggal terlewat | Nomor hari bertambah hanya karena hari selesai, bukan karena tanggal berlalu. Hari yang belum habis tetap bisa diselesaikan pada tanggal berikutnya. |
| K-07 | Reset putaran | Pengguna bisa mereset kapan saja, kembali ke hari 1. Riwayat putaran lama disimpan sebagai arsip. |
| K-08 | Angka besar | Saldo ditampilkan dengan satuan (rb, jt, M, T). Perhitungan memakai bilangan bulat besar (BigInt) agar pola berlipat ganda tetap akurat. |
| K-09 | Isian belanja | Nama barang (wajib), harga (wajib), kategori (wajib), catatan rasa (opsional). |
| K-10 | Kategori | Bawaan: Keluarga, Sedekah, Ibadah/Umroh, Rumah, Kendaraan, Usaha, Diri sendiri. Pengguna bisa menambah, mengganti nama, dan menghapus kategori yang belum dipakai. |
| K-11 | Nama aplikasi | **Happy Spending** (ejaan Inggris). Teks antarmuka berbahasa Indonesia. |
| K-12 | Bentuk | APK Android, offline penuh, data tersimpan di HP. |
| K-13 | Tampilan | Tema terang (teal–gading), ramah HP spesifikasi rendah. |

## 3. Keputusan teknis (dikunci 6 Des 2026)

| No | Keputusan | Alasan | Alternatif yang ditolak |
|----|-----------|--------|-------------------------|
| T-01 | React + Vite + TypeScript, dibungkus Capacitor jadi APK | Sudah dikuasai; bisa diuji di browser sebelum build; perkiraan token ±60–100 rb | Kotlin (Jetpack Compose): APK lebih kecil dan ringan, tetapi ±1,5–2× token dan perbaikan build bolak-balik lewat GitHub Actions |
| T-02 | Penyimpanan Dexie (IndexedDB) | Sederhana, offline, cukup untuk data kecil | SQLite Capacitor: lebih kokoh, tetapi tambah plugin |
| T-03 | APK dibangun lewat GitHub Actions | Tidak perlu Android Studio di komputer | Build manual di laptop |
| T-04 | Repositori publik `dausdabamona/happy-spending` (akun pribadi) | Akses Claude ke akun anugrahsejahtera tidak berhasil diatur; publik disetujui Pak Fir karena aplikasi sederhana untuk siapa saja (risiko kunci tanda tangan di repo publik diterima), 6 Des 2026 | Akun bisnis anugrahsejahtera; repositori privat |
| T-05 | Folder `android/` tidak disimpan di repo; dibuat ulang oleh Capacitor di setiap build | Repo tetap kecil; tidak perlu Node 24 / Android SDK di komputer | Menyimpan folder android di repo |
| T-06 | APK ditandatangani kunci tetap `ci/debug.keystore` | APK baru bisa memperbarui yang lama tanpa menghapus data | Kunci acak tiap build (harus hapus aplikasi tiap update) |
| T-07 | APK terbit otomatis di halaman Releases setiap push ke `main` | Mudah diunduh dari HP | Unduh dari artefak Actions (berupa zip) |

## 4. Layar versi pertama

1. **Hari Ini**: nomor hari, saldo hari ini, sisa saldo (bilah kemajuan), tombol "Belanja".
2. **Form Belanja**: nama barang, harga (tombol cepat "Habiskan sisa"), kategori, catatan rasa.
3. **Daftar Belanja Hari Ini**: bisa diubah atau dihapus selama hari belum selesai.
4. **Hari Selesai**: muncul saat sisa Rp0; ringkasan per kategori dan ajakan bersyukur.
5. **Riwayat**: daftar hari dan putaran yang sudah lewat.
6. **Pengaturan**: pola saldo, dasar, pengali, kategori, reset putaran.

## 5. Di luar cakupan versi pertama

- Foto barang
- Pengingat/notifikasi harian
- Cadangan data ke luar HP
- Rilis Google Play

## 6. Tahapan kerja

| Tahap | Isi | Gerbang |
|-------|-----|---------|
| 0 | Dokumen ini disetujui | LANJUT |
| 1 | Kerangka proyek + model data + aturan hitung saldo + uji | LANJUT |
| 2 | Layar Hari Ini, Form Belanja, Daftar Belanja | LANJUT |
| 3 | Hari Selesai, Riwayat, Pengaturan, Reset | LANJUT |
| 4 | Build APK lewat GitHub Actions + uji di HP | Selesai |

## 7. Catatan pelaksanaan

| Tanggal | Tahap | Catatan |
|---------|-------|---------|
| 6 Des 2026 | 1 | Kerangka proyek, model data (pengaturan, putaran, hari, belanja, kategori), aturan saldo, 31 uji lulus. |
| 6 Des 2026 | 1 | Keputusan tambahan **K-14**: saldo hari dibekukan saat hari dibuka; perubahan pengaturan berlaku mulai hari berikutnya. |
| 6 Des 2026 | 1 | Keputusan tambahan **K-15**: batas pengali 2–10, dasar minimal Rp1.000. |
| 6 Des 2026 | 2 | Layar Hari Ini, Form Belanja (tombol "Habiskan sisa", harga bertitik otomatis), Daftar Belanja; uji di browser ukuran HP lulus. |
| 6 Des 2026 | 2 | Pesan sementara "saldo habis" di layar Hari Ini; layar Hari Selesai lengkap menyusul di Tahap 3. |
| 6 Des 2026 | 3 | Hari Selesai (ringkasan per kategori + saldo besok), Riwayat (per putaran, rincian per hari), Pengaturan (pola, dasar, pengali, contoh H1–H5, kategori, reset), navigasi bawah 3 tab; 33 uji lulus; uji alur lintas tanggal di browser lulus. |
| 6 Des 2026 | 4 | Build pertama GitHub Actions lulus (uji + build); APK `HappySpending-0.1.1.apk` (4,7 MB) terbit di Releases v0.1.1. |
