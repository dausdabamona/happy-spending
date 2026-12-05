// Layar Hari Ini + Daftar Belanja Hari Ini + Hari Selesai.
import type { BelanjaRow, KategoriRow } from '../data/db';
import type { HariAktif, TotalKategori } from '../data/layanan';
import { formatRupiah, formatSingkat } from '../domain/saldo';
import RingkasanKategori from './RingkasanKategori';
import DaftarBelanja from './DaftarBelanja';

interface Props {
  aktif: HariAktif;
  belanja: BelanjaRow[];
  kategori: KategoriRow[];
  ringkasan: TotalKategori[];
  saldoBesok: bigint;
  tanggalTampil: string;
  onBelanja: () => void;
  onUbah: (b: BelanjaRow) => void;
}

export function persen(terpakai: bigint, saldo: bigint): number {
  if (saldo === 0n) return 0;
  return Number((terpakai * 1000n) / saldo) / 10;
}

export default function HariIni(p: Props) {
  const { aktif, belanja, kategori, ringkasan, saldoBesok, tanggalTampil, onBelanja, onUbah } = p;
  const berjalan = aktif.status === 'berjalan';

  return (
    <div className="halaman dengan-nav">
      <header className="kepala">
        <h1>Happy Spending</h1>
        <span className="tanggal">{tanggalTampil}</span>
      </header>

      <section className="kartu kartu-saldo" aria-label="Saldo hari ini">
        <div className="hari">Hari ke-{aktif.hari.nomor}</div>
        <div className="label">Sisa untuk dibelanjakan</div>
        <div className="sisa">{formatSingkat(aktif.sisa)}</div>
        {formatRupiah(aktif.sisa) !== formatSingkat(aktif.sisa) && (
          <div className="lengkap">{formatRupiah(aktif.sisa)}</div>
        )}
        <div className="bilah" aria-hidden="true">
          <div style={{ width: `${persen(aktif.terpakai, aktif.saldo)}%` }} />
        </div>
        <div className="baris">
          <span>Saldo: {formatSingkat(aktif.saldo)}</span>
          <span>Terpakai: {formatSingkat(aktif.terpakai)}</span>
        </div>
      </section>

      {!berjalan && (
        <section className="kartu selesai">
          <div className="ikon-selesai" aria-hidden="true">
            ✦
          </div>
          <h2>Alhamdulillah, hari ke-{aktif.hari.nomor} tuntas</h2>
          <p>
            {formatRupiah(aktif.saldo)} sudah mengalir ke {belanja.length} barang. Rasakan lapangnya hati dan nikmatnya
            bersyukur.
          </p>
          <RingkasanKategori data={ringkasan} saldo={aktif.saldo} />
          <p className="besok">
            Besok, hari ke-{aktif.hari.nomor + 1}: <strong>{formatSingkat(saldoBesok)}</strong> siap dibelanjakan.
          </p>
        </section>
      )}

      <div className="judul-bagian">
        <span>Belanja hari ini</span>
        <span>{belanja.length} barang</span>
      </div>

      <DaftarBelanja
        belanja={belanja}
        kategori={kategori}
        onUbah={berjalan ? onUbah : undefined}
        kosong="Belum ada belanja. Bayangkan barang yang membahagiakan, lalu tekan “Belanja”."
      />

      {berjalan && (
        <button className="tombol-utama" onClick={onBelanja}>
          Belanja
        </button>
      )}
    </div>
  );
}
