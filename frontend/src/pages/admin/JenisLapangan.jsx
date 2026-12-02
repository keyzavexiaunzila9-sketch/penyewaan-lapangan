
import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';

const formAwal = {
  nama: '',
};

export default function JenisLapangan() {
  const [jenis, setJenis] = useState([]);
  const [form, setForm] = useState(formAwal);

  const [editId, setEditId] = useState(null);
  const [modalTerbuka, setModalTerbuka] = useState(false);
  const [hapusTarget, setHapusTarget] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Mengambil data jenis lapangan
  async function muatJenis() {
    setLoading(true);

    try {
      const response = await api.get('/jenis-lapangan');

      setJenis(
        Array.isArray(response?.data) ? response.data : []
      );
    } catch (err) {
      setJenis([]);
      setError(
        err.message || 'Gagal mengambil data jenis lapangan.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    muatJenis();
  }, []);

  // Membuka modal tambah
  function bukaTambah() {
    setForm(formAwal);
    setEditId(null);
    setError('');
    setSuccess('');
    setModalTerbuka(true);
  }

  // Membuka modal edit
  function bukaEdit(item) {
    setForm({
      nama: item.nama ?? '',
    });

    setEditId(item.id);
    setError('');
    setSuccess('');
    setModalTerbuka(true);
  }

  // Menutup modal
  function tutupModal() {
    if (saving) return;

    setModalTerbuka(false);
    setEditId(null);
    setForm(formAwal);
    setError('');
  }

  // Mengubah input
  function ubahForm(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // Menyimpan data
  async function simpan(e) {
    e.preventDefault();

    setError('');
    setSuccess('');

    const nama = form.nama.trim();

    if (!nama) {
      setError('Nama jenis lapangan wajib diisi.');
      return;
    }

    if (nama.length > 50) {
      setError('Nama jenis lapangan maksimal 50 karakter.');
      return;
    }

    setSaving(true);

    try {
      const payload = { nama };

      if (editId !== null) {
        await api.put(`/jenis-lapangan/${editId}`, payload);
        setSuccess('Jenis lapangan berhasil diperbarui.');
      } else {
        await api.post('/jenis-lapangan', payload);
        setSuccess('Jenis lapangan berhasil ditambahkan.');
      }

      setModalTerbuka(false);
      setEditId(null);
      setForm(formAwal);

      await muatJenis();
    } catch (err) {
      setError(
        err.message || 'Gagal menyimpan jenis lapangan.'
      );
    } finally {
      setSaving(false);
    }
  }

  // Menghapus data
  async function konfirmasiHapus() {
    if (!hapusTarget || deleting) return;

    setError('');
    setSuccess('');
    setDeleting(true);

    try {
      await api.del(`/jenis-lapangan/${hapusTarget.id}`);

      setHapusTarget(null);
      setSuccess('Jenis lapangan berhasil dihapus.');

      await muatJenis();
    } catch (err) {
      setError(
        err.message || 'Gagal menghapus jenis lapangan.'
      );
      setHapusTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Jenis Lapangan"
        description="Kelola kategori atau jenis lapangan yang tersedia."
      />

      {success && (
        <Alert type="success">{success}</Alert>
      )}

      {error && !modalTerbuka && (
        <Alert type="error">{error}</Alert>
      )}

      <div className="admin-jenis-toolbar">
        <div>
          <h3>Daftar Jenis Lapangan</h3>
          <p>
            Kelola jenis lapangan yang digunakan dalam sistem.
          </p>
        </div>

        <button
          type="button"
          className="btn"
          onClick={bukaTambah}
        >
          + Tambah Jenis
        </button>
      </div>

      <div className="card admin-jenis-card">
        {loading ? (
          <div className="empty">
            Memuat data jenis lapangan...
          </div>
        ) : jenis.length === 0 ? (
          <div className="empty">
            Belum ada data jenis lapangan.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-jenis-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Nama Jenis Lapangan</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {jenis.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td>{item.nama}</td>
                    <td>
                      <div className="admin-jenis-actions">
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
        )}
      </div>

      {/* Modal Tambah / Edit */}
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
            aria-labelledby="jenis-modal-title"
          >
            <div className="admin-modal-header">
              <div>
                <h3 id="jenis-modal-title">
                  {editId !== null
                    ? 'Edit Jenis Lapangan'
                    : 'Tambah Jenis Lapangan'}
                </h3>

                <p>
                  {editId !== null
                    ? 'Perbarui informasi jenis lapangan.'
                    : 'Masukkan jenis lapangan baru.'}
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
                {error && (
                  <Alert type="error">{error}</Alert>
                )}

                <div className="field">
                  <label htmlFor="jenis-nama">
                    Nama Jenis Lapangan
                  </label>

                  <input
                    id="jenis-nama"
                    className="input"
                    type="text"
                    name="nama"
                    placeholder="Masukkan nama jenis lapangan"
                    value={form.nama}
                    onChange={ubahForm}
                    maxLength={50}
                    required
                  />

                  <small>
                    Maksimal 50 karakter.
                  </small>
                </div>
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
                    : editId !== null
                      ? 'Simpan Perubahan'
                      : 'Simpan Jenis'}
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
          >
            <div className="admin-confirm-icon">!</div>

            <h3>Hapus Jenis Lapangan?</h3>

            <p>
              Jenis lapangan{' '}
              <strong>{hapusTarget.nama}</strong> akan dihapus.
              Pastikan jenis ini tidak sedang digunakan oleh
              data lapangan.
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
