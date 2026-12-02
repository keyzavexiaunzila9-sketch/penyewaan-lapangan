
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import { imgUrl } from '../../utils/format.js';

const AWAL = {
  nama: '',
  jenis_id: '',
  jam_buka: '08:00',
  jam_tutup: '22:00',
  jam_mulai_lampu: '17:00',
  status: 'aktif',
};

export default function FormLapangan() {
  const { id } = useParams();
  const navigate = useNavigate();
  const edit = Boolean(id);

  const [form, setForm] = useState(AWAL);
  const [jenis, setJenis] = useState([]);

  const [gambar, setGambar] = useState(null);
  const [gambarLama, setGambarLama] = useState('');
  const [preview, setPreview] = useState('');

  const [loading, setLoading] = useState(edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let aktif = true;

    async function init() {
      try {
        const jenisRes = await api.get('/jenis-lapangan');

        if (!aktif) return;

        setJenis(
          Array.isArray(jenisRes?.data) ? jenisRes.data : []
        );

        if (edit) {
          const res = await api.get(`/lapangan/${id}`);

          if (!aktif) return;

          const item = res?.data;

          if (!item) {
            throw new Error('Data lapangan tidak ditemukan.');
          }

          setForm({
            nama: item.nama ?? '',
            jenis_id: String(item.jenis_id ?? ''),
            jam_buka: String(item.jam_buka ?? '08:00').slice(0, 5),
            jam_tutup: String(item.jam_tutup ?? '22:00').slice(0, 5),
            jam_mulai_lampu: String(
              item.jam_mulai_lampu ?? '17:00'
            ).slice(0, 5),
            status: item.status ?? 'aktif',
          });

          setGambarLama(item.gambar ?? '');

          if (item.gambar) {
            setPreview(imgUrl(item.gambar));
          }
        }
      } catch (err) {
        if (aktif) {
          setError(err.message || 'Gagal memuat data lapangan.');
        }
      } finally {
        if (aktif) setLoading(false);
      }
    }

    init();

    return () => {
      aktif = false;
    };
  }, [id, edit]);

  // Membersihkan URL preview gambar sementara
  useEffect(() => {
    return () => {
      if (preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  function ubah(key, value) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  function pilihGambar(file) {
    if (!file) return;

    const tipeDiizinkan = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!tipeDiizinkan.includes(file.type)) {
      setError('Format gambar harus JPG, PNG, atau WebP.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 5 MB.');
      return;
    }

    setError('');
    setGambar(file);
    setPreview(URL.createObjectURL(file));
  }

  async function simpan(e) {
    e.preventDefault();
    setError('');

    if (!form.nama.trim() || !form.jenis_id) {
      setError('Nama dan jenis lapangan wajib diisi.');
      return;
    }

    if (
      !form.jam_buka ||
      !form.jam_tutup ||
      !form.jam_mulai_lampu
    ) {
      setError('Semua pengaturan jam wajib diisi.');
      return;
    }

    if (
      form.jam_buka >= form.jam_tutup ||
      form.jam_mulai_lampu < form.jam_buka ||
      form.jam_mulai_lampu > form.jam_tutup
    ) {
      setError(
        'Jam mulai lampu harus berada dalam rentang jam buka dan jam tutup.'
      );
      return;
    }

    if (!['aktif', 'nonaktif'].includes(form.status)) {
      setError('Status lapangan tidak valid.');
      return;
    }

    const body = new FormData();

    body.append('nama', form.nama.trim());
    body.append('jenis_id', form.jenis_id);
    body.append('jam_buka', form.jam_buka);
    body.append('jam_tutup', form.jam_tutup);
    body.append('jam_mulai_lampu', form.jam_mulai_lampu);
    body.append('status', form.status);

    if (gambar) {
      body.append('gambar', gambar);
    }

    setSaving(true);

    try {
      if (edit) {
        await api.put(`/lapangan/${id}`, body);
      } else {
        await api.post('/lapangan', body);
      }

      navigate('/admin/lapangan', {
        state: {
          success: edit
            ? 'Data lapangan berhasil diperbarui.'
            : 'Lapangan berhasil ditambahkan.',
        },
      });
    } catch (err) {
      setError(err.message || 'Gagal menyimpan data lapangan.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        crumb={`Admin / Lapangan / ${edit ? 'Edit' : 'Tambah'}`}
        title="Form lapangan"
        desc="Lengkapi informasi dan pengaturan operasional lapangan."
      />

      {error && <Alert type="error">{error}</Alert>}

      {loading ? (
        <p className="muted">Memuat data lapangan...</p>
      ) : (
        <form onSubmit={simpan}>
          <div className="admin-form-grid">
            <section className="card admin-form-card">
              <h2>Informasi utama</h2>

              <div className="field">
                <label htmlFor="nama">Nama lapangan</label>
                <input
                  id="nama"
                  className="input"
                  type="text"
                  value={form.nama}
                  onChange={(e) => ubah('nama', e.target.value)}
                  maxLength={100}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="jenis">Jenis lapangan</label>
                <select
                  id="jenis"
                  className="input"
                  value={form.jenis_id}
                  onChange={(e) => ubah('jenis_id', e.target.value)}
                  required
                >
                  <option value="">Pilih jenis lapangan</option>

                  {jenis.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama}
                    </option>
                  ))}
                </select>
              </div>

              {jenis.length === 0 && (
                <p className="muted">
                  Belum ada jenis lapangan. Tambahkan jenis lapangan terlebih dahulu.
                </p>
              )}

              <div className="admin-form-two">
                <div className="field">
                  <label htmlFor="buka">Jam buka</label>
                  <input
                    id="buka"
                    type="time"
                    className="input"
                    value={form.jam_buka}
                    onChange={(e) => ubah('jam_buka', e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="tutup">Jam tutup</label>
                  <input
                    id="tutup"
                    type="time"
                    className="input"
                    value={form.jam_tutup}
                    onChange={(e) => ubah('jam_tutup', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="lampu">Jam mulai lampu</label>
                <input
                  id="lampu"
                  type="time"
                  className="input"
                  value={form.jam_mulai_lampu}
                  onChange={(e) =>
                    ubah('jam_mulai_lampu', e.target.value)
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="status">Status lapangan</label>
                <select
                  id="status"
                  className="input"
                  value={form.status}
                  onChange={(e) => ubah('status', e.target.value)}
                  required
                >
                  <option value="aktif">Aktif</option>
                  <option value="nonaktif">Nonaktif</option>
                </select>
              </div>
            </section>

            <aside className="card admin-form-card">
              <h2>Gambar lapangan</h2>

              <div className="admin-image-preview">
                {preview ? (
                  <img src={preview} alt="Preview lapangan" />
                ) : (
                  <span>Belum ada gambar</span>
                )}
              </div>

              <label
                className="btn btn-outline admin-upload-label"
                htmlFor="gambar"
              >
                Unggah / ganti gambar
              </label>

              <input
                id="gambar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={(e) =>
                  pilihGambar(e.target.files?.[0] ?? null)
                }
              />

              <p className="muted">
                Format JPG, PNG, atau WebP. Maksimal 5 MB.
              </p>

              <div className="notice">
                Jam mulai lampu adalah pengaturan operasional. Pastikan jam
                tersebut berada dalam rentang jam buka dan tutup.
              </div>
            </aside>
          </div>

          <div className="admin-form-actions">
            <button className="btn" type="submit" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan lapangan'}
            </button>

            <Link to="/admin/lapangan" className="btn btn-outline">
              Batal
            </Link>
          </div>
        </form>
      )}
    </>
  );
}
