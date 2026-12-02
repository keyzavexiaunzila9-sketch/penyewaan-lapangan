
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';

export default function Profil() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState({
    nama: user?.nama || '',
    username: user?.username || '',
    no_hp: user?.no_hp || '',
  });

  const [pw, setPw] = useState({
    password_lama: '',
    password_baru: '',
  });

  const [pesanProfil, setPesanProfil] = useState(null);
  const [pesanPw, setPesanPw] = useState(null);

  const [busyProfil, setBusyProfil] = useState(false);
  const [busyPw, setBusyPw] = useState(false);
  const [busyLogout, setBusyLogout] = useState(false);

  const roleLabel = {
    penyewa: 'Penyewa',
    petugas: 'Petugas',
    admin: 'Admin',
  };

  // Mengubah informasi profil
  async function simpanProfil(e) {
    e.preventDefault();
    setPesanProfil(null);

    const nama = data.nama.trim();
    const username = data.username.trim();
    const no_hp = data.no_hp.trim();

    if (!nama || !username || !no_hp) {
      setPesanProfil({
        type: 'error',
        text: 'Semua informasi pribadi wajib diisi.',
      });
      return;
    }

    if (!user?.id) {
      setPesanProfil({
        type: 'error',
        text: 'Data akun tidak ditemukan. Silakan login kembali.',
      });
      return;
    }

    setBusyProfil(true);

    try {
      const response = await api.put(`/users/${user.id}`, {
        nama,
        username,
        no_hp,
      });

      const hasil = response.data ?? response;
      const userTerbaru = hasil.user ?? hasil;

      const userUpdate = {
        ...user,
        ...userTerbaru,
        id: user.id,
      };

      // Perbarui data akun pada AuthContext
      setUser(userUpdate);

      // Perbarui nilai form
      setData({
        nama: userUpdate.nama || '',
        username: userUpdate.username || '',
        no_hp: userUpdate.no_hp || '',
      });

      setPesanProfil({
        type: 'success',
        text: response.message || 'Perubahan profil berhasil disimpan.',
      });
    } catch (err) {
      setPesanProfil({
        type: 'error',
        text: err.message || 'Gagal menyimpan perubahan profil.',
      });
    } finally {
      setBusyProfil(false);
    }
  }

  // Mengubah password akun
  async function ubahPassword(e) {
    e.preventDefault();
    setPesanPw(null);

    if (!user?.id) {
      setPesanPw({
        type: 'error',
        text: 'Data akun tidak ditemukan. Silakan login kembali.',
      });
      return;
    }

    if (!pw.password_lama || !pw.password_baru) {
      setPesanPw({
        type: 'error',
        text: 'Kata sandi lama dan baru wajib diisi.',
      });
      return;
    }

    if (pw.password_baru.length < 8) {
      setPesanPw({
        type: 'error',
        text: 'Kata sandi baru minimal 8 karakter.',
      });
      return;
    }

    if (pw.password_lama === pw.password_baru) {
      setPesanPw({
        type: 'error',
        text: 'Kata sandi baru harus berbeda dari kata sandi lama.',
      });
      return;
    }

    setBusyPw(true);

    try {
      const response = await api.patch(
        `/users/${user.id}/password`,
        {
          password_lama: pw.password_lama,
          password_baru: pw.password_baru,
        }
      );

      setPw({
        password_lama: '',
        password_baru: '',
      });

      setPesanPw({
        type: 'success',
        text: response.message || 'Kata sandi berhasil diubah.',
      });
    } catch (err) {
      setPesanPw({
        type: 'error',
        text: err.message || 'Gagal mengubah kata sandi.',
      });
    } finally {
      setBusyPw(false);
    }
  }

  // Logout akun
  async function keluar() {
    setBusyLogout(true);

    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setPesanProfil({
        type: 'error',
        text: err.message || 'Gagal keluar dari akun.',
      });
    } finally {
      setBusyLogout(false);
    }
  }

  return (
    <>
      <PageHeader
        crumb="Penyewa / Profil"
        title="Profil Saya"
        desc="Kelola informasi pribadi dan keamanan akun Anda."
      />

      <div className="cols">
        {/* INFORMASI PRIBADI */}
        <form className="card" onSubmit={simpanProfil}>
          <h2>Informasi Pribadi</h2>

          <div className="form">
            <Alert type={pesanProfil?.type}>
              {pesanProfil?.text}
            </Alert>

            <div className="field">
              <label htmlFor="nama">Nama lengkap</label>
              <input
                id="nama"
                type="text"
                className="input"
                placeholder="Masukkan nama lengkap"
                value={data.nama}
                maxLength={100}
                required
                onChange={(e) =>
                  setData({
                    ...data,
                    nama: e.target.value,
                  })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                className="input"
                placeholder="Masukkan username"
                value={data.username}
                maxLength={50}
                required
                onChange={(e) =>
                  setData({
                    ...data,
                    username: e.target.value,
                  })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="no_hp">Nomor telepon</label>
              <input
                id="no_hp"
                type="tel"
                className="input"
                placeholder="Masukkan nomor telepon"
                value={data.no_hp}
                maxLength={15}
                required
                onChange={(e) =>
                  setData({
                    ...data,
                    no_hp: e.target.value,
                  })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="role">Role akun</label>
              <input
                id="role"
                type="text"
                className="input"
                value={roleLabel[user?.role] || '-'}
                disabled
              />
            </div>

            <div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={busyProfil || busyPw || busyLogout}
              >
                {busyProfil
                  ? 'Menyimpan...'
                  : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </form>

        {/* KEAMANAN AKUN */}
        <div className="card">
          <form onSubmit={ubahPassword}>
            <h2>Keamanan Akun</h2>

            <div className="form">
              <Alert type={pesanPw?.type}>
                {pesanPw?.text}
              </Alert>

              <div className="field">
                <label htmlFor="pw_lama">
                  Kata sandi saat ini
                </label>

                <input
                  id="pw_lama"
                  type="password"
                  className="input"
                  placeholder="Masukkan kata sandi saat ini"
                  autoComplete="current-password"
                  required
                  value={pw.password_lama}
                  onChange={(e) =>
                    setPw({
                      ...pw,
                      password_lama: e.target.value,
                    })
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="pw_baru">
                  Kata sandi baru
                </label>

                <input
                  id="pw_baru"
                  type="password"
                  className="input"
                  placeholder="Minimal 8 karakter"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={pw.password_baru}
                  onChange={(e) =>
                    setPw({
                      ...pw,
                      password_baru: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <button
                  type="submit"
                  className="btn"
                  disabled={busyPw || busyProfil || busyLogout}
                >
                  {busyPw
                    ? 'Memproses...'
                    : 'Ubah Kata Sandi'}
                </button>
              </div>
            </div>
          </form>

          <div className="divider" />

          {/* LOGOUT */}
          <h2 className="sub-title">Keluar dari Akun</h2>

          <p className="muted">
            Akhiri sesi akun Anda dan kembali ke halaman login.
          </p>

          <div className="actions stack">
            <button
              type="button"
              className="btn"
              onClick={keluar}
              disabled={busyLogout || busyProfil || busyPw}
            >
              {busyLogout ? 'Keluar...' : 'Logout'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
