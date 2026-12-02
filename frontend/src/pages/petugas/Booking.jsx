
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { rupiah, jam, tglPendek } from '../../utils/format.js';

const LIMIT = 10;

function ambilData(response) {
  return response?.data ?? response;
}

function labelStatus(status) {
  const daftar = {
    menunggu_pembayaran: 'Menunggu pembayaran',
    dikonfirmasi: 'Dikonfirmasi',
    selesai: 'Selesai',
    dibatalkan: 'Dibatalkan',
  };

  return daftar[status] ?? status ?? '-';
}

export default function Booking() {
  const [filter, setFilter] = useState({
    tanggal: '',
    status: '',
  });

  const [booking, setBooking] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  async function cari(halaman = 1, f = filter) {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(
        '/booking' + qs({
          tanggal: f.tanggal,
          status: f.status,
          page: halaman,
          limit: LIMIT,
        })
      );

      const data = ambilData(response);

      const rows = Array.isArray(data)
        ? data
        : data?.booking ?? [];

      const pagination = response?.pagination ?? data?.pagination;

      setBooking(rows);
      setTotal(Number(pagination?.total ?? rows.length));
      setPage(halaman);
    } catch (e) {
      setBooking([]);
      setTotal(0);
      setError(e.message || 'Gagal memuat data booking.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    cari(1);
    // Memuat data pertama kali.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalHalaman = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <>
      <PageHeader
        crumb="Petugas / Booking"
        title="Booking"
        desc="Kelola booking online dan booking yang dibuat oleh petugas."
      />

      <Alert type="error">{error}</Alert>

      <form
        className="filters"
        onSubmit={(e) => {
          e.preventDefault();
          cari(1);
        }}
      >
        <div className="field">
          <label htmlFor="tanggal">Tanggal</label>
          <input
            id="tanggal"
            type="date"
            className="input"
            value={filter.tanggal}
            onChange={(e) =>
              setFilter({ ...filter, tanggal: e.target.value })
            }
          />
        </div>

        <div className="field grow">
          <label htmlFor="status">Status</label>
          <select
            id="status"
            className="input"
            value={filter.status}
            onChange={(e) =>
              setFilter({ ...filter, status: e.target.value })
            }
          >
            <option value="">Semua status</option>
            <option value="menunggu_pembayaran">Menunggu pembayaran</option>
            <option value="dikonfirmasi">Dikonfirmasi</option>
            <option value="selesai">Selesai</option>
            <option value="dibatalkan">Dibatalkan</option>
          </select>
        </div>

        <button type="submit" className="btn" disabled={loading}>
          {loading ? 'Memuat...' : 'Filter'}
        </button>

        <button
          type="button"
          className="btn btn-outline"
          disabled={loading}
          onClick={() => {
            const filterAwal = { tanggal: '', status: '' };
            setFilter(filterAwal);
            cari(1, filterAwal);
          }}
        >
          Reset
        </button>
      </form>

      <div className="section-head" style={{ marginTop: 24 }}>
        <h2>Daftar booking</h2>

        <Link to="/petugas/booking/tambah" className="btn">
          Tambah booking
        </Link>
      </div>

      {loading ? (
        <p className="muted">Memuat data booking...</p>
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
                    Belum ada data booking.
                  </td>
                </tr>
              ) : (
                booking.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>
                        {b.kode ?? `BK-${String(b.id).padStart(4, '0')}`}
                      </strong>
                      <br />
                      {b.nama_penyewa ?? b.nama ?? '-'}
                    </td>

                    <td>
                      {b.nama_lapangan ?? b.lapangan_nama ?? '-'}
                      <br />
                      {tglPendek(b.tanggal)}
                    </td>

                    <td>
                      {jam(b.jam_mulai)}–{jam(b.jam_selesai)}
                    </td>

                    <td>
                      {rupiah(b.total_biaya ?? b.total)}
                    </td>

                    <td>
                      <StatusBadge status={b.status} />
                      <div className="muted" style={{ fontSize: 12 }}>
                        {labelStatus(b.status)}
                      </div>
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

      <div className="card" style={{ marginTop: 22, padding: 16 }}>
        Buka detail booking untuk melakukan konfirmasi pembayaran,
        pembatalan, menandai booking selesai, atau mencetak bukti.
        Aksi mengikuti status booking.
      </div>

      <div
        className="pagination"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginTop: 20,
          flexWrap: 'wrap',
        }}
      >
        <span className="muted">
          Menampilkan {booking.length} dari {total} booking
        </span>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-outline"
            disabled={page <= 1 || loading}
            onClick={() => cari(page - 1)}
          >
            Sebelumnya
          </button>

          <span className="muted">
            {page} / {totalHalaman}
          </span>

          <button
            type="button"
            className="btn btn-outline"
            disabled={page >= totalHalaman || loading}
            onClick={() => cari(page + 1)}
          >
            Berikutnya
          </button>
        </div>
      </div>
    </>
  );
}
