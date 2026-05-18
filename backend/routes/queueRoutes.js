const express = require('express');
const router = express.Router();
const {
  joinQueue,
  getQueueStatus,
  getClinicTokens,
  callToken,
  removeToken,
  getQueueHistory,
  resetQueue,
} = require('../controllers/queueController');
const { protect } = require('../middleware/authMiddleware');

// Public routes (patient-facing)
router.post('/join', joinQueue);
router.get('/status/:tokenId', getQueueStatus);

// Protected routes (admin dashboard)
router.get('/tokens/:clinicId', protect, getClinicTokens);
router.put('/call/:tokenId', protect, callToken);
router.delete('/:tokenId', protect, removeToken);
router.get('/history/:clinicId', protect, getQueueHistory);
router.delete('/reset/:clinicId', protect, resetQueue);

module.exports = router;
