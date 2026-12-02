
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, qs } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import SlotGrid from '../../components/SlotGrid.jsx';
import {
  rupiah,
  jam,
  hariIni,
  tglPanjang,
  kapital,
  imgUrl,
} from '../../utils/format.js';

export default function Jadwal() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [daftar, setDaftar] = useState([]);
  const [lapanganId, setLapanganId] = useState(
    params.get('lapangan') || ''
  );
  const [tanggal, setTanggal] = useState(
    params.get('tanggal') || hariIni()
  );

  const [data, setData] = useState(null);
  const [rentang, setRentang] = useState(null);
  const [estimasi, setEstimasi] = useState(null);

  const [loadingDaftar, setLoadingDaftar] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingEstimasi, setLoadingEstimasi] = useState(false);
  const [error, setError] = useState('');

  // Mengambil daftar lapangan aktif
  useEffect(() => {
    let aktif = true;

    async function muatLapangan() {
      setLoadingDaftar(true);

      try {
        const response = await api.get(
          '/lapangan' + qs({ status: 'aktif', limit: 100 })
        );

        const hasil = Array.isArray(response.data)
          ? response.data
          : [];

        if (!aktif) return;

        setDaftar(hasil);

        const tersedia = hasil.some(
          (item) => String(item.id) === String(lapanganId)
        );

        if (!lapanganId || !tersedia) {
          setLapanganId(hasil.length ? String(hasil[0].id) : '');
        }
      } catch (e) {
        if (aktif) setError(e.message);
      } finally {
        if (aktif) setLoadingDaftar(false);
      }
    }

    muatLapangan();

    return () => {
      aktif = false;
    };
  }, []);

  // Mengambil jadwal lapangan
  useEffect(() => {
    let aktif = true;

    async function muatJadwal() {
      if (!lapanganId || !tanggal) {
        setData(null);
        return;
      }

      setLoading(true);
      setError('');
      setData(null);
      setRentang(null);
      setEstimasi(null);

      try {
        const response = await api.get(
          '/booking/jadwal' +
            qs({
              lapangan_id: lapanganId,
              tanggal,
            })
        );

        if (aktif) {
          setData(response.data);
        }
      } catch (e) {
        if (aktif) {
          setData(null);
          setError(e.message);
        }
      } finally {
        if (aktif) setLoading(false);
      }
    }

    muatJadwal();

    return () => {
      aktif = false;
    };
  }, [lapanganId, tanggal]);

  // Memilih slot berurutan
  function pilih(i) {
    const slots = data?.slot || [];

    if (!slots[i] || slots[i].terisi) return;

    setRentang((r) => {
      if (!r) {
        return { awal: i, akhir: i };
      }

      if (i === r.akhir + 1) {
        return { ...r, akhir: i };
      }

      if (i === r.awal - 1) {
        return { ...r, awal: i };
      }

      if (i >= r.awal && i <= r.akhir) {
        if (r.awal === r.akhir) return null;

        if (i === r.akhir) {
          return { ...r, akhir: i - 1 };
        }

        if (i === r.awal) {
          return { ...r, awal: i + 1 };
        }
      }

      return { awal: i, akhir: i };
    });
  }

  // Slot yang dipilih
  const terpilih = rentang
    ? Array.from(
        { length: rentang.akhir - rentang.awal + 1 },
        (_, i) => rentang.awal + i
      )
    : [];

  const jamMulai =
    rentang && data
      ? String(data.slot[rentang.awal].jam_mulai).slice(0, 5)
      : '';

  const jamSelesai =
    rentang && data
      ? String(data.slot[rentang.akhir].jam_selesai).slice(0, 5)
      : '';

  const durasi = terpilih.length;

  const rentangValid = Boolean(
    rentang &&
    data?.slot &&
    data.slot
      .slice(rentang.awal, rentang.akhir + 1)
      .every((slot) => !slot.terisi)
  );

  // Mengambil estimasi dari backend
  useEffect(() => {
    let aktif = true;

    async function muatEstimasi() {
      if (!rentang || !data || !rentangValid) {
        setEstimasi(null);
        setLoadingEstimasi(false);
        return;
      }

      setEstimasi(null);
      setLoadingEstimasi(true);

      try {
        const response = await api.get(
          '/booking/estimasi' +
            qs({
              lapangan_id: lapanganId,
              tanggal,
              jam_mulai: jamMulai,
              jam_selesai: jamSelesai,
            })
        );

        if (aktif) {
          setEstimasi(response.data);
        }
      } catch (e) {
        if (aktif) {
          setEstimasi(null);
          setError(e.message);
        }
      } finally {
        if (aktif) setLoadingEstimasi(false);
      }
    }

    muatEstimasi();

    return () => {
      aktif = false;
    };
  }, [
    rentang,
    data,
    lapanganId,
    tanggal,
    jamMulai,
    jamSelesai,
    rentangValid,
  ]);

  function lanjutBooking() {
    if (!rentang || !rentangValid || !estimasi) return;

    navigate(
      '/penyewa/jadwal/buat' +
        qs({
          lapangan: lapanganId,
          tanggal,
          mulai: jamMulai,
          selesai: jamSelesai,
        })
    );
  }

  const lapangan = data?.lapangan;
  const tarif = data?.tarif;
  const slots = data?.slot || [];

  return (
    <>
      <PageHeader
        crumb="Penyewa / Jadwal lapangan"
        title="Jadwal Lapangan"
        desc="Pilih lapangan, tanggal, dan jam bermain yang tersedia."
      />

      <Alert type="error">{error}</Alert>

      {/* Filter lapangan dan tanggal */}
      <form
        className="filters"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="field grow">
          <label htmlFor="lapangan">Pilih Lapangan</label>

          <select
            id="lapangan"
            className="input"
            value={lapanganId}
            onChange={(e) => setLapanganId(e.target.value)}
            disabled={loadingDaftar}
          >
            {daftar.length === 0 && (
              <option value="">Belum ada lapangan</option>
            )}

            {daftar.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nama}
              </option>
            ))}
          </select>
        </div>

        <div className="field grow">
          <label htmlFor="tanggal">Tanggal Booking</label>

          <input
            id="tanggal"
            type="date"
            className="input"
            min={hariIni()}
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            required
          />
        </div>
      </form>

      {(loading || loadingDaftar) && (
        <p className="muted">Memuat jadwal lapangan...</p>
      )}

      {!loading &&
        !loadingDaftar &&
        !error &&
        !lapanganId && (
          <div className="card">
            <p className="muted">
              Belum ada lapangan aktif yang tersedia.
            </p>
          </div>
        )}

      {!loading && lapangan && (
        <>
          {/* Informasi lapangan */}
          <div className="card lapangan-info">
            {lapangan.gambar ? (
              <img
                className="media media-lg"
                src={imgUrl(lapangan.gambar)}
                alt={lapangan.nama}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="media media-lg media-kosong">
                Belum ada gambar
              </div>
            )}

            <div>
              <h2>{lapangan.nama}</h2>

              <p className="strong info-line">
                Jenis: {lapangan.jenis || lapangan.jenis_lapangan || '-'}
              </p>

              <p className="muted">
                Jam operasional: {jam(lapangan.jam_buka)} –{' '}
                {jam(lapangan.jam_tutup)}
              </p>

              {tarif ? (
                <p className="muted">
                  {kapital(tarif.tipe_hari)} · Siang{' '}
                  {tarif.siang != null
                    ? `${rupiah(tarif.siang)}/jam`
                    : 'Belum tersedia'}{' '}
                  · Malam{' '}
                  {tarif.malam != null
                    ? `${rupiah(tarif.malam)}/jam`
                    : 'Belum tersedia'}
                </p>
              ) : (
                <p className="muted">
                  Informasi tarif belum tersedia.
                </p>
              )}

              <p className="caption strong">
                Mulai tarif lampu: {jam(lapangan.jam_mulai_lampu)}
              </p>
            </div>
          </div>

          {/* Jadwal dan slot */}
          <div className="card">
            <h2>{tglPanjang(tanggal)}</h2>

            <p className="caption muted legend">
              Putih: tersedia · Abu-abu: terisi · Gelap: dipilih
            </p>

            {slots.length === 0 ? (
              <p className="muted">
                Belum ada slot jadwal untuk lapangan ini.
              </p>
            ) : (
              <SlotGrid
                slots={slots}
                terpilih={terpilih}
                onPilih={pilih}
              />
            )}
          </div>

          {/* Ringkasan pilihan */}
          <div className="card">
            <h3>Ringkasan Pilihan</h3>

            {!rentang ? (
              <p className="muted">
                Pilih satu atau beberapa slot berurutan untuk melihat
                ringkasan booking.
              </p>
            ) : (
              <>
                <div className="info-line">
                  <span className="muted">Lapangan</span>
                  <strong>{lapangan.nama}</strong>
                </div>

                <div className="info-line">
                  <span className="muted">Tanggal</span>
                  <strong>{tglPanjang(tanggal)}</strong>
                </div>

                <div className="info-line">
                  <span className="muted">Jam bermain</span>
                  <strong>
                    {jam(jamMulai)} – {jam(jamSelesai)}
                  </strong>
                </div>

                <div className="info-line">
                  <span className="muted">Durasi</span>
                  <strong>{durasi} jam</strong>
                </div>

                <div className="divider" />

                <div className="info-line">
                  <strong>Estimasi biaya</strong>
                  <strong>
                    {loadingEstimasi
                      ? 'Menghitung...'
                      : estimasi
                        ? rupiah(estimasi.total_biaya)
                        : 'Belum tersedia'}
                  </strong>
                </div>
              </>
            )}
          </div>

          <div className="note">
            Ketersediaan slot akan diperiksa kembali oleh server saat
            booking disimpan. Slot yang sudah dipesan tidak dapat dipilih.
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={
              !rentang ||
              !rentangValid ||
              !estimasi ||
              loading ||
              loadingEstimasi
            }
            onClick={lanjutBooking}
          >
            Lanjut Booking
          </button>
        </>
      )}
    </>
  );
}
