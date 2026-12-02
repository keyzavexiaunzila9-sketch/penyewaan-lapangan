
import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';

import { api, qs } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';

import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';

import {
  jam,
  tglPendek,
  tglPanjang,
  imgUrl,
} from '../../utils/format.js';

// Mengubah tanggal dan jam booking menjadi objek Date
function tanggalWaktu(tanggal, waktu) {
  if (!tanggal || !waktu) return null;

  const tanggalString = String(tanggal).slice(0, 10);
  const jamString = String(waktu).slice(0, 8);

  const hasil = new Date(`${tanggalString}T${jamString}`);

  return Number.isNaN(hasil.getTime()) ? null : hasil;
}

// Mengambil array dari respons API
function ambilArray(response) {
  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response)) {
    return response;
  }

  return [];
}

export default function Dashboard() {
  const { user } = useAuth();

  const [ringkasan, setRingkasan] = useState({
    booking_aktif: 0,
    booking_selesai: 0,
    menunggu_pembayaran: 0,
    jadwal_terdekat: null,
  });

  const [jenis, setJenis] = useState([]);
  const [lapangan, setLapangan] = useState([]);

  const [filter, setFilter] = useState({
    search: '',
    jenis_id: '',
  });

  const [loading, setLoading] = useState(true);
  const [loadingRingkasan, setLoadingRingkasan] = useState(true);
  const [loadingJenis, setLoadingJenis] = useState(true);

  const [error, setError] = useState('');
  const [errorRingkasan, setErrorRingkasan] = useState('');
  const [errorJenis, setErrorJenis] = useState('');

  // Mengambil ringkasan booking penyewa
  const ambilRingkasan = useCallback(async () => {
    setLoadingRingkasan(true);
    setErrorRingkasan('');

    try {
      const response = await api.get('/booking?limit=100');
      const bookings = ambilArray(response);

      const aktif = bookings.filter((booking) =>
        ['menunggu_pembayaran', 'dikonfirmasi'].includes(
          booking.status
        )
      );

      const selesai = bookings.filter(
        (booking) => booking.status === 'selesai'
      );

      const menunggu = bookings.filter(
        (booking) => booking.status === 'menunggu_pembayaran'
      );

      const sekarang = new Date();

      const terdekat =
        aktif
          .map((booking) => ({
            ...booking,
            waktu_booking: tanggalWaktu(
              booking.tanggal,
              booking.jam_mulai
            ),
          }))
          .filter(
            (booking) =>
              booking.waktu_booking &&
              booking.waktu_booking >= sekarang
          )
          .sort(
            (a, b) =>
              a.waktu_booking.getTime() -
              b.waktu_booking.getTime()
          )[0] || null;

      setRingkasan({
        booking_aktif: aktif.length,
        booking_selesai: selesai.length,
        menunggu_pembayaran: menunggu.length,
        jadwal_terdekat: terdekat,
      });
    } catch (e) {
      setErrorRingkasan(
        e.message || 'Gagal memuat ringkasan booking.'
      );
    } finally {
      setLoadingRingkasan(false);
    }
  }, []);

  // Mengambil semua jenis lapangan dari database
  const ambilJenis = useCallback(async () => {
    setLoadingJenis(true);
    setErrorJenis('');

    try {
      const response = await api.get('/jenis-lapangan');
      const daftarJenis = ambilArray(response);

      setJenis(daftarJenis);
    } catch (e) {
      setJenis([]);
      setErrorJenis(
        e.message || 'Gagal mengambil jenis olahraga.'
      );

      console.error('Gagal mengambil jenis lapangan:', e);
    } finally {
      setLoadingJenis(false);
    }
  }, []);

  // Mengambil daftar lapangan berdasarkan filter
  const ambilLapangan = useCallback(async (filterAktif = filter) => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(
        '/lapangan' +
          qs({
            search: filterAktif.search,
            jenis_id: filterAktif.jenis_id,
            status: 'aktif',
            limit: 100,
          })
      );

      setLapangan(ambilArray(response));
    } catch (e) {
      setLapangan([]);
      setError(
        e.message || 'Gagal memuat daftar lapangan.'
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  // Memuat seluruh data dashboard
  useEffect(() => {
    ambilRingkasan();
    ambilJenis();
    ambilLapangan({
      search: '',
      jenis_id: '',
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Menjalankan pencarian
  const cari = (e) => {
    e.preventDefault();
    ambilLapangan(filter);
  };

  // Menghapus filter pencarian
  const resetFilter = () => {
    const filterAwal = {
      search: '',
      jenis_id: '',
    };

    setFilter(filterAwal);
    ambilLapangan(filterAwal);
  };

  const t = ringkasan.jadwal_terdekat;

  return (
    <>
      <PageHeader
        crumb="Penyewa / Dashboard"
        title="Dashboard"
        desc={`Selamat datang, ${
          user?.nama?.split(' ')[0] || 'Penyewa'
        }. Temukan lapangan dan jadwalkan permainanmu.`}
      />

      {/* NOTIFIKASI ERROR */}
      <Alert type="error">
        {errorRingkasan || error || errorJenis}
      </Alert>

      {/* RINGKASAN BOOKING */}
      <div className="stats stats-3">
        <div className="card stat">
          <div className="stat-label">
            Booking aktif
          </div>

          <div className="stat-value">
            {loadingRingkasan
              ? '–'
              : ringkasan.booking_aktif}
          </div>

          <div className="caption muted">
            {loadingRingkasan
              ? 'Memuat data...'
              : `${ringkasan.menunggu_pembayaran} menunggu pembayaran`}
          </div>
        </div>

        <div className="card stat">
          <div className="stat-label">
            Booking selesai
          </div>

          <div className="stat-value">
            {loadingRingkasan
              ? '–'
              : ringkasan.booking_selesai}
          </div>

          <div className="caption muted">
            Riwayat penyewaan Anda
          </div>
        </div>

        <div className="card stat">
          <div className="stat-label">
            Jadwal terdekat
          </div>

          <div className="stat-value">
            {loadingRingkasan
              ? '–'
              : t
                ? tglPendek(t.tanggal)
                : '–'}
          </div>

          <div className="caption muted">
            {loadingRingkasan
              ? 'Memuat jadwal...'
              : t
                ? `${t.nama_lapangan} · ${jam(t.jam_mulai)}–${jam(t.jam_selesai)}`
                : 'Belum ada jadwal'}
          </div>
        </div>
      </div>

      {/* DETAIL JADWAL TERDEKAT */}
      {!loadingRingkasan && t && (
        <div className="card row-card">
          <div>
            <div className="row-title">
              Booking #{t.id} · {t.nama_lapangan}
            </div>

            <div className="muted">
              {tglPanjang(t.tanggal)} ·{' '}
              {jam(t.jam_mulai)}–{jam(t.jam_selesai)} ·{' '}
              {t.durasi_jam} jam
            </div>
          </div>

          <Link
            to={`/penyewa/booking/${t.id}`}
            className="btn"
          >
            Detail booking
          </Link>
        </div>
      )}

      {/* JUDUL DAFTAR LAPANGAN */}
      <div className="section-head">
        <div>
          <h2>Temukan lapangan</h2>

          <p className="muted">
            Pilih lapangan favoritmu dan cek jadwal yang tersedia.
          </p>
        </div>

        <span className="muted">
          {loadingJenis
            ? 'Memuat jenis olahraga...'
            : `${jenis.length} jenis olahraga`}
        </span>
      </div>

      {/* FILTER LAPANGAN */}
      <form className="filters" onSubmit={cari}>
        <div className="field grow">
          <label htmlFor="q">
            Cari lapangan
          </label>

          <input
            id="q"
            className="input"
            type="text"
            placeholder="Masukkan nama lapangan..."
            value={filter.search}
            onChange={(e) =>
              setFilter((sebelumnya) => ({
                ...sebelumnya,
                search: e.target.value,
              }))
            }
          />
        </div>

        <div className="field">
          <label htmlFor="jenis">
            Jenis olahraga
          </label>

          <select
            id="jenis"
            className="input"
            value={filter.jenis_id}
            onChange={(e) =>
              setFilter((sebelumnya) => ({
                ...sebelumnya,
                jenis_id: e.target.value,
              }))
            }
            disabled={loadingJenis}
          >
            <option value="">
              {loadingJenis
                ? 'Memuat jenis...'
                : 'Semua jenis'}
            </option>

            {jenis.map((j) => (
              <option key={j.id} value={j.id}>
                {j.nama}
              </option>
            ))}
          </select>
        </div>

        <button
          className="btn"
          type="submit"
          disabled={loading}
        >
          {loading ? 'Memuat...' : 'Cari lapangan'}
        </button>

        {(filter.search || filter.jenis_id) && (
          <button
            className="btn btn-secondary"
            type="button"
            onClick={resetFilter}
            disabled={loading}
          >
            Reset
          </button>
        )}
      </form>

      {/* HASIL DAFTAR LAPANGAN */}
      {loading ? (
        <div className="card empty">
          Memuat daftar lapangan...
        </div>
      ) : error ? (
        <div className="card empty">
          Gagal memuat lapangan. Silakan coba kembali.
        </div>
      ) : lapangan.length === 0 ? (
        <div className="card empty">
          Belum ada lapangan yang cocok dengan pencarianmu.
        </div>
      ) : (
        <div className="lap-grid">
          {lapangan.map((l) => (
            <div
              className="card lap-card"
              key={l.id}
            >
              {l.gambar ? (
                <img
                  className="media"
                  src={imgUrl(l.gambar)}
                  alt={l.nama}
                  loading="lazy"
                />
              ) : (
                <div className="media media-kosong">
                  Belum ada gambar
                </div>
              )}

              <div className="lap-card-content">
                <span className="lap-card-category">
                  {l.jenis_lapangan || 'Lapangan'}
                </span>

                <h3>{l.nama}</h3>

                <div className="muted lap-card-hours">
                  <span>Jam operasional</span>

                  <strong>
                    {jam(l.jam_buka)} – {jam(l.jam_tutup)}
                  </strong>
                </div>

                <div className="strong lap-card-price">
                  Lihat tarif di halaman jadwal
                </div>

                <Link
                  to={`/penyewa/jadwal?lapangan=${l.id}`}
                  className="btn lap-card-button"
                >
                  Lihat jadwal
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
