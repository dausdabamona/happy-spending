// Layar Pengaturan: pola saldo, dasar, pengali, kategori, reset putaran.
import { useEffect, useState } from 'react';
import { layanan } from '../data/aplikasi';
import type { KategoriRow } from '../data/db';
import { tanggalSetempat } from '../domain/hari';
import { bacaRupiah, formatSingkat, periksaPengaturan, saldoHari, type Pola } from '../domain/saldo';

interface Props {
  kategori: KategoriRow[];
  onBerubah: () => Promise<void>; // muat ulang data aplikasi
}

function rapikan(teks: string): string {
  const angka = teks.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return angka.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function pesanGalat(e: unknown): string {
  return e instanceof Error ? e.message : 'Terjadi kesalahan';
}

export default function Pengaturan({ kategori, onBerubah }: Props) {
  const [pola, setPola] = useState<Pola>('tambah');
  const [dasarTeks, setDasarTeks] = useState('');
  const [pengaliTeks, setPengaliTeks] = useState('2');
  const [pesan, setPesan] = useState<{ jenis: 'ok' | 'galat'; teks: string }>();
  const [kategoriBaru, setKategoriBaru] = useState('');
  const [pesanKategori, setPesanKategori] = useState('');

  useEffect(() => {
    void layanan.ambilPengaturan().then((p) => {
      setPola(p.pola);
      setDasarTeks(rapikan(p.dasar.toString()));
      setPengaliTeks(p.pengali.toString());
    });
  }, []);

  const dasar = bacaRupiah(dasarTeks);
  const pengali = /^\d+$/.test(pengaliTeks) ? BigInt(pengaliTeks) : null;
  const usulan = dasar !== null && pengali !== null ? { pola, dasar, pengali } : null;
  const galatUsulan = usulan ? periksaPengaturan(usulan) : 'Isi dasar dan pengali dengan angka';
  const contoh = usulan && !galatUsulan ? [1, 2, 3, 4, 5].map((n) => formatSingkat(saldoHari(usulan, n))) : [];

  async function simpan() {
    setPesan(undefined);
    if (!usulan || galatUsulan) return setPesan({ jenis: 'galat', teks: galatUsulan ?? 'Pengaturan tidak sah' });
    try {
      await layanan.simpanPengaturan(usulan);
      await onBerubah();
      setPesan({ jenis: 'ok', teks: 'Tersimpan. Berlaku mulai hari berikutnya yang dibuka.' });
    } catch (e) {
      setPesan({ jenis: 'galat', teks: pesanGalat(e) });
    }
  }

  async function jalankanKategori(aksi: () => Promise<unknown>) {
    setPesanKategori('');
    try {
      await aksi();
      await onBerubah();
    } catch (e) {
      setPesanKategori(pesanGalat(e));
    }
  }

  async function reset() {
    if (!confirm('Mulai putaran baru dari hari ke-1? Riwayat putaran sekarang tetap tersimpan.')) return;
    await layanan.resetPutaran(tanggalSetempat());
    await onBerubah();
    setPesan({ jenis: 'ok', teks: 'Putaran baru dimulai dari hari ke-1.' });
  }

  return (
    <div className="halaman dengan-nav form">
      <header className="kepala">
        <h1>Pengaturan</h1>
      </header>

      <section className="kartu">
        <h2 className="sub">Pola saldo</h2>
        <div className="pilihan" role="radiogroup">
          {(
            [
              ['tambah', 'Tambah tetap'],
              ['lipat', 'Berlipat ganda'],
            ] as const
          ).map(([nilai, label]) => (
            <button
              key={nilai}
              type="button"
              role="radio"
              aria-checked={pola === nilai}
              className={pola === nilai ? 'aktif' : ''}
              onClick={() => setPola(nilai)}
            >
              {label}
            </button>
          ))}
        </div>

        <label htmlFor="dasar">Saldo hari ke-1 (Rp)</label>
        <input id="dasar" inputMode="numeric" value={dasarTeks} onChange={(e) => setDasarTeks(rapikan(e.target.value))} />

        {pola === 'lipat' && (
          <>
            <label htmlFor="pengali">Pengali (2–10)</label>
            <input
              id="pengali"
              inputMode="numeric"
              value={pengaliTeks}
              onChange={(e) => setPengaliTeks(e.target.value.replace(/\D/g, '').slice(0, 2))}
            />
          </>
        )}

        <div className="contoh">
          {contoh.length > 0
            ? contoh.map((c, i) => (
                <span key={i}>
                  H{i + 1}: <strong>{c}</strong>
                </span>
              ))
            : galatUsulan}
        </div>

        {pesan && <div className={pesan.jenis === 'ok' ? 'berhasil' : 'galat'}>{pesan.teks}</div>}
        <div className="aksi">
          <button className="simpan" onClick={simpan}>
            Simpan pengaturan
          </button>
        </div>
      </section>

      <section className="kartu">
        <h2 className="sub">Kategori</h2>
        <ul className="daftar-kategori">
          {kategori.map((k) => (
            <li key={k.id}>
              <span>{k.nama}</span>
              <button
                className="tombol-kecil"
                onClick={() => {
                  const nama = prompt('Nama kategori baru:', k.nama);
                  if (nama !== null) void jalankanKategori(() => layanan.ubahNamaKategori(k.id!, nama));
                }}
              >
                Ganti nama
              </button>
              <button
                className="tombol-kecil merah"
                onClick={() => {
                  if (confirm(`Hapus kategori "${k.nama}"?`)) void jalankanKategori(() => layanan.hapusKategori(k.id!));
                }}
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
        <div className="tambah-kategori">
          <input
            value={kategoriBaru}
            onChange={(e) => setKategoriBaru(e.target.value)}
            placeholder="Kategori baru"
            maxLength={40}
          />
          <button
            className="tombol-kecil"
            onClick={() =>
              void jalankanKategori(async () => {
                await layanan.tambahKategori(kategoriBaru);
                setKategoriBaru('');
              })
            }
          >
            Tambah
          </button>
        </div>
        {pesanKategori && <div className="galat">{pesanKategori}</div>}
      </section>

      <section className="kartu">
        <h2 className="sub">Putaran</h2>
        <p className="keterangan">Mulai lagi dari hari ke-1 kapan saja. Putaran sekarang disimpan di Riwayat.</p>
        <div className="aksi">
          <button className="hapus lebar" onClick={reset}>
            Mulai putaran baru
          </button>
        </div>
      </section>
    </div>
  );
}
