
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import html2pdf from 'html2pdf.js';

import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_LABEL } from '../../utils/constants.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

import {
  rupiah,
  jam,
  tglPanjang,
  waktuLengkap,
} from '../../utils/format.js';

const PESAN_STATUS = {
  menunggu_pembayaran:
    'Booking menunggu pembayaran dan konfirmasi dari petugas.',

  dikonfirmasi:
    'Pembayaran telah dikonfirmasi oleh petugas. Tunjukkan bukti booking ini saat datang.',

  selesai:
    'Penyewaan telah selesai. Terima kasih telah menggunakan LapanganKu.',

  dibatalkan:
    'Booking ini telah dibatalkan.',
};

export default function BuktiBooking({
  basePath = '/penyewa/booking',
}) {
  const { id } = useParams();
  const { user } = useAuth();

  const buktiRef = useRef(null);

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let aktif = true;

    async function muatBukti() {
      setLoading(true);
      setError('');

      try {
        const response = await api.get(`/booking/${id}`);
        const data = response.data ?? response.booking ?? response;

        if (aktif) {
          setBooking(data);
        }
      } catch (e) {
        if (aktif) {
          setBooking(null);
          setError(e.message || 'Gagal mengambil bukti booking.');
        }
      } finally {
        if (aktif) {
          setLoading(false);
        }
      }
    }

    muatBukti();

    return () => {
      aktif = false;
    };
  }, [id]);

  const kodeBooking = booking
    ? `BK-${String(booking.id).padStart(4, '0')}`
    : `BK-${String(id).padStart(4, '0')}`;

  const namaPenyewa =
    booking?.nama_penyewa ??
    booking?.penyewa_nama ??
    booking?.penyewa?.nama ??
    booking?.nama ??
    '—';

  const nomorTelepon =
    booking?.no_hp ??
    booking?.penyewa_no_hp ??
    booking?.telepon_penyewa ??
    booking?.penyewa?.no_hp ??
    '—';

  const namaLapangan =
    booking?.nama_lapangan ??
    booking?.lapangan_nama ??
    booking?.lapangan?.nama ??
    '—';

  const jenisLapangan =
    booking?.nama_jenis_lapangan ??
    booking?.jenis_nama ??
    booking?.jenis_lapangan ??
    booking?.lapangan?.jenis?.nama ??
    '—';

  const totalBiaya =
    booking?.total_biaya ??
    booking?.total ??
    0;

  const durasi =
    booking?.durasi_jam ??
    booking?.durasi ??
    '—';

  // Mengunduh bukti booking sebagai PDF
  async function unduhPDF() {
    if (!buktiRef.current || downloading) return;

    setDownloading(true);

    try {
      const opsiPDF = {
        margin: [10, 10, 10, 10],

        filename: `Bukti-Booking-${kodeBooking}.pdf`,

        image: {
          type: 'jpeg',
          quality: 0.98,
        },

        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
        },

        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait',
        },

        pagebreak: {
          mode: ['avoid-all', 'css', 'legacy'],
        },
      };

      await html2pdf()
        .set(opsiPDF)
        .from(buktiRef.current)
        .save();

    } catch (e) {
      console.error('Gagal mengunduh PDF:', e);
      setError('Gagal mengunduh PDF. Silakan coba kembali.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <div className="no-print">
        <PageHeader
          crumb={`${ROLE_LABEL[user?.role] || 'Booking'} / Booking / Bukti booking`}
          title="Bukti Booking"
          desc="Bukti pemesanan lapangan LapanganKu."
        />

        {error && <Alert type="error">{error}</Alert>}
      </div>

      {loading ? (
        <div className="card">
          <p className="muted">Memuat bukti booking...</p>
        </div>
      ) : !booking ? (
        <div className="card empty">
          <p>Bukti booking tidak ditemukan.</p>

          <Link to={basePath} className="link">
            Kembali ke daftar booking
          </Link>
        </div>
      ) : (
        <>
          <div className="actions no-print">
            <Link
              to={`${basePath}/${id}`}
              className="btn btn-outline"
            >
              Kembali ke Detail Booking
            </Link>

            <button
              type="button"
              className="btn btn-outline"
              onClick={unduhPDF}
              disabled={downloading}
            >
              {downloading ? 'Menyiapkan PDF...' : 'Unduh PDF'}
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.print()}
            >
              Cetak Bukti
            </button>
          </div>

          <div className="card bukti" ref={buktiRef}>
            <div className="bukti-brand">LapanganKu</div>

            <div className="eyebrow">
              BUKTI PEMESANAN LAPANGAN
            </div>

            <h2 className="kode kode-lg">
              {kodeBooking}
            </h2>

            <div>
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
              <dd>{jenisLapangan}</dd>
            </dl>

            <div className="divider" />

            <h3>Jadwal Penyewaan</h3>

            <dl className="kv">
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
            </dl>

            <div className="divider" />

            <h3>Informasi Biaya</h3>

            <dl className="kv">
              <dt>Total biaya</dt>
              <dd>
                <strong>{rupiah(totalBiaya)}</strong>
              </dd>
            </dl>

            <div className="note">
              {PESAN_STATUS[booking.status] ||
                'Silakan hubungi petugas untuk informasi lebih lanjut.'}
            </div>

            <p className="caption muted">
              Ini merupakan bukti pemesanan, bukan bukti pelunasan.
              Tunjukkan bukti booking kepada petugas saat datang.
            </p>

            <p className="caption muted">
              Diterbitkan:{' '}
              {booking.created_at
                ? waktuLengkap(booking.created_at)
                : '—'}
            </p>

            <div className="bukti-footer">
              <strong>LapanganKu</strong>
              <p className="caption muted">
                Sistem Informasi Penyewaan Lapangan
              </p>
            </div>
          </div>
        </>
      )}
    </>
  );
}
