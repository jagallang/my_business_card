// firebase-config.js

// Firebase 초기화
window.addEventListener('load', () => {
  const firebaseConfig = {
    apiKey: "AIzaSyDmdDYHP_OY9e9nz0jVxjafkIujIVivJ6I",
    authDomain: "mybizcardweb.firebaseapp.com",
    projectId: "mybizcardweb",
    storageBucket: "mybizcardweb.appspot.com",
    messagingSenderId: "682684360936",
    appId: "1:682684360936:web:a15eb3a4f97813df7c815d"
  };

  firebase.initializeApp(firebaseConfig);

  // 전역으로 Firestore 객체 할당
  window.db = firebase.firestore();
});
