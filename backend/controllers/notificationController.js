const pushService = require('../services/pushService');

// GET /api/notifications/vapidPublicKey
const getVapidPublicKey = (req, res) => {
  if (!pushService.VAPID_PUBLIC) return res.status(204).send();
  res.json({ success: true, data: { publicKey: pushService.VAPID_PUBLIC } });
};

// POST /api/notifications/subscribe
// body: { tokenId, subscription }
const subscribe = async (req, res, next) => {
  try {
    const { tokenId, subscription } = req.body;
    if (!tokenId || !subscription) {
      return res.status(400).json({ success: false, message: 'tokenId and subscription are required' });
    }
    await pushService.saveSubscription(tokenId, subscription);
    res.status(201).json({ success: true, message: 'Subscribed' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getVapidPublicKey, subscribe };
