const db = require('../config/database');

const TIPE_HARI = ['weekday', 'weekend'];

// Validasi data tarif
function validasiTarif({ lapangan_id, tipe_hari, pakai_lampu, harga_per_jam }) {
  if (!lapangan_id || !tipe_hari || pakai_lampu === undefined || harga_per_jam === undefined) {
    return 'Semua data tarif wajib diisi.';
  }

  if (!TIPE_HARI.includes(tipe_hari)) {
    return 'Tipe hari harus weekday atau weekend.';
  }

  if (![0, 1, '0', '1'].includes(pakai_lampu)) {
    return 'Penggunaan lampu harus bernilai 0 atau 1.';
  }

  const harga = Number(harga_per_jam);

  if (!Number.isFinite(harga) || harga <= 0) {
    return 'Harga per jam harus berupa angka lebih dari 0.';
  }

  if (!Number.isInteger(Number(lapangan_id)) || Number(lapangan_id) <= 0) {
    return 'ID lapangan tidak valid.';
  }

  return null;
}

// GET /api/tarif
// Menampilkan seluruh tarif
exports.getTarif = async (req, res) => {
  try {
    const { lapangan_id, tipe_hari } = req.query;

    const kondisi = [];
    const params = [];

    if (lapangan_id) {
      kondisi.push('t.lapangan_id = ?');
      params.push(lapangan_id);
    }

    if (tipe_hari) {
      if (!TIPE_HARI.includes(tipe_hari)) {
        return res.status(400).json({
          success: false,
          message: 'Tipe hari harus weekday atau weekend.',
        });
      }

      kondisi.push('t.tipe_hari = ?');
      params.push(tipe_hari);
    }

    const where = kondisi.length
      ? `WHERE ${kondisi.join(' AND ')}`
      : '';

    const [rows] = await db.execute(
      `SELECT
         t.*,
         l.nama AS nama_lapangan,
         jl.nama AS jenis_lapangan
       FROM tarif t
       JOIN lapangan l ON t.lapangan_id = l.id
       JOIN jenis_lapangan jl ON l.jenis_id = jl.id
       ${where}
       ORDER BY l.nama ASC, t.tipe_hari ASC, t.pakai_lampu ASC`,
      params
    );

    return res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error('Get tarif error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data tarif.',
    });
  }
};

// GET /api/tarif/:id
// Melihat detail tarif
exports.getTarifById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.execute(
      `SELECT
         t.*,
         l.nama AS nama_lapangan,
         jl.nama AS jenis_lapangan
       FROM tarif t
       JOIN lapangan l ON t.lapangan_id = l.id
       JOIN jenis_lapangan jl ON l.jenis_id = jl.id
       WHERE t.id = ?
       LIMIT 1`,
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Tarif tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error('Get detail tarif error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail tarif.',
    });
  }
};

// POST /api/tarif
// Menambahkan tarif baru
exports.createTarif = async (req, res) => {
  try {
    const {
      lapangan_id,
      tipe_hari,
      pakai_lampu,
      harga_per_jam,
    } = req.body;

    const errorValidasi = validasiTarif({
      lapangan_id,
      tipe_hari,
      pakai_lampu,
      harga_per_jam,
    });

    if (errorValidasi) {
      return res.status(400).json({
        success: false,
        message: errorValidasi,
      });
    }

    const [lapangan] = await db.execute(
      'SELECT id FROM lapangan WHERE id = ?',
      [lapangan_id]
    );

    if (!lapangan.length) {
      return res.status(404).json({
        success: false,
        message: 'Lapangan tidak ditemukan.',
      });
    }

    // Cegah kombinasi tarif ganda
    const [duplikat] = await db.execute(
      `SELECT id FROM tarif
       WHERE lapangan_id = ?
         AND tipe_hari = ?
         AND pakai_lampu = ?
       LIMIT 1`,
      [lapangan_id, tipe_hari, Number(pakai_lampu)]
    );

    if (duplikat.length) {
      return res.status(409).json({
        success: false,
        message: 'Tarif untuk kombinasi lapangan, hari, dan lampu tersebut sudah ada.',
      });
    }

    const [hasil] = await db.execute(
      `INSERT INTO tarif
       (lapangan_id, tipe_hari, pakai_lampu, harga_per_jam)
       VALUES (?, ?, ?, ?)`,
      [
        lapangan_id,
        tipe_hari,
        Number(pakai_lampu),
        Number(harga_per_jam),
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Tarif berhasil ditambahkan.',
      data: {
        id: hasil.insertId,
        lapangan_id: Number(lapangan_id),
        tipe_hari,
        pakai_lampu: Number(pakai_lampu),
        harga_per_jam: Number(harga_per_jam),
      },
    });
  } catch (error) {
    console.error('Create tarif error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan tarif.',
    });
  }
};

// PUT /api/tarif/:id
// Mengedit tarif
exports.updateTarif = async (req, res) => {
  try {
    const { id } = req.params;

    const [dataLama] = await db.execute(
      'SELECT * FROM tarif WHERE id = ?',
      [id]
    );

    if (!dataLama.length) {
      return res.status(404).json({
        success: false,
        message: 'Tarif tidak ditemukan.',
      });
    }

    const lama = dataLama[0];

    const lapangan_id = req.body.lapangan_id ?? lama.lapangan_id;
    const tipe_hari = req.body.tipe_hari ?? lama.tipe_hari;
    const pakai_lampu = req.body.pakai_lampu ?? lama.pakai_lampu;
    const harga_per_jam = req.body.harga_per_jam ?? lama.harga_per_jam;

    const errorValidasi = validasiTarif({
      lapangan_id,
      tipe_hari,
      pakai_lampu,
      harga_per_jam,
    });

    if (errorValidasi) {
      return res.status(400).json({
        success: false,
        message: errorValidasi,
      });
    }

    const [lapangan] = await db.execute(
      'SELECT id FROM lapangan WHERE id = ?',
      [lapangan_id]
    );

    if (!lapangan.length) {
      return res.status(404).json({
        success: false,
        message: 'Lapangan tidak ditemukan.',
      });
    }

    // Cegah kombinasi tarif ganda selain data yang sedang diedit
    const [duplikat] = await db.execute(
      `SELECT id FROM tarif
       WHERE lapangan_id = ?
         AND tipe_hari = ?
         AND pakai_lampu = ?
         AND id <> ?
       LIMIT 1`,
      [lapangan_id, tipe_hari, Number(pakai_lampu), id]
    );

    if (duplikat.length) {
      return res.status(409).json({
        success: false,
        message: 'Kombinasi tarif tersebut sudah digunakan.',
      });
    }

    await db.execute(
      `UPDATE tarif
       SET lapangan_id = ?,
           tipe_hari = ?,
           pakai_lampu = ?,
           harga_per_jam = ?
       WHERE id = ?`,
      [
        lapangan_id,
        tipe_hari,
        Number(pakai_lampu),
        Number(harga_per_jam),
        id,
      ]
    );

    return res.json({
      success: true,
      message: 'Tarif berhasil diperbarui.',
      data: {
        id: Number(id),
        lapangan_id: Number(lapangan_id),
        tipe_hari,
        pakai_lampu: Number(pakai_lampu),
        harga_per_jam: Number(harga_per_jam),
      },
    });
  } catch (error) {
    console.error('Update tarif error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui tarif.',
    });
  }
};

// DELETE /api/tarif/:id
// Menghapus tarif
exports.deleteTarif = async (req, res) => {
  try {
    const { id } = req.params;

    const [tarif] = await db.execute(
      'SELECT id FROM tarif WHERE id = ?',
      [id]
    );

    if (!tarif.length) {
      return res.status(404).json({
        success: false,
        message: 'Tarif tidak ditemukan.',
      });
    }

    await db.execute(
      'DELETE FROM tarif WHERE id = ?',
      [id]
    );

    return res.json({
      success: true,
      message: 'Tarif berhasil dihapus.',
    });
  } catch (error) {
    console.error('Delete tarif error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus tarif.',
    });
  }
};