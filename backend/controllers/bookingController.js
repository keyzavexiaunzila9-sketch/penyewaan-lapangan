
const db = require('../config/database');

const STATUS_BOOKING = [
  'menunggu_pembayaran',
  'dikonfirmasi',
  'dibatalkan',
  'selesai',
];

function errorValidasi(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validasiId(id) {
  return /^[1-9]\d*$/.test(String(id));
}

function keMenit(jam) {
  const [h, m, s = 0] = String(jam).split(':').map(Number);
  return h * 60 + m + s / 60;
}

function keJam(menit) {
  const h = Math.floor(menit / 60);
  const m = Math.floor(menit % 60);

  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
}

function jamValid(jam) {
  return /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(String(jam));
}

function tipeHari(tanggal) {
  const [tahun, bulan, hari] = tanggal.split('-').map(Number);
  const hariKe = new Date(tahun, bulan - 1, hari).getDay();

  return hariKe === 0 || hariKe === 6 ? 'weekend' : 'weekday';
}

function tanggalValid(tanggal) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(tanggal))) {
    return false;
  }

  const [tahun, bulan, hari] = tanggal.split('-').map(Number);
  const date = new Date(tahun, bulan - 1, hari);

  return (
    date.getFullYear() === tahun &&
    date.getMonth() === bulan - 1 &&
    date.getDate() === hari
  );
}

function tanggalSekarang() {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, '0');
  const hari = String(sekarang.getDate()).padStart(2, '0');

  return `${tahun}-${bulan}-${hari}`;
}

async function catatAudit(connection, userId, aksi, bookingId) {
  await connection.execute(
    `INSERT INTO audit_log (user_id, aksi, booking_id, waktu)
     VALUES (?, ?, ?, NOW())`,
    [userId, aksi, bookingId]
  );
}

async function ambilLapangan(lapanganId, connection = db) {
  const [rows] = await connection.execute(
    `SELECT
       l.id,
       l.nama,
       l.jenis_id,
       l.gambar,
       l.jam_buka,
       l.jam_tutup,
       l.jam_mulai_lampu,
       l.status,
       jl.nama AS jenis
     FROM lapangan l
     JOIN jenis_lapangan jl ON jl.id = l.jenis_id
     WHERE l.id = ?
     LIMIT 1`,
    [lapanganId]
  );

  return rows[0] || null;
}

function validasiJamInput(jamMulai, jamSelesai) {
  if (!jamValid(jamMulai) || !jamValid(jamSelesai)) {
    throw errorValidasi('Format jam tidak valid. Gunakan format HH:mm.');
  }

  const mulai = keMenit(jamMulai);
  const selesai = keMenit(jamSelesai);

  if (selesai <= mulai) {
    throw errorValidasi('Jam selesai harus lebih besar dari jam mulai.');
  }

  // Booking menggunakan slot per satu jam penuh.
  if (mulai % 60 !== 0 || selesai % 60 !== 0) {
    throw errorValidasi('Booking harus menggunakan kelipatan satu jam penuh.');
  }

  return { mulai, selesai };
}

async function validasiJam(
  lapangan,
  jamMulai,
  jamSelesai
) {
  if (!lapangan) {
    throw errorValidasi('Lapangan tidak ditemukan.', 404);
  }

  if (lapangan.status !== 'aktif') {
    throw errorValidasi('Lapangan sedang tidak tersedia.');
  }

  const { mulai, selesai } = validasiJamInput(
    jamMulai,
    jamSelesai
  );

  const jamBuka = keMenit(lapangan.jam_buka);
  const jamTutup = keMenit(lapangan.jam_tutup);

  if (mulai < jamBuka || selesai > jamTutup) {
    throw errorValidasi(
      `Booking hanya dapat dilakukan pada jam ${String(lapangan.jam_buka).slice(0, 5)} sampai ${String(lapangan.jam_tutup).slice(0, 5)}.`
    );
  }

  return { mulai, selesai };
}

async function hitungBiaya(
  lapangan,
  tanggal,
  jamMulai,
  jamSelesai,
  connection = db
) {
  const hari = tipeHari(tanggal);
  const { mulai, selesai } = validasiJamInput(
    jamMulai,
    jamSelesai
  );
  const [tarifRows] = await connection.execute(
    `SELECT pakai_lampu, harga_per_jam
     FROM tarif
     WHERE lapangan_id = ?
       AND tipe_hari = ?`,
    [lapangan.id, hari]
  );
  const tarifSiang = tarifRows.find(
    (item) => Number(item.pakai_lampu) === 0
  );
  const tarifMalam = tarifRows.find(
    (item) => Number(item.pakai_lampu) === 1
  );
  if (!tarifSiang || !tarifMalam) {
    throw errorValidasi(
      'Tarif lapangan belum lengkap untuk hari tersebut.'
    );
  }
  const batasLampu = keMenit(lapangan.jam_mulai_lampu);
  let totalBiaya = 0;
  let posisi = mulai;
  while (posisi < selesai) {
    const pakaiLampu = posisi >= batasLampu ? 1 : 0;
    const tarif = pakaiLampu === 1 ? tarifMalam : tarifSiang;
    let akhirSegmen = selesai;
    if (pakaiLampu === 0 && selesai > batasLampu) {
      akhirSegmen = batasLampu;
    }
    const durasiSegmen = (akhirSegmen - posisi) / 60;
    totalBiaya += durasiSegmen * Number(tarif.harga_per_jam);
    posisi = akhirSegmen;
  }
  return {
    totalBiaya,
    durasi: (selesai - mulai) / 60,
    hari,
  };
}

// GET JADWAL LAPANGAN
// GET /api/booking/jadwal
exports.getJadwalLapangan = async (req, res) => {
  try {
    const { lapangan_id, tanggal } = req.query;

    if (!validasiId(lapangan_id) || !tanggal) {
      return res.status(400).json({
        success: false,
        message: 'Lapangan dan tanggal wajib dipilih.',
      });
    }

    if (!tanggalValid(tanggal)) {
      return res.status(400).json({
        success: false,
        message: 'Format tanggal tidak valid.',
      });
    }

    const lapangan = await ambilLapangan(lapangan_id);

    if (!lapangan) {
      return res.status(404).json({
        success: false,
        message: 'Lapangan tidak ditemukan.',
      });
    }

    if (lapangan.status !== 'aktif') {
      return res.status(400).json({
        success: false,
        message: 'Lapangan sedang tidak tersedia.',
      });
    }

    const hari = tipeHari(tanggal);

    const [tarifRows] = await db.execute(
      `SELECT pakai_lampu, harga_per_jam
       FROM tarif
       WHERE lapangan_id = ? AND tipe_hari = ?`,
      [lapangan_id, hari]
    );

    const tarifSiang = tarifRows.find(
      (item) => Number(item.pakai_lampu) === 0
    );

    const tarifMalam = tarifRows.find(
      (item) => Number(item.pakai_lampu) === 1
    );

    const tarif = {
      tipe_hari: hari,
      siang: tarifSiang ? Number(tarifSiang.harga_per_jam) : null,
      malam: tarifMalam ? Number(tarifMalam.harga_per_jam) : null,
    };

    const [bookingRows] = await db.execute(
      `SELECT jam_mulai, jam_selesai
       FROM booking
       WHERE lapangan_id = ?
         AND tanggal = ?
         AND status <> 'dibatalkan'`,
      [lapangan_id, tanggal]
    );

    const jamBuka = keMenit(lapangan.jam_buka);
    const jamTutup = keMenit(lapangan.jam_tutup);

    const sekarang = new Date();
    const hariIni = tanggalSekarang();
    const menitSekarang =
      sekarang.getHours() * 60 + sekarang.getMinutes();

    const slot = [];

    for (
      let mulai = jamBuka;
      mulai + 60 <= jamTutup;
      mulai += 60
    ) {
      const selesai = mulai + 60;

      const bentrok = bookingRows.some((booking) => {
        const bookingMulai = keMenit(booking.jam_mulai);
        const bookingSelesai = keMenit(booking.jam_selesai);

        return mulai < bookingSelesai && selesai > bookingMulai;
      });

      const sudahLewat =
        tanggal < hariIni ||
        (tanggal === hariIni && mulai <= menitSekarang);

      slot.push({
        jam_mulai: keJam(mulai),
        jam_selesai: keJam(selesai),
        terisi: bentrok || sudahLewat,
      });
    }

    return res.json({
      success: true,
      data: {
        lapangan,
        tarif,
        slot,
      },
    });
  } catch (error) {
    console.error('Get jadwal lapangan error:', error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Gagal mengambil jadwal lapangan.',
    });
  }
};

// GET ESTIMASI BIAYA
// GET /api/booking/estimasi
exports.getEstimasiBooking = async (req, res) => {
  try {
    const {
      lapangan_id,
      tanggal,
      jam_mulai,
      jam_selesai,
    } = req.query;

    if (
      !validasiId(lapangan_id) ||
      !tanggal ||
      !jam_mulai ||
      !jam_selesai
    ) {
      return res.status(400).json({
        success: false,
        message: 'Lapangan, tanggal, jam mulai, dan jam selesai wajib diisi.',
      });
    }

    if (!tanggalValid(tanggal) || tanggal < tanggalSekarang()) {
      return res.status(400).json({
        success: false,
        message: 'Tanggal booking tidak valid atau sudah lewat.',
      });
    }

    const lapangan = await ambilLapangan(lapangan_id);

    await validasiJam(lapangan, jam_mulai, jam_selesai);

    const hasil = await hitungBiaya(
      lapangan,
      tanggal,
      jam_mulai,
      jam_selesai
    );

    return res.json({
      success: true,
      data: {
        lapangan_id: Number(lapangan_id),
        tanggal,
        jam_mulai,
        jam_selesai,
        durasi_jam: hasil.durasi,
        tipe_hari: hasil.hari,
        total_biaya: hasil.totalBiaya,
      },
    });
  } catch (error) {
    return res.status(error.status || 400).json({
      success: false,
      message: error.message || 'Gagal menghitung estimasi biaya.',
    });
  }
};

// POST BOOKING
// POST /api/booking
exports.createBooking = async (req, res) => {
  let connection;
  let transaksiAktif = false;

  try {
    connection = await db.getConnection();

    const {
      lapangan_id,
      user_id,
      tanggal,
      jam_mulai,
      jam_selesai,
    } = req.body;

    const role = req.user.role;
    const pembuatId = req.user.id;

    if (
      !validasiId(lapangan_id) ||
      !tanggal ||
      !jam_mulai ||
      !jam_selesai
    ) {
      throw errorValidasi(
        'Lapangan, tanggal, jam mulai, dan jam selesai wajib diisi.'
      );
    }

    if (role !== 'penyewa' && role !== 'petugas') {
      throw errorValidasi('Role tidak memiliki akses membuat booking.', 403);
    }

    let penyewaId = pembuatId;

    if (role === 'petugas') {
      if (!validasiId(user_id)) {
        throw errorValidasi('Pilih penyewa terlebih dahulu.');
      }

      penyewaId = Number(user_id);
    }

    if (!tanggalValid(tanggal) || tanggal < tanggalSekarang()) {
      throw errorValidasi('Tanggal booking tidak valid atau sudah lewat.');
    }

    const { mulai, selesai } = validasiJamInput(
      jam_mulai,
      jam_selesai
    );

    if (mulai >= selesai) {
      throw errorValidasi('Rentang jam booking tidak valid.');
    }

    await connection.beginTransaction();
    transaksiAktif = true;

    // Pastikan target merupakan akun penyewa.
    const [users] = await connection.execute(
      `SELECT id, nama, role
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [penyewaId]
    );

    if (!users.length || users[0].role !== 'penyewa') {
      throw errorValidasi('Data penyewa tidak ditemukan.', 404);
    }

    // Kunci baris lapangan. Booking lain untuk lapangan yang sama
    // harus menunggu sampai transaksi ini selesai.
    const [lapanganRows] = await connection.execute(
      `SELECT
         l.id,
         l.nama,
         l.jenis_id,
         l.gambar,
         l.jam_buka,
         l.jam_tutup,
         l.jam_mulai_lampu,
         l.status,
         jl.nama AS jenis
       FROM lapangan l
       JOIN jenis_lapangan jl ON jl.id = l.jenis_id
       WHERE l.id = ?
       FOR UPDATE`,
      [lapangan_id]
    );

    const lapangan = lapanganRows[0] || null;

    if (!lapangan) {
      throw errorValidasi('Lapangan tidak ditemukan.', 404);
    }

    await validasiJam(lapangan, jam_mulai, jam_selesai);

    const hasilBiaya = await hitungBiaya(
      lapangan,
      tanggal,
      jam_mulai,
      jam_selesai,
      connection
    );

    // Cek bentrok setelah baris lapangan dikunci.
    const [bookingBentrok] = await connection.execute(
      `SELECT id
       FROM booking
       WHERE lapangan_id = ?
         AND tanggal = ?
         AND jam_mulai < ?
         AND jam_selesai > ?
         AND status <> 'dibatalkan'
       LIMIT 1`,
      [lapangan_id, tanggal, jam_selesai, jam_mulai]
    );

    if (bookingBentrok.length) {
      throw errorValidasi(
        'Jadwal lapangan sudah dibooking. Silakan pilih jam lain.',
        409
      );
    }

    const [hasil] = await connection.execute(
      `INSERT INTO booking
       (
         user_id,
         lapangan_id,
         tanggal,
         jam_mulai,
         jam_selesai,
         durasi_jam,
         total_biaya,
         status,
         created_at
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, 'menunggu_pembayaran', NOW())`,
      [
        penyewaId,
        lapangan_id,
        tanggal,
        jam_mulai,
        jam_selesai,
        hasilBiaya.durasi,
        hasilBiaya.totalBiaya,
      ]
    );

    await catatAudit(
      connection,
      pembuatId,
      'booking',
      hasil.insertId
    );

    await connection.commit();
    transaksiAktif = false;

    return res.status(201).json({
      success: true,
      message: 'Booking berhasil dibuat.',
      data: {
        id: hasil.insertId,
        user_id: penyewaId,
        lapangan_id: Number(lapangan_id),
        nama_lapangan: lapangan.nama,
        tanggal,
        jam_mulai,
        jam_selesai,
        durasi_jam: hasilBiaya.durasi,
        total_biaya: hasilBiaya.totalBiaya,
        status: 'menunggu_pembayaran',
      },
    });
  } catch (error) {
    if (connection && transaksiAktif) {
      await connection.rollback();
    }

    console.error('Create booking error:', error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Terjadi kesalahan saat membuat booking.',
    });
  } finally {
    if (connection) connection.release();
  }
};

// GET DAFTAR BOOKING
// GET /api/booking
exports.getBookings = async (req, res) => {
  try {
    if (!['penyewa', 'petugas'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Admin tidak memiliki akses ke daftar booking.',
      });
    }

    const {
      status,
      tanggal,
      page = 1,
      limit = 10,
    } = req.query;

    if (status && !STATUS_BOOKING.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Filter status booking tidak valid.',
      });
    }

    if (tanggal && !tanggalValid(tanggal)) {
      return res.status(400).json({
        success: false,
        message: 'Format tanggal tidak valid.',
      });
    }

    const halaman = Math.max(parseInt(page, 10) || 1, 1);
    const batas = Math.min(
      Math.max(parseInt(limit, 10) || 10, 1),
      100
    );
    const offset = (halaman - 1) * batas;

    const kondisi = [];
    const params = [];

    if (req.user.role === 'penyewa') {
      kondisi.push('b.user_id = ?');
      params.push(req.user.id);
    }

    if (status) {
      kondisi.push('b.status = ?');
      params.push(status);
    }

    if (tanggal) {
      kondisi.push('b.tanggal = ?');
      params.push(tanggal);
    }

    const where = kondisi.length
      ? `WHERE ${kondisi.join(' AND ')}`
      : '';

    const [rows] = await db.execute(
      `SELECT
         b.id,
         b.user_id,
         b.lapangan_id,
         DATE_FORMAT(b.tanggal, '%Y-%m-%d') AS tanggal,
         b.jam_mulai,
         b.jam_selesai,
         b.durasi_jam,
         b.total_biaya,
         b.status,
         b.created_at,
         u.nama AS nama_penyewa,
         u.no_hp,
         l.nama AS nama_lapangan,
         jl.nama AS jenis_lapangan
       FROM booking b
       JOIN users u ON u.id = b.user_id
       JOIN lapangan l ON l.id = b.lapangan_id
       JOIN jenis_lapangan jl ON jl.id = l.jenis_id
       ${where}
       ORDER BY b.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, batas, offset]
    );

    const [jumlah] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM booking b
       ${where}`,
      params
    );

    const total = Number(jumlah[0].total);

    return res.json({
      success: true,
      data: rows,
      pagination: {
        halaman,
        limit: batas,
        total,
        totalHalaman: Math.ceil(total / batas),
      },
    });
  } catch (error) {
    console.error('Get bookings error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data booking.',
    });
  }
};


// GET DETAIL BOOKING
// GET /api/booking/:id
exports.getBookingById = async (req, res) => {
  try {
    if (!['penyewa', 'petugas'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Admin tidak memiliki akses ke detail booking.',
      });
    }

    const { id } = req.params;

    if (!validasiId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID booking tidak valid.',
      });
    }

    let kondisi = 'b.id = ?';
    const params = [id];

    if (req.user.role === 'penyewa') {
      kondisi += ' AND b.user_id = ?';
      params.push(req.user.id);
    }

    const [rows] = await db.execute(
      `SELECT
         b.id,
         b.user_id,
         b.lapangan_id,
         DATE_FORMAT(b.tanggal, '%Y-%m-%d') AS tanggal,
         b.jam_mulai,
         b.jam_selesai,
         b.durasi_jam,
         b.total_biaya,
         b.status,
         b.created_at,
         u.nama AS nama_penyewa,
         u.username,
         u.no_hp,
         l.nama AS nama_lapangan,
         l.gambar,
         jl.nama AS jenis_lapangan
       FROM booking b
       JOIN users u ON u.id = b.user_id
       JOIN lapangan l ON l.id = b.lapangan_id
       JOIN jenis_lapangan jl ON jl.id = l.jenis_id
       WHERE ${kondisi}
       LIMIT 1`,
      params
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Data booking tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error('Get booking detail error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail booking.',
    });
  }
};

// BATAL BOOKING
// PATCH /api/booking/:id/batal
exports.cancelBooking = async (req, res) => {
  let connection;
  let transaksiAktif = false;

  try {
    connection = await db.getConnection();

    const { id } = req.params;

    if (!validasiId(id)) {
      throw errorValidasi('ID booking tidak valid.');
    }

    await connection.beginTransaction();
    transaksiAktif = true;

    const [rows] = await connection.execute(
      `SELECT id, user_id, status
       FROM booking
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      throw errorValidasi('Booking tidak ditemukan.', 404);
    }

    const booking = rows[0];

    if (
      req.user.role === 'penyewa' &&
      Number(booking.user_id) !== Number(req.user.id)
    ) {
      throw errorValidasi(
        'Kamu tidak memiliki akses untuk membatalkan booking ini.',
        403
      );
    }

    if (req.user.role === 'penyewa') {
      if (booking.status !== 'menunggu_pembayaran') {
        throw errorValidasi(
          'Penyewa hanya dapat membatalkan booking yang menunggu pembayaran.'
        );
      }
    } else if (req.user.role === 'petugas') {
      if (!['menunggu_pembayaran', 'dikonfirmasi'].includes(booking.status)) {
        throw errorValidasi('Booking ini tidak dapat dibatalkan.');
      }
    } else {
      throw errorValidasi('Role tidak memiliki akses membatalkan booking.', 403);
    }

    await connection.execute(
      `UPDATE booking
       SET status = 'dibatalkan'
       WHERE id = ?`,
      [id]
    );

    await catatAudit(connection, req.user.id, 'batal', id);

    await connection.commit();
    transaksiAktif = false;

    return res.json({
      success: true,
      message: 'Booking berhasil dibatalkan.',
    });
  } catch (error) {
    if (connection && transaksiAktif) {
      await connection.rollback();
    }

    console.error('Cancel booking error:', error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Gagal membatalkan booking.',
    });
  } finally {
    if (connection) connection.release();
  }
};

// KONFIRMASI PEMBAYARAN
// PATCH /api/booking/:id/konfirmasi
exports.confirmPayment = async (req, res) => {
  let connection;
  let transaksiAktif = false;

  try {
    connection = await db.getConnection();

    const { id } = req.params;

    if (!validasiId(id)) {
      throw errorValidasi('ID booking tidak valid.');
    }

    await connection.beginTransaction();
    transaksiAktif = true;

    const [rows] = await connection.execute(
      `SELECT id, status
       FROM booking
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      throw errorValidasi('Booking tidak ditemukan.', 404);
    }

    if (rows[0].status !== 'menunggu_pembayaran') {
      throw errorValidasi(
        'Hanya booking yang menunggu pembayaran yang dapat dikonfirmasi.'
      );
    }

    await connection.execute(
      `UPDATE booking
       SET status = 'dikonfirmasi'
       WHERE id = ?`,
      [id]
    );

    await catatAudit(connection, req.user.id, 'bayar', id);

    await connection.commit();
    transaksiAktif = false;

    return res.json({
      success: true,
      message: 'Pembayaran berhasil dikonfirmasi.',
    });
  } catch (error) {
    if (connection && transaksiAktif) {
      await connection.rollback();
    }

    console.error('Confirm payment error:', error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Gagal mengonfirmasi pembayaran.',
    });
  } finally {
    if (connection) connection.release();
  }
};

// =====================================================
// SELESAIKAN BOOKING
// PATCH /api/booking/:id/selesai
// =====================================================

exports.completeBooking = async (req, res) => {
  let connection;
  let transaksiAktif = false;

  try {
    connection = await db.getConnection();

    const { id } = req.params;

    if (!validasiId(id)) {
      throw errorValidasi('ID booking tidak valid.');
    }

    await connection.beginTransaction();
    transaksiAktif = true;

    const [rows] = await connection.execute(
      `SELECT id, status
       FROM booking
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      throw errorValidasi('Booking tidak ditemukan.', 404);
    }

    if (rows[0].status !== 'dikonfirmasi') {
      throw errorValidasi(
        'Hanya booking yang sudah dikonfirmasi yang dapat diselesaikan.'
      );
    }

    await connection.execute(
      `UPDATE booking
       SET status = 'selesai'
       WHERE id = ?`,
      [id]
    );

    await connection.commit();
    transaksiAktif = false;

    return res.json({
      success: true,
      message: 'Booking berhasil diselesaikan.',
    });
  } catch (error) {
    if (connection && transaksiAktif) {
      await connection.rollback();
    }

    console.error('Complete booking error:', error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Gagal menyelesaikan booking.',
    });
  } finally {
    if (connection) connection.release();
  }
};
