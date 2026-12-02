
const express = require('express');
const router = express.Router();

const bookingController = require('../controllers/bookingController');
const {
  verifyToken,
  checkRole,
} = require('../middleware/authMiddleware');

// Jadwal lapangan
router.get(
  '/jadwal',
  verifyToken,
  checkRole('penyewa', 'petugas'),
  bookingController.getJadwalLapangan
);

// Estimasi biaya
router.get(
  '/estimasi',
  verifyToken,
  checkRole('penyewa', 'petugas'),
  bookingController.getEstimasiBooking
);

// Daftar booking
router.get(
  '/',
  verifyToken,
  checkRole('penyewa', 'petugas'),
  bookingController.getBookings
);

// Membuat booking
router.post(
  '/',
  verifyToken,
  checkRole('penyewa', 'petugas'),
  bookingController.createBooking
);

// Membatalkan booking
router.patch(
  '/:id/batal',
  verifyToken,
  checkRole('penyewa', 'petugas'),
  bookingController.cancelBooking
);

// Konfirmasi pembayaran
router.patch(
  '/:id/konfirmasi',
  verifyToken,
  checkRole('petugas'),
  bookingController.confirmPayment
);

// Menyelesaikan booking
router.patch(
  '/:id/selesai',
  verifyToken,
  checkRole('petugas'),
  bookingController.completeBooking
);

// Detail booking
router.get(
  '/:id',
  verifyToken,
  checkRole('penyewa', 'petugas'),
  bookingController.getBookingById
);

module.exports = router;
