/* ===================================
   Chat Easy - ملف JavaScript الرئيسي
   صنع بـ ❤️ بواسطة Miron Amgad
   
   يحتوي على:
   - Firebase Authentication
   - Firestore Database
   - Firebase Storage
   - Cloud Messaging
   =================================== */

// متغيرات عامة
let currentUser = null;
let currentChat = null;
let messagesUnsubscribe = null;
let usersUnsubscribe = null;
let groupsUnsubscribe = null;
let contactsUnsubscribe = null;

// تهيئة Firebase
// يجب استبدال القيم التالية بإعدادات مشروعك من Firebase Console

// ==========================================
// 🔴非常重要 - ضع إعدادات Firebase هنا
// ==========================================
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef"
};

// متغيرات Firebase
let auth, db, storage, messaging;

// تهيئة التطبيق
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 جاري تهيئة Chat Easy...');
    
    // التحقق من الصفحة الحالية
    const currentPage = window.location.pathname;
    
    try {
        // استيراد Firebase
        await loadFirebaseSDK();
        
        // تهيئة Firebase
        if (firebaseConfig.apiKey !== "YOUR_API_KEY") {
            initializeFirebase();
        } else {
            console.warn('⚠️ يرجى إضافة إعدادات Firebase في ملف script.js');
            showNotification('يرجى إعداد Firebase', 'تحقق من ملف script.js');
        }
        
        // التحقق من حالة المستخدم
        checkAuthState();
        
    } catch (error) {
        console.error('خطأ في التهيئة:', error);
    }
});

// تحميل Firebase SDK
async function loadFirebaseSDK() {
    // تحميل Firebase App
    const appScript = document.createElement('script');
    appScript.src = 'https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js';
    document.head.appendChild(appScript);
    
    await new Promise(resolve => appScript.onload = resolve);
    
    // تحميل Firebase Auth
    const authScript = document.createElement('script');
    authScript.src = 'https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js';
    document.head.appendChild(authScript);
    
    await new Promise(resolve => authScript.onload = resolve);
    
    // تحميل Firebase Firestore
    const firestoreScript = document.createElement('script');
    firestoreScript.src = 'https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js';
    document.head.appendChild(firestoreScript);
    
    await new Promise(resolve => firestoreScript.onload = resolve);
    
    // تحميل Firebase Storage
    const storageScript = document.createElement('script');
    storageScript.src = 'https://www.gstatic.com/firebasejs/9.22.0/firebase-storage.js';
    document.head.appendChild(storageScript);
    
    await new Promise(resolve => storageScript.onload = resolve);
    
    // تحميل Firebase Messaging
    const messagingScript = document.createElement('script');
    messagingScript.src = 'https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging.js';
    document.head.appendChild(messagingScript);
    
    await new Promise(resolve => messagingScript.onload = resolve);
    
    console.log('✅ تم تحميل Firebase SDK');
}

// تهيئة Firebase
function initializeFirebase() {
    try {
        // تهيئة التطبيق
        const app = firebase.initializeApp(firebaseConfig);
        
        // تهيئة الخدمات
        auth = firebase.auth();
        db = firebase.firestore();
        storage = firebase.storage();
        
        // تفعيلPersistence
        db.enablePersistence({ synchronizeTabs: true })
            .catch((err) => {
                if (err.code == 'failed-precondition') {
                    console.warn('فشل في تفعيل Persistence - مفتاح متعدد');
                } else if (err.code == 'unimplemented') {
                    console.warn('Persistence غير مدعوم في هذا المتصفح');
                }
            });
        
        console.log('✅ تم تهيئة Firebase بنجاح');
        
    } catch (error) {
        console.error('خطأ في تهيئة Firebase:', error);
    }
}

// ==========================================
// 🔐 نظام المصادقة (Authentication)
// ==========================================

// التحقق من حالة تسجيل الدخول
function checkAuthState() {
    if (!auth) return;
    
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            console.log('✅ المستخدم مسجل الدخول:', user.email);
            currentUser = user;
            
            // تحديث بيانات المستخدم
            await updateUserData(user);
            
            // التوجيه للصفحة الرئيسية
            if (window.location.pathname.includes('login.html') || 
                window.location.pathname.includes('register.html') ||
                window.location.pathname.includes('index.html')) {
                window.location.href = 'chat.html';
            }
            
            // تحميل البيانات
            if (window.location.pathname.includes('chat.html')) {
                loadUserProfile();
                loadChats();
                loadContacts();
                loadGroups();
                loadAllUsers();
                setupNotifications();
            }
            
        } else {
            console.log('❌ لا يوجد مستخدم مسجل');
            currentUser = null;
            
            // التوجيه لصفحة تسجيل الدخول
            if (window.location.pathname.includes('chat.html')) {
                window.location.href = 'index.html';
            }
        }
    });
}

// تحديث بيانات المستخدم
async function updateUserData(user) {
    if (!db) return;
    
    try {
        const userRef = db.collection('users').doc(user.uid);
        const userDoc = await userRef.get();
        
        if (!userDoc.exists) {
            // إنشاء مستند المستخدم
            await userRef.set({
                uid: user.uid,
                email: user.email,
                displayName: user.displayName || user.email.split('@')[0],
                photoURL: user.photoURL || null,
                status: 'online',
                lastSeen: firebase.firestore.FieldValue.serverTimestamp(),
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        } else {
            // تحديث حالة الاتصال
            await userRef.update({
                status: 'online',
                lastSeen: firebase.firestore.FieldValue.serverTimestamp()
            });
        }
        
    } catch (error) {
        console.error('خطأ في تحديث بيانات المستخدم:', error);
    }
}

// تسجيل الدخول
async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorDiv = document.getElementById('loginError');
    
    if (!email || !password) {
        showError('loginError', 'يرجى إدخال البريد الإلكتروني وكلمة المرور');
        return;
    }
    
    try {
        showLoading('loginError', 'جاري تسجيل الدخول...');
        
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        console.log('✅ تم تسجيل الدخول:', userCredential.user.email);
        
        // مسح الحقول
        document.getElementById('loginForm').reset();
        
    } catch (error) {
        let errorMessage = getAuthErrorMessage(error.code);
        showError('loginError', errorMessage);
    }
}

// إنشاء حساب جديد
async function handleRegister(event) {
    event.preventDefault();
    
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    const profileImage = document.getElementById('profileImageInput').files[0];
    const errorDiv = document.getElementById('registerError');
    
    // التحقق من البيانات
    if (!name || !email || !password) {
        showError('registerError', 'يرجى ملء جميع الحقول المطلوبة');
        return;
    }
    
    if (password.length < 6) {
        showError('registerError', 'كلمة المرور يجب أن تكون 6 أحرف على الأقل');
        return;
    }
    
    if (password !== confirmPassword) {
        showError('registerError', 'كلمات المرور غير متطابقة');
        return;
    }
    
    try {
        showLoading('registerError', 'جاري إنشاء الحساب...');
        
        // إنشاء المستخدم
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        // تحديث الاسم
        await user.updateProfile({
            displayName: name
        });
        
        // رفع صورة البروفايل إن وُجدت
        let photoURL = null;
        if (profileImage) {
            photoURL = await uploadProfileImage(profileImage, user.uid);
        }
        
        if (photoURL) {
            await user.updateProfile({ photoURL });
        }
        
        // حفظ بيانات المستخدم في Firestore
        await saveUserToFirestore(user, name, photoURL);
        
        console.log('✅ تم إنشاء الحساب بنجاح');
        showNotification('تم إنشاء حسابك بنجاح!', 'مرحباً بك في Chat Easy');
        
        // التوجيه للصفحة الرئيسية
        window.location.href = 'chat.html';
        
    } catch (error) {
        let errorMessage = getAuthErrorMessage(error.code);
        showError('registerError', errorMessage);
    }
}

// حفظ المستخدم في Firestore
async function saveUserToFirestore(user, name, photoURL) {
    if (!db) return;
    
    try {
        await db.collection('users').doc(user.uid).set({
            uid: user.uid,
            email: user.email,
            displayName: name,
            photoURL: photoURL || null,
            status: 'online',
            lastSeen: firebase.firestore.FieldValue.serverTimestamp(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log('✅ تم حفظ بيانات المستخدم في Firestore');
        
    } catch (error) {
        console.error('خطأ في حفظ بيانات المستخدم:', error);
    }
}

// رفع صورة البروفايل
async function uploadProfileImage(file, uid) {
    if (!storage) return null;
    
    try {
        const storageRef = storage.ref(`profile_images/${uid}`);
        await storageRef.put(file);
        const downloadURL = await storageRef.getDownloadURL();
        return downloadURL;
        
    } catch (error) {
        console.error('خطأ في رفع صورة البروفايل:', error);
        return null;
    }
}

// تسجيل الخروج
async function logout() {
    if (!auth || !currentUser) return;
    
    try {
        // تحديث حالة المستخدم
        await db.collection('users').doc(currentUser.uid).update({
            status: 'offline',
            lastSeen: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        // تسجيل الخروج
        await auth.signOut();
        
        console.log('✅ تم تسجيل الخروج');
        window.location.href = 'index.html';
        
    } catch (error) {
        console.error('خطأ في تسجيل الخروج:', error);
    }
}

// استعادة كلمة المرور
async function sendPasswordReset() {
    const email = document.getElementById('resetEmail').value.trim();
    
    if (!email) {
        showNotification('يرجى إدخال البريد الإلكتروني', 'خطأ');
        return;
    }
    
    try {
        await auth.sendPasswordResetEmail(email);
        showNotification('تم إرسال رابط استعادة كلمة المرور', 'نجاح');
        closeModal('forgotPasswordModal');
        
    } catch (error) {
        let errorMessage = getAuthErrorMessage(error.code);
        showNotification(errorMessage, 'خطأ');
    }
}

// ==========================================
// 👤 الملف الشخصي
// ==========================================

// تحميل بيانات المستخدم
async function loadUserProfile() {
    if (!db || !currentUser) return;
    
    try {
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        
        if (userDoc.exists) {
            const userData = userDoc.data();
            
            // تحديث الهيدر
            document.getElementById('currentUserName').textContent = userData.displayName || 'مستخدم';
            
            // تحديث صورة البروفايل
            const avatar = document.getElementById('currentUserAvatar');
            if (userData.photoURL) {
                avatar.innerHTML = `<img src="${userData.photoURL}" alt="صورة">`;
            } else {
                avatar.innerHTML = `<i class="fas fa-user"></i>`;
            }
            
            // تحديث نافذة الملف الشخصي
            document.getElementById('editProfileName').value = userData.displayName || '';
            
            const profilePreview = document.getElementById('profileImageLarge');
            if (userData.photoURL) {
                profilePreview.innerHTML = `<img src="${userData.photoURL}" alt="صورة">`;
                profilePreview.classList.add('has-image');
            }
        }
        
    } catch (error) {
        console.error('خطأ في تحميل بيانات المستخدم:', error);
    }
}

// تحديث الملف الشخصي
async function updateProfile() {
    if (!db || !currentUser) return;
    
    const newName = document.getElementById('editProfileName').value.trim();
    const profileImage = document.getElementById('editProfileImageInput').files[0];
    
    try {
        // تحديث الاسم في Authentication
        await currentUser.updateProfile({
            displayName: newName
        });
        
        // تحديث الصورة إن وُجدت
        let photoURL = null;
        if (profileImage) {
            photoURL = await uploadProfileImage(profileImage, currentUser.uid);
            if (photoURL) {
                await currentUser.updateProfile({ photoURL });
            }
        }
        
        // تحديث في Firestore
        const updateData = {
            displayName: newName,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        if (photoURL) {
            updateData.photoURL = photoURL;
        }
        
        await db.collection('users').doc(currentUser.uid).update(updateData);
        
        showNotification('تم تحديث الملف الشخصي', 'نجاح');
        closeModal('profileModal');
        
        // إعادة تحميل الصفحة
        loadUserProfile();
        
    } catch (error) {
        console.error('خطأ في تحديث الملف الشخصي:', error);
        showNotification('خطأ في تحديث الملف الشخصي', 'خطأ');
    }
}

// ==========================================
// 💬 نظام المحادثات
// ==========================================

// تحميل المحادثات
async function loadChats() {
    if (!db || !currentUser) return;
    
    try {
        // الاستماع للمحادثات
        const chatsRef = db.collection('chats')
            .where('participants', 'array-contains', currentUser.uid)
            .orderBy('lastMessageTime', 'desc');
        
        chatsUnsubscribe = chatsRef.onSnapshot(async (snapshot) => {
            const chats = [];
            
            for (const doc of snapshot.docs) {
                const chatData = doc.data();
                
                // الحصول على معلومات الشريك
                const partnerId = chatData.participants.find(id => id !== currentUser.uid);
                const partnerDoc = await db.collection('users').doc(partnerId).get();
                const partnerData = partnerDoc.exists ? partnerDoc.data() : { displayName: 'مستخدم محذوف' };
                
                chats.push({
                    id: doc.id,
                    ...chatData,
                    partnerName: partnerData.displayName,
                    partnerPhoto: partnerData.photoURL,
                    partnerStatus: partnerData.status
                });
            }
            
            renderChats(chats);
        });
        
    } catch (error) {
        console.error('خطأ في تحميل المحادثات:', error);
    }
}

// عرض المحادثات
function renderChats(chats) {
    const container = document.getElementById('chatsList');
    const emptyState = document.getElementById('emptyChats');
    
    if (chats.length === 0) {
        container.innerHTML = '';
        container.appendChild(emptyState);
        emptyState.style.display = 'flex';
        return;
    }
    
    emptyState.style.display = 'none';
    
    container.innerHTML = chats.map(chat => {
        const lastMessageTime = chat.lastMessageTime ? 
            formatMessageTime(chat.lastMessageTime.toDate()) : '';
        
        return `
            <div class="chat-item" onclick="openChat('${chat.id}', 'individual')">
                <div class="chat-item-avatar">
                    ${chat.partnerPhoto ? 
                        `<img src="${chat.partnerPhoto}" alt="${chat.partnerName}">` :
                        chat.partnerName.charAt(0)}
                    ${chat.partnerStatus === 'online' ? '<div class="online-indicator"></div>' : ''}
                </div>
                <div class="chat-item-info">
                    <div class="chat-item-name">${chat.partnerName}</div>
                    <div class="chat-item-preview">${chat.lastMessage || 'لا توجد رسائل'}</div>
                </div>
                <div class="chat-item-meta">
                    <span class="chat-item-time">${lastMessageTime}</span>
                    ${chat.unreadCount > 0 ? `<span class="unread-badge">${chat.unreadCount}</span>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// فتح محادثة
async function openChat(chatId, type) {
    currentChat = { id: chatId, type };
    
    // إظهار شاشة المحادثة
    document.getElementById('welcomeChat').style.display = 'none';
    document.getElementById('chatScreen').style.display = 'flex';
    
    // إظهار اللوحة على الموبايل
    if (window.innerWidth < 768) {
        document.getElementById('sidebar').classList.add('hidden');
        document.getElementById('chatArea').classList.add('active');
    }
    
    // تحميل معلومات المحادثة
    await loadChatInfo(chatId, type);
    
    // تحميل الرسائل
    loadMessages(chatId);
}

// تحميل معلومات المحادثة
async function loadChatInfo(chatId, type) {
    if (!db) return;
    
    try {
        const chatDoc = await db.collection('chats').doc(chatId).get();
        const chatData = chatDoc.data();
        
        if (type === 'individual') {
            const partnerId = chatData.participants.find(id => id !== currentUser.uid);
            const partnerDoc = await db.collection('users').doc(partnerId).get();
            const partnerData = partnerDoc.exists ? partnerDoc.data() : { displayName: 'مستخدم محذوف' };
            
            document.getElementById('chatPartnerName').textContent = partnerData.displayName;
            document.getElementById('chatPartnerStatus').textContent = 
                partnerData.status === 'online' ? 'متصل' : 'غير متصل';
            
            const avatar = document.getElementById('chatPartnerAvatar');
            if (partnerData.photoURL) {
                avatar.innerHTML = `<img src="${partnerData.photoURL}" alt="${partnerData.displayName}">`;
            } else {
                avatar.innerHTML = partnerData.displayName.charAt(0);
            }
            
        } else if (type === 'group') {
            document.getElementById('chatPartnerName').textContent = chatData.name || 'مجموعة';
            document.getElementById('chatPartnerStatus').textContent = 
                `${chatData.members?.length || 0} أعضاء`;
            
            const avatar = document.getElementById('chatPartnerAvatar');
            if (chatData.photoURL) {
                avatar.innerHTML = `<img src="${chatData.photoURL}" alt="${chatData.name}">`;
            } else {
                avatar.innerHTML = `<i class="fas fa-users"></i>`;
            }
        }
        
    } catch (error) {
        console.error('خطأ في تحميل معلومات المحادثة:', error);
    }
}

// تحميل الرسائل
function loadMessages(chatId) {
    if (!db) return;
    
    // إلغاء الاشتراك السابق
    if (messagesUnsubscribe) {
        messagesUnsubscribe();
    }
    
    const container = document.getElementById('messagesContainer');
    container.innerHTML = `
        <div class="chat-start-message" id="chatStartMessage">
            <i class="fas fa-comments"></i>
            <p>هذه بداية المحادثة</p>
            <span id="chatStartTime">${new Date().toLocaleDateString('ar')}</span>
        </div>
    `;
    
    // الاشتراك في الرسائل
    const messagesRef = db.collection('chats').doc(chatId)
        .collection('messages')
        .orderBy('timestamp', 'asc');
    
    messagesUnsubscribe = messagesRef.onSnapshot((snapshot) => {
        // إخفاء رسالة البداية
        const startMessage = document.getElementById('chatStartMessage');
        if (startMessage) startMessage.style.display = 'none';
        
        snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
                const message = change.doc.data();
                addMessageToUI(message);
                
                // تحديث قراءة الرسالة
                if (message.senderId !== currentUser.uid && !message.read) {
                    markMessageAsRead(chatId, change.doc.id);
                }
            }
        });
        
        scrollToBottom();
    });
}

// إضافة رسالة للواجهة
function addMessageToUI(message) {
    const container = document.getElementById('messagesContainer');
    const isOwn = message.senderId === currentUser.uid;
    
    let content = '';
    
    switch (message.type) {
        case 'text':
            content = `<div class="message-text">${escapeHtml(message.text)}</div>`;
            break;
            
        case 'image':
            content = `
                <div class="message-media" onclick="viewMedia('${message.mediaUrl}', 'image')">
                    <img src="${message.mediaUrl}" alt="صورة">
                </div>
            `;
            break;
            
        case 'voice':
            content = `
                <div class="message-media">
                    <audio controls src="${message.mediaUrl}"></audio>
                </div>
            `;
            break;
            
        case 'video':
            content = `
                <div class="message-media" onclick="viewMedia('${message.mediaUrl}', 'video')">
                    <video src="${message.mediaUrl}" controls></video>
                </div>
            `;
            break;
            
        case 'file':
            content = `
                <a href="${message.mediaUrl}" download="${message.fileName}" class="message-file">
                    <i class="fas fa-file"></i>
                    <div class="file-info">
                        <div class="file-name">${message.fileName}</div>
                    </div>
                </a>
            `;
            break;
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isOwn ? 'sent' : 'received'}`;
    messageDiv.innerHTML = `
        <div class="message-content">
            ${!isOwn && currentChat.type === 'group' ? 
                `<div class="message-sender">${message.senderName}</div>` : ''}
            ${content}
            <div class="message-info">
                <span class="message-time">${formatMessageTime(message.timestamp?.toDate())}</span>
            </div>
        </div>
    `;
    
    container.appendChild(messageDiv);
}

// إرسال رسالة
async function sendMessage() {
    if (!db || !currentChat || !currentUser) return;
    
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    
    if (!text) return;
    
    try {
        // الحصول على بيانات المرسل
        const senderDoc = await db.collection('users').doc(currentUser.uid).get();
        const senderData = senderDoc.exists ? senderDoc.data() : { displayName: 'مستخدم' };
        
        const message = {
            text: text,
            type: 'text',
            senderId: currentUser.uid,
            senderName: senderData.displayName,
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            read: false
        };
        
        // إضافة الرسالة
        await db.collection('chats').doc(currentChat.id)
            .collection('messages').add(message);
        
        // تحديث المحادثة
        await db.collection('chats').doc(currentChat.id).update({
            lastMessage: text,
            lastMessageTime: firebase.firestore.FieldValue.serverTimestamp(),
            [`lastMessageBy.${currentUser.uid}`]: true
        });
        
        // مسح حقل الإدخال
        input.value = '';
        
    } catch (error) {
        console.error('خطأ في إرسال الرسالة:', error);
        showNotification('خطأ في إرسال الرسالة', 'خطأ');
    }
}

// إرسال وسائط
async function handleMediaUpload(input, type) {
    if (!input.files[0] || !currentChat || !currentUser) return;
    
    const file = input.files[0];
    showNotification('جاري رفع الملف...', 'يرجى الانتظار');
    
    try {
        // رفع الملف
        const mediaUrl = await uploadMedia(file, type);
        
        // الحصول على بيانات المرسل
        const senderDoc = await db.collection('users').doc(currentUser.uid).get();
        const senderData = senderDoc.exists ? senderDoc.data() : { displayName: 'مستخدم' };
        
        let messageData = {
            type: type,
            senderId: currentUser.uid,
            senderName: senderData.displayName,
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            read: false
        };
        
        if (type === 'file') {
            messageData.fileName = file.name;
            messageData.mediaUrl = mediaUrl;
        } else {
            messageData.mediaUrl = mediaUrl;
        }
        
        // إضافة الرسالة
        await db.collection('chats').doc(currentChat.id)
            .collection('messages').add(messageData);
        
        // تحديث المحادثة
        const lastMessageText = type === 'image' ? 'صورة' : 
                                type === 'voice' ? 'رسالة صوتية' : 
                                type === 'video' ? 'فيديو' : file.name;
        
        await db.collection('chats').doc(currentChat.id).update({
            lastMessage: lastMessageText,
            lastMessageTime: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        showNotification('تم إرسال الملف', 'نجاح');
        
    } catch (error) {
        console.error('خطأ في رفع الوسائط:', error);
        showNotification('خطأ في رفع الملف', 'خطأ');
    }
    
    input.value = '';
}

// رفع الوسائط
async function uploadMedia(file, type) {
    if (!storage) throw new Error('Storage غير متاح');
    
    const path = `messages/${currentChat.id}/${Date.now()}_${file.name}`;
    const storageRef = storage.ref(path);
    
    await storageRef.put(file);
    return await storageRef.getDownloadURL();
}

// ==========================================
// 👥 نظام جهات الاتصال
// ==========================================

// تحميل جهات الاتصال
async function loadContacts() {
    if (!db || !currentUser) return;
    
    try {
        const contactsRef = db.collection('users').doc(currentUser.uid)
            .collection('contacts');
        
        contactsUnsubscribe = contactsRef.onSnapshot(async (snapshot) => {
            const contacts = [];
            
            for (const doc of snapshot.docs) {
                const contactData = doc.data();
                const userDoc = await db.collection('users').doc(contactData.uid).get();
                
                if (userDoc.exists) {
                    contacts.push({
                        id: doc.id,
                        ...userDoc.data()
                    });
                }
            }
            
            renderContacts(contacts);
        });
        
    } catch (error) {
        console.error('خطأ في تحميل جهات الاتصال:', error);
    }
}

// عرض جهات الاتصال
function renderContacts(contacts) {
    const container = document.getElementById('contactsList');
    const emptyState = document.getElementById('emptyContacts');
    
    if (contacts.length === 0) {
        container.innerHTML = '';
        container.appendChild(emptyState);
        emptyState.style.display = 'flex';
        return;
    }
    
    emptyState.style.display = 'none';
    
    container.innerHTML = contacts.map(contact => `
        <div class="chat-item" onclick="startChat('${contact.uid}')">
            <div class="chat-item-avatar">
                ${contact.photoURL ? 
                    `<img src="${contact.photoURL}" alt="${contact.displayName}">` :
                    contact.displayName.charAt(0)}
                ${contact.status === 'online' ? '<div class="online-indicator"></div>' : ''}
            </div>
            <div class="chat-item-info">
                <div class="chat-item-name">${contact.displayName}</div>
                <div class="chat-item-preview">${contact.status === 'online' ? 'متصل' : 'غير متصل'}</div>
            </div>
        </div>
    `).join('');
}

// تحميل جميع المستخدمين
async function loadAllUsers() {
    if (!db || !currentUser) return;
    
    try {
        const usersRef = db.collection('users')
            .where('uid', '!=', currentUser.uid);
        
        usersUnsubscribe = usersRef.onSnapshot((snapshot) => {
            const users = [];
            
            snapshot.forEach((doc) => {
                users.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            renderAllUsers(users);
        });
        
    } catch (error) {
        console.error('خطأ في تحميل المستخدمين:', error);
    }
}

// عرض جميع المستخدمين
function renderAllUsers(users) {
    const container = document.getElementById('contactsList');
    
    container.innerHTML = users.map(user => `
        <div class="chat-item" onclick="addContactAndStartChat('${user.uid}')">
            <div class="chat-item-avatar">
                ${user.photoURL ? 
                    `<img src="${user.photoURL}" alt="${user.displayName}">` :
                    user.displayName.charAt(0)}
                ${user.status === 'online' ? '<div class="online-indicator"></div>' : ''}
            </div>
            <div class="chat-item-info">
                <div class="chat-item-name">${user.displayName}</div>
                <div class="chat-item-preview">${user.status === 'online' ? 'متصل' : 'غير متصل'}</div>
            </div>
            <button class="add-contact-btn" onclick="event.stopPropagation(); addContact('${user.uid}')">
                <i class="fas fa-user-plus"></i>
            </button>
        </div>
    `).join('');
}

// إضافة جهة اتصال
async function addContact(uid) {
    if (!db || !currentUser) return;
    
    try {
        // التحقق إن كانت جهة الاتصال موجودة
        const contactRef = db.collection('users').doc(currentUser.uid)
            .collection('contacts').doc(uid);
        
        const contactDoc = await contactRef.get();
        
        if (contactDoc.exists) {
            showNotification('جهة الاتصال موجودة بالفعل', 'تنبيه');
            return;
        }
        
        // إضافة جهة الاتصال
        await contactRef.set({
            uid: uid,
            addedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        showNotification('تمت إضافة جهة الاتصال', 'نجاح');
        
    } catch (error) {
        console.error('خطأ في إضافة جهة الاتصال:', error);
    }
}

// إضافة جهة اتصال وبدء محادثة
async function addContactAndStartChat(uid) {
    await addContact(uid);
    await startChat(uid);
}

// بدء محادثة مع مستخدم
async function startChat(uid) {
    if (!db || !currentUser) return;
    
    try {
        // البحث عن محادثة موجودة
        const chatsRef = db.collection('chats');
        const snapshot = await chatsRef
            .where('participants', 'array-contains', currentUser.uid)
            .get();
        
        let existingChat = null;
        
        for (const doc of snapshot.docs) {
            const chatData = doc.data();
            if (chatData.participants.includes(uid) && !chatData.isGroup) {
                existingChat = { id: doc.id, ...chatData };
                break;
            }
        }
        
        if (existingChat) {
            openChat(existingChat.id, 'individual');
        } else {
            // إنشاء محادثة جديدة
            const chatData = {
                participants: [currentUser.uid, uid],
                isGroup: false,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                lastMessageTime: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            const chatDoc = await chatsRef.add(chatData);
            openChat(chatDoc.id, 'individual');
        }
        
    } catch (error) {
        console.error('خطأ في بدء المحادثة:', error);
    }
}

// ==========================================
// 👥 نظام الجروبات
// ==========================================

// تحميل الجروبات
async function loadGroups() {
    if (!db || !currentUser) return;
    
    try {
        const groupsRef = db.collection('groups')
            .where('members', 'array-contains', currentUser.uid)
            .orderBy('lastMessageTime', 'desc');
        
        groupsUnsubscribe = groupsRef.onSnapshot((snapshot) => {
            const groups = [];
            
            snapshot.forEach((doc) => {
                groups.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            renderGroups(groups);
        });
        
    } catch (error) {
        console.error('خطأ في تحميل الجموعات:', error);
    }
}

// عرض الجموعات
function renderGroups(groups) {
    const container = document.getElementById('groupsList');
    const emptyState = document.getElementById('emptyGroups');
    
    if (groups.length === 0) {
        container.innerHTML = '';
        container.appendChild(emptyState);
        emptyState.style.display = 'flex';
        return;
    }
    
    emptyState.style.display = 'none';
    
    container.innerHTML = groups.map(group => {
        const lastMessageTime = group.lastMessageTime ? 
            formatMessageTime(group.lastMessageTime.toDate()) : '';
        
        return `
            <div class="chat-item" onclick="openChat('${group.id}', 'group')">
                <div class="chat-item-avatar">
                    ${group.photoURL ? 
                        `<img src="${group.photoURL}" alt="${group.name}">` :
                        '<i class="fas fa-users"></i>'}
                </div>
                <div class="chat-item-info">
                    <div class="chat-item-name">${group.name}</div>
                    <div class="chat-item-preview">${group.lastMessage || 'لا توجد رسائل'}</div>
                </div>
                <div class="chat-item-meta">
                    <span class="chat-item-time">${lastMessageTime}</span>
                    ${group.unreadCount > 0 ? `<span class="unread-badge">${group.unreadCount}</span>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// إنشاء مجموعة
async function createGroup() {
    if (!db || !currentUser) return;
    
    const name = document.getElementById('groupName').value.trim();
    const description = document.getElementById('groupDescription').value.trim();
    const groupImage = document.getElementById('groupImageInput').files[0];
    const membersInput = document.querySelectorAll('.member-chip.selected');
    
    if (!name) {
        showNotification('يرجى إدخال اسم المجموعة', 'خطأ');
        return;
    }
    
    // الحصول على أعضاء المجموعة
    const members = [currentUser.uid];
    membersInput.forEach(input => {
        members.push(input.dataset.uid);
    });
    
    try {
        // رفع صورة المجموعة
        let photoURL = null;
        if (groupImage) {
            const storageRef = storage.ref(`group_images/${Date.now()}`);
            await storageRef.put(groupImage);
            photoURL = await storageRef.getDownloadURL();
        }
        
        // إنشاء المجموعة
        const groupData = {
            name: name,
            description: description || '',
            photoURL: photoURL,
            owner: currentUser.uid,
            members: members,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            lastMessageTime: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        const groupDoc = await db.collection('groups').add(groupData);
        
        // إضافة رسالة ترحيبية
        await db.collection('groups').doc(groupDoc.id)
            .collection('messages').add({
                text: `تم إنشاء المجموعة${description ? ': ' + description : ''}`,
                type: 'system',
                senderId: 'system',
                senderName: 'النظام',
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });
        
        showNotification('تم إنشاء المجموعة بنجاح', 'نجاح');
        closeModal('createGroupModal');
        
        // فتح المحادثة
        openChat(groupDoc.id, 'group');
        
    } catch (error) {
        console.error('خطأ في إنشاء المجموعة:', error);
        showNotification('خطأ في إنشاء المجموعة', 'خطأ');
    }
}

// ==========================================
// 🔔 نظام الإشعارات
// ==========================================

// إعداد الإشعارات
async function setupNotifications() {
    if (!firebase.messaging) {
        console.warn('Firebase Messaging غير مدعوم');
        return;
    }
    
    try {
        messaging = firebase.messaging();
        
        // طلب إذن الإشعارات
        const permission = await Notification.requestPermission();
        
        if (permission === 'granted') {
            console.log('✅ تم الحصول على إذن الإشعارات');
            
            // الحصول على Token
            const token = await messaging.getToken({
                vapidKey: 'YOUR_VAPID_KEY' // أضف مفتاح VAPID من Firebase Console
            });
            
            // حفظ Token
            await saveNotificationToken(token);
            
            // معالجة الإشعارات المستلمة
            messaging.onMessage((payload) => {
                console.log('📩 رسالة مستلمة:', payload);
                showNotification(payload.notification.title, payload.notification.body);
                
                // إضافة إشعار للمحادثة
                if (payload.data && payload.data.chatId) {
                    // تحديث واجهة المستخدم
                }
            });
            
        } else {
            console.warn('❌ تم رفض إذن الإشعارات');
        }
        
    } catch (error) {
        console.error('خطأ في إعداد الإشعارات:', error);
    }
}

// حفظ Token الإشعارات
async function saveNotificationToken(token) {
    if (!db || !currentUser) return;
    
    try {
        await db.collection('users').doc(currentUser.uid)
            .collection('tokens').doc(token).set({
                token: token,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        
        console.log('✅ تم حفظ Token الإشعارات');
        
    } catch (error) {
        console.error('خطأ في حفظ Token:', error);
    }
}

// ==========================================
// 🔄 التنقل بين الصفحات
// ==========================================

// الانتقال لصفحة تسجيل الدخول
function goToLogin() {
    window.location.href = 'login.html';
}

// العودة للشاشة السابقة
function goBack() {
    window.history.back();
}

// ==========================================
// 🎨 وظائف الواجهة
// ==========================================

// التبديل بين التبويبات
function switchChatTab(tabName) {
    // تحديث الأزرار
    document.querySelectorAll('.chat-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(tabName + 'TabBtn').classList.add('active');
    
    // إظهار المحتوى المناسب
    document.getElementById('chatsList').style.display = 'none';
    document.getElementById('groupsList').style.display = 'none';
    document.getElementById('contactsList').style.display = 'none';
    
    if (tabName === 'chats') {
        document.getElementById('chatsList').style.display = 'block';
    } else if (tabName === 'groups') {
        document.getElementById('groupsList').style.display = 'block';
    } else if (tabName === 'contacts') {
        document.getElementById('contactsList').style.display = 'block';
    }
}

// إغلاق المحادثة
function closeChat() {
    currentChat = null;
    
    // إخفاء شاشة المحادثة
    document.getElementById('chatScreen').style.display = 'none';
    document.getElementById('welcomeChat').style.display = 'flex';
    
    // إخفاء اللوحة على الموبايل
    if (window.innerWidth < 768) {
        document.getElementById('sidebar').classList.remove('hidden');
        document.getElementById('chatArea').classList.remove('active');
    }
    
    // إلغاء الاشتراك
    if (messagesUnsubscribe) {
        messagesUnsubscribe();
    }
}

// إظهار النماذج المنبثقة
function showModal(modalId) {
    document.getElementById(modalId).classList.add('show');
}

// إغلاق النماذج المنبثقة
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}

// إظهار/إخفاء لوحة المرفقات
function toggleMediaPanel() {
    document.getElementById('mediaPanel').classList.toggle('show');
}

// تفعيل حقل الملف
function triggerFileInput(inputId) {
    document.getElementById(inputId).click();
}

// إظهار الوسائط
function viewMedia(url, type) {
    const viewer = document.getElementById('mediaViewer');
    const img = document.getElementById('viewerImage');
    const video = document.getElementById('viewerVideo');
    const audio = document.getElementById('viewerAudio');
    
    img.style.display = 'none';
    video.style.display = 'none';
    audio.style.display = 'none';
    
    if (type === 'image') {
        img.style.display = 'block';
        img.src = url;
    } else if (type === 'video') {
        video.style.display = 'block';
        video.src = url;
    } else if (type === 'voice') {
        audio.style.display = 'block';
        audio.src = url;
    }
    
    viewer.classList.add('show');
}

// إغلاق عارض الوسائط
function closeMediaViewer() {
    const viewer = document.getElementById('mediaViewer');
    viewer.classList.remove('show');
    
    // إيقاف الفيديو
    document.getElementById('viewerVideo').pause();
    document.getElementById('viewerAudio').pause();
}

// معالجة صورة البروفايل
function handleProfileImage(input) {
    const file = input.files[0];
    if (!file) return;
    
    const preview = document.getElementById('profilePreview');
    const reader = new FileReader();
    
    reader.onload = function(e) {
        preview.innerHTML = `<img src="${e.target.result}" alt="صورة">`;
        preview.classList.add('has-image');
    };
    
    reader.readAsDataURL(file);
}

// معالجة صورة المجموعة
function handleGroupImage(input) {
    const file = input.files[0];
    if (!file) return;
    
    const preview = document.getElementById('groupImagePreview');
    const reader = new FileReader();
    
    reader.onload = function(e) {
        preview.innerHTML = `<img src="${e.target.result}" alt="صورة">`;
        preview.classList.add('has-image');
    };
    
    reader.readAsDataURL(file);
}

// معالجة صورة الملف الشخصي في الإعدادات
function handleProfileImageEdit(input) {
    handleProfileImage(input);
}

// إظهار نافذة الملف الشخصي
function showProfileModal() {
    showModal('profileModal');
    loadUserProfile();
}

// إظهار نافذة إنشاء مجموعة
function showCreateGroupModal() {
    showModal('createGroupModal');
    loadContactsForGroup();
}

// تحميل جهات الاتصال لإنشاء مجموعة
async function loadContactsForGroup() {
    if (!db || !currentUser) return;
    
    try {
        const contactsRef = db.collection('users').doc(currentUser.uid)
            .collection('contacts');
        
        const snapshot = await contactsRef.get();
        const container = document.getElementById('groupMembersList');
        
        container.innerHTML = '';
        
        for (const doc of snapshot.docs) {
            const contactData = doc.data();
            const userDoc = await db.collection('users').doc(contactData.uid).get();
            
            if (userDoc.exists) {
                const userData = userDoc.data();
                const chip = document.createElement('div');
                chip.className = 'member-chip';
                chip.dataset.uid = userData.uid;
                chip.innerHTML = `
                    ${userData.photoURL ? 
                        `<img src="${userData.photoURL}" width="24" height="24" style="border-radius:50%">` :
                        userData.displayName.charAt(0)}
                    <span>${userData.displayName}</span>
                    <span class="remove-member" onclick="this.parentElement.remove()">
                        <i class="fas fa-times"></i>
                    </span>
                `;
                chip.onclick = function() {
                    this.classList.toggle('selected');
                };
                container.appendChild(chip);
            }
        }
        
    } catch (error) {
        console.error('خطأ في تحميل جهات الاتصال:', error);
    }
}

// إظهار معلومات المحادثة
function showChatInfo() {
    if (!currentChat) return;
    showModal('chatInfoModal');
}

// البحث
function handleSearch(query) {
    // تنفيذ البحث
    console.log('البحث عن:', query);
}

// التعامل مع إدخال الرسالة
function handleMessageInput(input) {
    // إظهار/إخفاء زر الإرسال
    const sendBtn = document.getElementById('sendBtn');
    if (input.value.trim()) {
        sendBtn.style.display = 'flex';
    } else {
        sendBtn.style.display = 'flex';
    }
}

// إظهار الإشعارات
function showNotification(title, body) {
    const toast = document.getElementById('notificationToast');
    toast.querySelector('.notification-title').textContent = title;
    toast.querySelector('.notification-body').textContent = body;
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ==========================================
// 🛠️ وظائف مساعدة
// ==========================================

// النزول للأسفل
function scrollToBottom() {
    const container = document.getElementById('messagesContainer');
    container.scrollTop = container.scrollHeight;
}

// ضغط Enter للإرسال
function handleEnter(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

// إظهار رسالة الخطأ
function showError(elementId, message) {
    const errorDiv = document.getElementById(elementId);
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.classList.add('show');
        
        setTimeout(() => {
            errorDiv.classList.remove('show');
        }, 5000);
    }
}

// إظهار التحميل
function showLoading(elementId, message) {
    const errorDiv = document.getElementById(elementId);
    if (errorDiv) {
        errorDiv.innerHTML = `<span class="loading-spinner"></span> ${message}`;
        errorDiv.classList.add('show');
    }
}

// الحصول على رسالة الخطأ
function getAuthErrorMessage(errorCode) {
    const errors = {
        'auth/email-already-in-use': 'البريد الإلكتروني مستخدم بالفعل',
        'auth/invalid-email': 'البريد الإلكتروني غير صالح',
        'auth/operation-not-allowed': 'العملية غير مسموحة',
        'auth/weak-password': 'كلمة المرور ضعيفة جداً',
        'auth/user-disabled': 'الحساب معطل',
        'auth/user-not-found': 'المستخدم غير موجود',
        'auth/wrong-password': 'كلمة المرور غير صحيحة',
        'auth/invalid-credential': 'بيانات الاعتماد غير صالحة',
        'auth/too-many-requests': 'محاولات كثيرة جداً، حاول لاحقاً',
        'auth/network-request-failed': 'خطأ في الشبكة'
    };
    
    return errors[errorCode] || 'حدث خطأ غير معروف';
}

// تنسيق وقت الرسالة
function formatMessageTime(date) {
    if (!date) return '';
    
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'الآن';
    if (diff < 3600000) return Math.floor(diff / 60000) + 'د';
    if (diff < 86400000) return date.toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' });
    
    return date.toLocaleDateString('ar', { day: 'numeric', month: 'short' });
}

// هروب HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// تحديث وقت تسجيل الدخول
async function updateLastSeen() {
    if (!db || !currentUser) return;
    
    // تحديث كل دقيقة
    setInterval(async () => {
        try {
            await db.collection('users').doc(currentUser.uid).update({
                lastSeen: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (error) {
            // تجاهل الأخطاء
        }
    }, 60000);
}

// إزالة التكرارات من المصفوفة
function uniqueArray(array) {
    return [...new Set(array)];
}

// ==========================================
// 📱 معالجة حدث إغلاق الصفحة
// ==========================================

window.addEventListener('beforeunload', async () => {
    if (currentUser && db) {
        try {
            await db.collection('users').doc(currentUser.uid).update({
                status: 'offline',
                lastSeen: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (error) {
            // تجاهل الأخطاء
        }
    }
});

// ==========================================
// نهاية الملف
// ==========================================

console.log('✅ تم تحميل script.js بنجاح');
