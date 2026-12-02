
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Pagination from '../../components/Pagination.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import { STATUS_BOOKING } from '../../utils/constants.js';
import { rupiah, jam, tglPendek } from '../../utils/format.js';

const LIMIT = 10;

export default function BookingSaya() {
  const [status, setStatus] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [page, setPage] = useState(1);
  const [hasil, setHasil] = useState({
    data: [],
    total: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [batal, setBatal] = useState(null);
  const [busy, setBusy] = useState(false);

  // Mengambil booking milik penyewa
  const muat = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(
        '/booking' +
          qs({
            status: filterStatus || undefined,
            page,
            limit: LIMIT,
          })
      );

      setHasil({
        data: Array.isArray(response.data) ? response.data : [],
        total: Number(response.pagination?.total || 0),
      });
    } catch (e) {
      setHasil({ data: [], total: 0 });
      setError(e.message || 'Gagal mengambil data booking.');
    } finally {
      setLoading(false);
    }
  }, [filterStatus, page]);

  useEffect(() => {
    muat();
  }, [muat]);

  // Terapkan filter status
  function terapkan(e) {
    e.preventDefault();
    setPage(1);
    setFilterStatus(status);
  }

  // Batalkan booking
  async function konfirmasiBatal() {
    if (!batal || busy) return;

    setBusy(true);
    setError('');

    try {
      await api.patch(`/booking/${batal.id}/batal`);

      setBatal(null);
      await muat();
    } catch (e) {
      setError(e.message || 'Gagal membatalkan booking.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        crumb="Penyewa / Booking saya"
        title="Booking Saya"
        desc="Lihat riwayat penyewaan dan status booking Anda."
      />

      <Alert type="error">{error}</Alert>

      {/* Filter dan tombol booking */}
      <form className="filters" onSubmit={terapkan}>
        <div className="field">
          <label htmlFor="status">Filter status booking</label>

          <select
            id="status"
            className="input"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Semua status</option>

            {STATUS_BOOKING.map((s) => (
              <option key={s} value={s}>
                {s.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn">
          Terapkan
        </button>

        <Link to="/penyewa/jadwal" className="btn btn-primary">
          Booking Baru
        </Link>
      </form>

      {/* Tabel booking */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID Booking</th>
              <th>Lapangan / Tanggal</th>
              <th>Jam / Durasi</th>
              <th>Total Biaya</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="muted">
                  Memuat data booking...
                </td>
              </tr>
            ) : hasil.data.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  Belum ada booking.
                </td>
              </tr>
            ) : (
              hasil.data.map((b) => (
                <tr key={b.id}>
                  <td>
                    <strong>
                      BK-{String(b.id).padStart(4, '0')}
                    </strong>
                  </td>

                  <td>
                    {b.nama_lapangan || '-'}
                    <br />
                    <span className="muted">
                      {tglPendek(b.tanggal)}
                    </span>
                  </td>

                  <td>
                    {jam(b.jam_mulai)} – {jam(b.jam_selesai)}
                    <br />
                    <span className="muted">
                      {b.durasi_jam} jam
                    </span>
                  </td>

                  <td>{rupiah(b.total_biaya)}</td>

                  <td>
                    <StatusBadge status={b.status} />
                  </td>

                  <td className="aksi">
                    <Link
                      to={`/penyewa/booking/${b.id}`}
                      className="link"
                    >
                      Detail
                    </Link>

                    {b.status === 'menunggu_pembayaran' && (
                      <>
                        {' · '}
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => setBatal(b)}
                          disabled={busy}
                        >
                          Batalkan
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="note">
        Bukti booking dapat dilihat melalui halaman Detail Booking.
        Pembatalan hanya tersedia ketika status masih menunggu pembayaran.
      </div>

      <Pagination
        page={page}
        limit={LIMIT}
        total={hasil.total}
        onChange={setPage}
        satuan="booking"
      />

      {/* Dialog konfirmasi pembatalan */}
      <ConfirmDialog
        open={!!batal}
        title={`Batalkan booking BK-${String(
          batal?.id || ''
        ).padStart(4, '0')}?`}
        message="Apakah Anda yakin ingin membatalkan booking ini? Slot jadwal akan tersedia kembali."
        confirmLabel="Ya, batalkan"
        onConfirm={konfirmasiBatal}
        onCancel={() => {
          if (!busy) setBatal(null);
        }}
        busy={busy}
      />
    </>
  );
}
