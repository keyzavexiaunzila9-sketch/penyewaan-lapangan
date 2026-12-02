
import { useEffect, useState } from 'react';
import { api, qs } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import Pagination from '../../components/Pagination.jsx';
import { waktuLengkap } from '../../utils/format.js';

const LABEL_AKSI = {
  login: 'Login',
  booking: 'Booking dibuat',
  bayar: 'Pembayaran dikonfirmasi',
  batal: 'Booking dibatalkan',
  ekspor: 'Ekspor laporan',
};

export default function AuditLog() {
  const [filter, setFilter] = useState({
    aksi: '',
    tanggal_mulai: '',
    tanggal_selesai: '',
    search: '',
  });

  const [searchInput, setSearchInput] = useState('');
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({
    halaman: 1,
    limit: 10,
    total: 0,
    totalHalaman: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function muatLog(halaman = 1, filterAktif = filter) {
    setLoading(true);
    setError('');

    try {
      const params = {
        ...filterAktif,
        page: halaman,
        limit: pagination.limit,
      };

      Object.keys(params).forEach((key) => {
        if (params[key] === '') delete params[key];
      });

      const response = await api.get(`/audit-log${qs(params)}`);

setLogs(Array.isArray(response?.data) ? response.data : []);

setPagination(
  response?.pagination || {
    halaman: 1,
    limit: 10,
    total: 0,
    totalHalaman: 1,
  }
);
    } catch (e) {
      setLogs([]);
      setError(e.message || 'Gagal mengambil data audit log.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    muatLog(1);
  }, []);

  function terapkanFilter(e) {
    e.preventDefault();

    if (
      (filter.tanggal_mulai && !filter.tanggal_selesai) ||
      (!filter.tanggal_mulai && filter.tanggal_selesai)
    ) {
      setError('Tanggal mulai dan tanggal selesai harus diisi bersamaan.');
      return;
    }

    if (
      filter.tanggal_mulai &&
      filter.tanggal_selesai &&
      filter.tanggal_mulai > filter.tanggal_selesai
    ) {
      setError('Tanggal mulai tidak boleh melebihi tanggal selesai.');
      return;
    }

    const filterBaru = {
      ...filter,
      search: searchInput.trim(),
    };

    setFilter(filterBaru);
    muatLog(1, filterBaru);
  }

  function resetFilter() {
    const filterBaru = {
      aksi: '',
      tanggal_mulai: '',
      tanggal_selesai: '',
      search: '',
    };

    setFilter(filterBaru);
    setSearchInput('');
    muatLog(1, filterBaru);
  }

  return (
    <>
      <PageHeader
        crumb="Admin / Audit Log"
        title="Audit Log"
        desc="Jejak aktivitas pengguna dalam sistem LapanganKu."
      />

      <Alert type="error">{error}</Alert>

      <form
        className="admin-audit-filters"
        onSubmit={terapkanFilter}
      >
        <div className="field">
          <label htmlFor="audit-search">Cari pengguna</label>
          <input
            id="audit-search"
            type="text"
            className="input"
            placeholder="Nama atau username..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="audit-aksi">Aktivitas</label>
          <select
            id="audit-aksi"
            className="input"
            value={filter.aksi}
            onChange={(e) =>
              setFilter({ ...filter, aksi: e.target.value })
            }
          >
            <option value="">Semua aktivitas</option>
            <option value="login">Login</option>
            <option value="booking">Booking dibuat</option>
            <option value="bayar">Pembayaran dikonfirmasi</option>
            <option value="batal">Booking dibatalkan</option>
            <option value="ekspor">Ekspor laporan</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="audit-mulai">Dari tanggal</label>
          <input
            id="audit-mulai"
            type="date"
            className="input"
            value={filter.tanggal_mulai}
            max={filter.tanggal_selesai || undefined}
            onChange={(e) =>
              setFilter({
                ...filter,
                tanggal_mulai: e.target.value,
              })
            }
          />
        </div>

        <div className="field">
          <label htmlFor="audit-selesai">Sampai tanggal</label>
          <input
            id="audit-selesai"
            type="date"
            className="input"
            value={filter.tanggal_selesai}
            min={filter.tanggal_mulai || undefined}
            onChange={(e) =>
              setFilter({
                ...filter,
                tanggal_selesai: e.target.value,
              })
            }
          />
        </div>

        <div className="admin-audit-filter-actions">
          <button
            type="submit"
            className="btn"
            disabled={loading}
          >
            {loading ? 'Memuat...' : 'Terapkan'}
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={resetFilter}
            disabled={loading}
          >
            Reset
          </button>
        </div>
      </form>

      <div className="card">
        <div className="section-head">
          <div>
            <h2>Riwayat Aktivitas</h2>
            <p className="muted">
              Total {pagination.total.toLocaleString('id-ID')} aktivitas.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => muatLog(pagination.halaman)}
            disabled={loading}
          >
            Muat Ulang
          </button>
        </div>

        <div className="table-wrap admin-audit-table">
          <table>
            <thead>
              <tr>
                <th>No.</th>
                <th>Pengguna / Role</th>
                <th>Aktivitas</th>
                <th>Booking Terkait</th>
                <th>Lapangan</th>
                <th>Waktu</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="empty">
                    Memuat audit log...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty">
                    Belum ada aktivitas pada filter ini.
                  </td>
                </tr>
              ) : (
                logs.map((item, index) => (
                  <tr key={item.id}>
                    <td>
                      {(pagination.halaman - 1) *
                        pagination.limit +
                        index +
                        1}
                    </td>

                    <td>
                      <strong>
                        {item.nama_pengguna ?? 'Pengguna tidak ditemukan'}
                      </strong>

                      <br />

                      <span className="muted">
                        @{item.username ?? '-'} · {item.role ?? '-'}
                      </span>
                    </td>

                    <td>
                      {LABEL_AKSI[item.aksi] ?? item.aksi ?? '-'}
                    </td>

                    <td>
                      {item.booking_id
                        ? `#${item.booking_id}`
                        : '—'}
                    </td>

                    <td>{item.nama_lapangan ?? '—'}</td>

                    <td>{waktuLengkap(item.waktu)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && pagination.total > 0 && (
          <Pagination
            page={pagination.halaman}
            limit={pagination.limit}
            total={pagination.total}
            onChange={(halaman) => muatLog(halaman)}
            satuan="aktivitas"
          />
        )}
      </div>

      <div className="notice" style={{ marginTop: 18 }}>
        Audit log bersifat read-only. Aktivitas yang dicatat meliputi
        login, pembuatan booking, konfirmasi pembayaran,
        pembatalan booking, dan ekspor laporan.
      </div>
    </>
  );
}
