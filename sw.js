const CACHE_NAME = 'cpd-plc-app-v4';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(
        keyList.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  // មិន Cache រាល់ការផ្ញើឬទាញទិន្នន័យពី Google Apps Script
  if (event.request.method !== 'GET' || url.includes('script.google.com')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && url.startsWith(self.location.origin)) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});

// ទទួល Push Notification ពី Server (ដូច Telegram/Chat ទោះមិនបើក App)
self.addEventListener('push', (event) => {
  let data = { title: 'ជូនដំណឹងថ្មី CPD', body: 'មានសារជូនដំណឹងថ្មីនៅក្នុងប្រព័ន្ធ' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'ជូនដំណឹងថ្មី CPD', {
      body: data.body || '',
      icon: 'https://lh3.googleusercontent.com/d/11vpWk73Z-wSeRR88ySEKnYtLyBVzOosK',
      badge: 'https://lh3.googleusercontent.com/d/11vpWk73Z-wSeRR88ySEKnYtLyBVzOosK',
      vibrate: [200, 100, 200],
      data: { url: './index.html' }
    })
  );
});

// ពេលចុចលើសារជូនដំណឹង នឹងបើក App ភ្លាម
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('./index.html');
    })
  );
});
