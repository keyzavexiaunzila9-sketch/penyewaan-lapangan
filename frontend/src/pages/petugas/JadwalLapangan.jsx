
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import { imgUrl } from '../../utils/format.js';

function tanggalHariIni() {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, '0');
  const hari = String(sekarang.getDate()).padStart(2, '0');

  return `${tahun}-${bulan}-${hari}`;
}

function ambilData(response) {
  return response?.data ?? response;
}

function formatJam(value) {
  return String(value || '').slice(0, 5);
}

export default function JadwalLapangan() {
  const [tanggal, setTanggal] = useState(tanggalHariIni());
  const [jenisId, setJenisId] = useState('');
  const [daftarLapangan, setDaftarLapangan] = useState([]);
  const [jadwal, setJadwal] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Daftar jenis lapangan
  const jenis = useMemo(() => {
    const hasil = new Map();

    daftarLapangan.forEach((item) => {
      const id = item.jenis_id ?? item.jenis?.id;
      const nama =
        item.jenis_nama ??
        item.nama_jenis ??
        item.jenis?.nama ??
        item.jenis;

      if (id && nama && typeof nama === 'string') {
        hasil.set(String(id), {
          id,
          nama,
        });
      }
    });

    return Array.from(hasil.values());
  }, [daftarLapangan]);

  // Gabungkan jam operasional seluruh lapangan.
  const slots = useMemo(() => {
    const semuaSlot = new Map();

    jadwal.forEach((item) => {
      (item.slots || []).forEach((slot) => {
        const mulai = formatJam(slot.jam_mulai);

        if (mulai) {
          semuaSlot.set(mulai, {
            jam_mulai: mulai,
            label: mulai.replace(':', '.'),
          });
        }
      });
    });

    return Array.from(semuaSlot.values()).sort((a, b) =>
      a.jam_mulai.localeCompare(b.jam_mulai)
    );
  }, [jadwal]);

  async function tampilkan() {
    setLoading(true);
    setError('');

    try {
      // Ambil seluruh lapangan aktif.
      const responseLapangan = await api.get(
        '/lapangan' +
          qs({
            status: 'aktif',
            limit: 100,
          })
      );

      const dataLapangan = ambilData(responseLapangan);

      const semuaLapangan = Array.isArray(dataLapangan)
        ? dataLapangan
        : dataLapangan?.lapangan ?? [];

      setDaftarLapangan(semuaLapangan);

      // Filter berdasarkan jenis lapangan.
      const lapanganTerpilih = jenisId
        ? semuaLapangan.filter(
            (item) =>
              String(item.jenis_id ?? item.jenis?.id) ===
              String(jenisId)
          )
        : semuaLapangan;

      // Ambil jadwal setiap lapangan.
      const hasilJadwal = await Promise.all(
        lapanganTerpilih.map(async (item) => {
          const response = await api.get(
            '/booking/jadwal' +
              qs({
                lapangan_id: item.id,
                tanggal,
              })
          );

          const data = ambilData(response);

          return {
            ...item,
            slots: data?.slot ?? data?.slots ?? [],
          };
        })
      );

      setJadwal(hasilJadwal);
    } catch (e) {
      setJadwal([]);
      setError(e.message || 'Gagal memuat jadwal lapangan.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    tampilkan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <PageHeader
        crumb="Petugas / Jadwal Lapangan"
        title="Jadwal lapangan"
        desc="Pantau ketersediaan seluruh lapangan dalam slot per jam."
      />

      <Alert type="error">{error}</Alert>

      <form
        className="filters"
        onSubmit={(e) => {
          e.preventDefault();
          tampilkan();
        }}
      >
        <div className="field">
          <label htmlFor="tanggal">Tanggal</label>
          <input
            id="tanggal"
            type="date"
            className="input"
            min={tanggalHariIni()}
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            required
          />
        </div>

        <div className="field grow">
          <label htmlFor="jenis">Jenis lapangan</label>
          <select
            id="jenis"
            className="input"
            value={jenisId}
            onChange={(e) => setJenisId(e.target.value)}
          >
            <option value="">Semua jenis</option>

            {jenis.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nama}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn" disabled={loading}>
          {loading ? 'Memuat...' : 'Tampilkan'}
        </button>
      </form>

      <div className="muted" style={{ margin: '16px 0' }}>
        <span style={{ marginRight: 20 }}>
          <span className="slot-tersedia"> Tersedia </span>
        </span>

        <span>
          <span className="slot-terisi"> Terisi </span>
        </span>

        <p style={{ marginTop: 10 }}>
          Jam operasional mengikuti pengaturan masing-masing lapangan.
        </p>
      </div>

      {loading ? (
        <p className="muted">Memuat jadwal lapangan...</p>
      ) : (
        <div className="table-wrap">
          <table className="jadwal-table">
            <thead>
              <tr>
                <th>Foto</th>
                <th>Lapangan</th>

                {slots.map((slot) => (
                  <th key={slot.jam_mulai}>
                    {slot.label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {jadwal.length === 0 ? (
                <tr>
                  <td
                    colSpan={Math.max(slots.length + 2, 2)}
                    className="empty"
                  >
                    Belum ada jadwal lapangan.
                  </td>
                </tr>
              ) : (
                jadwal.map((item) => {
                  const slotLapangan = new Map(
                    (item.slots || []).map((slot) => [
                      formatJam(slot.jam_mulai),
                      slot,
                    ])
                  );

                  return (
                    <tr key={item.id}>
                      <td>
                        {item.gambar ? (
                          <img
                            src={imgUrl(item.gambar)}
                            alt={item.nama}
                            className="jadwal-foto"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="jadwal-foto-kosong">
                            Tidak ada foto
                          </div>
                        )}
                      </td>

                      <th>
                        {item.nama}

                        <div
                          className="muted"
                          style={{ fontWeight: 400 }}
                        >
                          {item.jenis_nama ??
                            item.nama_jenis ??
                            item.jenis?.nama ??
                            item.jenis ??
                            ''}
                        </div>
                      </th>

                      {slots.map((slot) => {
                        const isi = slotLapangan.get(
                          slot.jam_mulai
                        );

                        const terisi = Boolean(
                          isi?.terisi ||
                          isi?.status === 'terisi'
                        );

                        return (
                          <td
                            key={slot.jam_mulai}
                            className={
                              !isi
                                ? ''
                                : terisi
                                  ? 'slot-terisi'
                                  : 'slot-tersedia'
                            }
                          >
                            {!isi ? '–' : terisi ? 'Isi' : 'Ada'}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="card" style={{ marginTop: 22, padding: 16 }}>
        Satu lapangan tidak boleh memiliki booking yang waktunya
        bertumpang tindih pada tanggal yang sama. Slot terisi tidak
        dapat dipilih.
      </div>

      <div style={{ marginTop: 22 }}>
        <Link to="/petugas/booking/tambah" className="btn">
          Tambah booking
        </Link>
      </div>
    </>
  );
}
