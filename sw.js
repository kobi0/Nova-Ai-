
const CACHE_NAME = 'nova-v1.1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  'https://cdn.tailwindcss.com',
  'https://js.stripe.com/v3/'
];

// Install Event: Cache core assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// Activate Event: Cleanup old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(name => name !== CACHE_NAME).map(name => caches.delete(name))
      );
    })
  );
});

// Fetch Event: Offline Support
self.addEventListener('fetch', event => {
  // Only cache GET requests
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request).catch(() => {
        // If both fail, and it's a page navigation, return the cached index
        if (event.request.mode === 'navigate') {
          return caches.match('/index.html');
        }
      });
    })
  );
});

// Notification Events
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'show-notification') {
    const { title, options } = event.data.payload;
    self.registration.showNotification(title, options);
  }
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const reminderId = event.notification.data?.reminderId;
  const isPrivate = event.notification.data?.isPrivate;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      if (clientList.length > 0) {
        const client = clientList.find(c => c.focused) || clientList[0];
        if (isPrivate && reminderId) {
          client.postMessage({ type: 'view-private-reminder', reminderId });
        }
        return client.focus();
      } else {
        return clients.openWindow('/');
      }
    })
  );
});
