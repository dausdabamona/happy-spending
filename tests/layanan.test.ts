import { beforeEach, describe, expect, it } from 'vitest';
import { HappyDB } from '../src/data/db';
import { buatLayanan, KesalahanAturan, type Layanan } from '../src/data/layanan';

const H1 = '2026-12-06';
const H2 = '2026-12-07';
const H3 = '2026-12-08';
const H5 = '2026-12-10';

let db: HappyDB;
let L: Layanan;
let kategoriId: number;

beforeEach(async () => {
  db = new HappyDB(`uji-${Math.random()}`);
  L = buatLayanan(db);
  await L.pastikanAwal(H1);
  kategoriId = (await L.daftarKategori())[0].id!;
});

const belanja = (harga: bigint, nama = 'Barang') => ({ nama, harga, kategoriId });

describe('awal aplikasi', () => {
  it('mengisi pengaturan, 7 kategori bawaan, dan putaran aktif', async () => {
    expect((await L.daftarKategori()).map((k) => k.nama)).toEqual([
      'Keluarga',
      'Sedekah',
      'Ibadah/Umroh',
      'Rumah',
      'Kendaraan',
      'Usaha',
      'Diri sendiri',
    ]);
    expect((await L.ambilPengaturan()).dasar).toBe(1_000_000n);
  });

  it('pastikanAwal aman dipanggil berulang', async () => {
    await L.pastikanAwal(H1);
    expect(await db.kategori.count()).toBe(7);
    expect(await db.putaran.count()).toBe(1);
  });
});

describe('alur hari (K-04, K-05, K-06)', () => {
  it('membuka hari 1 dengan saldo 1 jt', async () => {
    const a = await L.ambilHariIni(H1);
    expect(a.hari.nomor).toBe(1);
    expect(a.sisa).toBe(1_000_000n);
    expect(a.status).toBe('berjalan');
  });

  it('memanggil ambilHariIni berulang tidak membuka hari baru', async () => {
    const a = await L.ambilHariIni(H1);
    const b = await L.ambilHariIni(H1);
    expect(b.hari.id).toBe(a.hari.id);
  });

  it('belanja mengurangi sisa; tidak boleh melebihi sisa', async () => {
    const a = await L.ambilHariIni(H1);
    await L.tambahBelanja(a.hari.id!, belanja(400_000n), H1);
    expect((await L.ambilHariIni(H1)).sisa).toBe(600_000n);
    await expect(L.tambahBelanja(a.hari.id!, belanja(700_000n), H1)).rejects.toThrow(KesalahanAturan);
  });

  it('hari selesai saat sisa Rp0, lalu terkunci sampai besok', async () => {
    const a = await L.ambilHariIni(H1);
    await L.tambahBelanja(a.hari.id!, belanja(1_000_000n), H1);
    const b = await L.ambilHariIni(H1);
    expect(b.status).toBe('selesai-tunggu-besok');
    expect(b.hari.nomor).toBe(1);
    await expect(L.tambahBelanja(a.hari.id!, belanja(1n), H1)).rejects.toThrow(/terkunci/);
  });

  it('besoknya terbuka hari 2 dengan saldo 2 jt', async () => {
    const a = await L.ambilHariIni(H1);
    await L.tambahBelanja(a.hari.id!, belanja(1_000_000n), H1);
    const b = await L.ambilHariIni(H2);
    expect(b.hari.nomor).toBe(2);
    expect(b.saldo).toBe(2_000_000n);
  });

  it('hari yang belum habis tetap berlaku di tanggal berikutnya (K-06)', async () => {
    const a = await L.ambilHariIni(H1);
    await L.tambahBelanja(a.hari.id!, belanja(300_000n), H1);
    const b = await L.ambilHariIni(H5);
    expect(b.hari.nomor).toBe(1);
    expect(b.sisa).toBe(700_000n);
  });

  it('menyelesaikan hari yang tertunda di tanggal lain: hari berikutnya buka besoknya', async () => {
    const a = await L.ambilHariIni(H1);
    await L.tambahBelanja(a.hari.id!, belanja(1_000_000n), H2);
    expect((await L.ambilHariIni(H2)).status).toBe('selesai-tunggu-besok');
    expect((await L.ambilHariIni(H3)).hari.nomor).toBe(2);
  });

  it('ubah dan hapus belanja menyesuaikan sisa', async () => {
    const a = await L.ambilHariIni(H1);
    const id = await L.tambahBelanja(a.hari.id!, belanja(400_000n), H1);
    await L.ubahBelanja(id, belanja(900_000n, 'Barang baru'), H1);
    expect((await L.ambilHariIni(H1)).sisa).toBe(100_000n);
    await expect(L.ubahBelanja(id, belanja(1_000_001n), H1)).rejects.toThrow(/melebihi/);
    await L.hapusBelanja(id, H1);
    expect((await L.ambilHariIni(H1)).sisa).toBe(1_000_000n);
  });

  it('ubah belanja hingga sisa Rp0 menyelesaikan hari', async () => {
    const a = await L.ambilHariIni(H1);
    const id = await L.tambahBelanja(a.hari.id!, belanja(400_000n), H1);
    await L.ubahBelanja(id, belanja(1_000_000n), H1);
    expect((await L.ambilHariIni(H1)).status).toBe('selesai-tunggu-besok');
  });

  it('isian wajib: nama dan kategori', async () => {
    const a = await L.ambilHariIni(H1);
    await expect(L.tambahBelanja(a.hari.id!, belanja(1n, '  '), H1)).rejects.toThrow(/Nama/);
    await expect(
      L.tambahBelanja(a.hari.id!, { nama: 'X', harga: 1n, kategoriId: 9999 }, H1),
    ).rejects.toThrow(/Kategori/);
  });
});

describe('pengaturan & reset (K-02, K-03, K-07)', () => {
  it('pola berlipat ganda: hari 3 = 4 jt', async () => {
    await L.simpanPengaturan({ pola: 'lipat', dasar: 1_000_000n, pengali: 2n });
    for (const [tgl, saldo] of [
      [H1, 1_000_000n],
      [H2, 2_000_000n],
    ] as const) {
      const h = await L.ambilHariIni(tgl);
      await L.tambahBelanja(h.hari.id!, belanja(saldo), tgl);
    }
    expect((await L.ambilHariIni(H3)).saldo).toBe(4_000_000n);
  });

  it('perubahan pengaturan tidak mengubah saldo hari yang sudah dibuka', async () => {
    await L.ambilHariIni(H1);
    await L.simpanPengaturan({ pola: 'tambah', dasar: 5_000_000n, pengali: 2n });
    expect((await L.ambilHariIni(H1)).saldo).toBe(1_000_000n);
  });

  it('pengaturan tidak sah ditolak', async () => {
    await expect(L.simpanPengaturan({ pola: 'lipat', dasar: 1_000_000n, pengali: 1n })).rejects.toThrow(
      KesalahanAturan,
    );
  });

  it('reset kembali ke hari 1 dan mengarsipkan putaran lama', async () => {
    const a = await L.ambilHariIni(H1);
    await L.tambahBelanja(a.hari.id!, belanja(1_000_000n), H1);
    await L.ambilHariIni(H2);
    await L.resetPutaran(H2);
    const b = await L.ambilHariIni(H2);
    expect(b.hari.nomor).toBe(1);
    expect(b.saldo).toBe(1_000_000n);
    expect(await db.putaran.where('aktif').equals(0).count()).toBe(1);
    expect(await db.belanja.count()).toBe(1); // riwayat tetap ada
  });

  it('belanja di putaran lama tidak bisa diubah setelah reset', async () => {
    const a = await L.ambilHariIni(H1);
    const id = await L.tambahBelanja(a.hari.id!, belanja(100n), H1);
    await L.resetPutaran(H1);
    await expect(L.hapusBelanja(id, H1)).rejects.toThrow(/diarsipkan/);
  });
});

describe('kategori (K-10)', () => {
  it('tambah, ubah nama, tolak duplikat', async () => {
    const id = await L.tambahKategori('Pendidikan');
    await expect(L.tambahKategori('pendidikan')).rejects.toThrow(/sudah ada/);
    await L.ubahNamaKategori(id, 'Pendidikan Anak');
    expect((await L.daftarKategori()).at(-1)!.nama).toBe('Pendidikan Anak');
  });

  it('kategori terpakai tidak bisa dihapus; yang belum dipakai bisa', async () => {
    const a = await L.ambilHariIni(H1);
    await L.tambahBelanja(a.hari.id!, belanja(1n), H1);
    await expect(L.hapusKategori(kategoriId)).rejects.toThrow(/sudah dipakai/);
    const baru = await L.tambahKategori('Coba');
    await L.hapusKategori(baru);
    expect(await db.kategori.count()).toBe(7);
  });
});

describe('ringkasan & riwayat (Tahap 3)', () => {
  it('ringkasan per kategori, urut terbesar', async () => {
    const [k1, k2] = await L.daftarKategori();
    const a = await L.ambilHariIni(H1);
    await L.tambahBelanja(a.hari.id!, { nama: 'A', harga: 100_000n, kategoriId: k1.id! }, H1);
    await L.tambahBelanja(a.hari.id!, { nama: 'B', harga: 600_000n, kategoriId: k2.id! }, H1);
    await L.tambahBelanja(a.hari.id!, { nama: 'C', harga: 300_000n, kategoriId: k1.id! }, H1);
    const r = await L.ringkasanKategori(a.hari.id!);
    expect(r.map((x) => [x.nama, x.total, x.jumlah])).toEqual([
      ['Sedekah', 600_000n, 1],
      ['Keluarga', 400_000n, 2],
    ]);
  });

  it('riwayat: putaran aktif lebih dulu, hari terbaru di atas', async () => {
    const a = await L.ambilHariIni(H1);
    await L.tambahBelanja(a.hari.id!, belanja(1_000_000n), H1);
    await L.ambilHariIni(H2);
    await L.resetPutaran(H2);
    await L.ambilHariIni(H2);
    const r = await L.riwayat();
    expect(r).toHaveLength(2);
    expect(r[0].putaran.aktif).toBe(1);
    expect(r[0].hari.map((h) => h.nomor)).toEqual([1]);
    expect(r[1].hari.map((h) => h.nomor)).toEqual([2, 1]);
  });
});
