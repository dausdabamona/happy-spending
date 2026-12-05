// Form tambah/ubah belanja (K-09).
import { useState } from 'react';
import type { BelanjaRow, KategoriRow } from '../data/db';
import { bacaRupiah, formatRupiah, formatSingkat } from '../domain/saldo';
import { periksaHarga } from '../domain/hari';

export interface HasilForm {
  nama: string;
  harga: bigint;
  kategoriId: number;
  catatan: string;
}

interface Props {
  sisa: bigint;
  kategori: KategoriRow[];
  awal?: BelanjaRow; // terisi saat mengubah
  onSimpan: (h: HasilForm) => Promise<void>;
  onHapus?: () => Promise<void>;
  onBatal: () => void;
}

/** Menampilkan angka dengan titik ribuan saat diketik: "1500000" → "1.500.000". */
function rapikanAngka(teks: string): string {
  const angka = teks.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return angka.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function FormBelanja({ sisa, kategori, awal, onSimpan, onHapus, onBatal }: Props) {
  const hargaLama = awal ? BigInt(awal.harga) : 0n;
  const batas = sisa + hargaLama; // harga maksimal yang boleh diisi

  const [nama, setNama] = useState(awal?.nama ?? '');
  const [hargaTeks, setHargaTeks] = useState(awal ? rapikanAngka(awal.harga) : '');
  const [kategoriId, setKategoriId] = useState<number | undefined>(awal?.kategoriId);
  const [catatan, setCatatan] = useState(awal?.catatan ?? '');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);

  const harga = bacaRupiah(hargaTeks);

  async function simpan() {
    setGalat('');
    if (!nama.trim()) return setGalat('Nama barang wajib diisi');
    if (harga === null) return setGalat('Harga wajib diisi dengan angka');
    const salahHarga = periksaHarga(harga, sisa, hargaLama);
    if (salahHarga) return setGalat(salahHarga);
    if (kategoriId === undefined) return setGalat('Pilih salah satu kategori');
    setSibuk(true);
    try {
      await onSimpan({ nama, harga, kategoriId, catatan });
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Gagal menyimpan');
      setSibuk(false);
    }
  }

  async function hapus() {
    if (!onHapus || !confirm('Hapus belanja ini?')) return;
    setSibuk(true);
    try {
      await onHapus();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Gagal menghapus');
      setSibuk(false);
    }
  }

  return (
    <div className="halaman form">
      <header className="kepala">
        <button className="kembali" onClick={onBatal}>
          ← Kembali
        </button>
        <h1>{awal ? 'Ubah Belanja' : 'Belanja Baru'}</h1>
      </header>

      <label htmlFor="nama">Nama barang</label>
      <input
        id="nama"
        value={nama}
        onChange={(e) => setNama(e.target.value)}
        placeholder="Contoh: Umroh sekeluarga"
        maxLength={120}
        autoFocus={!awal}
      />

      <label htmlFor="harga">Harga (Rp)</label>
      <input
        id="harga"
        className="input-harga"
        inputMode="numeric"
        value={hargaTeks}
        onChange={(e) => setHargaTeks(rapikanAngka(e.target.value))}
        placeholder="0"
      />
      <div className="bantu">
        <span>
          {harga !== null && harga > 0n ? `${formatSingkat(harga)} · ` : ''}
          Maksimal {formatRupiah(batas)}
        </span>
        <button type="button" className="tombol-kecil" onClick={() => setHargaTeks(rapikanAngka(batas.toString()))}>
          Habiskan sisa
        </button>
      </div>

      <label>Kategori</label>
      <div className="pilihan" role="radiogroup">
        {kategori.map((k) => (
          <button
            key={k.id}
            type="button"
            role="radio"
            aria-checked={kategoriId === k.id}
            className={kategoriId === k.id ? 'aktif' : ''}
            onClick={() => setKategoriId(k.id)}
          >
            {k.nama}
          </button>
        ))}
      </div>

      <label htmlFor="catatan">Catatan rasa (opsional)</label>
      <textarea
        id="catatan"
        rows={3}
        value={catatan}
        onChange={(e) => setCatatan(e.target.value)}
        placeholder="Apa yang dirasakan saat memilikinya?"
        maxLength={500}
      />

      {galat && <div className="galat">{galat}</div>}

      <div className="aksi">
        {onHapus && (
          <button className="hapus" onClick={hapus} disabled={sibuk}>
            Hapus
          </button>
        )}
        <button className="batal" onClick={onBatal} disabled={sibuk}>
          Batal
        </button>
        <button className="simpan" onClick={simpan} disabled={sibuk}>
          Simpan
        </button>
      </div>
    </div>
  );
}
