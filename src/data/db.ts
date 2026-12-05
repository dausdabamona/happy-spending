// Basis data lokal (T-02: Dexie/IndexedDB). Nilai uang disimpan sebagai teks
// angka (mis. "1000000") lalu diubah ke BigInt saat dipakai.
import Dexie, { type Table } from 'dexie';
import type { Pola } from '../domain/saldo';

export interface PengaturanRow {
  id: 'utama';
  pola: Pola;
  dasar: string;
  pengali: string;
}

export interface PutaranRow {
  id?: number;
  tanggalMulai: string;
  tanggalReset?: string; // terisi bila putaran sudah diarsipkan (K-07)
  aktif: 0 | 1;
}

export interface HariRow {
  id?: number;
  putaranId: number;
  nomor: number;
  tanggalBuka: string;
  saldo: string; // dibekukan saat hari dibuka; perubahan pengaturan berlaku hari berikutnya
  terpakai: string;
  tanggalSelesai?: string;
}

export interface BelanjaRow {
  id?: number;
  hariId: number;
  nama: string;
  harga: string;
  kategoriId: number;
  catatan: string;
  dibuat: number; // epoch ms
}

export interface KategoriRow {
  id?: number;
  nama: string;
  urutan: number;
}

export class HappyDB extends Dexie {
  pengaturan!: Table<PengaturanRow, 'utama'>;
  putaran!: Table<PutaranRow, number>;
  hari!: Table<HariRow, number>;
  belanja!: Table<BelanjaRow, number>;
  kategori!: Table<KategoriRow, number>;

  constructor(nama = 'happy-spending') {
    super(nama);
    this.version(1).stores({
      pengaturan: 'id',
      putaran: '++id, aktif',
      hari: '++id, putaranId, [putaranId+nomor]',
      belanja: '++id, hariId, kategoriId',
      kategori: '++id, &nama, urutan',
    });
  }
}

export const KATEGORI_BAWAAN = [
  'Keluarga',
  'Sedekah',
  'Ibadah/Umroh',
  'Rumah',
  'Kendaraan',
  'Usaha',
  'Diri sendiri',
];
