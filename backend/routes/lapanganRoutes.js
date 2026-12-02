const express = require('express');
const router = express.Router();

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const lapanganController = require('../controllers/lapanganController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

// Membuat folder penyimpanan gambar jika belum tersedia
const folderUpload = path.join(
  __dirname,
  '..',
  'uploads',
  'lapangan'
);

if (!fs.existsSync(folderUpload)) {
  fs.mkdirSync(folderUpload, { recursive: true });
}

// Konfigurasi penyimpanan gambar
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, folderUpload);
  },

  filename: (req, file, cb) => {
    const ekstensi = path.extname(file.originalname).toLowerCase();
    const namaFile = `lapangan-${Date.now()}-${Math.round(Math.random() * 1e9)}${ekstensi}`;

    cb(null, namaFile);
  },
});

// Validasi gambar
const fileFilter = (req, file, cb) => {
  const tipeDiizinkan = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
  ];

  if (tipeDiizinkan.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format gambar harus JPG, JPEG, PNG, atau WEBP.'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

// Menampilkan semua lapangan
router.get(
  '/',
  verifyToken,
  checkRole('penyewa', 'petugas', 'admin'),
  lapanganController.getLapangan
);

// Menambahkan lapangan
router.post(
  '/',
  verifyToken,
  checkRole('admin'),
  upload.single('gambar'),
  lapanganController.createLapangan
);

// Melihat detail lapangan
router.get(
  '/:id',
  verifyToken,
  checkRole('penyewa', 'petugas', 'admin'),
  lapanganController.getLapanganById
);

// Mengedit lapangan
router.put(
  '/:id',
  verifyToken,
  checkRole('admin'),
  upload.single('gambar'),
  lapanganController.updateLapangan
);

// Menghapus lapangan
router.delete(
  '/:id',
  verifyToken,
  checkRole('admin'),
  lapanganController.deleteLapangan
);

module.exports = router;