
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import {
  rupiah,
  jam,
  tglPanjang,
  waktuLengkap,
} from '../../utils/format.js';

const PESAN_STATUS = {
  menunggu_pembayaran:
    'Silakan lakukan pembayaran sesuai arahan petugas. Booking menunggu konfirmasi pembayaran oleh petugas.',

  dikonfirmasi:
    'Pembayaran sudah dikonfirmasi oleh petugas. Tunjukkan bukti booking saat datang ke lapangan.',

  selesai:
    'Penyewaan ini sudah selesai. Terima kasih telah menggunakan layanan LapanganKu.',

  dibatalkan:
    'Booking ini telah dibatalkan dan slot jadwal sudah tersedia kembali.',
};

export default function DetailBooking() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(false);
  const [busy, setBusy] = useState(false);

  // Mengambil detail booking
  const muatBooking = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(`/booking/${id}`);
      setBooking(response.data);
    } catch (e) {
      setBooking(null);
      setError(e.message || 'Gagal mengambil detail booking.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    muatBooking();
  }, [muatBooking]);

  // Membatalkan booking
  async function batalkan() {
    if (busy || !booking) return;

    setBusy(true);
    setError('');

    try {
      await api.patch(`/booking/${id}/batal`);

      setDialog(false);
      await muatBooking();
    } catch (e) {
      setError(e.message || 'Gagal membatalkan booking.');
      setDialog(false);
    } finally {
      setBusy(false);
    }
  }

  const namaLapangan = booking?.nama_lapangan || '-';
  const namaJenis = booking?.jenis_lapangan || '-';
  const namaPenyewa = booking?.nama_penyewa || '-';
  const nomorTelepon = booking?.no_hp || '-';

  const kodeBooking = `BK-${String(
    booking?.id || id
  ).padStart(4, '0')}`;

  return (
    <>
      <PageHeader
        crumb="Penyewa / Booking / Detail booking"
        title="Detail Booking"
        desc="Periksa informasi penyewaan dan akses bukti booking."
      />

      <div className="actions">
        <button
          type="button"
          className="btn"
          onClick={() => navigate('/penyewa/booking')}
        >
          Kembali ke Booking
        </button>
      </div>

      <Alert type="error">{error}</Alert>

      {loading ? (
        <div className="card">
          <p className="muted">Memuat detail booking...</p>
        </div>
      ) : !booking ? (
        <div className="card empty">
          <p>Data booking tidak ditemukan.</p>

          <Link to="/penyewa/booking" className="link">
            Kembali ke Booking Saya
          </Link>
        </div>
      ) : (
        <>
          <div className="card">
            <div className="kode-head">
              <div>
                <span className="muted">Kode booking</span>
                <h2 className="kode">{kodeBooking}</h2>
              </div>

              <StatusBadge status={booking.status} />
            </div>

            <div className="divider" />

            <h3>Informasi Penyewa</h3>

            <dl className="kv">
              <dt>Nama penyewa</dt>
              <dd>{namaPenyewa}</dd>

              <dt>Nomor telepon</dt>
              <dd>{nomorTelepon}</dd>
            </dl>

            <div className="divider" />

            <h3>Informasi Lapangan</h3>

            <dl className="kv">
              <dt>Nama lapangan</dt>
              <dd>{namaLapangan}</dd>

              <dt>Jenis lapangan</dt>
              <dd>{namaJenis}</dd>
            </dl>

            <div className="divider" />

            <h3>Jadwal Penyewaan</h3>

            <dl className="kv">
              <dt>Tanggal</dt>
              <dd>{tglPanjang(booking.tanggal)}</dd>

              <dt>Jam mulai</dt>
              <dd>{jam(booking.jam_mulai)}</dd>

              <dt>Jam selesai</dt>
              <dd>{jam(booking.jam_selesai)}</dd>

              <dt>Durasi</dt>
              <dd>{booking.durasi_jam} jam</dd>
            </dl>

            <div className="divider" />

            <h3>Pembayaran</h3>

            <dl className="kv">
              <dt>Total biaya</dt>
              <dd>
                <strong>{rupiah(booking.total_biaya)}</strong>
              </dd>

              <dt>Status booking</dt>
              <dd>
                <StatusBadge status={booking.status} />
              </dd>

              <dt>Dibuat pada</dt>
              <dd>{waktuLengkap(booking.created_at)}</dd>
            </dl>
          </div>

          <div className="note">
            {PESAN_STATUS[booking.status] ||
              'Silakan hubungi petugas untuk informasi lebih lanjut mengenai booking ini.'}
          </div>

          <div className="actions">
            <Link
              to={`/penyewa/booking/${id}/bukti`}
              className="btn btn-primary"
            >
              Lihat Bukti Booking
            </Link>

            {booking.status === 'menunggu_pembayaran' && (
              <button
                type="button"
                className="btn"
                onClick={() => setDialog(true)}
                disabled={busy}
              >
                Batalkan Booking
              </button>
            )}
          </div>

          <ConfirmDialog
            open={dialog}
            title={`Batalkan booking ${kodeBooking}?`}
            message="Apakah Anda yakin ingin membatalkan booking ini? Slot jadwal akan tersedia kembali."
            confirmLabel="Ya, batalkan"
            onConfirm={batalkan}
            onCancel={() => {
              if (!busy) setDialog(false);
            }}
            busy={busy}
          />
        </>
      )}
    </>
  );
}
