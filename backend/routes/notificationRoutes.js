const express = require('express');
const router = express.Router();
const { getVapidPublicKey, subscribe } = require('../controllers/notificationController');

router.get('/vapidPublicKey', getVapidPublicKey);
router.post('/subscribe', subscribe);

module.exports = router;
