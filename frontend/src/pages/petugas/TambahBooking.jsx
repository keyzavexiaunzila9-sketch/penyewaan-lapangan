
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, qs } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import { rupiah, jam } from '../../utils/format.js';

function tanggalHariIni() {
  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}

function ambilData(response) {
  return response?.data ?? response;
}

export default function TambahBooking() {
  const navigate = useNavigate();

  const [penyewa, setPenyewa] = useState([]);
  const [lapangan, setLapangan] = useState([]);

  const [form, setForm] = useState({
    user_id: '',
    lapangan_id: '',
    tanggal: tanggalHariIni(),
    jam_mulai: '',
    jam_selesai: '',
  });

  const [ringkasan, setRingkasan] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    async function muatData() {
      try {
        const [usersRes, lapanganRes] = await Promise.all([
          api.get('/users/penyewa'),
          api.get('/lapangan?limit=100'),
        ]);

        const usersData = ambilData(usersRes);
        const lapanganData = ambilData(lapanganRes);

        setPenyewa(
          Array.isArray(usersData)
            ? usersData
            : usersData?.users ?? []
        );

        setLapangan(
          Array.isArray(lapanganData)
            ? lapanganData
            : lapanganData?.lapangan ?? []
        );
      } catch (e) {
        setError(e.message || 'Gagal memuat data.');
      } finally {
        setLoadingData(false);
      }
    }

    muatData();
  }, []);

  function ubahForm(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setRingkasan(null);
    setError('');
    setSuccess('');
  }

  const penyewaTerpilih = penyewa.find(
    (item) => String(item.id) === String(form.user_id)
  );

  const lapanganTerpilih = lapangan.find(
    (item) => String(item.id) === String(form.lapangan_id)
  );

  function formatNomor(noHp) {
    return noHp ? ` · ${noHp}` : '';
  }

  async function cekKetersediaan() {
    setError('');
    setSuccess('');
    setRingkasan(null);

    if (
      !form.user_id ||
      !form.lapangan_id ||
      !form.tanggal ||
      !form.jam_mulai ||
      !form.jam_selesai
    ) {
      setError('Lengkapi penyewa, lapangan, tanggal, dan jam terlebih dahulu.');
      return;
    }

    if (form.jam_selesai <= form.jam_mulai) {
      setError('Jam selesai harus setelah jam mulai.');
      return;
    }

    // Jadwal backend menggunakan slot per jam.
    if (
      !form.jam_mulai.endsWith(':00') ||
      !form.jam_selesai.endsWith(':00')
    ) {
      setError('Untuk sementara, jam booking harus menggunakan kelipatan satu jam.');
      return;
    }

    setChecking(true);

    try {
      const params = {
        lapangan_id: form.lapangan_id,
        tanggal: form.tanggal,
        jam_mulai: form.jam_mulai,
        jam_selesai: form.jam_selesai,
      };

      const [jadwalRes, estimasiRes] = await Promise.all([
        api.get('/booking/jadwal' + qs({
          lapangan_id: form.lapangan_id,
          tanggal: form.tanggal,
        })),
        api.get('/booking/estimasi' + qs(params)),
      ]);

      const jadwalData = ambilData(jadwalRes);
      const estimasiData = ambilData(estimasiRes);

      const daftarSlot =
        jadwalData?.slot ??
        jadwalData?.slots ??
        [];

      const mulai = Number(form.jam_mulai.slice(0, 2));
      const selesai = Number(form.jam_selesai.slice(0, 2));

      const slotTerpilih = [];

      for (let jamSekarang = mulai; jamSekarang < selesai; jamSekarang++) {
        const waktu = `${String(jamSekarang).padStart(2, '0')}:00:00`;

        const slot = daftarSlot.find(
          (item) => String(item.jam_mulai).slice(0, 5) === waktu.slice(0, 5)
        );

        if (!slot) {
          throw new Error(
            `Slot pukul ${waktu.slice(0, 5)} tidak tersedia atau di luar jam operasional.`
          );
        }

        if (slot.status === 'terisi') {
          throw new Error(
            `Slot pukul ${waktu.slice(0, 5)} sudah dibooking. Silakan pilih jam lain.`
          );
        }

        slotTerpilih.push(slot);
      }

      setRingkasan({
        tersedia: true,
        durasi_jam: estimasiData.durasi_jam,
        total_biaya: estimasiData.total_biaya,
        tipe_hari: estimasiData.tipe_hari,
        tanggal: estimasiData.tanggal,
        jam_mulai: estimasiData.jam_mulai,
        jam_selesai: estimasiData.jam_selesai,
      });

      setSuccess('Slot tersedia. Silakan periksa ringkasan biaya sebelum menyimpan booking.');
    } catch (e) {
      setRingkasan(null);
      setError(e.message || 'Gagal memeriksa ketersediaan booking.');
    } finally {
      setChecking(false);
    }
  }

  async function simpanBooking() {
    setError('');
    setSuccess('');

    if (!ringkasan?.tersedia) {
      setError('Periksa ketersediaan slot terlebih dahulu.');
      return;
    }

    setSaving(true);

    try {
      const response = await api.post('/booking', {
        user_id: Number(form.user_id),
        lapangan_id: Number(form.lapangan_id),
        tanggal: form.tanggal,
        jam_mulai: form.jam_mulai,
        jam_selesai: form.jam_selesai,
      });

      const data = ambilData(response);
      const id = data?.id ?? data?.booking?.id;

      if (id) {
        navigate(`/petugas/booking/${id}`);
      } else {
        navigate('/petugas/booking');
      }
    } catch (e) {
      setError(
        e.message || 'Booking gagal disimpan. Periksa kembali jadwal lapangan.'
      );
      setRingkasan(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        crumb="Petugas / Tambah Booking"
        title="Tambah booking"
        desc="Buat penyewaan atas nama penyewa yang sudah terdaftar."
      />

      <Alert type="error">{error}</Alert>

      {success && <Alert type="success">{success}</Alert>}

      {loadingData ? (
        <p className="muted">Memuat data penyewa dan lapangan...</p>
      ) : (
        <>
          <div className="booking-form-grid">
            <section className="card booking-form-card">
              <h2>Penyewa dan jadwal</h2>

              <div className="field">
                <label htmlFor="penyewa">Pilih penyewa</label>

                <select
                  id="penyewa"
                  className="input"
                  value={form.user_id}
                  onChange={(e) => ubahForm('user_id', e.target.value)}
                >
                  <option value="">Pilih penyewa terdaftar</option>

                  {penyewa.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama ?? item.name ?? item.username}
                      {formatNomor(item.no_hp)}
                    </option>
                  ))}
                </select>

                {penyewaTerpilih?.no_hp && (
                  <small className="muted">
                    Nomor telepon: {penyewaTerpilih.no_hp}
                  </small>
                )}

                {penyewa.length === 0 && (
                  <small className="muted">
                    Belum ada data penyewa yang dapat dipilih.
                  </small>
                )}
              </div>

              <div className="field">
                <label htmlFor="lapangan">Lapangan</label>

                <select
                  id="lapangan"
                  className="input"
                  value={form.lapangan_id}
                  onChange={(e) => ubahForm('lapangan_id', e.target.value)}
                >
                  <option value="">Pilih lapangan</option>

                  {lapangan.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama}
                      {item.jenis_nama
                        ? ` · ${item.jenis_nama}`
                        : ''}
                    </option>
                  ))}
                </select>
              </div>

              {lapanganTerpilih?.gambar && (
                <div style={{ marginBottom: 16 }}>
                  <img
                    src={
                      lapanganTerpilih.gambar.startsWith('http')
                        ? lapanganTerpilih.gambar
                        : `http://localhost:3000/${lapanganTerpilih.gambar.replace(/^\/+/, '')}`
                    }
                    alt={lapanganTerpilih.nama}
                    style={{
                      width: '100%',
                      height: 180,
                      objectFit: 'cover',
                      borderRadius: 10,
                    }}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}

              <div className="field">
                <label htmlFor="tanggal-booking">Tanggal booking</label>

                <input
                  id="tanggal-booking"
                  type="date"
                  className="input"
                  min={tanggalHariIni()}
                  value={form.tanggal}
                  onChange={(e) => ubahForm('tanggal', e.target.value)}
                />
              </div>

              <div className="booking-time-grid">
                <div className="field">
                  <label htmlFor="jam-mulai">Jam mulai</label>

                  <input
                    id="jam-mulai"
                    type="time"
                    className="input"
                    value={form.jam_mulai}
                    onChange={(e) => ubahForm('jam_mulai', e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="jam-selesai">Jam selesai</label>

                  <input
                    id="jam-selesai"
                    type="time"
                    className="input"
                    value={form.jam_selesai}
                    onChange={(e) => ubahForm('jam_selesai', e.target.value)}
                  />
                </div>
              </div>

              <button
                type="button"
                className="btn btn-outline"
                disabled={checking}
                onClick={cekKetersediaan}
              >
                {checking ? 'Memeriksa...' : 'Cek ketersediaan dan biaya'}
              </button>
            </section>

            <aside className="card booking-summary-card">
              <h2>Ringkasan booking</h2>

              {ringkasan?.tersedia ? (
                <>
                  <div className="summary-row">
                    <span className="muted">Penyewa</span>
                    <strong>{penyewaTerpilih?.nama ?? '-'}</strong>
                  </div>

                  <div className="summary-row">
                    <span className="muted">Lapangan</span>
                    <strong>{lapanganTerpilih?.nama ?? '-'}</strong>
                  </div>

                  <div className="summary-row">
                    <span className="muted">Tanggal</span>
                    <strong>{form.tanggal}</strong>
                  </div>

                  <div className="summary-row">
                    <span className="muted">Jam</span>
                    <strong>
                      {jam(form.jam_mulai)}–{jam(form.jam_selesai)}
                    </strong>
                  </div>

                  <div className="summary-row">
                    <span className="muted">Durasi</span>
                    <strong>{ringkasan.durasi_jam} jam</strong>
                  </div>

                  <hr />

                  <p className="muted">Total biaya</p>

                  <h2 className="booking-total">
                    {rupiah(ringkasan.total_biaya)}
                  </h2>
                </>
              ) : (
                <p className="muted">
                  Isi jadwal dan tekan tombol cek ketersediaan untuk melihat
                  rincian booking.
                </p>
              )}

              <div style={{ marginTop: 18 }}>
                <span className="status-text">
                  Menunggu pembayaran
                </span>

                <p className="muted">
                  Booking baru akan memiliki status menunggu pembayaran.
                </p>
              </div>

              <button
                type="button"
                className="btn"
                disabled={!ringkasan?.tersedia || saving}
                onClick={simpanBooking}
              >
                {saving ? 'Menyimpan...' : 'Simpan booking'}
              </button>

              <div style={{ marginTop: 12 }}>
                <Link
                  to="/petugas/booking"
                  className="btn btn-outline"
                >
                  Kembali
                </Link>
              </div>
            </aside>
          </div>

          <div className="notice" style={{ marginTop: 22 }}>
            Booking hanya dapat disimpan jika jadwal tersedia dan masih
            berada dalam jam operasional. Backend tetap melakukan validasi
            ulang agar booking yang bertabrakan tidak tersimpan.
          </div>
        </>
      )}
    </>
  );
}
