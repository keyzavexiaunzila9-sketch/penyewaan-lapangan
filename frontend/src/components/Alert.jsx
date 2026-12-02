// type: 'info' | 'success' | 'error'. Tidak menampilkan apa-apa kalau children kosong.
export default function Alert({ type = 'info', children }) {
  if (!children) return null;
  return (
    <div className={`note note-${type}`} role={type === 'error' ? 'alert' : undefined}>
      {children}
    </div>
  );
}