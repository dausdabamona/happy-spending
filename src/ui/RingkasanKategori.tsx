// Ringkasan belanja per kategori (dipakai di Hari Selesai dan Riwayat).
import type { TotalKategori } from '../data/layanan';
import { formatSingkat } from '../domain/saldo';

export default function RingkasanKategori({ data, saldo }: { data: TotalKategori[]; saldo: bigint }) {
  if (data.length === 0) return null;
  return (
    <ul className="ringkasan">
      {data.map((k) => {
        const persen = saldo === 0n ? 0 : Number((k.total * 1000n) / saldo) / 10;
        return (
          <li key={k.kategoriId}>
            <div className="baris-ringkas">
              <span>
                {k.nama} <small>({k.jumlah})</small>
              </span>
              <strong>{formatSingkat(k.total)}</strong>
            </div>
            <div className="bilah-kecil">
              <div style={{ width: `${persen}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
