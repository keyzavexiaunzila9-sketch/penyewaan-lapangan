
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const db = require('./config/database');

const authRoutes = require('./routes/authRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const path = require('path');
const lapanganRoutes = require('./routes/lapanganRoutes');
const jenisLapanganRoutes = require('./routes/jenisLapanganRoutes');
const tarifRoutes = require('./routes/tarifRoutes');
const userRoutes = require('./routes/userRoutes');
const laporanRoutes = require('./routes/laporanRoutes');
const auditLogRoutes = require('./routes/auditLogRoutes');


const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Route utama
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API LapanganKu berjalan.',
  });
});

// Cek koneksi database
app.get('/api/health/database', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT DATABASE() AS database_name'
    );

    res.json({
      success: true,
      message: 'Koneksi database berhasil.',
      database: rows[0].database_name,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Koneksi database gagal.',
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/booking', bookingRoutes);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/lapangan', lapanganRoutes);
app.use('/api/jenis-lapangan', jenisLapanganRoutes);
app.use('/api/tarif', tarifRoutes);
app.use('/api/users', userRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api/audit-log', auditLogRoutes);


// Route tidak ditemukan
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint tidak ditemukan.',
  });
});

const PORT = process.env.PORT || 3000;
async function startServer() {
  try {
    await db.query('SELECT 1');

    console.log('Koneksi database berhasil.');

    app.listen(PORT, () => {
      console.log(`Server berjalan di http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Gagal menghubungkan database:', error.message);
    process.exit(1);
  }
}

startServer();
