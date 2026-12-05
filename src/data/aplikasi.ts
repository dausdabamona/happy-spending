// Satu basis data dan satu layanan untuk seluruh aplikasi.
import { HappyDB } from './db';
import { buatLayanan } from './layanan';

export const db = new HappyDB();
export const layanan = buatLayanan(db);
