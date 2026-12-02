const db = require('../config/database');
const bcrypt = require('bcryptjs');

const ROLE_VALID = ['penyewa', 'petugas', 'admin'];

// GET /api/users
// Menampilkan daftar pengguna
exports.getUsers = async (req, res) => {
  try {
    const {
      search = '',
      role,
      page = 1,
      limit = 10,
    } = req.query;

    const halaman = Math.max(parseInt(page, 10) || 1, 1);
    const batas = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const offset = (halaman - 1) * batas;

    const kondisi = [];
    const params = [];

    if (search.trim()) {
      kondisi.push('(nama LIKE ? OR username LIKE ?)');
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    if (role) {
      if (!ROLE_VALID.includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Role pengguna tidak valid.',
        });
      }

      kondisi.push('role = ?');
      params.push(role);
    }

    const where = kondisi.length
      ? `WHERE ${kondisi.join(' AND ')}`
      : '';

    const [rows] = await db.execute(
      `SELECT id, nama, username, role, no_hp
       FROM users
       ${where}
       ORDER BY id DESC
       LIMIT ? OFFSET ?`,
      [...params, batas, offset]
    );

    const [jumlah] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM users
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
    console.error('Get users error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pengguna.',
    });
  }
};

// GET /api/users/:id
// Menampilkan detail pengguna
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.execute(
      `SELECT id, nama, username, role, no_hp
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error('Get user detail error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail pengguna.',
    });
  }
};

// POST /api/users
// Admin menambahkan pengguna
exports.createUser = async (req, res) => {
  try {
    const {
      nama,
      username,
      password,
      role,
      no_hp = null,
    } = req.body;

    if (!nama?.trim() || !username?.trim() || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Nama, username, password, dan role wajib diisi.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal 8 karakter.',
      });
    }

    if (!ROLE_VALID.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role harus penyewa, petugas, atau admin.',
      });
    }

    const [duplikat] = await db.execute(
      'SELECT id FROM users WHERE username = ? LIMIT 1',
      [username.trim()]
    );

    if (duplikat.length) {
      return res.status(409).json({
        success: false,
        message: 'Username sudah digunakan.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [hasil] = await db.execute(
      `INSERT INTO users (nama, username, password, role, no_hp)
       VALUES (?, ?, ?, ?, ?)`,
      [
        nama.trim(),
        username.trim(),
        passwordHash,
        role,
        no_hp?.trim() || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Pengguna berhasil ditambahkan.',
      data: {
        id: hasil.insertId,
        nama: nama.trim(),
        username: username.trim(),
        role,
        no_hp: no_hp?.trim() || null,
      },
    });
  } catch (error) {
    console.error('Create user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan pengguna.',
    });
  }
};

// PUT /api/users/:id
// Admin mengedit data pengguna

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user.role === 'admin';
    const isPemilik = Number(id) === Number(req.user.id);

    // Hanya admin atau pemilik akun yang boleh mengubah data.
    if (!isAdmin && !isPemilik) {
      return res.status(403).json({
        success: false,
        message: 'Kamu tidak memiliki izin mengubah data pengguna ini.',
      });
    }

    const [dataLama] = await db.execute(
      'SELECT id, nama, username, role, no_hp FROM users WHERE id = ?',
      [id]
    );

    if (!dataLama.length) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan.',
      });
    }

    const lama = dataLama[0];

    const nama = req.body.nama ?? lama.nama;
    const username = req.body.username ?? lama.username;
    const no_hp = req.body.no_hp ?? lama.no_hp;

    // Penyewa tidak boleh mengubah role akunnya sendiri.
    const role = isAdmin ? (req.body.role ?? lama.role) : lama.role;

    if (!String(nama).trim() || !String(username).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nama dan username wajib diisi.',
      });
    }

    if (!ROLE_VALID.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role pengguna tidak valid.',
      });
    }

    const [duplikat] = await db.execute(
      'SELECT id FROM users WHERE username = ? AND id <> ? LIMIT 1',
      [String(username).trim(), id]
    );

    if (duplikat.length) {
      return res.status(409).json({
        success: false,
        message: 'Username sudah digunakan pengguna lain.',
      });
    }

    await db.execute(
      `UPDATE users
       SET nama = ?, username = ?, role = ?, no_hp = ?
       WHERE id = ?`,
      [
        String(nama).trim(),
        String(username).trim(),
        role,
        no_hp ? String(no_hp).trim() : null,
        id,
      ]
    );

    return res.json({
      success: true,
      message: 'Data pengguna berhasil diperbarui.',
      data: {
        id: Number(id),
        nama: String(nama).trim(),
        username: String(username).trim(),
        role,
        no_hp: no_hp ? String(no_hp).trim() : null,
      },
    });
  } catch (error) {
    console.error('Update user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui data pengguna.',
    });
  }
};


// PATCH /api/users/:id/password
// Admin mengubah password pengguna

exports.updatePassword = async (req, res) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user.role === 'admin';
    const isPemilik = Number(id) === Number(req.user.id);

    if (!isAdmin && !isPemilik) {
      return res.status(403).json({
        success: false,
        message: 'Kamu tidak memiliki izin mengubah password pengguna ini.',
      });
    }

    const [users] = await db.execute(
      'SELECT id, password FROM users WHERE id = ? LIMIT 1',
      [id]
    );

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan.',
      });
    }

    let passwordBaru;

    if (isAdmin && !isPemilik) {
      // Admin dapat mereset password pengguna lain.
      passwordBaru = req.body.password || req.body.password_baru;
    } else {
      // Pemilik akun wajib memasukkan password lama.
      const { password_lama, password_baru } = req.body;

      if (!password_lama || !password_baru) {
        return res.status(400).json({
          success: false,
          message: 'Password lama dan password baru wajib diisi.',
        });
      }

      const cocok = await bcrypt.compare(
        password_lama,
        users[0].password
      );

      if (!cocok) {
        return res.status(400).json({
          success: false,
          message: 'Password lama yang kamu masukkan salah.',
        });
      }

      passwordBaru = password_baru;
    }

    if (
     typeof passwordBaru !== 'string' ||
        passwordBaru.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: 'Password baru minimal 8 karakter.',
      });
    }

    const passwordHash = await bcrypt.hash(passwordBaru, 10);

    await db.execute(
      'UPDATE users SET password = ? WHERE id = ?',
      [passwordHash, id]
    );

    return res.json({
      success: true,
      message: 'Password berhasil diperbarui.',
    });
  } catch (error) {
    console.error('Update password error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengubah password pengguna.',
    });
  }
};


// DELETE /api/users/:id
// Admin menghapus pengguna
exports.deleteUser = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { id } = req.params;

    if (Number(id) === Number(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'Admin tidak dapat menghapus akun yang sedang digunakan.',
      });
    }

    await connection.beginTransaction();

    const [users] = await connection.execute(
      'SELECT id FROM users WHERE id = ? FOR UPDATE',
      [id]
    );

    if (!users.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan.',
      });
    }

    // Pertahankan riwayat booking dan audit log.
    const [booking] = await connection.execute(
      'SELECT id FROM booking WHERE user_id = ? LIMIT 1',
      [id]
    );

    const [audit] = await connection.execute(
      'SELECT id FROM audit_log WHERE user_id = ? LIMIT 1',
      [id]
    );

    if (booking.length || audit.length) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message: 'Pengguna memiliki riwayat booking atau aktivitas. Data tidak dapat dihapus agar riwayat tetap aman.',
      });
    }

    await connection.execute(
      'DELETE FROM users WHERE id = ?',
      [id]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Pengguna berhasil dihapus.',
    });
  } catch (error) {
    await connection.rollback();

    console.error('Delete user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus pengguna.',
    });
  } finally {
    connection.release();
  }
};

// GET /api/users/penyewa
// Daftar penyewa untuk kebutuhan booking petugas
exports.getDaftarPenyewa = async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT id, nama, username, no_hp
       FROM users
       WHERE role = 'penyewa'
       ORDER BY nama ASC`
    );

    return res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error('getDaftarPenyewa:', error);

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar penyewa.',
    });
  }
};