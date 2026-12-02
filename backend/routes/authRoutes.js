
const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');

// Register penyewa
router.post('/register', authController.register);

// Login semua role
router.post('/login', authController.login);

// Informasi pengguna yang sedang login
router.get('/me', verifyToken, authController.me);

module.exports = router;
