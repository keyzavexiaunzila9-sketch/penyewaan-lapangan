import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { HOME } from '../../utils/constants.js';
import AuthLayout from '../../components/AuthLayout.jsx';
import Alert from '../../components/Alert.jsx';
import { MOCK_AUTH } from '../../config.js';

const KOSONG = { nama: '', username: '', no_hp: '', password: '', konfirmasi: '' };

export default function Register() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(KOSONG);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={HOME[user.role]} replace />;

  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function kirim(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Kata sandi minimal 8 karakter.');
    if (form.password !== form.konfirmasi) return setError('Konfirmasi kata sandi tidak sama.');

        if (MOCK_AUTH) {
      navigate('/login', { state: { pesan: 'Akun berhasil dibuat. Silakan masuk.' } });
      return;
    }
    setBusy(true);
    try {
      await api.post('/auth/register', {
        nama: form.nama.trim(),
        username: form.username.trim(),
        no_hp: form.no_hp.trim(),
        password: form.password,
      });
      navigate('/login', { state: { pesan: 'Akun berhasil dibuat. Silakan masuk.' } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="card auth-card">
        <h2 className="auth-title">Buat akun Penyewa</h2>
        <p className="muted">Daftar untuk mulai memesan lapangan.</p>

        <Alert type="error">{error}</Alert>

        <form className="form" onSubmit={kirim}>
          <div className="field">
            <label htmlFor="nama">Nama lengkap</label>
            <input id="nama" name="nama" className="input" placeholder="Masukkan nama lengkap"
              value={form.nama} onChange={ubah} maxLength={100} required />
          </div>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" name="username" className="input" placeholder="Pilih username"
              autoComplete="username" value={form.username} onChange={ubah} maxLength={50} required />
          </div>
          <div className="field">
            <label htmlFor="no_hp">No. telepon</label>
            <input id="no_hp" name="no_hp" type="tel" inputMode="tel" className="input" placeholder="08xx xxxx xxxx"
              value={form.no_hp} onChange={ubah} maxLength={15} required />
          </div>
          <div className="field">
            <label htmlFor="password">Kata sandi</label>
            <input id="password" name="password" type="password" className="input" placeholder="Minimal 8 karakter"
              autoComplete="new-password" value={form.password} onChange={ubah} required />
          </div>
          <div className="field">
            <label htmlFor="konfirmasi">Konfirmasi kata sandi</label>
            <input id="konfirmasi" name="konfirmasi" type="password" className="input" placeholder="Ulangi kata sandi"
              autoComplete="new-password" value={form.konfirmasi} onChange={ubah} required />
          </div>
          <div>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Memproses…' : 'Daftar sebagai Penyewa'}
            </button>
          </div>
        </form>

        <p className="auth-foot">Sudah punya akun? <Link to="/login" className="link">Masuk</Link></p>
        <p className="caption muted">Role akun baru: Penyewa.</p>
      </div>
    </AuthLayout>
  );
}