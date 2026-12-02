
import { useEffect, useState } from 'react';
import { api, qs } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import { rupiah } from '../../utils/format.js';

const FORM_AWAL = {
  lapangan_id: '',
  tipe_hari: 'weekday',
  pakai_lampu: '0',
  harga_per_jam: '',
};

export default function Tarif() {
  const [tarif, setTarif] = useState([]);
  const [lapangan, setLapangan] = useState([]);
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState(FORM_AWAL);

  const [editId, setEditId] = useState(null);
  const [modalTerbuka, setModalTerbuka] = useState(false);
  const [hapusTarget, setHapusTarget] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function muatLapangan() {
    try {
      const response = await api.get(`/lapangan${qs({ limit: 100 })}`);
      setLapangan(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      setError(err.message || 'Gagal mengambil data lapangan.');
    }
  }

  async function muatTarif() {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(
        `/tarif${qs({ lapangan_id: filter })}`
      );

      setTarif(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      setError(err.message || 'Gagal mengambil data tarif.');
      setTarif([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    muatLapangan();
  }, []);

  useEffect(() => {
    muatTarif();
  }, [filter]);

  function bukaTambah() {
    setForm({
      ...FORM_AWAL,
      lapangan_id: filter || '',
    });

    setEditId(null);
    setError('');
    setSuccess('');
    setModalTerbuka(true);
  }

  function bukaEdit(item) {
    setForm({
      lapangan_id: String(item.lapangan_id ?? ''),
      tipe_hari: item.tipe_hari ?? 'weekday',
      pakai_lampu: String(item.pakai_lampu ?? 0),
      harga_per_jam: String(item.harga_per_jam ?? ''),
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

    if (!form.lapangan_id) {
      setError('Silakan pilih lapangan.');
      return;
    }

    if (!['weekday', 'weekend'].includes(form.tipe_hari)) {
      setError('Tipe hari tidak valid.');
      return;
    }

    if (!['0', '1'].includes(form.pakai_lampu)) {
      setError('Pilihan penggunaan lampu tidak valid.');
      return;
    }

    const harga = Number(form.harga_per_jam);

    if (!Number.isFinite(harga) || harga <= 0) {
      setError('Harga tarif harus berupa angka lebih dari 0.');
      return;
    }

    const payload = {
      lapangan_id: Number(form.lapangan_id),
      tipe_hari: form.tipe_hari,
      pakai_lampu: Number(form.pakai_lampu),
      harga_per_jam: harga,
    };

    setSaving(true);

    try {
      if (editId) {
        await api.put(`/tarif/${editId}`, payload);
        setSuccess('Tarif berhasil diperbarui.');
      } else {
        await api.post('/tarif', payload);
        setSuccess('Tarif berhasil ditambahkan.');
      }

      setModalTerbuka(false);
      setEditId(null);
      setForm(FORM_AWAL);

      await muatTarif();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan tarif.');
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
      await api.del(`/tarif/${hapusTarget.id}`);

      setHapusTarget(null);
      setSuccess('Tarif berhasil dihapus.');

      await muatTarif();
    } catch (err) {
      setError(err.message || 'Gagal menghapus tarif.');
      setHapusTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Manajemen Tarif"
        description="Atur tarif sewa lapangan berdasarkan tipe hari dan penggunaan lampu."
      />

      {success && <Alert type="success">{success}</Alert>}

      {error && !modalTerbuka && (
        <Alert type="error">{error}</Alert>
      )}

      <div className="admin-tarif-toolbar">
        <div className="admin-tarif-filter">
          <label htmlFor="filter-lapangan">Filter Lapangan</label>

          <select
            id="filter-lapangan"
            className="input"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">Semua Lapangan</option>

            {lapangan.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nama}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn"
          onClick={bukaTambah}
          disabled={lapangan.length === 0}
        >
          + Tambah Tarif
        </button>
      </div>

      <div className="card admin-tarif-card">
        <div className="admin-tarif-card-header">
          <div>
            <h3>Daftar Tarif</h3>
            <p>Daftar harga sewa lapangan yang tersimpan.</p>
          </div>

          <span className="admin-tarif-count">
            {tarif.length} tarif
          </span>
        </div>

        {loading ? (
          <div className="empty">Memuat data tarif...</div>
        ) : tarif.length === 0 ? (
          <div className="empty">
            Belum ada data tarif.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-tarif-table">
              <thead>
                <tr>
                  <th>Lapangan</th>
                  <th>Tipe Hari</th>
                  <th>Penggunaan Lampu</th>
                  <th>Harga / Jam</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {tarif.map((item) => (
                  <tr key={item.id}>
                    <td>{item.nama_lapangan ?? '-'}</td>

                    <td>
                      {item.tipe_hari === 'weekday'
                        ? 'Weekday'
                        : item.tipe_hari === 'weekend'
                          ? 'Weekend'
                          : item.tipe_hari}
                    </td>

                    <td>
                      {Number(item.pakai_lampu) === 1
                        ? 'Dengan Lampu'
                        : 'Tanpa Lampu'}
                    </td>

                    <td>{rupiah(item.harga_per_jam)}</td>

                    <td>
                      <div className="admin-tarif-actions">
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
            aria-labelledby="tarif-modal-title"
          >
            <div className="admin-modal-header">
              <div>
                <h3 id="tarif-modal-title">
                  {editId ? 'Edit Tarif' : 'Tambah Tarif'}
                </h3>

                <p>
                  {editId
                    ? 'Perbarui informasi tarif lapangan.'
                    : 'Masukkan informasi tarif lapangan baru.'}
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
                  <label htmlFor="tarif-lapangan">Lapangan</label>

                  <select
                    id="tarif-lapangan"
                    className="input"
                    name="lapangan_id"
                    value={form.lapangan_id}
                    onChange={ubahForm}
                    required
                  >
                    <option value="">Pilih Lapangan</option>

                    {lapangan.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-tarif-form-grid">
                  <div className="field">
                    <label htmlFor="tarif-hari">Tipe Hari</label>

                    <select
                      id="tarif-hari"
                      className="input"
                      name="tipe_hari"
                      value={form.tipe_hari}
                      onChange={ubahForm}
                      required
                    >
                      <option value="weekday">Weekday</option>
                      <option value="weekend">Weekend</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="tarif-lampu">
                      Penggunaan Lampu
                    </label>

                    <select
                      id="tarif-lampu"
                      className="input"
                      name="pakai_lampu"
                      value={form.pakai_lampu}
                      onChange={ubahForm}
                      required
                    >
                      <option value="0">Tanpa Lampu</option>
                      <option value="1">Dengan Lampu</option>
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="tarif-harga">
                    Harga per Jam (Rp)
                  </label>

                  <input
                    id="tarif-harga"
                    className="input"
                    type="number"
                    name="harga_per_jam"
                    min="1"
                    step="1"
                    placeholder="Masukkan harga tarif"
                    value={form.harga_per_jam}
                    onChange={ubahForm}
                    required
                  />
                </div>

                <div className="notice">
                  Tarif dengan lampu digunakan mulai jam lampu pada
                  pengaturan lapangan. Sistem booking akan menghitung
                  tarif sesuai hari dan jam penggunaan.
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
                    : editId
                      ? 'Simpan Perubahan'
                      : 'Simpan Tarif'}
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
            aria-labelledby="hapus-tarif-title"
          >
            <div className="admin-confirm-icon">!</div>

            <h3 id="hapus-tarif-title">Hapus Tarif?</h3>

            <p>
              Apakah kamu yakin ingin menghapus tarif untuk
              {' '}
              <strong>{hapusTarget.nama_lapangan}</strong>
              {' '}(
              {hapusTarget.tipe_hari === 'weekday'
                ? 'Weekday'
                : 'Weekend'}
              {' - '}
              {Number(hapusTarget.pakai_lampu) === 1
                ? 'Dengan Lampu'
                : 'Tanpa Lampu'}
              )?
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
