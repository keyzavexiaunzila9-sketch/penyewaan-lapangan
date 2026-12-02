
const express = require('express');
const router = express.Router();

const laporanController = require('../controllers/laporanController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

// Seluruh laporan hanya dapat diakses Admin
router.use(verifyToken, checkRole('admin'));

// Ringkasan statistik Dashboard Admin
router.get(
  '/dashboard',
  laporanController.getDashboard
);

// Melihat rekap pendapatan
router.get(
  '/pendapatan',
  laporanController.getPendapatan
);

// Ekspor laporan ke Excel
router.get(
  '/pendapatan/export',
  laporanController.exportPendapatan
);

// Ekspor laporan ke PDF
router.get(
  '/pendapatan/export/pdf',
  laporanController.exportPendapatanPDF
);

module.exports = router;
