
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

// REGISTER PENYEWA
exports.register = async (req, res) => {
  try {
    const { nama, username, password, no_hp } = req.body;

    if (!nama || !username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nama, username, dan password wajib diisi.',
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal 8 karakter.',
      });
    }

    const [existingUsers] = await db.query(
      'SELECT id FROM users WHERE username = ?',
      [username.trim()]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Username sudah digunakan.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      `INSERT INTO users
       (nama, username, password, role, no_hp)
       VALUES (?, ?, ?, 'penyewa', ?)`,
      [
        nama.trim(),
        username.trim(),
        hashedPassword,
        no_hp ? no_hp.trim() : null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil. Silakan login.',
      data: {
        id: result.insertId,
        nama: nama.trim(),
        username: username.trim(),
        role: 'penyewa',
      },
    });
  } catch (error) {
    console.error('Register error:', error);

    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server.',
    });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username dan password wajib diisi.',
      });
    }

    const [users] = await db.query(
      `SELECT id, nama, username, password, role, no_hp
       FROM users
       WHERE username = ?
       LIMIT 1`,
      [username.trim()]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.',
      });
    }

    const user = users[0];

    const roleValid = ['penyewa', 'petugas', 'admin'];

        if (!roleValid.includes(user.role)) {
        return res.status(403).json({
            success: false,
            message: 'Role pengguna tidak valid.',
        });
    }

    const passwordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordValid) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.',
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '1d',
      }
    );

    // Catat aktivitas login ke audit_log
    await db.query(
      `INSERT INTO audit_log (user_id, aksi)
       VALUES (?, 'login')`,
      [user.id]
    );

    const userData = {
      id: user.id,
      nama: user.nama,
      username: user.username,
      role: user.role,
      no_hp: user.no_hp,
    };

    return res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      data: {
        token,
        user: userData,
      },
    });
  } catch (error) {
    console.error('Login error:', error);

    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server.',
    });
  }
};

// CEK USER YANG SEDANG LOGIN
exports.me = async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT id, nama, username, role, no_hp
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        user: users[0],
      },
    });
  } catch (error) {
    console.error('Me error:', error);

    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server.',
    });
  }
};
