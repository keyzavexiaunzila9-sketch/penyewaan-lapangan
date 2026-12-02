import { jam } from '../utils/format.js';

// slots: [{ jam_mulai, jam_selesai, terisi }]   terpilih: array indeks slot
export default function SlotGrid({ slots, terpilih = [], onPilih }) {
  return (
    <div className="slot-grid">
      {slots.map((s, i) => {
        const dipilih = terpilih.includes(i);
        const kelas = s.terisi ? 'terisi' : dipilih ? 'dipilih' : 'tersedia';
        const teks = s.terisi ? 'Terisi' : dipilih ? 'Dipilih' : 'Tersedia';
        return (
          <button
            key={s.jam_mulai}
            type="button"
            className={`slot ${kelas}`}
            disabled={s.terisi}
            aria-pressed={dipilih}
            onClick={() => onPilih?.(i)}
          >
            <b>{jam(s.jam_mulai)}–{jam(s.jam_selesai)}</b>
            <span>{teks}</span>
          </button>
        );
      })}
    </div>
  );
}