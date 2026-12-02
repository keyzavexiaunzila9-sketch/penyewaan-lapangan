
import { useEffect, useState } from 'react';
import { api, qs } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import { rupiah, tglPanjang } from '../../utils/format.js';

function tanggalAkhirBulan() {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, '0');

  const tanggal = new Date(
    sekarang.getFullYear(),
    sekarang.getMonth() + 1,
    0
  ).getDate();

  return `${tahun}-${bulan}-${String(tanggal).padStart(2, '0')}`;
}

function awalBulan() {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, '0');

  return `${tahun}-${bulan}-01`;
}

function ambilData(response) {
  return response?.data ?? response;
}

function formatTanggal(tanggal) {
  if (!tanggal) return '-';

  const nilai = String(tanggal).slice(0, 10);
  return tglPanjang(nilai);
}

export default function RekapPendapatan() {
  const [filter, setFilter] = useState({
    dari: awalBulan(),
    sampai: tanggalAkhirBulan(),
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [error, setError] = useState('');

  async function muatRekap(f = filter) {
    setLoading(true);
    setError('');

    try {
      const params = {
        tanggal_mulai: f.dari,
        tanggal_selesai: f.sampai,
      };

      const response = await api.get(
        '/laporan/pendapatan' + qs(params)
      );

      const hasil = ambilData(response);

      setData(hasil?.ringkasan ? hasil : null);

      if (!hasil?.ringkasan) {
        setError('Format data laporan dari server tidak sesuai.');
      }
    } catch (e) {
      setData(null);
      setError(e.message || 'Gagal mengambil laporan pendapatan.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    muatRekap();
  }, []);

  async function eksporExcel() {
    setExportLoading(true);
    setError('');

    try {
      const params = qs({
        tanggal_mulai: filter.dari,
        tanggal_selesai: filter.sampai,
      });

      const token = localStorage.getItem('lapanganku_token');

      const baseURL =
        import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

      const url = `${baseURL}/laporan/pendapatan/export${params}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        let pesan = 'Gagal mengekspor laporan Excel.';

        try {
          const hasil = await response.json();
          pesan = hasil.message || pesan;
        } catch {
          // Respons bukan JSON.
        }

        throw new Error(pesan);
      }

      const blob = await response.blob();
      const fileURL = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = fileURL;
      link.download = `laporan-pendapatan-${filter.dari}-${filter.sampai}.xlsx`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileURL);
    } catch (e) {
      setError(e.message || 'Gagal mengunduh laporan Excel.');
    } finally {
      setExportLoading(false);
    }
  }

 
async function eksporPDF() {
  setPdfLoading(true);
  setError('');

  try {
    const params = qs({
      tanggal_mulai: filter.dari,
      tanggal_selesai: filter.sampai,
    });

    const token = localStorage.getItem('lapanganku_token');

    const baseURL =
      import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

    const url = `${baseURL}/laporan/pendapatan/export/pdf${params}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      let pesan = 'Gagal mengekspor laporan PDF.';

      try {
        const hasil = await response.json();
        pesan = hasil.message || pesan;
      } catch {
        // Respons bukan JSON.
      }

      throw new Error(pesan);
    }

    const blob = await response.blob();
    const fileURL = window.URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = fileURL;
    link.download = `laporan-pendapatan-${filter.dari}-${filter.sampai}.pdf`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(fileURL);
  } catch (e) {
    setError(e.message || 'Gagal mengunduh laporan PDF.');
  } finally {
    setPdfLoading(false);
  }
}

  const ringkasan = data?.ringkasan ?? {};
  const perLapangan = data?.per_lapangan ?? [];
  const perHari = data?.per_hari ?? [];

  const totalPendapatan = Number(
    ringkasan.total_pendapatan ?? 0
  );

  const jumlahBooking = Number(
    ringkasan.jumlah_booking ?? 0
  );

  return (
    <>
      <PageHeader
        crumb="Admin / Rekap Pendapatan"
        title="Rekap Pendapatan"
        desc="Laporan pendapatan berdasarkan booking yang sudah dikonfirmasi atau selesai."
      />

      <Alert type="error">{error}</Alert>

      <form
        className="admin-rekap-filters"
        onSubmit={(e) => {
          e.preventDefault();
          muatRekap();
        }}
      >
        <div className="field">
          <label htmlFor="rekap-dari">Dari tanggal</label>
          <input
            id="rekap-dari"
            type="date"
            className="input"
            value={filter.dari}
            max={filter.sampai}
            onChange={(e) =>
              setFilter({
                ...filter,
                dari: e.target.value,
              })
            }
            required
          />
        </div>

        <div className="field">
          <label htmlFor="rekap-sampai">Sampai tanggal</label>
          <input
            id="rekap-sampai"
            type="date"
            className="input"
            value={filter.sampai}
            min={filter.dari}
            onChange={(e) =>
              setFilter({
                ...filter,
                sampai: e.target.value,
              })
            }
            required
          />
        </div>

        <button
          type="submit"
          className="btn"
          disabled={loading}
        >
          {loading ? 'Memuat...' : 'Terapkan'}
        </button>
      </form>

      {loading ? (
        <p className="muted">Memuat rekap pendapatan...</p>
      ) : data ? (
        <>
          <div className="admin-rekap-stats">
            <section className="card admin-stat-card">
              <span className="muted">Total Pendapatan</span>

              <strong className="admin-stat-value">
                {rupiah(totalPendapatan)}
              </strong>
            </section>

            <section className="card admin-stat-card">
              <span className="muted">Booking Terhitung</span>

              <strong className="admin-stat-value">
                {jumlahBooking.toLocaleString('id-ID')}
              </strong>
            </section>

            <section className="card admin-stat-card">
              <span className="muted">Periode Laporan</span>

              <strong className="admin-period-value">
                {filter.dari} – {filter.sampai}
              </strong>
            </section>
          </div>

          <div className="admin-export-actions no-print">
            
        <button
         type="button"
          className="btn btn-outline"
          onClick={eksporPDF}
          disabled={pdfLoading}
      >
          {pdfLoading ? 'Mengunduh PDF...' : 'Ekspor PDF'}
      </button>


            <button
              type="button"
              className="btn btn-outline"
              onClick={eksporExcel}
              disabled={exportLoading}
            >
              {exportLoading
                ? 'Mengunduh...'
                : 'Ekspor Excel'}
            </button>
          </div>

          <section className="card admin-rekap-table">
            <div className="section-head">
              <div>
                <h2>Pendapatan per Lapangan</h2>
                <p className="muted">
                  Rincian jumlah booking dan pendapatan setiap lapangan.
                </p>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Nama Lapangan</th>
                    <th>Jumlah Booking</th>
                    <th>Total Pendapatan</th>
                  </tr>
                </thead>

                <tbody>
                  {perLapangan.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty">
                        Belum ada pendapatan pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    perLapangan.map((item, index) => (
                      <tr key={item.lapangan_id ?? index}>
                        <td>{index + 1}</td>

                        <td>{item.nama_lapangan ?? '-'}</td>

                        <td>
                          {Number(item.jumlah_booking ?? 0)
                            .toLocaleString('id-ID')}
                        </td>

                        <td>
                          {rupiah(item.total_pendapatan ?? 0)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card admin-rekap-table">
            <div className="section-head">
              <div>
                <h2>Pendapatan per Hari</h2>
                <p className="muted">
                  Rincian pendapatan berdasarkan tanggal booking.
                </p>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Tanggal</th>
                    <th>Jumlah Booking</th>
                    <th>Total Pendapatan</th>
                  </tr>
                </thead>

                <tbody>
                  {perHari.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty">
                        Belum ada pendapatan pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    perHari.map((item, index) => (
                      <tr key={`${item.tanggal}-${index}`}>
                        <td>{index + 1}</td>

                        <td>{formatTanggal(item.tanggal)}</td>

                        <td>
                          {Number(item.jumlah_booking ?? 0)
                            .toLocaleString('id-ID')}
                        </td>

                        <td>
                          {rupiah(item.total_pendapatan ?? 0)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <div className="notice no-print" style={{ marginTop: 18 }}>
            Menampilkan {jumlahBooking.toLocaleString('id-ID')} booking
            dengan status dikonfirmasi atau selesai.
            Booking yang masih menunggu pembayaran atau dibatalkan
            tidak termasuk dalam perhitungan pendapatan.
          </div>
        </>
      ) : (
        <p className="empty">Data rekap belum tersedia.</p>
      )}
    </>
  );
}
