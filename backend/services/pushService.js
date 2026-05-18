const webpush = require('web-push');
const PushSubscription = require('../models/PushSubscription');

const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || '';

let webpushReady = false;
if (VAPID_PUBLIC && VAPID_PRIVATE) {
  try {
    webpush.setVapidDetails(
      'mailto:admin@queueless.local',
      VAPID_PUBLIC,
      VAPID_PRIVATE
    );
    webpushReady = true;
  } catch (err) {
    console.error('Failed to initialize web-push VAPID keys', err?.message || err);
  }
} else {
  console.warn('VAPID keys not configured. Web Push will be disabled.');
}

const sendPush = async (subscription, payload) => {
  if (!webpushReady) return Promise.resolve();
  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
  } catch (err) {
    // If invalid subscription, remove it
    if (err?.statusCode === 410 || err?.statusCode === 404) {
      try {
        await PushSubscription.deleteOne({ endpoint: subscription.endpoint });
      } catch (_e) {
        // ignore
      }
    } else {
      console.error('Web push send failed:', err?.statusCode || err?.message || err);
    }
  }
};

const saveSubscription = async (tokenId, subscription) => {
  if (!subscription || !subscription.endpoint) return null;
  const existing = await PushSubscription.findOne({ endpoint: subscription.endpoint });
  if (existing) return existing;
  const doc = await PushSubscription.create({
    token: tokenId,
    endpoint: subscription.endpoint,
    keys: subscription.keys || {},
  });
  return doc;
};

const getSubscriptionsForToken = async (tokenId) => {
  return PushSubscription.find({ token: tokenId });
};

module.exports = {
  sendPush,
  saveSubscription,
  getSubscriptionsForToken,
  VAPID_PUBLIC,
};
