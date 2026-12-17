/* Firebase Cloud Messaging service worker for lyceum-roadmap GitHub Pages app. */
importScripts('https://www.gstatic.com/firebasejs/11.6.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.6.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyBOxJDLOz0pg_Ks0rpW_ELu-_D8HF95LVo",
  authDomain: "lyceum-roadmap.firebaseapp.com",
  projectId: "lyceum-roadmap",
  storageBucket: "lyceum-roadmap.firebasestorage.app",
  messagingSenderId: "1072302752375",
  appId: "1:1072302752375:web:a3e234f6c29c85ca93bc72"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const title = data.title || 'Оновлення дорожньої карти';
  const options = {
    body: data.body || 'На сайті Наукового ліцею з’явилася нова інформація.',
    icon: 'https://lyceum.ztu.edu.ua/wp-content/uploads/2024/10/resize-image-online.com_1729787755_cropped-cropped-i01-_g5iu4sm7.png',
    badge: 'https://lyceum.ztu.edu.ua/wp-content/uploads/2024/10/resize-image-online.com_1729787755_cropped-cropped-i01-_g5iu4sm7.png',
    data: { url: data.url || './' }
  };
  return self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification.data && event.notification.data.url
    ? event.notification.data.url
    : './';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
    for (const client of clientList) {
      if ('focus' in client) {
        client.navigate(target);
        return client.focus();
      }
    }
    return clients.openWindow(target);
  }));
});
