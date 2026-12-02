
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, qs } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import {
  rupiah,
  jam,
  tglPanjang,
  kapital,
  imgUrl,
} from '../../utils/format.js';

export default function BuatBooking() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params] = useSearchParams();

  const lapanganId = params.get('lapangan') || '';
  const tanggal = params.get('tanggal') || '';
  const mulai = params.get('mulai') || '';
  const selesai = params.get('selesai') || '';

  const lengkap = Boolean(
    lapanganId && tanggal && mulai && selesai
  );

  const [lapangan, setLapangan] = useState(null);
  const [estimasi, setEstimasi] = useState(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Mengambil data lapangan dan estimasi biaya
  useEffect(() => {
    let aktif = true;

    async function muatData() {
      if (!lengkap) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      setLapangan(null);
      setEstimasi(null);

      try {
        const [responseLapangan, responseEstimasi] =
          await Promise.all([
            api.get(`/lapangan/${lapanganId}`),
            api.get(
              '/booking/estimasi' +
                qs({
                  lapangan_id: lapanganId,
                  tanggal,
                  jam_mulai: mulai,
                  jam_selesai: selesai,
                })
            ),
          ]);

        if (!aktif) return;

        setLapangan(responseLapangan.data);
        setEstimasi(responseEstimasi.data);
      } catch (e) {
        if (aktif) {
          setLapangan(null);
          setEstimasi(null);
          setError(e.message || 'Gagal mengambil data booking.');
        }
      } finally {
        if (aktif) setLoading(false);
      }
    }

    muatData();

    return () => {
      aktif = false;
    };
  }, [lapanganId, tanggal, mulai, selesai, lengkap]);

  const kembali = `/penyewa/jadwal${qs({
    lapangan: lapanganId,
    tanggal,
  })}`;

  // Menyimpan booking
  async function simpan() {
    if (busy) return;

    if (!user || !lapangan || !estimasi) {
      setError('Data booking belum lengkap.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      // Periksa ulang estimasi dari backend
      const responseEstimasi = await api.get(
        '/booking/estimasi' +
          qs({
            lapangan_id: lapanganId,
            tanggal,
            jam_mulai: mulai,
            jam_selesai: selesai,
          })
      );

      const estimasiTerbaru = responseEstimasi.data;

      if (!estimasiTerbaru) {
        throw new Error('Estimasi booking tidak tersedia.');
      }

      setEstimasi(estimasiTerbaru);

      // Buat booking
      const response = await api.post('/booking', {
        lapangan_id: Number(lapanganId),
        tanggal,
        jam_mulai: mulai,
        jam_selesai: selesai,
      });

      const hasil = response.data;

      if (!hasil?.id) {
        throw new Error(
          'Booking diproses, tetapi ID booking tidak ditemukan.'
        );
      }

      navigate(`/penyewa/booking/${hasil.id}`, {
        replace: true,
      });
    } catch (e) {
      if (e.status === 409) {
        setError(
          'Jadwal sudah dibooking orang lain. Silakan pilih jam lain.'
        );
      } else {
        setError(e.message || 'Gagal membuat booking.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (!lengkap) {
    return (
      <>
        <PageHeader
          crumb="Penyewa / Jadwal / Buat booking"
          title="Buat Booking"
          desc="Pilih jadwal terlebih dahulu sebelum membuat booking."
        />

        <div className="card empty">
          <p>Belum ada jadwal yang dipilih.</p>

          <Link to="/penyewa/jadwal" className="link">
            Pilih jadwal sekarang
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        crumb="Penyewa / Jadwal / Buat booking"
        title="Konfirmasi Booking"
        desc="Periksa data penyewa, jadwal, dan rincian biaya sebelum menyimpan."
      />

      <Alert type="error">{error}</Alert>

      {loading ? (
        <div className="card">
          <p className="muted">Memuat data booking...</p>
        </div>
      ) : !lapangan || !estimasi ? (
        <div className="card empty">
          <p>Data booking tidak dapat dimuat.</p>

          <Link to={kembali} className="link">
            Kembali ke jadwal
          </Link>
        </div>
      ) : (
        <div className="cols">
          {/* Data penyewa dan jadwal */}
          <div className="card">
            <h2>Data Penyewa</h2>

            <div className="form">
              <div className="field">
                <label htmlFor="nama">Nama penyewa</label>
                <input
                  id="nama"
                  className="input"
                  value={user?.nama || '-'}
                  readOnly
                />
              </div>

              <div className="field">
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  className="input"
                  value={user?.username || '-'}
                  readOnly
                />
              </div>

              <div className="field">
                <label htmlFor="hp">Nomor telepon</label>
                <input
                  id="hp"
                  className="input"
                  value={user?.no_hp || '-'}
                  readOnly
                />
              </div>
            </div>

            <h2 className="sub-title">Jadwal Dipilih</h2>

            {lapangan.gambar ? (
              <img
                src={imgUrl(lapangan.gambar)}
                alt={lapangan.nama}
                className="media media-lg"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="media media-lg media-kosong">
                Belum ada gambar
              </div>
            )}

            <dl className="kv">
              <dt>Nama lapangan</dt>
              <dd>{lapangan.nama}</dd>

              <dt>Jenis lapangan</dt>
              <dd>
                {lapangan.jenis || lapangan.jenis_lapangan || '-'}
              </dd>

              <dt>Tanggal</dt>
              <dd>{tglPanjang(tanggal)}</dd>

              <dt>Jam bermain</dt>
              <dd>
                {jam(mulai)} – {jam(selesai)}
              </dd>

              <dt>Durasi</dt>
              <dd>{estimasi.durasi_jam} jam</dd>

              <dt>Tipe hari</dt>
              <dd>{kapital(estimasi.tipe_hari)}</dd>
            </dl>
          </div>

          {/* Rincian biaya */}
          <div className="card">
            <h2>Rincian Biaya</h2>

            <div className="rincian">
              <div className="info-line">
                <span className="muted">Lapangan</span>
                <strong>{lapangan.nama}</strong>
              </div>

              <div className="info-line">
                <span className="muted">Tanggal</span>
                <strong>{tglPanjang(tanggal)}</strong>
              </div>

              <div className="info-line">
                <span className="muted">Jam</span>
                <strong>
                  {jam(mulai)} – {jam(selesai)}
                </strong>
              </div>

              <div className="info-line">
                <span className="muted">Durasi</span>
                <strong>{estimasi.durasi_jam} jam</strong>
              </div>

              <div className="divider" />

              <div className="total">
                Total {rupiah(estimasi.total_biaya)}
              </div>
            </div>

            <div className="status-box">
              <StatusBadge status="menunggu_pembayaran" />
              <p className="caption muted">
                Status awal setelah booking berhasil dibuat.
              </p>
            </div>

            <div className="note">
              Pastikan jadwal dan lapangan sudah benar. Ketersediaan
              jadwal akan diperiksa kembali oleh server ketika booking
              disimpan.
            </div>

            <div className="actions stack">
              <button
                type="button"
                className="btn btn-primary"
                onClick={simpan}
                disabled={busy || !estimasi || !lapangan}
              >
                {busy ? 'Menyimpan booking...' : 'Konfirmasi Booking'}
              </button>

              <Link to={kembali} className="btn">
                Kembali ke Jadwal
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
