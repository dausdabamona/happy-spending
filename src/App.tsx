// Pengatur layar. Navigasi sederhana berbasis state (tanpa router).
import { useCallback, useEffect, useState } from 'react';
import { layanan } from './data/aplikasi';
import type { BelanjaRow, KategoriRow } from './data/db';
import type { HariAktif } from './data/layanan';
import { tanggalSetempat } from './domain/hari';
import HariIni from './ui/HariIni';
import FormBelanja, { type HasilForm } from './ui/FormBelanja';

type Layar = { jenis: 'beranda' } | { jenis: 'form'; belanja?: BelanjaRow };

function tanggalPanjang(d: Date): string {
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function App() {
  const [aktif, setAktif] = useState<HariAktif>();
  const [belanja, setBelanja] = useState<BelanjaRow[]>([]);
  const [kategori, setKategori] = useState<KategoriRow[]>([]);
  const [layar, setLayar] = useState<Layar>({ jenis: 'beranda' });
  const [galat, setGalat] = useState('');

  const muat = useCallback(async () => {
    try {
      const hariIni = tanggalSetempat();
      await layanan.pastikanAwal(hariIni);
      const a = await layanan.ambilHariIni(hariIni);
      const [daftar, kat] = await Promise.all([layanan.daftarBelanja(a.hari.id!), layanan.daftarKategori()]);
      setAktif(a);
      setBelanja(daftar);
      setKategori(kat);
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

  if (layar.jenis === 'form') {
    const ubah = layar.belanja;
    const selesai = async () => {
      await muat();
      setLayar({ jenis: 'beranda' });
    };
    return (
      <FormBelanja
        sisa={aktif.sisa}
        kategori={kategori}
        awal={ubah}
        onBatal={() => setLayar({ jenis: 'beranda' })}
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
    <HariIni
      aktif={aktif}
      belanja={belanja}
      kategori={kategori}
      tanggalTampil={tanggalPanjang(new Date())}
      onBelanja={() => setLayar({ jenis: 'form' })}
      onUbah={(b) => setLayar({ jenis: 'form', belanja: b })}
    />
  );
}
