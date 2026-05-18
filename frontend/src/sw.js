/* Service Worker for QueueLess Push Notifications */

const manifest = self.__WB_MANIFEST;

self.addEventListener('push', function (event) {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_e) {
    payload = { title: 'QueueLess', body: event.data?.text() };
  }

  const title = payload.title || 'QueueLess';
  const options = Object.assign({
    body: payload.body || '',
    data: payload.data || {},
    icon: '/favicon.ico',
    badge: '/favicon.ico',
  }, payload.options || {});

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const url = event.notification?.data?.url || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (const client of clientList) {
        if (client.url === url && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
