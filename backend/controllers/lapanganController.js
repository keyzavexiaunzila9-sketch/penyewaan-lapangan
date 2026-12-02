const db = require('../config/database');

// GET /api/lapangan
// Menampilkan daftar lapangan
exports.getLapangan = async (req, res) => {
  try {
    const {
      search = '',
      jenis_id,
      status,
      page = 1,
      limit = 10,
    } = req.query;

    const halaman = Math.max(parseInt(page, 10) || 1, 1);
    const batas = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const offset = (halaman - 1) * batas;

    const kondisi = [];
    const params = [];

    if (search.trim()) {
      kondisi.push('(l.nama LIKE ? OR jl.nama LIKE ?)');
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    if (jenis_id) {
      kondisi.push('l.jenis_id = ?');
      params.push(jenis_id);
    }

    if (status) {
      kondisi.push('l.status = ?');
      params.push(status);
    }

    const where = kondisi.length
      ? `WHERE ${kondisi.join(' AND ')}`
      : '';

    const [rows] = await db.execute(
      `SELECT
         l.*,
         jl.nama AS jenis_lapangan
       FROM lapangan l
       JOIN jenis_lapangan jl ON l.jenis_id = jl.id
       ${where}
       ORDER BY l.id DESC
       LIMIT ? OFFSET ?`,
      [...params, batas, offset]
    );

    const [jumlah] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM lapangan l
       JOIN jenis_lapangan jl ON l.jenis_id = jl.id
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
    console.error('Get lapangan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data lapangan.',
    });
  }
};

// GET /api/lapangan/:id
// Menampilkan detail satu lapangan
exports.getLapanganById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.execute(
      `SELECT
         l.*,
         jl.nama AS jenis_lapangan
       FROM lapangan l
       JOIN jenis_lapangan jl ON l.jenis_id = jl.id
       WHERE l.id = ?
       LIMIT 1`,
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Lapangan tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error('Get detail lapangan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail lapangan.',
    });
  }
};

// POST /api/lapangan
// Menambahkan lapangan baru
exports.createLapangan = async (req, res) => {
  try {
    const {
      nama,
      jenis_id,
      jam_buka,
      jam_tutup,
      jam_mulai_lampu,
      status = 'aktif',
    } = req.body;

    if (
      !nama?.trim() ||
      !jenis_id ||
      !jam_buka ||
      !jam_tutup ||
      !jam_mulai_lampu
    ) {
      return res.status(400).json({
        success: false,
        message: 'Nama, jenis, jam buka, jam tutup, dan jam mulai lampu wajib diisi.',
      });
    }

    if (!['aktif', 'nonaktif'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status lapangan tidak valid.',
      });
    }

    if (
      jam_buka >= jam_tutup ||
      jam_mulai_lampu < jam_buka ||
      jam_mulai_lampu > jam_tutup
    ) {
      return res.status(400).json({
        success: false,
        message: 'Pengaturan jam operasional tidak valid.',
      });
    }

    const [jenis] = await db.execute(
      'SELECT id FROM jenis_lapangan WHERE id = ?',
      [jenis_id]
    );

    if (!jenis.length) {
      return res.status(400).json({
        success: false,
        message: 'Jenis lapangan tidak ditemukan.',
      });
    }

    const gambar = req.file
      ? `uploads/lapangan/${req.file.filename}`
      : null;

    const [hasil] = await db.execute(
      `INSERT INTO lapangan
       (nama, jenis_id, gambar, jam_buka, jam_tutup, jam_mulai_lampu, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        nama.trim(),
        jenis_id,
        gambar,
        jam_buka,
        jam_tutup,
        jam_mulai_lampu,
        status,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Lapangan berhasil ditambahkan.',
      data: {
        id: hasil.insertId,
        nama: nama.trim(),
        jenis_id,
        gambar,
        jam_buka,
        jam_tutup,
        jam_mulai_lampu,
        status,
      },
    });
  } catch (error) {
    console.error('Create lapangan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan lapangan.',
    });
  }
};

// PUT /api/lapangan/:id
// Mengedit data lapangan
exports.updateLapangan = async (req, res) => {
  try {
    const { id } = req.params;

    const [dataLama] = await db.execute(
      'SELECT * FROM lapangan WHERE id = ?',
      [id]
    );

    if (!dataLama.length) {
      return res.status(404).json({
        success: false,
        message: 'Lapangan tidak ditemukan.',
      });
    }

    const lama = dataLama[0];

    const nama = req.body.nama ?? lama.nama;
    const jenis_id = req.body.jenis_id ?? lama.jenis_id;
    const jam_buka = req.body.jam_buka ?? lama.jam_buka;
    const jam_tutup = req.body.jam_tutup ?? lama.jam_tutup;
    const jam_mulai_lampu =
      req.body.jam_mulai_lampu ?? lama.jam_mulai_lampu;
    const status = req.body.status ?? lama.status;

    if (
      !String(nama).trim() ||
      !jenis_id ||
      !jam_buka ||
      !jam_tutup ||
      !jam_mulai_lampu
    ) {
      return res.status(400).json({
        success: false,
        message: 'Data lapangan belum lengkap.',
      });
    }

    if (!['aktif', 'nonaktif'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status lapangan tidak valid.',
      });
    }

    if (
      jam_buka >= jam_tutup ||
      jam_mulai_lampu < jam_buka ||
      jam_mulai_lampu > jam_tutup
    ) {
      return res.status(400).json({
        success: false,
        message: 'Pengaturan jam operasional tidak valid.',
      });
    }

    const [jenis] = await db.execute(
      'SELECT id FROM jenis_lapangan WHERE id = ?',
      [jenis_id]
    );

    if (!jenis.length) {
      return res.status(400).json({
        success: false,
        message: 'Jenis lapangan tidak ditemukan.',
      });
    }

    const gambar = req.file
      ? `uploads/lapangan/${req.file.filename}`
      : lama.gambar;

    await db.execute(
      `UPDATE lapangan
       SET nama = ?,
           jenis_id = ?,
           gambar = ?,
           jam_buka = ?,
           jam_tutup = ?,
           jam_mulai_lampu = ?,
           status = ?
       WHERE id = ?`,
      [
        String(nama).trim(),
        jenis_id,
        gambar,
        jam_buka,
        jam_tutup,
        jam_mulai_lampu,
        status,
        id,
      ]
    );

    return res.json({
      success: true,
      message: 'Data lapangan berhasil diperbarui.',
      data: {
        id: Number(id),
        nama: String(nama).trim(),
        jenis_id,
        gambar,
        jam_buka,
        jam_tutup,
        jam_mulai_lampu,
        status,
      },
    });
  } catch (error) {
    console.error('Update lapangan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui data lapangan.',
    });
  }
};

// DELETE /api/lapangan/:id
// Menghapus lapangan yang belum pernah digunakan untuk booking
exports.deleteLapangan = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { id } = req.params;

    await connection.beginTransaction();

    const [lapangan] = await connection.execute(
      'SELECT id FROM lapangan WHERE id = ? FOR UPDATE',
      [id]
    );

    if (!lapangan.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Lapangan tidak ditemukan.',
      });
    }

    const [booking] = await connection.execute(
      'SELECT id FROM booking WHERE lapangan_id = ? LIMIT 1',
      [id]
    );

    if (booking.length) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message: 'Lapangan tidak dapat dihapus karena sudah memiliki riwayat booking. Ubah status menjadi nonaktif jika tidak digunakan lagi.',
      });
    }

    // Hapus tarif terlebih dahulu karena memiliki relasi ke lapangan
    await connection.execute(
      'DELETE FROM tarif WHERE lapangan_id = ?',
      [id]
    );

    await connection.execute(
      'DELETE FROM lapangan WHERE id = ?',
      [id]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Lapangan berhasil dihapus.',
    });
  } catch (error) {
    await connection.rollback();

    console.error('Delete lapangan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus lapangan.',
    });
  } finally {
    connection.release();
  }
};