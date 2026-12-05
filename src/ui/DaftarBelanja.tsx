// Daftar belanja satu hari. Bisa diketuk untuk diubah bila `onUbah` diberikan.
import type { BelanjaRow, KategoriRow } from '../data/db';
import { formatSingkat } from '../domain/saldo';

interface Props {
  belanja: BelanjaRow[];
  kategori: KategoriRow[];
  onUbah?: (b: BelanjaRow) => void;
  kosong: string;
}

export default function DaftarBelanja({ belanja, kategori, onUbah, kosong }: Props) {
  const namaKategori = new Map(kategori.map((k) => [k.id!, k.nama]));
  if (belanja.length === 0) return <div className="kosong">{kosong}</div>;
  return (
    <ul className="daftar">
      {belanja.map((b) => (
        <li key={b.id}>
          <button className="item" onClick={() => onUbah?.(b)} disabled={!onUbah}>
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
  );
}
