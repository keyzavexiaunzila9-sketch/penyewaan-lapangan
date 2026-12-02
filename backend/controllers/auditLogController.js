const db = require('../config/database');

const AKSI_VALID = [
  'login',
  'booking',
  'bayar',
  'batal',
  'ekspor',
];

// GET /api/audit-log
// Admin melihat riwayat aktivitas
exports.getAuditLog = async (req, res) => {
  try {
    const {
      aksi,
      tanggal_mulai,
      tanggal_selesai,
      search = '',
      page = 1,
      limit = 10,
    } = req.query;

    const halaman = Math.max(parseInt(page, 10) || 1, 1);
    const batas = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const offset = (halaman - 1) * batas;

    const kondisi = [];
    const params = [];

    if (aksi) {
      if (!AKSI_VALID.includes(aksi)) {
        return res.status(400).json({
          success: false,
          message: 'Jenis aktivitas tidak valid.',
        });
      }

      kondisi.push('a.aksi = ?');
      params.push(aksi);
    }

    if (
      (tanggal_mulai && !tanggal_selesai) ||
      (!tanggal_mulai && tanggal_selesai)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Tanggal mulai dan tanggal selesai harus diisi bersamaan.',
      });
    }

    if (tanggal_mulai && tanggal_selesai) {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(tanggal_mulai) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(tanggal_selesai) ||
        tanggal_mulai > tanggal_selesai
      ) {
        return res.status(400).json({
          success: false,
          message: 'Rentang tanggal tidak valid.',
        });
      }

      kondisi.push('DATE(a.waktu) BETWEEN ? AND ?');
      params.push(tanggal_mulai, tanggal_selesai);
    }

    if (search.trim()) {
      kondisi.push('(u.nama LIKE ? OR u.username LIKE ?)');
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    const where = kondisi.length
      ? `WHERE ${kondisi.join(' AND ')}`
      : '';

    const [rows] = await db.execute(
      `SELECT
         a.id,
         a.user_id,
         u.nama AS nama_pengguna,
         u.username,
         u.role,
         a.aksi,
         a.booking_id,
         l.nama AS nama_lapangan,
         a.waktu
       FROM audit_log a
       LEFT JOIN users u ON a.user_id = u.id
       LEFT JOIN booking b ON a.booking_id = b.id
       LEFT JOIN lapangan l ON b.lapangan_id = l.id
       ${where}
       ORDER BY a.waktu DESC, a.id DESC
       LIMIT ? OFFSET ?`,
      [...params, batas, offset]
    );

    const [jumlah] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM audit_log a
       LEFT JOIN users u ON a.user_id = u.id
       ${where}`,
      params
    );

    return res.json({
      success: true,
      data: rows,
      pagination: {
        halaman,
        limit: batas,
        total: jumlah[0].total,
        totalHalaman: Math.ceil(jumlah[0].total / batas),
      },
    });
  } catch (error) {
    console.error('Get audit log error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data audit log.',
    });
  }
};

// GET /api/audit-log/:id
// Melihat detail aktivitas
exports.getAuditLogById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.execute(
      `SELECT
         a.id,
         a.user_id,
         u.nama AS nama_pengguna,
         u.username,
         u.role,
         a.aksi,
         a.booking_id,
         b.tanggal,
         b.jam_mulai,
         b.jam_selesai,
         l.nama AS nama_lapangan,
         a.waktu
       FROM audit_log a
       LEFT JOIN users u ON a.user_id = u.id
       LEFT JOIN booking b ON a.booking_id = b.id
       LEFT JOIN lapangan l ON b.lapangan_id = l.id
       WHERE a.id = ?
       LIMIT 1`,
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Riwayat aktivitas tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error('Get audit log detail error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail audit log.',
    });
  }
};