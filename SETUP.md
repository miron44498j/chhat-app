# Chat Easy - دليل الإعداد والنشر
## صنع بـ ❤️ بواسطة Miron Amgad

---

## المحتويات
1. [إنشاء مشروع Firebase](#1-إنشاء-مشروع-firebase)
2. [تفعيل Authentication](#2-تفعيل-authentication)
3. [تفعيل Firestore](#3-تفعيل-firestore)
4. [تفعيل Storage](#4-تفعيل-storage)
5. [تفعيل Cloud Messaging](#5-تفعيل-cloud-messaging)
6. [إعداد المشروع](#6-إعداد-المشروع)
7. [رفع المشروع على GitHub](#7-رفع-المشروع-على-github)
8. [تفعيل GitHub Pages](#8-تفعيل-github-pages)

---

## 1. إنشاء مشروع Firebase

### الخطوات:
1. اذهب إلى [Firebase Console](https://console.firebase.google.com/)
2. اضغط على "Add project" أو "إضافة مشروع"
3. أدخل اسم المشروع: `chat-easy`
4. فعّل Google Analytics (اختياري)
5. اضغط "Create project"

### الحصول على إعدادات Firebase:
1. اذهب إلى إعدادات المشروع (⚙️)
2. اختر "Project settings"
3. مرر للأسفل وحدد "Your apps"
4. اضغط على أيقونة الويب `</>`
5. سجّل التطبيق وأخذ الإعدادات

---

## 2. تفعيل Authentication

### الخطوات:
1. من القائمة الجانبية، اختر "Authentication"
2. اضغط "Get started"
3. في قسم "Sign-in method":
   - فعّل "Email/Password"
   - اضغط على "Email/Password" وأفعّل "Email link (passwordless sign-in)" إن أردت
4. اضغط "Save"

---

## 3. تفعيل Firestore

### الخطوات:
1. من القائمة الجانبية، اختر "Firestore Database"
2. اضغط "Create database"
3. اختر موقعك (أقرب مكان: `europe-west1` أو `us-central1`)
4. اختر "Start in test mode" (للاختبار)
5. اضغط "Create"

### قواعد الأمان (Security Rules):
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // قواعد المستخدمين
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // قواعد جهات الاتصال
    match /users/{userId}/contacts/{contactId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // قواعد المحادثات
    match /chats/{chatId} {
      allow read, write: if request.auth != null && 
        request.auth.uid in resource.data.participants;
    }
    
    // رسائل المحادثات
    match /chats/{chatId}/messages/{messageId} {
      allow read, write: if request.auth != null;
    }
    
    // قواعد الجروبات
    match /groups/{groupId} {
      allow read: if request.auth != null && 
        request.auth.uid in resource.data.members;
      allow write: if request.auth != null;
    }
  }
}
```

---

## 4. تفعيل Storage

### الخطوات:
1. من القائمة الجانبية، اختر "Storage"
2. اضغط "Get started"
3. اختر موقع التخزين (نفس موقع Firestore)
4. اختر "Start in test mode"
5. اضغط "Create"

### قواعد الأمان:
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

---

## 5. تفعيل Cloud Messaging

### الخطوات:
1. من القائمة الجانبية، اختر "Messaging"
2. اضغط "Get started"
3. سجّل التطبيق (إذا لم يكن مسجلاً)
4. الحصول على VAPID Key:
   - في صفحة Messaging، مرر للإعدادات
   - اضغط "Web configuration"
   - سجّل موقعك (Hosting URL)
   - احفظ الـ "VAPID key" المعروض

---

## 6. إعداد المشروع

### فتح ملف script.js وإضافة الإعدادات:

```javascript
// في ملف script.js ابحث عن هذا الجزء وعدله:

const firebaseConfig = {
    apiKey: "YOUR_API_KEY",           // من Firebase
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "123456789",    // من Firebase
    appId: "1:123456789:web:abcdef"   // من Firebase
};
```

### إضافة VAPID Key:
في ملف script.js، ابحث عن:
```javascript
const token = await messaging.getToken({
    vapidKey: 'YOUR_VAPID_KEY'  // أضف مفتاح VAPID هنا
});
```

---

## 7. رفع المشروع على GitHub

### إنشاء Repository:
1. اذهب إلى [GitHub](https://github.com/)
2. اضغط "+" ثم "New repository"
3. أدخل اسم: `chat-easy`
4. اجعله `Public`
5. اضغط "Create repository"

### رفع الملفات:

```bash
# 1. افتح Terminal في مجلد المشروع

# 2.初始化 Git
git init

# 3. إضافة الملفات
git add .

# 4. إنشاء commit
git commit -m "Initial commit - Chat Easy App"

# 5. إضافة remote
git remote add origin https://github.com/USERNAME/chat-easy.git

# 6. الرفع
git push -u origin master
```

أو استخدم GitHub Desktop أو VSCode Extension

---

## 8. تفعيل GitHub Pages

### الخطوات:
1. اذهب إلى Repository على GitHub
2. اضغط "Settings"
3. من القائمة الجانبية، اختر "Pages"
4. تحت "Source":
   - اختر "Deploy from a branch"
   - Branch: `master` (أو `main`)
   - Folder: `/ (root)`
5. اضغط "Save"
6. انتظر few minutes

### الحصول على الرابط:
- بعد التفعيل، سيظهر رابط مثل:
  `https://USERNAME.github.io/chat-easy/`

---

## استخدام التطبيق

### بعد النشر:
1. افتح الرابط
2. اضغط "ابدأ الآن"
3. أنشئ حساب جديد
4. أضف صورة البروفايل
5. ابدأ الدردشة!

### ميزات التطبيق:
✅ تسجيل الدخول / إنشاء حساب
✅ محادثات فردية
✅ جموعات
✅ إرسال صور وفيديو
✅ رسائل صوتية
✅ إشعارات فورية
✅ صور البروفايل
✅ حالة الاتصال (Online/Offline)
✅ تصميم Responsive

---

## حل المشاكل

### إذا لم تعمل الإشعارات:
1. تأكد من تفعيل HTTPS
2. تأكد من صحة VAPID Key
3. تأكد من تفعيل Cloud Messaging

### إذا لم تعمل المصادقة:
1. تأكد من تفعيل Email/Password في Firebase
2. تحقق من قواعد Firestore

### إذا لم ترفع الملفات:
1. تأكد من تفعيل Storage
2. تحقق من القواعد

---

## معلومات التواصل
- الصانع: Miron Amgad
- للتواصل: miron@example.com

---

**شكراً لاستخدام Chat Easy! ❤️**

