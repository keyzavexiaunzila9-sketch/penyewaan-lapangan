
const express = require('express');
const router = express.Router();

const jenisLapanganController = require('../controllers/jenisLapanganController');
const {
  verifyToken,
  checkRole,
} = require('../middleware/authMiddleware');

// Semua endpoint wajib login
router.use(verifyToken);

// Semua role boleh melihat jenis lapangan
router.get(
  '/',
  checkRole('penyewa', 'petugas', 'admin'),
  jenisLapanganController.getJenisLapangan
);

router.get(
  '/:id',
  checkRole('penyewa', 'petugas', 'admin'),
  jenisLapanganController.getJenisLapanganById
);

// Pengelolaan jenis lapangan hanya untuk Admin
router.post(
  '/',
  checkRole('admin'),
  jenisLapanganController.createJenisLapangan
);

router.put(
  '/:id',
  checkRole('admin'),
  jenisLapanganController.updateJenisLapangan
);

router.delete(
  '/:id',
  checkRole('admin'),
  jenisLapanganController.deleteJenisLapangan
);

module.exports = router;
