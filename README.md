# Happy Spending

Aplikasi latihan rasa berlimpah: setiap hari ada saldo uang khayalan yang wajib dibelanjakan sampai habis, dan saldonya naik setiap hari.

Keputusan desain: lihat `docs/keputusan.md`.

## Perintah

- `npm install` — pasang dependensi
- `npm run dev` — jalankan di browser
- `npm test` — jalankan uji
- `npm run build` — build web ke `dist/`

## Struktur

- `src/domain/` — aturan murni: hitung saldo, format rupiah, status hari
- `src/data/` — basis data Dexie dan layanan (satu-satunya pintu baca/tulis)
- `tests/` — uji Vitest
