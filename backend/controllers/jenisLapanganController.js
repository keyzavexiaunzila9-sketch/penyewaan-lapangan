
const db = require('../config/database');

const validasiId = (id) => {
  return /^[1-9]\d*$/.test(String(id));
};

const validasiNama = (value) => {
  if (typeof value !== 'string') {
    return 'Nama jenis lapangan wajib diisi.';
  }

  const nama = value.trim();

  if (!nama) {
    return 'Nama jenis lapangan wajib diisi.';
  }

  if (nama.length > 50) {
    return 'Nama jenis lapangan maksimal 50 karakter.';
  }

  return null;
};

// GET /api/jenis-lapangan
exports.getJenisLapangan = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, nama
       FROM jenis_lapangan
       ORDER BY nama ASC`
    );

    return res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error('Get jenis lapangan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data jenis lapangan.',
    });
  }
};

// GET /api/jenis-lapangan/:id
exports.getJenisLapanganById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validasiId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID jenis lapangan tidak valid.',
      });
    }

    const [rows] = await db.execute(
      'SELECT id, nama FROM jenis_lapangan WHERE id = ?',
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Jenis lapangan tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error('Get jenis lapangan detail error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail jenis lapangan.',
    });
  }
};

// POST /api/jenis-lapangan
exports.createJenisLapangan = async (req, res) => {
  try {
    const nama = typeof req.body.nama === 'string'
      ? req.body.nama.trim()
      : '';

    const pesanValidasi = validasiNama(nama);

    if (pesanValidasi) {
      return res.status(400).json({
        success: false,
        message: pesanValidasi,
      });
    }

    const [duplikat] = await db.execute(
      `SELECT id
       FROM jenis_lapangan
       WHERE LOWER(nama) = LOWER(?)
       LIMIT 1`,
      [nama]
    );

    if (duplikat.length) {
      return res.status(409).json({
        success: false,
        message: 'Jenis lapangan tersebut sudah tersedia.',
      });
    }

    const [result] = await db.execute(
      'INSERT INTO jenis_lapangan (nama) VALUES (?)',
      [nama]
    );

    return res.status(201).json({
      success: true,
      message: 'Jenis lapangan berhasil ditambahkan.',
      data: {
        id: result.insertId,
        nama,
      },
    });
  } catch (error) {
    console.error('Create jenis lapangan error:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Nama jenis lapangan sudah digunakan.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan jenis lapangan.',
    });
  }
};

// PUT /api/jenis-lapangan/:id
exports.updateJenisLapangan = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validasiId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID jenis lapangan tidak valid.',
      });
    }

    const nama = typeof req.body.nama === 'string'
      ? req.body.nama.trim()
      : '';

    const pesanValidasi = validasiNama(nama);

    if (pesanValidasi) {
      return res.status(400).json({
        success: false,
        message: pesanValidasi,
      });
    }

    const [jenis] = await db.execute(
      'SELECT id FROM jenis_lapangan WHERE id = ?',
      [id]
    );

    if (!jenis.length) {
      return res.status(404).json({
        success: false,
        message: 'Jenis lapangan tidak ditemukan.',
      });
    }

    const [duplikat] = await db.execute(
      `SELECT id
       FROM jenis_lapangan
       WHERE LOWER(nama) = LOWER(?) AND id <> ?
       LIMIT 1`,
      [nama, id]
    );

    if (duplikat.length) {
      return res.status(409).json({
        success: false,
        message: 'Nama jenis lapangan sudah digunakan.',
      });
    }

    await db.execute(
      'UPDATE jenis_lapangan SET nama = ? WHERE id = ?',
      [nama, id]
    );

    return res.json({
      success: true,
      message: 'Jenis lapangan berhasil diperbarui.',
      data: {
        id: Number(id),
        nama,
      },
    });
  } catch (error) {
    console.error('Update jenis lapangan error:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Nama jenis lapangan sudah digunakan.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui jenis lapangan.',
    });
  }
};

// DELETE /api/jenis-lapangan/:id
exports.deleteJenisLapangan = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validasiId(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID jenis lapangan tidak valid.',
      });
    }

    const [jenis] = await db.execute(
      'SELECT id FROM jenis_lapangan WHERE id = ?',
      [id]
    );

    if (!jenis.length) {
      return res.status(404).json({
        success: false,
        message: 'Jenis lapangan tidak ditemukan.',
      });
    }

    const [lapangan] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM lapangan
       WHERE jenis_id = ?`,
      [id]
    );

    if (Number(lapangan[0].total) > 0) {
      return res.status(409).json({
        success: false,
        message:
          'Jenis lapangan tidak dapat dihapus karena masih digunakan oleh data lapangan.',
      });
    }

    await db.execute(
      'DELETE FROM jenis_lapangan WHERE id = ?',
      [id]
    );

    return res.json({
      success: true,
      message: 'Jenis lapangan berhasil dihapus.',
    });
  } catch (error) {
    console.error('Delete jenis lapangan error:', error);

    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        success: false,
        message: 'Jenis lapangan masih digunakan oleh data lain.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus jenis lapangan.',
    });
  }
};
