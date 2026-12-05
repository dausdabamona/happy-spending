// Pengatur layar. Navigasi sederhana berbasis state (tanpa router).
import { useCallback, useEffect, useState } from 'react';
import { layanan } from './data/aplikasi';
import type { BelanjaRow, KategoriRow } from './data/db';
import type { HariAktif, TotalKategori } from './data/layanan';
import { tanggalSetempat } from './domain/hari';
import { saldoHari } from './domain/saldo';
import HariIni from './ui/HariIni';
import FormBelanja, { type HasilForm } from './ui/FormBelanja';
import Riwayat from './ui/Riwayat';
import Pengaturan from './ui/Pengaturan';

type Tab = 'hari' | 'riwayat' | 'pengaturan';

function tanggalPanjang(d: Date): string {
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function App() {
  const [aktif, setAktif] = useState<HariAktif>();
  const [belanja, setBelanja] = useState<BelanjaRow[]>([]);
  const [kategori, setKategori] = useState<KategoriRow[]>([]);
  const [ringkasan, setRingkasan] = useState<TotalKategori[]>([]);
  const [saldoBesok, setSaldoBesok] = useState(0n);
  const [tab, setTab] = useState<Tab>('hari');
  const [form, setForm] = useState<{ belanja?: BelanjaRow } | null>(null);
  const [galat, setGalat] = useState('');

  const muat = useCallback(async () => {
    try {
      const hariIni = tanggalSetempat();
      await layanan.pastikanAwal(hariIni);
      const a = await layanan.ambilHariIni(hariIni);
      const [daftar, kat, ring, peng] = await Promise.all([
        layanan.daftarBelanja(a.hari.id!),
        layanan.daftarKategori(),
        layanan.ringkasanKategori(a.hari.id!),
        layanan.ambilPengaturan(),
      ]);
      setAktif(a);
      setBelanja(daftar);
      setKategori(kat);
      setRingkasan(ring);
      setSaldoBesok(saldoHari(peng, a.hari.nomor + 1));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Gagal memuat data');
    }
  }, []);

  useEffect(() => {
    void muat();
    // Muat ulang saat aplikasi dibuka kembali, agar pergantian tanggal terbaca.
    const saatTampil = () => document.visibilityState === 'visible' && void muat();
    document.addEventListener('visibilitychange', saatTampil);
    return () => document.removeEventListener('visibilitychange', saatTampil);
  }, [muat]);

  if (galat) return <div className="halaman galat">{galat}</div>;
  if (!aktif) return <div className="halaman kosong">Memuat…</div>;

  if (form) {
    const ubah = form.belanja;
    const selesai = async () => {
      await muat();
      setForm(null);
    };
    return (
      <FormBelanja
        sisa={aktif.sisa}
        kategori={kategori}
        awal={ubah}
        onBatal={() => setForm(null)}
        onSimpan={async (h: HasilForm) => {
          const hariIni = tanggalSetempat();
          if (ubah) await layanan.ubahBelanja(ubah.id!, h, hariIni);
          else await layanan.tambahBelanja(aktif.hari.id!, h, hariIni);
          await selesai();
        }}
        onHapus={
          ubah
            ? async () => {
                await layanan.hapusBelanja(ubah.id!, tanggalSetempat());
                await selesai();
              }
            : undefined
        }
      />
    );
  }

  return (
    <>
      {tab === 'hari' && (
        <HariIni
          aktif={aktif}
          belanja={belanja}
          kategori={kategori}
          ringkasan={ringkasan}
          saldoBesok={saldoBesok}
          tanggalTampil={tanggalPanjang(new Date())}
          onBelanja={() => setForm({})}
          onUbah={(b) => setForm({ belanja: b })}
        />
      )}
      {tab === 'riwayat' && <Riwayat kategori={kategori} />}
      {tab === 'pengaturan' && <Pengaturan kategori={kategori} onBerubah={muat} />}

      <nav className="nav-bawah">
        {(
          [
            ['hari', 'Hari Ini'],
            ['riwayat', 'Riwayat'],
            ['pengaturan', 'Pengaturan'],
          ] as const
        ).map(([nilai, label]) => (
          <button key={nilai} className={tab === nilai ? 'aktif' : ''} onClick={() => setTab(nilai)}>
            {label}
          </button>
        ))}
      </nav>
    </>
  );
}
