// ===================================
// Firebase Messaging Service Worker
// Chat Easy - صنع بـ ❤️ بواسطة Miron Amgad
// ===================================

// استيراد Firebase SDK
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

// تهيئة Firebase
firebase.initializeApp({
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef"
});

// الحصول على instance من Messaging
const messaging = firebase.messaging();

// معالجة الإشعارات في الخلفية
messaging.onBackgroundMessage(function(payload) {
    console.log('📩 Received background message:', payload);
    
    // تخصيص الإشعار
    const notificationTitle = payload.notification.title || 'Chat Easy';
    const notificationOptions = {
        body: payload.notification.body || 'لديك رسالة جديدة',
        icon: '/logo.png',
        badge: '/badge.png',
        tag: 'chat-notification',
        renotify: true,
        data: payload.data
    };
    
    // عرض الإشعار
    return self.registration.showNotification(notificationTitle, notificationOptions);
});

// معالجة النقر على الإشعار
self.addEventListener('notificationclick', function(event) {
    event.notification.close();
    
    // التوجيه للصفحة المناسبة
    const chatId = event.notification.data?.chatId;
    
    if (chatId) {
        event.waitUntil(
            clients.matchAll({ type: 'window', includeUncontrolled: true })
                .then(function(clientList) {
                    // إذا كانت هناك نافذة مفتوحة، قم بالتوجيه إليها
                    for (const client of clientList) {
                        if (client.url.includes('chat.html') && 'focus' in client) {
                            client.focus();
                            return;
                        }
                    }
                    // فتح نافذة جديدة
                    if (clients.openWindow) {
                        return clients.openWindow('chat.html');
                    }
                })
        );
    }
});

console.log('✅ Service Worker تم تحميله بنجاح');
