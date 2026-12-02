export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <div className="brand">LapanganKu</div>
      <div className="auth-grid">
        <section className="auth-hero">
          <div className="eyebrow">Sewa lapangan, tanpa ribet</div>
          <h1 className="hero-title">
            Waktunya main.<br />Temukan lapanganmu.
          </h1>
          <p className="muted">
            Lihat jadwal, pilih jam bermain, dan kelola booking dalam satu tempat.
          </p>
          <div className="hero-media" aria-hidden="true" />
          <p className="muted">
            Sepak bola · Mini soccer · Futsal · Voli<br />
            Tennis · Padel · Badminton
          </p>
        </section>
        {children}
      </div>
    </div>
  );
}