// Firebase 초기화
const firebaseConfig = {
  apiKey: "AIzaSyDmdDYHP_OY9e9nz0jVxjafkIujIVivJ6I",
  authDomain: "mybizcardweb.firebaseapp.com",
  projectId: "mybizcardweb",
  storageBucket: "mybizcardweb.appspot.com",
  messagingSenderId: "682684360936",
  appId: "1:682684360936:web:a15eb3a4f97813df7c815d",
  measurementId: "G-3XVHPJ6KP3"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
const provider = new firebase.auth.GoogleAuthProvider();

window.addEventListener("DOMContentLoaded", () => {
  const loginBtn = document.getElementById("login-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const userInfo = document.getElementById("user-info");
  const searchForm = document.getElementById("searchForm");

  // 🔐 로그인
  loginBtn.onclick = () => {
    auth.signInWithPopup(provider)
      .then((result) => {
        const user = result.user;
        userInfo.textContent = `${user.displayName} (${user.email}) 로그인됨`;
      })
      .catch((error) => {
        console.error("로그인 실패:", error);
      });
  };

  // 🚪 로그아웃
  logoutBtn.onclick = () => {
    auth.signOut().then(() => {
      userInfo.textContent = "로그아웃 되었습니다.";
    });
  };

  // 로그인 상태 변화 감지
  auth.onAuthStateChanged((user) => {
    if (user) {
      loginBtn.style.display = "none";
      logoutBtn.style.display = "inline-block";
      userInfo.textContent = `${user.displayName} (${user.email})`;
    } else {
      loginBtn.style.display = "inline-block";
      logoutBtn.style.display = "none";
      userInfo.textContent = "";
    }
  });

  // 🔍 명함 검색
  searchForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("searchName").value.trim();
    if (!name) return;

    const queryRef = db.collection("business_cards").where("name", "==", name);
    const querySnapshot = await queryRef.get();

    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      const id = doc.id;
      window.location.href = `view.html?id=${id}`;
    } else {
      alert("일치하는 명함이 없습니다.");
    }
  });
});
