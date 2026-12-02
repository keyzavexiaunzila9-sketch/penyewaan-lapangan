
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { HOME } from './utils/constants.js';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import AppLayout from './components/AppLayout.jsx';

// Auth
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import BuktiBooking from './pages/shared/BuktiBooking.jsx';

// Penyewa
import PenyewaDashboard from './pages/penyewa/Dashboard.jsx';
import PenyewaJadwal from './pages/penyewa/Jadwal.jsx';
import PenyewaBuatBooking from './pages/penyewa/BuatBooking.jsx';
import PenyewaBookingSaya from './pages/penyewa/BookingSaya.jsx';
import PenyewaDetailBooking from './pages/penyewa/DetailBooking.jsx';
import PenyewaProfil from './pages/penyewa/Profil.jsx';

// Petugas
import PetugasDashboard from './pages/petugas/Dashboard.jsx';
import PetugasJadwalLapangan from './pages/petugas/JadwalLapangan.jsx';
import PetugasBooking from './pages/petugas/Booking.jsx';
import PetugasTambahBooking from './pages/petugas/TambahBooking.jsx';
import PetugasDetailBooking from './pages/petugas/DetailBooking.jsx';

// Admin
import AdminDashboard from './pages/admin/Dashboard.jsx';
import AdminJenisLapangan from './pages/admin/JenisLapangan.jsx';
import AdminLapangan from './pages/admin/Lapangan.jsx';
import AdminFormLapangan from './pages/admin/FormLapangan.jsx';
import AdminTarif from './pages/admin/Tarif.jsx';
import AdminUser from './pages/admin/User.jsx';
import AdminRekapPendapatan from './pages/admin/RekapPendapatan.jsx';
import AdminAuditLog from './pages/admin/AuditLog.jsx';

// Arahkan pengguna berdasarkan role
function Beranda() {
  const { user, loading } = useAuth();

  if (loading) return null;

  return (
    <Navigate
      to={user ? HOME[user.role] : '/login'}
      replace
    />
  );
}

export default function App() {
  return (
    <Routes>
      {/* Beranda */}
      <Route path="/" element={<Beranda />} />

      {/* Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* ================= PENYEWA ================= */}
      <Route element={<ProtectedRoute role="penyewa" />}>
        <Route path="/penyewa" element={<AppLayout />}>
          <Route index element={<PenyewaDashboard />} />
          <Route path="jadwal" element={<PenyewaJadwal />} />
          <Route path="jadwal/buat" element={<PenyewaBuatBooking />} />
          <Route path="booking" element={<PenyewaBookingSaya />} />
          <Route path="booking/:id" element={<PenyewaDetailBooking />} />
          <Route
            path="booking/:id/bukti"
            element={<BuktiBooking basePath="/penyewa/booking" />}
          />
          <Route path="profil" element={<PenyewaProfil />} />
        </Route>
      </Route>

      {/* ================= PETUGAS ================= */}
     <Route element={<ProtectedRoute role="petugas" />}>
    <Route path="/petugas" element={<AppLayout />}>
    <Route index element={<PetugasDashboard />} />
    <Route path="jadwal" element={<PetugasJadwalLapangan />} />
    <Route path="booking" element={<PetugasBooking />} />
    <Route path="booking/tambah" element={<PetugasTambahBooking />} />
    <Route path="booking/:id" element={<PetugasDetailBooking />} />
    <Route
      path="booking/:id/bukti"
      element={<BuktiBooking basePath="/petugas/booking" />}
    />
  </Route>
</Route>

      {/* ================= ADMIN ================= */}
      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="/admin" element={<AppLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="jenis-lapangan" element={<AdminJenisLapangan />} />
          <Route path="lapangan" element={<AdminLapangan />} />
          <Route path="lapangan/tambah" element={<AdminFormLapangan />} />
          <Route path="lapangan/:id/edit" element={<AdminFormLapangan />} />
          <Route path="tarif" element={<AdminTarif />} />
          <Route path="user" element={<AdminUser />} />
          <Route path="rekap" element={<AdminRekapPendapatan />} />
          <Route path="audit-log" element={<AdminAuditLog />} />
        </Route>
      </Route>

      {/* Halaman tidak ditemukan */}
      <Route
        path="*"
        element={
          <div className="page-loading">
            Halaman tidak ditemukan.
          </div>
        }
      />
    </Routes>
  );
}
