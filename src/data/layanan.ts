// Layanan aplikasi: satu-satunya pintu baca/tulis data.
// Setiap fungsi menerima `hariIni` ("YYYY-MM-DD") agar mudah diuji.
import {
  HappyDB,
  KATEGORI_BAWAAN,
  type BelanjaRow,
  type HariRow,
  type KategoriRow,
  type PutaranRow,
} from './db';
import {
  PENGATURAN_BAWAAN,
  periksaPengaturan,
  saldoHari,
  type Pengaturan,
} from '../domain/saldo';
import { periksaHarga, sisaSaldo, statusHari, type StatusHari } from '../domain/hari';

export class KesalahanAturan extends Error {}

export interface HariAktif {
  hari: HariRow;
  saldo: bigint;
  terpakai: bigint;
  sisa: bigint;
  status: StatusHari;
}

export interface TotalKategori {
  kategoriId: number;
  nama: string;
  total: bigint;
  jumlah: number;
}

export interface RingkasPutaran {
  putaran: PutaranRow;
  hari: HariRow[]; // urut dari hari terbaru
}

export interface IsianBelanja {
  nama: string;
  harga: bigint;
  kategoriId: number;
  catatan?: string;
}

export function buatLayanan(db: HappyDB) {
  async function pastikanAwal(hariIni: string): Promise<void> {
    await db.transaction('rw', db.pengaturan, db.kategori, db.putaran, async () => {
      if (!(await db.pengaturan.get('utama'))) {
        await db.pengaturan.put({
          id: 'utama',
          pola: PENGATURAN_BAWAAN.pola,
          dasar: PENGATURAN_BAWAAN.dasar.toString(),
          pengali: PENGATURAN_BAWAAN.pengali.toString(),
        });
      }
      if ((await db.kategori.count()) === 0) {
        await db.kategori.bulkAdd(KATEGORI_BAWAAN.map((nama, i) => ({ nama, urutan: i })));
      }
      if ((await db.putaran.where('aktif').equals(1).count()) === 0) {
        await db.putaran.add({ tanggalMulai: hariIni, aktif: 1 });
      }
    });
  }

  async function ambilPengaturan(): Promise<Pengaturan> {
    const r = await db.pengaturan.get('utama');
    if (!r) return PENGATURAN_BAWAAN;
    return { pola: r.pola, dasar: BigInt(r.dasar), pengali: BigInt(r.pengali) };
  }

  /** Pengaturan baru berlaku mulai hari yang dibuka berikutnya. */
  async function simpanPengaturan(p: Pengaturan): Promise<void> {
    const salah = periksaPengaturan(p);
    if (salah) throw new KesalahanAturan(salah);
    await db.pengaturan.put({
      id: 'utama',
      pola: p.pola,
      dasar: p.dasar.toString(),
      pengali: p.pengali.toString(),
    });
  }

  async function putaranAktifId(): Promise<number> {
    const p = await db.putaran.where('aktif').equals(1).first();
    if (!p?.id) throw new Error('Putaran aktif belum ada; panggil pastikanAwal dulu');
    return p.id;
  }

  async function hariTerakhir(putaranId: number): Promise<HariRow | undefined> {
    return db.hari.where('[putaranId+nomor]').between([putaranId, 0], [putaranId, Infinity]).last();
  }

  function keHariAktif(h: HariRow, hariIni: string): HariAktif {
    const ringkas = {
      saldo: BigInt(h.saldo),
      terpakai: BigInt(h.terpakai),
      tanggalSelesai: h.tanggalSelesai,
    };
    return {
      hari: h,
      saldo: ringkas.saldo,
      terpakai: ringkas.terpakai,
      sisa: sisaSaldo(ringkas),
      status: statusHari(ringkas, hariIni),
    };
  }

  /**
   * Hari yang sedang berlaku. Membuka hari 1 bila putaran masih kosong,
   * dan membuka hari berikutnya bila hari terakhir selesai pada tanggal sebelumnya.
   */
  async function ambilHariIni(hariIni: string): Promise<HariAktif> {
    return db.transaction('rw', db.hari, db.putaran, db.pengaturan, async () => {
      const putaranId = await putaranAktifId();
      const akhir = await hariTerakhir(putaranId);
      if (akhir && keHariAktif(akhir, hariIni).status !== 'siap-hari-baru') {
        return keHariAktif(akhir, hariIni);
      }
      const nomor = akhir ? akhir.nomor + 1 : 1;
      const p = await ambilPengaturan();
      const baru: HariRow = {
        putaranId,
        nomor,
        tanggalBuka: hariIni,
        saldo: saldoHari(p, nomor).toString(),
        terpakai: '0',
      };
      baru.id = await db.hari.add(baru);
      return keHariAktif(baru, hariIni);
    });
  }

  async function hariBerjalan(hariId: number): Promise<HariRow> {
    const h = await db.hari.get(hariId);
    if (!h) throw new KesalahanAturan('Hari tidak ditemukan');
    if (h.tanggalSelesai) throw new KesalahanAturan('Hari ini sudah selesai dan terkunci');
    const putaranId = await putaranAktifId();
    if (h.putaranId !== putaranId) throw new KesalahanAturan('Hari ini milik putaran yang sudah diarsipkan');
    return h;
  }

  async function periksaIsian(isi: IsianBelanja): Promise<void> {
    if (!isi.nama.trim()) throw new KesalahanAturan('Nama barang wajib diisi');
    if (!(await db.kategori.get(isi.kategoriId))) throw new KesalahanAturan('Kategori tidak ditemukan');
  }

  async function perbaruiTerpakai(h: HariRow, terpakaiBaru: bigint, hariIni: string): Promise<void> {
    const selesai = terpakaiBaru === BigInt(h.saldo);
    await db.hari.update(h.id!, {
      terpakai: terpakaiBaru.toString(),
      tanggalSelesai: selesai ? hariIni : undefined,
    });
  }

  async function tambahBelanja(hariId: number, isi: IsianBelanja, hariIni: string): Promise<number> {
    return db.transaction('rw', db.hari, db.belanja, db.kategori, db.putaran, async () => {
      const h = await hariBerjalan(hariId);
      await periksaIsian(isi);
      const terpakai = BigInt(h.terpakai);
      const salah = periksaHarga(isi.harga, BigInt(h.saldo) - terpakai);
      if (salah) throw new KesalahanAturan(salah);
      const id = await db.belanja.add({
        hariId,
        nama: isi.nama.trim(),
        harga: isi.harga.toString(),
        kategoriId: isi.kategoriId,
        catatan: (isi.catatan ?? '').trim(),
        dibuat: Date.now(),
      });
      await perbaruiTerpakai(h, terpakai + isi.harga, hariIni);
      return id;
    });
  }

  async function ubahBelanja(belanjaId: number, isi: IsianBelanja, hariIni: string): Promise<void> {
    await db.transaction('rw', db.hari, db.belanja, db.kategori, db.putaran, async () => {
      const lama = await db.belanja.get(belanjaId);
      if (!lama) throw new KesalahanAturan('Belanja tidak ditemukan');
      const h = await hariBerjalan(lama.hariId);
      await periksaIsian(isi);
      const terpakai = BigInt(h.terpakai);
      const hargaLama = BigInt(lama.harga);
      const salah = periksaHarga(isi.harga, BigInt(h.saldo) - terpakai, hargaLama);
      if (salah) throw new KesalahanAturan(salah);
      await db.belanja.update(belanjaId, {
        nama: isi.nama.trim(),
        harga: isi.harga.toString(),
        kategoriId: isi.kategoriId,
        catatan: (isi.catatan ?? '').trim(),
      });
      await perbaruiTerpakai(h, terpakai - hargaLama + isi.harga, hariIni);
    });
  }

  async function hapusBelanja(belanjaId: number, hariIni: string): Promise<void> {
    await db.transaction('rw', db.hari, db.belanja, db.putaran, async () => {
      const lama = await db.belanja.get(belanjaId);
      if (!lama) throw new KesalahanAturan('Belanja tidak ditemukan');
      const h = await hariBerjalan(lama.hariId);
      await db.belanja.delete(belanjaId);
      await perbaruiTerpakai(h, BigInt(h.terpakai) - BigInt(lama.harga), hariIni);
    });
  }

  async function daftarBelanja(hariId: number): Promise<BelanjaRow[]> {
    return db.belanja.where('hariId').equals(hariId).sortBy('dibuat');
  }

  /** Total belanja per kategori untuk satu hari, urut dari yang terbesar. */
  async function ringkasanKategori(hariId: number): Promise<TotalKategori[]> {
    const [daftar, kategori] = await Promise.all([daftarBelanja(hariId), db.kategori.toArray()]);
    const nama = new Map(kategori.map((k) => [k.id!, k.nama]));
    const peta = new Map<number, TotalKategori>();
    for (const b of daftar) {
      const t = peta.get(b.kategoriId) ?? {
        kategoriId: b.kategoriId,
        nama: nama.get(b.kategoriId) ?? '—',
        total: 0n,
        jumlah: 0,
      };
      t.total += BigInt(b.harga);
      t.jumlah += 1;
      peta.set(b.kategoriId, t);
    }
    return [...peta.values()].sort((a, b) => (a.total === b.total ? 0 : a.total > b.total ? -1 : 1));
  }

  /** Riwayat semua putaran (aktif lebih dulu, lalu arsip terbaru), masing-masing dengan harinya. */
  async function riwayat(): Promise<RingkasPutaran[]> {
    const semua = await db.putaran.toArray();
    semua.sort((a, b) => b.aktif - a.aktif || b.id! - a.id!);
    return Promise.all(
      semua.map(async (putaran) => ({
        putaran,
        hari: (await db.hari.where('putaranId').equals(putaran.id!).toArray()).sort((a, b) => b.nomor - a.nomor),
      })),
    );
  }

  /** K-07: arsipkan putaran aktif dan mulai lagi dari hari 1 pada tanggal yang sama. */
  async function resetPutaran(hariIni: string): Promise<void> {
    await db.transaction('rw', db.putaran, async () => {
      const id = await putaranAktifId();
      await db.putaran.update(id, { aktif: 0, tanggalReset: hariIni });
      await db.putaran.add({ tanggalMulai: hariIni, aktif: 1 });
    });
  }

  async function daftarKategori(): Promise<KategoriRow[]> {
    return db.kategori.orderBy('urutan').toArray();
  }

  async function tambahKategori(nama: string): Promise<number> {
    const bersih = nama.trim();
    if (!bersih) throw new KesalahanAturan('Nama kategori wajib diisi');
    return db.transaction('rw', db.kategori, async () => {
      if (await db.kategori.where('nama').equalsIgnoreCase(bersih).count()) {
        throw new KesalahanAturan('Kategori dengan nama ini sudah ada');
      }
      const akhir = await db.kategori.orderBy('urutan').last();
      return db.kategori.add({ nama: bersih, urutan: (akhir?.urutan ?? -1) + 1 });
    });
  }

  async function ubahNamaKategori(id: number, nama: string): Promise<void> {
    const bersih = nama.trim();
    if (!bersih) throw new KesalahanAturan('Nama kategori wajib diisi');
    await db.transaction('rw', db.kategori, async () => {
      const sama = await db.kategori.where('nama').equalsIgnoreCase(bersih).first();
      if (sama && sama.id !== id) throw new KesalahanAturan('Kategori dengan nama ini sudah ada');
      await db.kategori.update(id, { nama: bersih });
    });
  }

  /** K-10: hanya kategori yang belum pernah dipakai yang bisa dihapus. */
  async function hapusKategori(id: number): Promise<void> {
    await db.transaction('rw', db.kategori, db.belanja, async () => {
      if (await db.belanja.where('kategoriId').equals(id).count()) {
        throw new KesalahanAturan('Kategori sudah dipakai dan tidak bisa dihapus');
      }
      await db.kategori.delete(id);
    });
  }

  return {
    pastikanAwal,
    ambilPengaturan,
    simpanPengaturan,
    ambilHariIni,
    tambahBelanja,
    ubahBelanja,
    hapusBelanja,
    daftarBelanja,
    ringkasanKategori,
    riwayat,
    resetPutaran,
    daftarKategori,
    tambahKategori,
    ubahNamaKategori,
    hapusKategori,
  };
}

export type Layanan = ReturnType<typeof buatLayanan>;
