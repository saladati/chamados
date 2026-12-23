
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// Configuração do seu projeto Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDyljRPyaVQZcvLEDkWr5x3YjohFjno4l0",
  authDomain: "ti-dashboard-4b070.firebaseapp.com",
  projectId: "ti-dashboard-4b070",
  storageBucket: "ti-dashboard-4b070.firebasestorage.app",
  messagingSenderId: "680221498171",
  appId: "1:680221498171:web:9d72aa1143159fe418751e"
};

// Inicialização do Firebase
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);

// E-mail autorizado a editar o dashboard
const ADMIN_EMAIL = "thiago.thinog@gmail.com";

export { app, auth, db, ADMIN_EMAIL };
