// Aturan hitung saldo harian (K-02, K-03) dan format angka rupiah (K-08).
// Semua nilai uang memakai BigInt agar pola berlipat ganda tetap tepat.

export type Pola = 'tambah' | 'lipat';

export interface Pengaturan {
  pola: Pola;
  dasar: bigint; // saldo hari ke-1, dalam rupiah
  pengali: bigint; // hanya dipakai pola 'lipat'
}

export const PENGATURAN_BAWAAN: Pengaturan = {
  pola: 'tambah',
  dasar: 1_000_000n,
  pengali: 2n,
};

/** Saldo untuk hari ke-`nomor` (mulai dari 1). */
export function saldoHari(p: Pengaturan, nomor: number): bigint {
  if (!Number.isInteger(nomor) || nomor < 1) {
    throw new Error('Nomor hari harus bilangan bulat mulai dari 1');
  }
  if (p.pola === 'tambah') {
    return p.dasar * BigInt(nomor);
  }
  return p.dasar * p.pengali ** BigInt(nomor - 1);
}

/** Memeriksa pengaturan; mengembalikan pesan kesalahan atau null bila sah. */
export function periksaPengaturan(p: Pengaturan): string | null {
  if (p.dasar < 1_000n) return 'Dasar saldo minimal Rp1.000';
  if (p.pola === 'lipat' && p.pengali < 2n) return 'Pengali minimal 2';
  if (p.pola === 'lipat' && p.pengali > 10n) return 'Pengali maksimal 10';
  return null;
}

/** Format lengkap: 1500000n → "Rp1.500.000". */
export function formatRupiah(nilai: bigint): string {
  const negatif = nilai < 0n;
  const angka = (negatif ? -nilai : nilai).toString();
  const bertitik = angka.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negatif ? '-' : ''}Rp${bertitik}`;
}

const SATUAN: { nilai: bigint; label: string }[] = [
  { nilai: 10n ** 33n, label: 'desiliun' },
  { nilai: 10n ** 30n, label: 'noniliun' },
  { nilai: 10n ** 27n, label: 'oktiliun' },
  { nilai: 10n ** 24n, label: 'septiliun' },
  { nilai: 10n ** 21n, label: 'sekstiliun' },
  { nilai: 10n ** 18n, label: 'kuintiliun' },
  { nilai: 10n ** 15n, label: 'kuadriliun' },
  { nilai: 10n ** 12n, label: 'T' },
  { nilai: 10n ** 9n, label: 'M' },
  { nilai: 10n ** 6n, label: 'jt' },
  { nilai: 10n ** 3n, label: 'rb' },
];

/**
 * Format singkat untuk angka besar: 1500000n → "Rp1,5 jt".
 * Satu angka desimal, dibulatkan ke bawah agar tidak melebihi nilai asli.
 */
export function formatSingkat(nilai: bigint): string {
  const negatif = nilai < 0n;
  const mutlak = negatif ? -nilai : nilai;
  const awalan = negatif ? '-Rp' : 'Rp';
  for (const s of SATUAN) {
    if (mutlak >= s.nilai) {
      const bulat = mutlak / s.nilai;
      const desimal = ((mutlak % s.nilai) * 10n) / s.nilai;
      const bulatTeks = bulat.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      const teks = desimal === 0n ? bulatTeks : `${bulatTeks},${desimal}`;
      return `${awalan}${teks} ${s.label}`;
    }
  }
  return `${awalan}${mutlak.toString()}`;
}

/** Membaca isian harga: "1.500.000" atau "Rp 1500000" → 1500000n; tidak sah → null. */
export function bacaRupiah(teks: string): bigint | null {
  const bersih = teks.replace(/rp/gi, '').replace(/[\s.]/g, '');
  if (!/^\d+$/.test(bersih)) return null;
  return BigInt(bersih);
}
