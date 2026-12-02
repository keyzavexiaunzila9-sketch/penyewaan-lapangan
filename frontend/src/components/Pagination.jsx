// Pagination server-side: komponen ini hanya mengubah nomor halaman,
// data diambil ulang dari API dengan ?page=&limit=
export default function Pagination({ page, limit, total, onChange, satuan = 'data' }) {
  const totalHalaman = Math.max(1, Math.ceil(total / limit));
  const tampil = Math.min(limit, Math.max(0, total - (page - 1) * limit));

  const awal = Math.max(1, Math.min(page - 2, totalHalaman - 4));
  const akhir = Math.min(totalHalaman, awal + 4);
  const nomor = [];
  for (let i = awal; i <= akhir; i++) nomor.push(i);

  return (
    <div className="pager-row">
      <span className="muted">Menampilkan {tampil} dari {total} {satuan}</span>
      <div className="pager">
        <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>Sebelumnya</button>
        {nomor.map((n) => (
          <button key={n} type="button" aria-current={n === page ? 'page' : undefined} onClick={() => onChange(n)}>
            {n}
          </button>
        ))}
        <button type="button" disabled={page >= totalHalaman} onClick={() => onChange(page + 1)}>Berikutnya</button>
      </div>
    </div>
  );
}