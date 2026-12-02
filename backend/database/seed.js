
require('dotenv').config();

const bcrypt = require('bcryptjs');
const db = require('../config/database');

async function seed() {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    console.log('Memulai pengisian data dummy...');

    // 1. DATA USER DUMMY
    const users = [
      {
        nama: 'Keyza Vexia',
        username: 'keyza1',
        password: 'Penyewa123!',
        role: 'penyewa',
        no_hp: '081234567801',
      },
      {
        nama: 'Aluna Faradiva',
        username: 'aluna2',
        password: 'Penyewa123!',
        role: 'penyewa',
        no_hp: '081234567802',
      },
      {
        nama: 'Citra Lestari',
        username: 'petugas1',
        password: 'Petugas123!',
        role: 'petugas',
        no_hp: '081234567803',
      },
      {
        nama: 'Unzila',
        username: 'admin',
        password: 'Admin123!',
        role: 'admin',
        no_hp: '081234567804',
      },
    ];

    for (const user of users) {
      const hash = await bcrypt.hash(user.password, 10);

      // Cari akun berdasarkan nama dan role
      const [[existingUser]] = await connection.query(
        `SELECT id FROM users
         WHERE nama = ? AND role = ?
         LIMIT 1`,
        [user.nama, user.role]
      );

      if (existingUser) {
        // Jika ditemukan, perbarui akun tersebut
        await connection.query(
          `UPDATE users
           SET username = ?, password = ?, no_hp = ?
           WHERE id = ?`,
          [
            user.username,
            hash,
            user.no_hp,
            existingUser.id,
          ]
        );
      } else {
        // Jika belum ditemukan, buat akun baru
        await connection.query(
          `INSERT INTO users
           (nama, username, password, role, no_hp)
           VALUES (?, ?, ?, ?, ?)`,
          [
            user.nama,
            user.username,
            hash,
            user.role,
            user.no_hp,
          ]
        );
      }
    }

    console.log('4 akun user berhasil diproses.');

    // 2. JENIS LAPANGAN
    const jenisLapangan = [
      'Sepak Bola',
      'Mini Soccer',
      'Futsal',
      'Voli',
      'Tennis',
      'Padel',
      'Badminton',
    ];

    for (const nama of jenisLapangan) {
      await connection.query(
        `INSERT INTO jenis_lapangan (nama)
         VALUES (?)
         ON DUPLICATE KEY UPDATE nama = VALUES(nama)`,
        [nama]
      );
    }

    console.log('7 jenis lapangan berhasil diproses.');

    // 3. DATA LAPANGAN
    const dataLapangan = [
      {
        nama: 'Futsal Indoor A',
        jenis: 'Futsal',
        gambar: 'uploads/lapangan/futsal-indoor-a.jpg',
        jam_buka: '08:00:00',
        jam_tutup: '22:00:00',
        jam_mulai_lampu: '17:00:00',
      },
      {
        nama: 'Badminton Court 1',
        jenis: 'Badminton',
        gambar: 'uploads/lapangan/badminton-court-1.jpg',
        jam_buka: '08:00:00',
        jam_tutup: '22:00:00',
        jam_mulai_lampu: '17:00:00',
      },
      {
        nama: 'Mini Soccer A',
        jenis: 'Mini Soccer',
        gambar: 'uploads/lapangan/mini-soccer-a.jpg',
        jam_buka: '08:00:00',
        jam_tutup: '22:00:00',
        jam_mulai_lampu: '17:00:00',
      },
    ];

    for (const item of dataLapangan) {
      const [[jenis]] = await connection.query(
        'SELECT id FROM jenis_lapangan WHERE nama = ?',
        [item.jenis]
      );

      if (!jenis) {
        throw new Error(`Jenis lapangan ${item.jenis} tidak ditemukan.`);
      }

      const [[lapangan]] = await connection.query(
        'SELECT id FROM lapangan WHERE nama = ?',
        [item.nama]
      );

      if (lapangan) {
        await connection.query(
          `UPDATE lapangan
           SET jenis_id = ?, gambar = ?, jam_buka = ?,
               jam_tutup = ?, jam_mulai_lampu = ?, status = 'aktif'
           WHERE id = ?`,
          [
            jenis.id,
            item.gambar,
            item.jam_buka,
            item.jam_tutup,
            item.jam_mulai_lampu,
            lapangan.id,
          ]
        );
      } else {
        await connection.query(
          `INSERT INTO lapangan
           (nama, jenis_id, gambar, jam_buka, jam_tutup,
            jam_mulai_lampu, status)
           VALUES (?, ?, ?, ?, ?, ?, 'aktif')`,
          [
            item.nama,
            jenis.id,
            item.gambar,
            item.jam_buka,
            item.jam_tutup,
            item.jam_mulai_lampu,
          ]
        );
      }
    }

    console.log('3 lapangan berhasil diproses.');

    // 4. DATA TARIF
    const [lapanganList] = await connection.query(
      `SELECT id, nama FROM lapangan
       WHERE nama IN (?, ?, ?)`,
      [
        'Futsal Indoor A',
        'Badminton Court 1',
        'Mini Soccer A',
      ]
    );

    const tarifDasar = [
      {
        tipe_hari: 'weekday',
        pakai_lampu: 0,
        harga: {
          'Futsal Indoor A': 80000,
          'Badminton Court 1': 30000,
          'Mini Soccer A': 150000,
        },
      },
      {
        tipe_hari: 'weekday',
        pakai_lampu: 1,
        harga: {
          'Futsal Indoor A': 100000,
          'Badminton Court 1': 40000,
          'Mini Soccer A': 200000,
        },
      },
      {
        tipe_hari: 'weekend',
        pakai_lampu: 0,
        harga: {
          'Futsal Indoor A': 100000,
          'Badminton Court 1': 40000,
          'Mini Soccer A': 200000,
        },
      },
      {
        tipe_hari: 'weekend',
        pakai_lampu: 1,
        harga: {
          'Futsal Indoor A': 120000,
          'Badminton Court 1': 50000,
          'Mini Soccer A': 250000,
        },
      },
    ];

    for (const lapangan of lapanganList) {
      for (const tarif of tarifDasar) {
        await connection.query(
          `INSERT INTO tarif
           (lapangan_id, tipe_hari, pakai_lampu, harga_per_jam)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
           harga_per_jam = VALUES(harga_per_jam)`,
          [
            lapangan.id,
            tarif.tipe_hari,
            tarif.pakai_lampu,
            tarif.harga[lapangan.nama],
          ]
        );
      }
    }

    console.log('12 tarif berhasil diproses.');

    await connection.commit();

    console.log('\n================================');
    console.log('SEED LAPANGANKU BERHASIL!');
    console.log('================================');
    console.log('4 akun user');
    console.log('7 jenis lapangan');
    console.log('3 lapangan');
    console.log('12 tarif');
    console.log('================================');

  } catch (error) {
    await connection.rollback();
    console.error('Seed gagal:', error);
    process.exitCode = 1;

  } finally {
    connection.release();
    await db.end();
  }
}

seed();
