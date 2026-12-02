
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import { imgUrl } from '../../utils/format.js';

export default function Lapangan() {
  const [lapangan, setLapangan] = useState([]);
  const [jenis, setJenis] = useState([]);

  const [filter, setFilter] = useState({
    search: '',
    jenis_id: '',
  });

  const [hapusTarget, setHapusTarget] = useState(null);

  const [loading, setLoading] = useState(true);
  const [loadingJenis, setLoadingJenis] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Mengambil daftar jenis lapangan
  async function muatJenis() {
    setLoadingJenis(true);

    try {
      const response = await api.get('/jenis-lapangan');

      setJenis(
        Array.isArray(response?.data) ? response.data : []
      );
    } catch (err) {
      setError(err.message || 'Gagal mengambil jenis lapangan.');
    } finally {
      setLoadingJenis(false);
    }
  }

  // Mengambil daftar lapangan
  async function muatLapangan() {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(
        `/lapangan${qs({
          search: filter.search.trim(),
          jenis_id: filter.jenis_id,
          limit: 100,
        })}`
      );

      setLapangan(
        Array.isArray(response?.data) ? response.data : []
      );
    } catch (err) {
      setLapangan([]);
      setError(err.message || 'Gagal mengambil data lapangan.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    muatJenis();
  }, []);

  useEffect(() => {
    muatLapangan();
  }, [filter.search, filter.jenis_id]);

  // Mengaktifkan atau menonaktifkan lapangan
  async function ubahStatus(item, statusBaru) {
    setError('');
    setSuccess('');
    setSavingStatus(true);

    try {
      await api.put(`/lapangan/${item.id}`, {
        status: statusBaru,
      });

      setSuccess(
        statusBaru === 'aktif'
          ? 'Lapangan berhasil diaktifkan.'
          : 'Lapangan berhasil dinonaktifkan.'
      );

      setHapusTarget(null);

      await muatLapangan();
    } catch (err) {
      setError(err.message || 'Gagal memperbarui status lapangan.');
    } finally {
      setSavingStatus(false);
    }
  }

  function formatJam(jam) {
    if (!jam) return '-';
    return String(jam).slice(0, 5).replace(':', '.');
  }

  return (
    <>
      <PageHeader
        title="Manajemen Lapangan"
        description="Kelola informasi, foto, dan status lapangan."
      />

      {success && <Alert type="success">{success}</Alert>}

      {error && <Alert type="error">{error}</Alert>}

      <div className="admin-lapangan-toolbar">
        <div className="admin-lapangan-filters">
          <input
            className="input"
            type="search"
            placeholder="Cari nama lapangan..."
            value={filter.search}
            onChange={(e) =>
              setFilter((prev) => ({
                ...prev,
                search: e.target.value,
              }))
            }
          />

          <select
            className="input"
            value={filter.jenis_id}
            onChange={(e) =>
              setFilter((prev) => ({
                ...prev,
                jenis_id: e.target.value,
              }))
            }
            disabled={loadingJenis}
          >
            <option value="">Semua Jenis</option>

            {jenis.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nama}
              </option>
            ))}
          </select>
        </div>

        <Link to="/admin/lapangan/tambah" className="btn">
          + Tambah Lapangan
        </Link>
      </div>

      <div className="card admin-lapangan-card">
        <div className="admin-lapangan-card-header">
          <div>
            <h3>Daftar Lapangan</h3>
            <p>Informasi seluruh lapangan yang terdaftar.</p>
          </div>

          <span className="admin-tarif-count">
            {lapangan.length} lapangan
          </span>
        </div>

        {loading ? (
          <div className="empty">
            Memuat data lapangan...
          </div>
        ) : lapangan.length === 0 ? (
          <div className="empty">
            Belum ada data lapangan.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-lapangan-table">
              <thead>
                <tr>
                  <th>Foto</th>
                  <th>Nama Lapangan</th>
                  <th>Jenis</th>
                  <th>Jam Operasional</th>
                  <th>Jam Lampu</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {lapangan.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.gambar ? (
                        <img
                          className="admin-lapangan-photo"
                          src={imgUrl(item.gambar)}
                          alt={item.nama}
                        />
                      ) : (
                        <div className="admin-lapangan-photo-placeholder">
                          -
                        </div>
                      )}
                    </td>

                    <td>
                      <strong>{item.nama}</strong>
                    </td>

                    <td>{item.jenis_lapangan || '-'}</td>

                    <td>
                      {formatJam(item.jam_buka)} –{' '}
                      {formatJam(item.jam_tutup)}
                    </td>

                    <td>
                      {formatJam(item.jam_mulai_lampu)}
                    </td>

                    <td>
                      <span
                        className={`admin-status ${
                          item.status === 'aktif'
                            ? 'active'
                            : 'inactive'
                        }`}
                      >
                        {item.status === 'aktif'
                          ? 'Aktif'
                          : 'Nonaktif'}
                      </span>
                    </td>

                    <td>
                      <div className="admin-lapangan-actions">
                        <Link
                          to={`/admin/lapangan/${item.id}/edit`}
                          className="table-link"
                        >
                          Edit
                        </Link>

                        {item.status === 'aktif' ? (
                          <button
                            type="button"
                            className="table-link danger"
                            onClick={() => setHapusTarget(item)}
                          >
                            Nonaktifkan
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="table-link"
                            onClick={() => ubahStatus(item, 'aktif')}
                            disabled={savingStatus}
                          >
                            Aktifkan
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dialog konfirmasi nonaktifkan */}
      {hapusTarget && (
        <div className="admin-modal-overlay">
          <div
            className="admin-confirm-modal"
            role="alertdialog"
            aria-modal="true"
          >
            <div className="admin-confirm-icon">!</div>

            <h3>Nonaktifkan Lapangan?</h3>

            <p>
              Lapangan <strong>{hapusTarget.nama}</strong> akan
              dinonaktifkan dan tidak tersedia untuk booking baru.
            </p>

            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setHapusTarget(null)}
                disabled={savingStatus}
              >
                Batal
              </button>

              <button
                type="button"
                className="btn admin-delete-btn"
                onClick={() => ubahStatus(hapusTarget, 'nonaktif')}
                disabled={savingStatus}
              >
                {savingStatus ? 'Memproses...' : 'Ya, Nonaktifkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
