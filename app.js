import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  getFirestore, collection, doc, setDoc, onSnapshot, query, orderBy
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// 1) Замени значения PASTE_ на firebaseConfig своего Web-приложения из Firebase Console.
const firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "PASTE_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  storageBucket: "PASTE_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "PASTE_MESSAGING_SENDER_ID",
  appId: "PASTE_APP_ID"
};

const configured = !Object.values(firebaseConfig).some(v => String(v).startsWith("PASTE_"));
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));
let auth, db, currentUser = null, stopPlayers = null, players = [];

const modal = (id, show = true) => $("#" + id)?.classList.toggle("hidden", !show);
function message(text) { $("#authMsg").textContent = text; }

function setAuthMode(mode) {
  const register = mode === "register";
  $("#registerForm").classList.toggle("hidden", !register);
  $("#loginForm").classList.toggle("hidden", register);
  $("#authTitle").textContent = register ? "Регистрация игрока" : "Вход в аккаунт";
  $("#showRegister").className = register ? "btn gold" : "btn outline";
  $("#showLogin").className = register ? "btn outline" : "btn gold";
  message("");
}

function tierTags(tiers) {
  return tiers?.length
    ? tiers.map(x => `<span class="tag">${esc(x.mode)} · ${esc(x.tier)}</span>`).join("")
    : '<span class="hint">Нет тиров</span>';
}

function render() {
  const q = $("#search").value.toLowerCase();
  const filtered = players.filter(p => (p.minecraftName || "").toLowerCase().includes(q));
  $("#players").innerHTML = filtered.length
    ? filtered.map((p, i) => `
      <tr data-id="${esc(p.uid)}">
        <td class="rank">#${i + 1}</td>
        <td><div class="player-cell">
          <img class="head" src="https://mc-heads.net/avatar/${encodeURIComponent(p.minecraftName || "Steve")}/64">
          <span>${esc(p.minecraftName)}</span>
        </div></td>
        <td>${esc(p.region || "—")}</td><td>${tierTags(p.tiers)}</td>
        <td class="discord-name">${esc(p.discord || "—")}</td>
      </tr>`).join("")
    : '<tr><td colspan="5" class="empty">Игроков пока нет. Зарегистрируйся первым!</td></tr>';
}

function showProfile(uid) {
  const p = players.find(x => x.uid === uid);
  if (!p) return;
  $("#profileContent").innerHTML = `
    <div class="profile-head">
      <img src="https://mc-heads.net/avatar/${encodeURIComponent(p.minecraftName || "Steve")}/128">
      <div><div class="eyebrow">MIDASTIERS PLAYER</div><h2>${esc(p.minecraftName)}</h2>
      <p>${esc(p.region || "—")} · ${esc(p.discord || "Discord не указан")}</p></div>
    </div><h3>Тиры</h3><div class="profile-tiers">${tierTags(p.tiers)}</div>`;
  modal("profileModal");
}

function startPlayersFeed() {
  if (stopPlayers) stopPlayers();
  stopPlayers = onSnapshot(
    query(collection(db, "players"), orderBy("createdAt", "asc")),
    snapshot => {
      players = snapshot.docs.map(d => ({ uid: d.id, ...d.data() }));
      render();
    },
    error => {
      console.error(error);
      $("#players").innerHTML = '<tr><td colspan="5" class="empty">Не удалось загрузить рейтинг. Проверь Firestore Rules.</td></tr>';
    }
  );
}

function updateAccount(user) {
  currentUser = user;
  $("#account").innerHTML = user
    ? `<span class="account-email">${esc(user.email)}</span><button class="btn outline" id="logoutBtn">Выйти</button>`
    : '<button class="btn outline" id="authOpen">Войти / Регистрация</button>';

  $("#authOpen")?.addEventListener("click", () => {
    setAuthMode("register"); modal("authModal");
  });
  $("#logoutBtn")?.addEventListener("click", async () => {
    await signOut(auth);
  });
}

function authError(error) {
  const messages = {
    "auth/email-already-in-use": "Эта почта уже зарегистрирована.",
    "auth/invalid-email": "Некорректная почта.",
    "auth/weak-password": "Пароль слишком простой.",
    "auth/invalid-credential": "Неверная почта или пароль.",
    "auth/too-many-requests": "Слишком много попыток. Попробуй позже."
  };
  return messages[error.code] || "Ошибка: " + error.message;
}

$("#authOpen")?.addEventListener("click", () => {
  setAuthMode("register"); modal("authModal");
});
$("#applyOpen")?.addEventListener("click", () => modal("applyModal"));
$("#applyAuth")?.addEventListener("click", () => {
  modal("applyModal", false); setAuthMode("register"); modal("authModal");
});
$("#showRegister").addEventListener("click", () => setAuthMode("register"));
$("#showLogin").addEventListener("click", () => setAuthMode("login"));

$("#registerForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!configured) return message("Сначала добавь firebaseConfig в app.js (инструкция в README).");
  const data = Object.fromEntries(new FormData(event.target));
  if (!/^[A-Za-z0-9_]{3,16}$/.test(data.minecraftName)) {
    return message("Minecraft ник: 3–16 символов, только латиница, цифры и _.");
  }
  try {
    const credential = await createUserWithEmailAndPassword(auth, data.email, data.password);
    await setDoc(doc(db, "players", credential.user.uid), {
      minecraftName: data.minecraftName,
      discord: data.discord.trim(),
      region: data.region,
      tiers: [],
      role: "player",
      createdAt: Date.now()
    });
    await sendEmailVerification(credential.user);
    await signOut(auth);
    event.target.reset();
    message("Аккаунт создан! Подтверди почту по ссылке из письма, затем войди.");
  } catch (error) {
    message(authError(error));
  }
});

$("#loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!configured) return message("Firebase ещё не подключён. Добавь firebaseConfig в app.js.");
  const data = Object.fromEntries(new FormData(event.target));
  try {
    const credential = await signInWithEmailAndPassword(auth, data.email, data.password);
    if (!credential.user.emailVerified) {
      await signOut(auth);
      return message("Сначала подтверди почту по ссылке из письма.");
    }
    modal("authModal", false);
  } catch (error) {
    message(authError(error));
  }
});

$("#resetPassword").addEventListener("click", async () => {
  if (!configured) return message("Firebase ещё не подключён.");
  const email = $("#loginForm [name=email]").value.trim();
  if (!email) return message("Сначала введи свою почту.");
  try {
    await sendPasswordResetEmail(auth, email);
    message("Ссылка для сброса пароля отправлена на почту.");
  } catch (error) {
    message(authError(error));
  }
});

$("#search").addEventListener("input", render);
$("#players").addEventListener("click", event => {
  const row = event.target.closest("tr[data-id]");
  if (row) showProfile(row.dataset.id);
});
document.querySelectorAll("[data-close]").forEach(button => {
  button.onclick = () => button.closest(".modal").classList.add("hidden");
});
document.querySelectorAll(".modal").forEach(element => {
  element.addEventListener("click", event => {
    if (event.target === element) element.classList.add("hidden");
  });
});
$("#year").textContent = new Date().getFullYear();

if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  onAuthStateChanged(auth, user => {
    updateAccount(user);
    if (user?.emailVerified) startPlayersFeed();
    else {
      if (stopPlayers) stopPlayers();
      players = [];
      render();
    }
  });
} else {
  $("#players").innerHTML = '<tr><td colspan="5" class="empty">Сначала подключи Firebase — смотри README.txt.</td></tr>';
}
