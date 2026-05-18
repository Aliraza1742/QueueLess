const express = require('express');
const router = express.Router();
const { getClinics, getClinicById, updateClinic } = require('../controllers/clinicController');
const { protect } = require('../middleware/authMiddleware');

// Public routes (patient-facing)
router.get('/', getClinics);
router.get('/:id', getClinicById);

// Protected routes (admin only)
router.put('/:id', protect, updateClinic);

module.exports = router;
