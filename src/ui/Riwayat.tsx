// Layar Riwayat: daftar putaran dan hari, serta rincian satu hari.
import { useEffect, useState } from 'react';
import { layanan } from '../data/aplikasi';
import type { BelanjaRow, HariRow, KategoriRow } from '../data/db';
import type { RingkasPutaran, TotalKategori } from '../data/layanan';
import { formatRupiah, formatSingkat } from '../domain/saldo';
import DaftarBelanja from './DaftarBelanja';
import RingkasanKategori from './RingkasanKategori';

function tglPendek(t: string): string {
  const [y, m, d] = t.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function RincianHari({ hari, kategori, onKembali }: { hari: HariRow; kategori: KategoriRow[]; onKembali: () => void }) {
  const [belanja, setBelanja] = useState<BelanjaRow[]>([]);
  const [ringkas, setRingkas] = useState<TotalKategori[]>([]);
  useEffect(() => {
    void Promise.all([layanan.daftarBelanja(hari.id!), layanan.ringkasanKategori(hari.id!)]).then(([b, r]) => {
      setBelanja(b);
      setRingkas(r);
    });
  }, [hari.id]);
  const saldo = BigInt(hari.saldo);
  const sisa = saldo - BigInt(hari.terpakai);

  return (
    <div className="halaman dengan-nav">
      <header className="kepala">
        <button className="kembali" onClick={onKembali}>
          ← Riwayat
        </button>
        <h1>Hari ke-{hari.nomor}</h1>
      </header>
      <section className="kartu">
        <div className="baris-ringkas">
          <span>Dibuka</span>
          <strong>{tglPendek(hari.tanggalBuka)}</strong>
        </div>
        <div className="baris-ringkas">
          <span>Saldo</span>
          <strong>{formatRupiah(saldo)}</strong>
        </div>
        <div className="baris-ringkas">
          <span>{hari.tanggalSelesai ? 'Tuntas' : 'Sisa'}</span>
          <strong>{hari.tanggalSelesai ? tglPendek(hari.tanggalSelesai) : formatRupiah(sisa)}</strong>
        </div>
        <RingkasanKategori data={ringkas} saldo={saldo} />
      </section>
      <div className="judul-bagian">
        <span>Belanja</span>
        <span>{belanja.length} barang</span>
      </div>
      <DaftarBelanja belanja={belanja} kategori={kategori} kosong="Belum ada belanja di hari ini." />
    </div>
  );
}

export default function Riwayat({ kategori }: { kategori: KategoriRow[] }) {
  const [data, setData] = useState<RingkasPutaran[]>();
  const [pilih, setPilih] = useState<HariRow>();

  useEffect(() => {
    void layanan.riwayat().then(setData);
  }, []);

  if (pilih) return <RincianHari hari={pilih} kategori={kategori} onKembali={() => setPilih(undefined)} />;

  return (
    <div className="halaman dengan-nav">
      <header className="kepala">
        <h1>Riwayat</h1>
      </header>
      {!data && <div className="kosong">Memuat…</div>}
      {data?.map(({ putaran, hari }, i) => {
        const total = hari.reduce((s, h) => s + BigInt(h.terpakai), 0n);
        return (
          <section key={putaran.id}>
            <div className="judul-bagian">
              <span>
                {putaran.aktif ? 'Putaran berjalan' : `Putaran ${data.length - i}`} · mulai {tglPendek(putaran.tanggalMulai)}
                {putaran.tanggalReset ? ` s.d. ${tglPendek(putaran.tanggalReset)}` : ''}
              </span>
              <span>{formatSingkat(total)}</span>
            </div>
            {hari.length === 0 ? (
              <div className="kosong">Belum ada hari.</div>
            ) : (
              <ul className="daftar">
                {hari.map((h) => (
                  <li key={h.id}>
                    <button className="item" onClick={() => setPilih(h)}>
                      <div className="isi">
                        <div className="nama">Hari ke-{h.nomor}</div>
                        <div className="catatan-biasa">
                          {tglPendek(h.tanggalBuka)} · {h.tanggalSelesai ? 'tuntas' : 'berjalan'}
                        </div>
                      </div>
                      <div className="harga">{formatSingkat(BigInt(h.saldo))}</div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
