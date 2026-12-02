import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { HOME } from '../../utils/constants.js';
import AuthLayout from '../../components/AuthLayout.jsx';
import Alert from '../../components/Alert.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={HOME[user.role]} replace />;

  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function kirim(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = await login(form.username.trim(), form.password);
      navigate(HOME[u.role], { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="card auth-card">
        <h2 className="auth-title">Selamat datang kembali</h2>
        <p className="muted">Masuk untuk melanjutkan aktivitas Anda.</p>

        <Alert type="success">{state?.pesan}</Alert>
        <Alert type="error">{error}</Alert>

        <form className="form" onSubmit={kirim}>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" name="username" className="input" placeholder="Masukkan username"
              autoComplete="username" value={form.username} onChange={ubah} required />
          </div>
          <div className="field">
            <label htmlFor="password">Kata sandi</label>
            <input id="password" name="password" type="password" className="input" placeholder="Masukkan kata sandi"
              autoComplete="current-password" value={form.password} onChange={ubah} required />
          </div>
          <div>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>
          </div>
        </form>

        <p className="auth-foot">Belum punya akun? <Link to="/register" className="link">Daftar</Link></p>
        <p className="caption muted">Role dan hak akses mengikuti akun terdaftar.</p>
      </div>
    </AuthLayout>
  );
}