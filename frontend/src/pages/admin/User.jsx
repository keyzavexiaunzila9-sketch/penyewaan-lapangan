
import { useEffect, useState } from 'react';
import { api, qs } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import Pagination from '../../components/Pagination.jsx';

const FORM_AWAL = {
  nama: '',
  username: '',
  no_hp: '',
  role: 'penyewa',
  password: '',
};

const LIMIT = 10;

export default function User() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(FORM_AWAL);

  const [filter, setFilter] = useState({
    search: '',
    role: '',
  });

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    limit: LIMIT,
  });

  const [editId, setEditId] = useState(null);
  const [modalTerbuka, setModalTerbuka] = useState(false);
  const [hapusTarget, setHapusTarget] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function muatUsers() {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(
        `/users${qs({
          search: filter.search,
          role: filter.role,
          page,
          limit: LIMIT,
        })}`
      );

      setUsers(Array.isArray(response?.data) ? response.data : []);

      setPagination({
        total: Number(response?.pagination?.total ?? 0),
        limit: Number(response?.pagination?.limit ?? LIMIT),
      });
    } catch (err) {
      setError(err.message || 'Gagal mengambil data pengguna.');
      setUsers([]);
      setPagination({
        total: 0,
        limit: LIMIT,
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    muatUsers();
  }, [filter.search, filter.role, page]);

  function ubahFilter(key, value) {
    setFilter((prev) => ({
      ...prev,
      [key]: value,
    }));

    setPage(1);
  }

  function bukaTambah() {
    setForm(FORM_AWAL);
    setEditId(null);
    setError('');
    setSuccess('');
    setModalTerbuka(true);
  }

  function bukaEdit(item) {
    setForm({
      nama: item.nama ?? '',
      username: item.username ?? '',
      no_hp: item.no_hp ?? '',
      role: item.role ?? 'penyewa',
      password: '',
    });

    setEditId(item.id);
    setError('');
    setSuccess('');
    setModalTerbuka(true);
  }

  function tutupModal() {
    if (saving) return;

    setModalTerbuka(false);
    setEditId(null);
    setForm(FORM_AWAL);
    setError('');
  }

  function ubahForm(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function simpan(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.nama.trim()) {
      setError('Nama lengkap wajib diisi.');
      return;
    }

    if (!form.username.trim()) {
      setError('Username wajib diisi.');
      return;
    }

    if (!['penyewa', 'petugas', 'admin'].includes(form.role)) {
      setError('Role pengguna tidak valid.');
      return;
    }

    if (!editId && !form.password) {
      setError('Password wajib diisi untuk akun baru.');
      return;
    }

    if (!editId && form.password.length < 8) {
      setError('Password minimal 8 karakter.');
      return;
    }

    const payload = {
      nama: form.nama.trim(),
      username: form.username.trim(),
      no_hp: form.no_hp.trim() || null,
      role: form.role,
    };

    if (!editId) {
      payload.password = form.password;
    }

    setSaving(true);

    try {
      if (editId) {
        await api.put(`/users/${editId}`, payload);
        setSuccess('Data pengguna berhasil diperbarui.');
      } else {
        await api.post('/users', payload);
        setSuccess('Pengguna berhasil ditambahkan.');
      }

      setModalTerbuka(false);
      setEditId(null);
      setForm(FORM_AWAL);

      await muatUsers();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan data pengguna.');
    } finally {
      setSaving(false);
    }
  }

  async function konfirmasiHapus() {
    if (!hapusTarget || deleting) return;

    setError('');
    setSuccess('');
    setDeleting(true);

    try {
      await api.del(`/users/${hapusTarget.id}`);

      setHapusTarget(null);
      setSuccess('Pengguna berhasil dihapus.');

      // Jika halaman terakhir menjadi kosong setelah penghapusan,
      // kembali ke halaman sebelumnya.
      const jumlahSisa = users.length - 1;

      if (jumlahSisa === 0 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await muatUsers();
      }
    } catch (err) {
      setError(err.message || 'Gagal menghapus pengguna.');
      setHapusTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Manajemen User"
        description="Kelola akun penyewa, petugas, dan admin."
      />

      {success && <Alert type="success">{success}</Alert>}

      {error && !modalTerbuka && (
        <Alert type="error">{error}</Alert>
      )}

      {/* Filter dan tombol tambah */}
      <div className="admin-user-toolbar">
        <div className="admin-user-filters">
          <input
            className="input"
            type="search"
            placeholder="Cari nama atau username..."
            value={filter.search}
            onChange={(e) => ubahFilter('search', e.target.value)}
          />

          <select
            className="input"
            value={filter.role}
            onChange={(e) => ubahFilter('role', e.target.value)}
          >
            <option value="">Semua Role</option>
            <option value="admin">Admin</option>
            <option value="petugas">Petugas</option>
            <option value="penyewa">Penyewa</option>
          </select>
        </div>

        <button
          type="button"
          className="btn"
          onClick={bukaTambah}
        >
          + Tambah User
        </button>
      </div>

      {/* Tabel User */}
      <div className="card admin-user-card">
        <div className="admin-user-card-header">
          <div>
            <h3>Daftar Pengguna</h3>
            <p>Informasi akun yang terdaftar pada sistem.</p>
          </div>

          <span className="admin-tarif-count">
            {pagination.total} pengguna
          </span>
        </div>

        {loading ? (
          <div className="empty">Memuat data pengguna...</div>
        ) : users.length === 0 ? (
          <div className="empty">
            Tidak ada data pengguna.
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="admin-user-table">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Nama Lengkap</th>
                    <th>Username</th>
                    <th>No. HP</th>
                    <th>Role</th>
                    <th>Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((item, index) => (
                    <tr key={item.id}>
                      <td>{(page - 1) * LIMIT + index + 1}</td>

                      <td>{item.nama}</td>

                      <td>{item.username}</td>

                      <td>{item.no_hp || '-'}</td>

                      <td>
                        <span className="admin-user-role">
                          {item.role}
                        </span>
                      </td>

                      <td>
                        <div className="admin-user-actions">
                          <button
                            type="button"
                            className="table-link"
                            onClick={() => bukaEdit(item)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="table-link danger"
                            onClick={() => setHapusTarget(item)}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              limit={pagination.limit}
              total={pagination.total}
              onChange={setPage}
              satuan="pengguna"
            />
          </>
        )}
      </div>

      {/* Modal Tambah / Edit User */}
      {modalTerbuka && (
        <div
          className="admin-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              tutupModal();
            }
          }}
        >
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-modal-title"
          >
            <div className="admin-modal-header">
              <div>
                <h3 id="user-modal-title">
                  {editId ? 'Edit Pengguna' : 'Tambah Pengguna'}
                </h3>

                <p>
                  {editId
                    ? 'Perbarui informasi akun pengguna.'
                    : 'Masukkan informasi akun pengguna baru.'}
                </p>
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={tutupModal}
                disabled={saving}
                aria-label="Tutup modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={simpan}>
              <div className="admin-modal-body">
                {error && <Alert type="error">{error}</Alert>}

                <div className="field">
                  <label htmlFor="user-nama">Nama Lengkap</label>

                  <input
                    id="user-nama"
                    className="input"
                    name="nama"
                    type="text"
                    placeholder="Masukkan nama lengkap"
                    value={form.nama}
                    onChange={ubahForm}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="user-username">Username</label>

                  <input
                    id="user-username"
                    className="input"
                    name="username"
                    type="text"
                    placeholder="Masukkan username"
                    value={form.username}
                    onChange={ubahForm}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="user-nohp">Nomor HP</label>

                  <input
                    id="user-nohp"
                    className="input"
                    name="no_hp"
                    type="tel"
                    placeholder="Contoh: 081234567890"
                    value={form.no_hp}
                    onChange={ubahForm}
                  />
                </div>

                <div className="field">
                  <label htmlFor="user-role">Role</label>

                  <select
                    id="user-role"
                    className="input"
                    name="role"
                    value={form.role}
                    onChange={ubahForm}
                    required
                  >
                    <option value="penyewa">Penyewa</option>
                    <option value="petugas">Petugas</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                {!editId && (
                  <div className="field">
                    <label htmlFor="user-password">Password</label>

                    <input
                      id="user-password"
                      className="input"
                      name="password"
                      type="password"
                      placeholder="Minimal 8 karakter"
                      value={form.password}
                      onChange={ubahForm}
                      minLength={8}
                      required
                      autoComplete="new-password"
                    />
                  </div>
                )}

                {editId && (
                  <div className="notice">
                    Password tidak diubah melalui formulir edit ini.
                    Perubahan password menggunakan fitur khusus agar
                    validasi password lama tetap diterapkan.
                  </div>
                )}
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={tutupModal}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="btn"
                  disabled={saving}
                >
                  {saving
                    ? 'Menyimpan...'
                    : editId
                      ? 'Simpan Perubahan'
                      : 'Tambah Pengguna'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dialog Konfirmasi Hapus */}
      {hapusTarget && (
        <div className="admin-modal-overlay">
          <div
            className="admin-confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="hapus-user-title"
          >
            <div className="admin-confirm-icon">!</div>

            <h3 id="hapus-user-title">Hapus Pengguna?</h3>

            <p>
              Apakah kamu yakin ingin menghapus akun{' '}
              <strong>{hapusTarget.nama}</strong> (
              {hapusTarget.username})?
              Tindakan ini tidak dapat dibatalkan.
            </p>

            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setHapusTarget(null)}
                disabled={deleting}
              >
                Batal
              </button>

              <button
                type="button"
                className="btn admin-delete-btn"
                onClick={konfirmasiHapus}
                disabled={deleting}
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
