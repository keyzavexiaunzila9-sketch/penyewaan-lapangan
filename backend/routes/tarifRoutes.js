const express = require('express');
const router = express.Router();

const tarifController = require('../controllers/tarifController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

// Melihat seluruh tarif
router.get(
  '/',
  verifyToken,
  checkRole('penyewa', 'petugas', 'admin'),
  tarifController.getTarif
);

// Melihat detail tarif
router.get(
  '/:id',
  verifyToken,
  checkRole('penyewa', 'petugas', 'admin'),
  tarifController.getTarifById
);

// Menambahkan tarif
router.post(
  '/',
  verifyToken,
  checkRole('admin'),
  tarifController.createTarif
);

// Mengedit tarif
router.put(
  '/:id',
  verifyToken,
  checkRole('admin'),
  tarifController.updateTarif
);

// Menghapus tarif
router.delete(
  '/:id',
  verifyToken,
  checkRole('admin'),
  tarifController.deleteTarif
);

module.exports = router;