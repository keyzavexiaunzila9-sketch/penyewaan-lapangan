
const SERVER_URL = 'http://localhost:3000';

const p2 = (n) => String(n).padStart(2, '0');

// Format angka menjadi Rupiah
export const rupiah = (n) =>
  'Rp' + Number(n || 0).toLocaleString('id-ID');

// Format jam, contoh: 10:00:00 menjadi 10.00
export const jam = (t) =>
  t ? String(t).slice(0, 5).replace(':', '.') : '';

// Mendapatkan tanggal hari ini
export const hariIni = () => {
  const sekarang = new Date();

  return [
    sekarang.getFullYear(),
    p2(sekarang.getMonth() + 1),
    p2(sekarang.getDate()),
  ].join('-');
};

// Mengubah YYYY-MM-DD menjadi Date lokal
const tglObj = (d) => {
  if (!d) return null;

  const bagian = String(d).slice(0, 10).split('-');

  if (bagian.length !== 3) return null;

  const [tahun, bulan, hari] = bagian.map(Number);

  if (
    !tahun ||
    bulan < 1 ||
    bulan > 12 ||
    hari < 1 ||
    hari > 31
  ) {
    return null;
  }

  const tanggal = new Date(tahun, bulan - 1, hari);

  // Memastikan tanggal benar-benar valid
  if (
    tanggal.getFullYear() !== tahun ||
    tanggal.getMonth() !== bulan - 1 ||
    tanggal.getDate() !== hari
  ) {
    return null;
  }

  return tanggal;
};

// Format tanggal panjang
// Contoh: Sabtu, 28 November 2026
export const tglPanjang = (d) => {
  const tanggal = tglObj(d);

  if (!tanggal) return '-';

  return tanggal.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

// Format tanggal pendek
// Contoh: 28 Nov 2026
export const tglPendek = (d) => {
  const tanggal = tglObj(d);

  if (!tanggal) return '-';

  return tanggal.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

// Format tanggal dan waktu lengkap
export const waktuLengkap = (ts) => {
  if (!ts) return '-';

  return new Date(ts).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Mengubah huruf pertama menjadi kapital
export const kapital = (s) => {
  if (!s) return '';

  return String(s).charAt(0).toUpperCase() + String(s).slice(1);
};

// Mengubah path gambar dari database menjadi URL gambar
export const imgUrl = (file) => {
  if (!file) return '';

  const path = String(file).trim();

  // Jika sudah berupa URL lengkap, gunakan langsung
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  // Hilangkan slash di awal dan prefix uploads/ jika sudah ada
  const namaFile = path
    .replace(/^\/+/, '')
    .replace(/^uploads\/+/i, '');

  // Gambar diakses langsung dari backend Express
  return `${SERVER_URL}/uploads/${namaFile}`;
};
