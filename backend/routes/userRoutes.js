
const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

router.use(verifyToken);

// Petugas: mengambil daftar penyewa untuk membuat booking
router.get(
  '/penyewa',
  checkRole('petugas'),
  userController.getDaftarPenyewa
);

// Khusus admin: pengelolaan user
router.get('/', checkRole('admin'), userController.getUsers);
router.get('/:id', checkRole('admin'), userController.getUserById);
router.post('/', checkRole('admin'), userController.createUser);
router.delete('/:id', checkRole('admin'), userController.deleteUser);

// Profil dan password akun sendiri
router.put('/:id', userController.updateUser);
router.patch('/:id/password', userController.updatePassword);

module.exports = router;
