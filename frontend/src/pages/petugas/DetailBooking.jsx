
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { rupiah, jam, tglPanjang, waktuLengkap } from '../../utils/format.js';

export default function DetailBooking() {
  const { id } = useParams();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function muatDetail() {
    setLoading(true);
    setError('');

    try {
      const result = await api.get(`/booking/${id}`);
      const data = result.data ?? result.booking ?? result;

      setBooking(data);
    } catch (e) {
      setError(e.message || 'Gagal memuat detail booking.');
      setBooking(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    muatDetail();
  }, [id]);

  async function jalankanAksi(path, pesan) {
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      await api.patch(`/booking/${id}/${path}`);
      setSuccess(pesan);
      await muatDetail();
    } catch (e) {
      setError(e.message || 'Aksi gagal dilakukan.');
    } finally {
      setSaving(false);
    }
  }

  function konfirmasiPembayaran() {
    const setuju = window.confirm(
      'Apakah pembayaran booking ini sudah diterima dan ingin dikonfirmasi?'
    );

    if (setuju) {
      jalankanAksi(
        'konfirmasi',
        'Pembayaran berhasil dikonfirmasi.'
      );
    }
  }

  function batalkanBooking() {
    const setuju = window.confirm(
      'Yakin ingin membatalkan booking ini?'
    );

    if (setuju) {
      jalankanAksi(
        'batal',
        'Booking berhasil dibatalkan.'
      );
    }
  }

  function tandaiSelesai() {
    const setuju = window.confirm(
      'Tandai booking ini sebagai selesai?'
    );

    if (setuju) {
      jalankanAksi(
        'selesai',
        'Booking berhasil ditandai selesai.'
      );
    }
  }

  function cetakBukti() {
    window.print();
  }

  if (loading) {
    return <p className="muted">Memuat detail booking...</p>;
  }

  if (!booking) {
    return (
      <>
        <PageHeader
          crumb="Petugas / Detail Booking"
          title="Detail booking"
        />

        {error && <Alert type="error">{error}</Alert>}

        <Link to="/petugas/booking" className="btn btn-outline">
          Kembali ke Booking
        </Link>
      </>
    );
  }

  const status = booking.status;

  const dapatKonfirmasi = status === 'menunggu_pembayaran';
  const dapatSelesai = status === 'dikonfirmasi';
  const dapatDibatalkan =
    status === 'menunggu_pembayaran' ||
    status === 'dikonfirmasi';

  const namaPenyewa =
    booking.nama_penyewa ??
    booking.penyewa?.nama ??
    booking.nama ??
    '—';

  const noHp =
    booking.no_hp ??
    booking.telepon_penyewa ??
    booking.penyewa?.no_hp ??
    '—';

  const namaLapangan =
    booking.nama_lapangan ??
    booking.lapangan?.nama ??
    '—';

  const namaJenis =
    booking.nama_jenis_lapangan ??
    booking.jenis_lapangan ??
    booking.lapangan?.jenis?.nama ??
    '';

  const totalBiaya =
    booking.total_biaya ??
    booking.total ??
    0;

  const durasi =
    booking.durasi_jam ??
    booking.durasi ??
    '—';

  const kodeBooking =
    booking.kode ??
    booking.kode_booking ??
    `BK-${String(booking.id).padStart(4, '0')}`;

  return (
    <>
      <div className="no-print">
        <PageHeader
          crumb="Petugas / Detail Booking"
          title="Detail booking"
          desc={`Booking / Detail · ${kodeBooking}`}
        />

        {error && <Alert type="error">{error}</Alert>}
        {success && <Alert type="success">{success}</Alert>}
      </div>

      <div className="booking-detail-grid">
        <section className="card booking-detail-card">
          <div className="booking-detail-title">
            <div>
              <p className="muted">Kode booking</p>
              <h2>{kodeBooking}</h2>
            </div>

            <StatusBadge status={status} />
          </div>

          <dl className="booking-data">
            <dt>Penyewa</dt>
            <dd>{namaPenyewa}</dd>

            <dt>Nomor HP</dt>
            <dd>{noHp}</dd>

            <dt>Lapangan</dt>
            <dd>
              {namaLapangan}
              {namaJenis ? ` · ${namaJenis}` : ''}
            </dd>

            <dt>Tanggal</dt>
            <dd>
              {booking.tanggal
                ? tglPanjang(booking.tanggal)
                : '—'}
            </dd>

            <dt>Jam bermain</dt>
            <dd>
              {jam(booking.jam_mulai)}
              {' – '}
              {jam(booking.jam_selesai)}
            </dd>

            <dt>Durasi</dt>
            <dd>{durasi} jam</dd>

            <dt>Total biaya</dt>
            <dd>{rupiah(totalBiaya)}</dd>

            <dt>Status booking</dt>
            <dd>{status?.replaceAll('_', ' ') ?? '—'}</dd>

            <dt>Dibuat pada</dt>
            <dd>
              {booking.created_at
                ? waktuLengkap(booking.created_at)
                : '—'}
            </dd>
          </dl>
        </section>

        <aside className="card booking-payment-card">
          <h2>Kelola booking</h2>

          {dapatKonfirmasi && (
            <>
              <p className="muted">
                Booking masih menunggu pembayaran. Jika pembayaran
                sudah diterima, konfirmasikan booking ini.
              </p>

              <button
                type="button"
                className="btn"
                onClick={konfirmasiPembayaran}
                disabled={saving}
              >
                {saving ? 'Memproses...' : 'Konfirmasi pembayaran'}
              </button>
            </>
          )}

          {dapatSelesai && (
            <p className="muted">
              Pembayaran sudah dikonfirmasi. Setelah penyewa selesai
              menggunakan lapangan, tandai booking sebagai selesai.
            </p>
          )}

          {status === 'selesai' && (
            <Alert type="success">
              Booking ini sudah selesai.
            </Alert>
          )}

          {status === 'dibatalkan' && (
            <Alert type="error">
              Booking ini sudah dibatalkan.
            </Alert>
          )}

          {!dapatKonfirmasi && !dapatSelesai && (
            <p className="muted">
              Tidak ada tindakan yang tersedia untuk status booking ini.
            </p>
          )}
        </aside>
      </div>

      <div className="booking-detail-actions no-print">
       <Link
            to={`/petugas/booking/${id}/bukti`}
            className="btn btn-outline">
            Lihat Bukti Booking
      </Link>

        <button
          type="button"
          className="btn btn-outline"
          onClick={cetakBukti}
        >
          Cetak bukti
        </button>

        {dapatDibatalkan && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={batalkanBooking}
            disabled={saving}
          >
            Batalkan booking
          </button>
        )}

        {dapatSelesai && (
          <button
            type="button"
            className="btn"
            onClick={tandaiSelesai}
            disabled={saving}
          >
            Tandai selesai
          </button>
        )}
      </div>

      <div className="notice no-print" style={{ marginTop: 22 }}>
        Alur status booking:
        <br />
        Menunggu pembayaran → Dikonfirmasi → Selesai.
        <br />
        Booking juga dapat dibatalkan sesuai ketentuan backend.
      </div>
    </>
  );
}
