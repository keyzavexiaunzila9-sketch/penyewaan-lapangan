const express = require('express');
const router = express.Router();

const auditLogController = require('../controllers/auditLogController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

// Audit log hanya dapat diakses admin
router.use(verifyToken, checkRole('admin'));

// Menampilkan daftar aktivitas
router.get('/', auditLogController.getAuditLog);

// Melihat detail aktivitas
router.get('/:id', auditLogController.getAuditLogById);

module.exports = router;