
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import { rupiah, jam, tglPanjang, hariIni } from '../../utils/format.js';

export default function Dashboard() {
  const { user } = useAuth();

  const [data, setData] = useState({
    booking_hari_ini: 0,
    menunggu_pembayaran: 0,
    dikonfirmasi: 0,
    selesai: 0,
    booking_perlu_tindak_lanjut: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let aktif = true;

    async function ambilData() {
      setLoading(true);
      setError('');

      try {
        const tanggal = hariIni();

        // Mengambil jumlah booking berdasarkan tanggal dan status.
        const [
          hariIniResponse,
          menungguResponse,
          dikonfirmasiResponse,
          selesaiResponse,
          bookingResponse,
        ] = await Promise.all([
          api.get(`/booking${qs({ tanggal, page: 1, limit: 1 })}`),
          api.get(`/booking${qs({ status: 'menunggu_pembayaran', page: 1, limit: 1 })}`),
          api.get(`/booking${qs({ status: 'dikonfirmasi', page: 1, limit: 1 })}`),
          api.get(`/booking${qs({ status: 'selesai', page: 1, limit: 1 })}`),
          api.get(`/booking${qs({ status: 'menunggu_pembayaran', page: 1, limit: 5 })}`),
        ]);

        if (!aktif) return;

        // Mengambil total dari informasi pagination backend.
        const ambilTotal = (response) =>
          Number(response?.pagination?.total ?? 0);

        // Mengambil daftar booking dari respons backend.
        const daftarBooking = Array.isArray(bookingResponse?.data)
          ? bookingResponse.data
          : [];

        setData({
          booking_hari_ini: ambilTotal(hariIniResponse),
          menunggu_pembayaran: ambilTotal(menungguResponse),
          dikonfirmasi: ambilTotal(dikonfirmasiResponse),
          selesai: ambilTotal(selesaiResponse),
          booking_perlu_tindak_lanjut: daftarBooking,
        });
      } catch (err) {
        if (aktif) {
          setError(err.message || 'Gagal mengambil data dashboard.');
        }
      } finally {
        if (aktif) {
          setLoading(false);
        }
      }
    }

    ambilData();

    return () => {
      aktif = false;
    };
  }, []);

  const statistik = [
    {
      label: 'Booking hari ini',
      value: data.booking_hari_ini,
      caption: 'Seluruh lapangan',
    },
    {
      label: 'Menunggu pembayaran',
      value: data.menunggu_pembayaran,
      caption: 'Perlu ditindaklanjuti',
    },
    {
      label: 'Terkonfirmasi',
      value: data.dikonfirmasi,
      caption: 'Jadwal belum selesai',
    },
    {
      label: 'Selesai',
      value: data.selesai,
      caption: 'Penyewaan berakhir',
    },
  ];

  const booking = data.booking_perlu_tindak_lanjut;

  return (
    <>
      <PageHeader
        crumb="Petugas / Dashboard"
        title="Dashboard"
        desc={`Selamat datang, ${user?.nama || 'Petugas'}. Berikut ringkasan operasional penyewaan lapangan.`}
      />

      <Alert type="error">{error}</Alert>

      {/* STATISTIK */}
      <div className="stats stats-4">
        {statistik.map((item) => (
          <div className="card stat" key={item.label}>
            <div className="stat-label">{item.label}</div>

            <div className="stat-value">
              {loading ? '–' : item.value}
            </div>

            <div className="caption muted">
              {item.caption}
            </div>
          </div>
        ))}
      </div>

      {/* AKSI CEPAT */}
      <div className="actions" style={{ margin: '22px 0' }}>
        <Link to="/petugas/booking/tambah" className="btn">
          Tambah booking
        </Link>

        <Link to="/petugas/jadwal" className="btn btn-outline">
          Lihat jadwal lapangan
        </Link>
      </div>

      {/* BOOKING MENUNGGU PEMBAYARAN */}
      <div className="section-head">
        <h2>Booking yang perlu ditindaklanjuti</h2>

        <Link to="/petugas/booking" className="table-link">
          Lihat semua booking
        </Link>
      </div>

      {loading ? (
        <p className="muted">Memuat data booking...</p>
      ) : error ? (
        <div className="card">
          <p className="muted">
            Data booking belum dapat ditampilkan.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kode / Penyewa</th>
                <th>Lapangan / Tanggal</th>
                <th>Jam</th>
                <th>Total</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {booking.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty">
                    Belum ada booking yang menunggu pembayaran.
                  </td>
                </tr>
              ) : (
                booking.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>
                        {b.kode || `BK-${String(b.id).padStart(4, '0')}`}
                      </strong>
                      <br />
                      {b.nama_penyewa || b.nama || '-'}
                    </td>

                    <td>
                      {b.nama_lapangan || b.lapangan_nama || '-'}
                      <br />
                      {tglPanjang(b.tanggal)}
                    </td>

                    <td>
                      {jam(b.jam_mulai)}–{jam(b.jam_selesai)}
                    </td>

                    <td>
                      {rupiah(b.total_biaya ?? b.total)}
                    </td>

                    <td>
                      <span className="badge badge-warning">
                        Menunggu pembayaran
                      </span>
                    </td>

                    <td>
                      <Link
                        to={`/petugas/booking/${b.id}`}
                        className="table-link"
                      >
                        Lihat detail
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* INFORMASI */}
      <div
        className="card"
        style={{ marginTop: 22, padding: 16 }}
      >
        <strong>Informasi Petugas</strong>

        <p className="muted" style={{ marginBottom: 0 }}>
          Prioritaskan konfirmasi pembayaran booking yang masih
          berstatus menunggu pembayaran. Setiap aktivitas penting
          akan dicatat dalam Audit Log Admin.
        </p>
      </div>
    </>
  );
}
