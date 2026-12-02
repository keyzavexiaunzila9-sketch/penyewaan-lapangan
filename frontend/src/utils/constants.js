export const HOME = { penyewa: '/penyewa', petugas: '/petugas', admin: '/admin' };
export const ROLE_LABEL = { penyewa: 'Penyewa', petugas: 'Petugas', admin: 'Admin' };
export const STATUS_BOOKING = ['menunggu_pembayaran', 'terkonfirmasi', 'selesai', 'dibatalkan'];

// Menu sidebar per role (sesuai bagian "Pola navigasi" di Design System)
export const MENU = {
  penyewa: [
    { to: '/penyewa', label: 'Dashboard', end: true },
    { to: '/penyewa/jadwal', label: 'Jadwal' },
    { to: '/penyewa/booking', label: 'Booking' },
    { to: '/penyewa/profil', label: 'Profil' },
  ],
  petugas: [
    { to: '/petugas', label: 'Dashboard', end: true },
    { to: '/petugas/jadwal', label: 'Jadwal Lapangan' },
    { to: '/petugas/booking', label: 'Booking' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/jenis-lapangan', label: 'Jenis Lapangan' },
    { to: '/admin/lapangan', label: 'Lapangan' },
    { to: '/admin/tarif', label: 'Tarif' },
    { to: '/admin/user', label: 'User' },
    { to: '/admin/rekap', label: 'Rekap Pendapatan' },
    { to: '/admin/audit-log', label: 'Audit Log' },
  ],
};