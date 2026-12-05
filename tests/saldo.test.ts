import { describe, expect, it } from 'vitest';
import {
  bacaRupiah,
  formatRupiah,
  formatSingkat,
  periksaPengaturan,
  saldoHari,
  type Pengaturan,
} from '../src/domain/saldo';
import { periksaHarga, statusHari, tanggalSetempat } from '../src/domain/hari';

const tambah: Pengaturan = { pola: 'tambah', dasar: 1_000_000n, pengali: 2n };
const lipat: Pengaturan = { pola: 'lipat', dasar: 1_000_000n, pengali: 2n };

describe('saldoHari (K-02, K-03)', () => {
  it('tambah tetap: 1 jt, 2 jt, 3 jt', () => {
    expect([1, 2, 3].map((n) => saldoHari(tambah, n))).toEqual([1_000_000n, 2_000_000n, 3_000_000n]);
  });

  it('berlipat ganda: 1 jt, 2 jt, 4 jt, 8 jt', () => {
    expect([1, 2, 3, 4].map((n) => saldoHari(lipat, n))).toEqual([
      1_000_000n,
      2_000_000n,
      4_000_000n,
      8_000_000n,
    ]);
  });

  it('dasar dan pengali bisa diubah', () => {
    expect(saldoHari({ pola: 'lipat', dasar: 500_000n, pengali: 3n }, 3)).toBe(4_500_000n);
    expect(saldoHari({ pola: 'tambah', dasar: 250_000n, pengali: 2n }, 4)).toBe(1_000_000n);
  });

  it('berlipat ganda tetap tepat di hari ke-100 (K-08)', () => {
    expect(saldoHari(lipat, 100)).toBe(1_000_000n * 2n ** 99n);
  });

  it('menolak nomor hari tidak sah', () => {
    expect(() => saldoHari(tambah, 0)).toThrow();
    expect(() => saldoHari(tambah, 1.5)).toThrow();
  });

  it('memeriksa pengaturan', () => {
    expect(periksaPengaturan(tambah)).toBeNull();
    expect(periksaPengaturan({ ...tambah, dasar: 500n })).toMatch(/minimal/);
    expect(periksaPengaturan({ ...lipat, pengali: 1n })).toMatch(/Pengali minimal/);
    expect(periksaPengaturan({ ...lipat, pengali: 11n })).toMatch(/maksimal/);
  });
});

describe('format & baca rupiah (K-08)', () => {
  it('format lengkap', () => {
    expect(formatRupiah(1_500_000n)).toBe('Rp1.500.000');
    expect(formatRupiah(0n)).toBe('Rp0');
    expect(formatRupiah(999n)).toBe('Rp999');
  });

  it('format singkat', () => {
    expect(formatSingkat(500n)).toBe('Rp500');
    expect(formatSingkat(1_000_000n)).toBe('Rp1 jt');
    expect(formatSingkat(1_500_000n)).toBe('Rp1,5 jt');
    expect(formatSingkat(2_000_000_000n)).toBe('Rp2 M');
    expect(formatSingkat(1_073_741_824_000_000n)).toBe('Rp1 kuadriliun');
    expect(formatSingkat(1_250_000_000_000n)).toBe('Rp1,2 T');
    expect(formatSingkat(999_999n)).toBe('Rp999,9 rb');
  });

  it('baca isian harga', () => {
    expect(bacaRupiah('1.500.000')).toBe(1_500_000n);
    expect(bacaRupiah('Rp 250000')).toBe(250_000n);
    expect(bacaRupiah('12a')).toBeNull();
    expect(bacaRupiah('')).toBeNull();
  });
});

describe('aturan hari (K-04, K-05)', () => {
  it('status hari', () => {
    expect(statusHari({ saldo: 10n, terpakai: 5n }, '2026-12-06')).toBe('berjalan');
    expect(statusHari({ saldo: 10n, terpakai: 10n, tanggalSelesai: '2026-12-06' }, '2026-12-06')).toBe(
      'selesai-tunggu-besok',
    );
    expect(statusHari({ saldo: 10n, terpakai: 10n, tanggalSelesai: '2026-12-06' }, '2026-12-07')).toBe(
      'siap-hari-baru',
    );
  });

  it('periksa harga', () => {
    expect(periksaHarga(100n, 100n)).toBeNull();
    expect(periksaHarga(0n, 100n)).toMatch(/lebih dari Rp0/);
    expect(periksaHarga(101n, 100n)).toMatch(/melebihi/);
    expect(periksaHarga(150n, 100n, 50n)).toBeNull();
  });

  it('tanggal setempat', () => {
    expect(tanggalSetempat(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
