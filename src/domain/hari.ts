// Aturan hari belanja (K-04, K-05, K-06).
// Tanggal disimpan sebagai teks "YYYY-MM-DD" waktu setempat agar mudah dibandingkan.

/** Tanggal setempat hari ini dalam format "YYYY-MM-DD". */
export function tanggalSetempat(waktu: Date = new Date()): string {
  const y = waktu.getFullYear();
  const m = String(waktu.getMonth() + 1).padStart(2, '0');
  const d = String(waktu.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface RingkasHari {
  saldo: bigint;
  terpakai: bigint;
  tanggalSelesai?: string;
}

export type StatusHari =
  | 'berjalan' // sisa saldo masih ada, belanja dibuka
  | 'selesai-tunggu-besok' // sisa Rp0, hari berikutnya terbuka pada tanggal berikutnya
  | 'siap-hari-baru'; // sisa Rp0 dan tanggal sudah berganti

export function sisaSaldo(h: RingkasHari): bigint {
  return h.saldo - h.terpakai;
}

/** K-05 & K-06: nomor hari hanya naik setelah hari selesai, dan hanya pada tanggal berikutnya. */
export function statusHari(h: RingkasHari, hariIni: string): StatusHari {
  if (!h.tanggalSelesai) return 'berjalan';
  return h.tanggalSelesai < hariIni ? 'siap-hari-baru' : 'selesai-tunggu-besok';
}

/**
 * K-04: harga harus lebih dari Rp0 dan tidak melebihi sisa saldo.
 * `hargaLama` dipakai saat mengubah belanja yang sudah ada.
 */
export function periksaHarga(harga: bigint, sisa: bigint, hargaLama: bigint = 0n): string | null {
  if (harga <= 0n) return 'Harga harus lebih dari Rp0';
  if (harga > sisa + hargaLama) return 'Harga melebihi sisa saldo hari ini';
  return null;
}
