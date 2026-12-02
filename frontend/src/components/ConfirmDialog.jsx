export default function ConfirmDialog({
  open, title, message, confirmLabel = 'Ya', cancelLabel = 'Kembali', onConfirm, onCancel, busy,
}) {
  if (!open) return null;
  return (
    <div className="overlay" onClick={onCancel}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="dialog-title">{title}</h2>
        {message && <p className="muted dialog-msg">{message}</p>}
        <div className="actions dialog-actions">
          <button type="button" className="btn" onClick={onCancel} disabled={busy}>{cancelLabel}</button>
          <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={busy}>
            {busy ? 'Memproses…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}