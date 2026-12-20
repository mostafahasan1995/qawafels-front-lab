/* eslint-disable no-undef */
// Firebase Messaging service worker: handles background notifications.
// v3 - fixed syntax for service worker compatibility
importScripts(
  "https://www.gstatic.com/firebasejs/11.0.2/firebase-app-compat.js",
);
importScripts(
  "https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging-compat.js",
);

var firebaseConfig = {
  apiKey: "AIzaSyCf6iGsQ9qkhbuEcKUGmgjipdWu9cwNuyc",
  authDomain: "ataya-b42e1.firebaseapp.com",
  projectId: "ataya-b42e1",
  storageBucket: "ataya-b42e1.firebasestorage.app",
  messagingSenderId: "502296673521",
  appId: "1:502296673521:web:6158edfb7e67bf750d3d50",
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

var messaging = firebase.messaging();

messaging.onBackgroundMessage(function (payload) {
  console.log("[firebase-messaging-sw.js] Background message", payload);
  var notificationTitle =
    (payload.notification && payload.notification.title) ||
    "New notification from Ataya";
  var notificationOptions = {
    body: (payload.notification && payload.notification.body) || "",
    icon: (payload.notification && payload.notification.icon) || "/logo.png",
    data: payload.data,
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
