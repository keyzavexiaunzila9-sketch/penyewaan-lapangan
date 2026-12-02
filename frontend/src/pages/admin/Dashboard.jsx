
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import { rupiah, waktuLengkap } from '../../utils/format.js';

const STATUS_BOOKING = [
  {
    key: 'menunggu',
    label: 'Menunggu Pembayaran',
    color: 'warning',
    icon: '⏳',
  },
  {
    key: 'dikonfirmasi',
    label: 'Dikonfirmasi',
    color: 'info',
    icon: '✓',
  },
  {
    key: 'selesai',
    label: 'Selesai',
    color: 'success',
    icon: '★',
  },
  {
    key: 'dibatalkan',
    label: 'Dibatalkan',
    color: 'danger',
    icon: '×',
  },
];

const LABEL_AKSI = {
  login: 'Login',
  booking: 'Membuat booking',
  bayar: 'Konfirmasi pembayaran',
  batal: 'Membatalkan booking',
  ekspor: 'Ekspor laporan',
};

const DATA_AWAL = {
  total_user: 0,
  total_lapangan: 0,
  total_jenis: 0,
  total_booking: 0,
  menunggu: 0,
  dikonfirmasi: 0,
  selesai: 0,
  dibatalkan: 0,
  total_pendapatan: 0,
  jumlah_booking_pendapatan: 0,
};

function ambilArray(response) {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.items)) return data.items;

  return [];
}

function formatAksi(aksi) {
  return LABEL_AKSI[aksi] ?? aksi ?? '-';
}

function formatAngka(angka) {
  return Number(angka || 0).toLocaleString('id-ID');
}

function StatistikCard({ icon, label, value, description, accent }) {
  return (
    <article className={`admin-overview-card ${accent}`}>
      <div className="admin-overview-top">
        <span className="admin-overview-label">{label}</span>
        <span className="admin-overview-icon" aria-hidden="true">
          {icon}
        </span>
      </div>

      <strong className="admin-overview-value">{value}</strong>
      <span className="admin-overview-description">{description}</span>
    </article>
  );
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(DATA_AWAL);
  const [aktivitas, setAktivitas] = useState([]);

  useEffect(() => {
    let aktif = true;

    async function loadDashboard() {
      setLoading(true);
      setError('');

      const [ringkasanResult, auditResult] = await Promise.allSettled([
        api.get('/laporan/dashboard'),
        api.get('/audit-log?page=1&limit=5'),
      ]);

      if (!aktif) return;

      if (ringkasanResult.status === 'fulfilled') {
        const response = ringkasanResult.value;
        const ringkasan = response?.data ?? {};

        setData({
          total_user: Number(ringkasan.total_user || 0),
          total_lapangan: Number(ringkasan.total_lapangan || 0),
          total_jenis: Number(ringkasan.total_jenis || 0),
          total_booking: Number(ringkasan.total_booking || 0),
          menunggu: Number(ringkasan.menunggu || 0),
          dikonfirmasi: Number(ringkasan.dikonfirmasi || 0),
          selesai: Number(ringkasan.selesai || 0),
          dibatalkan: Number(ringkasan.dibatalkan || 0),
          total_pendapatan: Number(ringkasan.total_pendapatan || 0),
          jumlah_booking_pendapatan: Number(
            ringkasan.jumlah_booking_pendapatan || 0
          ),
        });
      } else {
        setError(
          ringkasanResult.reason?.message ||
            'Ringkasan dashboard gagal dimuat.'
        );
      }

      if (auditResult.status === 'fulfilled') {
        setAktivitas(ambilArray(auditResult.value));
      } else {
        setAktivitas([]);

        if (ringkasanResult.status === 'fulfilled') {
          setError('Ringkasan berhasil dimuat, tetapi aktivitas terbaru gagal dimuat.');
        }
      }

      setLoading(false);
    }

    loadDashboard();

    return () => {
      aktif = false;
    };
  }, []);

  const statistik = [
    {
      label: 'Total Pengguna',
      value: formatAngka(data.total_user),
      description: 'Akun yang terdaftar',
      icon: '👥',
      accent: 'users',
    },
    {
      label: 'Total Lapangan',
      value: formatAngka(data.total_lapangan),
      description: 'Lapangan terdaftar',
      icon: '🏟️',
      accent: 'fields',
    },
    {
      label: 'Jenis Lapangan',
      value: formatAngka(data.total_jenis),
      description: 'Kategori lapangan',
      icon: '📋',
      accent: 'categories',
    },
    {
      label: 'Total Booking',
      value: formatAngka(data.total_booking),
      description: 'Seluruh transaksi booking',
      icon: '📅',
      accent: 'bookings',
    },
  ];

  return (
    <div className="admin-dashboard">
      <PageHeader
        title="Dashboard Admin"
        description="Pantau ringkasan data dan aktivitas sistem LapanganKu."
      />

      {error && (
        <div className="alert alert-warning admin-dashboard-alert" role="alert">
          {error}
        </div>
      )}

      <section className="admin-overview-grid">
        {statistik.map((item) => (
          <StatistikCard
            key={item.label}
            {...item}
            value={loading ? '...' : item.value}
          />
        ))}
      </section>

      <section className="admin-insight-grid">
        <article className="admin-insight-card admin-revenue-card">
          <div className="admin-insight-heading">
            <div>
              <span className="admin-section-eyebrow">PERFORMA KEUANGAN</span>
              <h2>Ringkasan Pendapatan</h2>
              <p>
                Pendapatan dari booking yang telah dikonfirmasi atau selesai.
              </p>
            </div>

            <span className="admin-insight-icon">💰</span>
          </div>

          <div className="admin-revenue-amount">
            {loading ? 'Memuat...' : rupiah(data.total_pendapatan)}
          </div>

          <div className="admin-revenue-foot">
            <span>
              {loading
                ? 'Memuat jumlah booking...'
                : `${formatAngka(data.jumlah_booking_pendapatan)} booking menghasilkan pendapatan`}
            </span>

            <Link to="/admin/rekap" className="admin-dashboard-link">
              Lihat rekap <span aria-hidden="true">→</span>
            </Link>
          </div>
        </article>

        <article className="admin-insight-card admin-booking-card">
          <div className="admin-insight-heading">
            <div>
              <span className="admin-section-eyebrow">RINGKASAN TRANSAKSI</span>
              <h2>Status Booking</h2>
              <p>Jumlah booking berdasarkan status saat ini.</p>
            </div>

            <span className="admin-insight-icon">📊</span>
          </div>

          <div className="admin-booking-status-list">
            {STATUS_BOOKING.map((item) => (
              <div className="admin-booking-status-item" key={item.key}>
                <div className="admin-booking-status-label">
                  <span className={`admin-status-dot ${item.color}`} />
                  <span>{item.label}</span>
                </div>

                <strong>
                  {loading ? '...' : formatAngka(data[item.key])}
                </strong>
              </div>
            ))}
          </div>

          <Link to="/admin/rekap" className="admin-dashboard-link admin-status-link">
            Lihat laporan <span aria-hidden="true">→</span>
          </Link>
        </article>
      </section>

      <section className="admin-activity-card">
        <div className="admin-activity-heading">
          <div>
            <span className="admin-section-eyebrow">LOG SISTEM</span>
            <h2>Aktivitas Terbaru</h2>
            <p>Aktivitas terakhir yang tercatat dalam sistem.</p>
          </div>

          <Link to="/admin/audit-log" className="admin-activity-button">
            Lihat Semua <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="admin-activity-table-wrap">
          <table className="admin-activity-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Pengguna</th>
                <th>Aktivitas</th>
                <th>ID Booking</th>
                <th>Waktu</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="admin-activity-empty">
                    Memuat aktivitas...
                  </td>
                </tr>
              ) : aktivitas.length === 0 ? (
                <tr>
                  <td colSpan="5" className="admin-activity-empty">
                    Belum ada aktivitas yang tercatat.
                  </td>
                </tr>
              ) : (
                aktivitas.map((item, index) => (
                  <tr key={item.id ?? index}>
                    <td className="admin-activity-number">
                      {index + 1}
                    </td>

                    <td>
                      <div className="admin-activity-user">
                        <span className="admin-activity-avatar">
                          {(item.nama_pengguna || item.nama || item.username || 'U')
                            .charAt(0)
                            .toUpperCase()}
                        </span>

                        <span>
                          {item.nama_pengguna ||
                            item.nama ||
                            item.username ||
                            (item.user_id ? `User #${item.user_id}` : 'Pengguna')}
                        </span>
                      </div>
                    </td>

                    <td>
                      <span className="admin-activity-action">
                        {formatAksi(item.aksi)}
                      </span>
                    </td>

                    <td>
                      {item.booking_id ? (
                        <span className="admin-booking-id">
                          #{item.booking_id}
                        </span>
                      ) : (
                        <span className="admin-muted-dash">—</span>
                      )}
                    </td>

                    <td className="admin-activity-time">
                      {item.waktu ? waktuLengkap(item.waktu) : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
