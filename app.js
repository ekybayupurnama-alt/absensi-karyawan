// Import Firebase SDK (Gunakan versi Modular agar ringan)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, Timestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAUWDIh1pesGTE6poQpRCnDaTfzRrdmWFY",
  authDomain: "absensi-ypib.firebaseapp.com",
  projectId: "absensi-ypib",
  storageBucket: "absensi-ypib.firebasestorage.app",
  messagingSenderId: "816466866080",
  appId: "1:816466866080:web:6bb00f920d7a3cab943ec5",
  measurementId: "G-E4M0PHBW5H"
};

// Fix: Consolidated Firebase initialization to avoid redeclaring 'app'
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

// --- LOGIKA HALAMAN LOGIN (index.html) ---
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = loginForm['email'].value;
    const password = loginForm['password'].value;

    signInWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        // Cek apakah admin atau karyawan (Sederhana: Hardcode admin email)
        if (email === "admin@ypib.com") {
          window.location.href = "admin.html";
        } else {
          window.location.href = "karyawan.html";
        }
      })
      .catch((error) => {
        alert("Login Gagal: " + error.message);
      });
  });
}

// --- LOGIKA HALAMAN KARYAWAN (karyawan.html) ---
const btnMasuk = document.getElementById('btnMasuk');
const btnPulang = document.getElementById('btnPulang');
const statusUser = document.getElementById('statusUser');

if (window.location.pathname.includes('karyawan.html')) {
  // Cek Login
  onAuthStateChanged(auth, (user) => {
    if (user) {
      if (statusUser) statusUser.innerText = "Halo, " + user.email;

      // Fungsi Absen Masuk
      if (btnMasuk) {
        btnMasuk.addEventListener('click', async () => {
          try {
            await addDoc(collection(db, "presensi"), {
              uid: user.uid,
              nama: user.email,
              tipe: "Masuk",
              waktu: Timestamp.now(),
              tanggal: new Date().toLocaleDateString('id-ID')
            });
            alert("Berhasil Absen Masuk!");
            btnMasuk.disabled = true;
          } catch (e) {
            alert("Error: " + e.message);
          }
        });
      }

      // Fungsi Absen Pulang
      if (btnPulang) {
        btnPulang.addEventListener('click', async () => {
          try {
            await addDoc(collection(db, "presensi"), {
              uid: user.uid,
              nama: user.email,
              tipe: "Pulang",
              waktu: Timestamp.now(),
              tanggal: new Date().toLocaleDateString('id-ID')
            });
            alert("Berhasil Absen Pulang!");
            btnPulang.disabled = true;
          } catch (e) {
            alert("Error: " + e.message);
          }
        });
      }
    } else {
      window.location.href = "index.html"; // Tendang ke login jika belum login
    }
  });
}

// --- LOGIKA HALAMAN ADMIN (admin.html) ---
const tableBody = document.getElementById('tableBody');

if (window.location.pathname.includes('admin.html')) {
  // Realtime Listener (Data otomatis muncul tanpa refresh)
  const q = query(collection(db, "presensi"), orderBy("waktu", "desc"));

  onSnapshot(q, (snapshot) => {
    let html = '';
    snapshot.forEach((doc) => {
      const data = doc.data();
      const date = data.waktu.toDate();
      html += `
        <tr>
          <td>${date.toLocaleString('id-ID')}</td>
          <td>${data.nama}</td>
          <td>${data.tipe}</td>
        </tr>
      `;
    });
    if (tableBody) tableBody.innerHTML = html;
  });
}

// Fungsi Logout Global
const btnLogout = document.getElementById('btnLogout');
if (btnLogout) {
  btnLogout.addEventListener('click', () => {
    signOut(auth).then(() => {
      window.location.href = "index.html";
    });
  });
}