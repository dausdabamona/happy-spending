// Layar Hari Ini + Daftar Belanja Hari Ini.
import type { BelanjaRow, KategoriRow } from '../data/db';
import type { HariAktif } from '../data/layanan';
import { formatRupiah, formatSingkat } from '../domain/saldo';

interface Props {
  aktif: HariAktif;
  belanja: BelanjaRow[];
  kategori: KategoriRow[];
  tanggalTampil: string;
  onBelanja: () => void;
  onUbah: (b: BelanjaRow) => void;
}

function persen(terpakai: bigint, saldo: bigint): number {
  if (saldo === 0n) return 0;
  return Number((terpakai * 1000n) / saldo) / 10;
}

export default function HariIni({ aktif, belanja, kategori, tanggalTampil, onBelanja, onUbah }: Props) {
  const namaKategori = new Map(kategori.map((k) => [k.id!, k.nama]));
  const berjalan = aktif.status === 'berjalan';

  return (
    <div className="halaman">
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
        <section className="kartu pesan">
          <h2>Alhamdulillah, saldo hari ke-{aktif.hari.nomor} habis terpakai</h2>
          <p>Hari ke-{aktif.hari.nomor + 1} terbuka besok.</p>
        </section>
      )}

      <div className="judul-bagian">
        <span>Belanja hari ini</span>
        <span>{belanja.length} barang</span>
      </div>

      {belanja.length === 0 ? (
        <div className="kosong">Belum ada belanja. Bayangkan barang yang membahagiakan, lalu tekan “Belanja”.</div>
      ) : (
        <ul className="daftar">
          {belanja.map((b) => (
            <li key={b.id}>
              <button className="item" onClick={() => berjalan && onUbah(b)} disabled={!berjalan}>
                <div className="isi">
                  <div className="nama">{b.nama}</div>
                  <span className="kategori">{namaKategori.get(b.kategoriId) ?? '—'}</span>
                  {b.catatan && <div className="catatan">“{b.catatan}”</div>}
                </div>
                <div className="harga">{formatSingkat(BigInt(b.harga))}</div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {berjalan && (
        <button className="tombol-utama" onClick={onBelanja}>
          Belanja
        </button>
      )}
    </div>
  );
}
