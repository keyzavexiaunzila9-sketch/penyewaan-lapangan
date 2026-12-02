import { rupiah, kapital } from '../utils/format.js';

// rincian: [{ tipe_hari, periode, jumlah_jam, harga_per_jam }]
// Booking lintas jam 17.00 menghasilkan dua baris (siang dan malam).
export default function RincianTarif({ rincian = [] }) {
  if (!rincian.length) return '–';
  return (
    <>
      {rincian.map((r, i) => (
        <div key={i}>
          {r.jumlah_jam} × {rupiah(r.harga_per_jam)} · {kapital(r.tipe_hari)} {r.periode}
        </div>
      ))}
    </>
  );
}