const DB_NAME = 'ghpf-cache';
const DB_VERSION = 1;
const STORE_NAME = 'profiles';
const MAX_HISTORY = 20;

const form = document.getElementById('search-form');
const input = document.getElementById('username');
const searchBtn = document.getElementById('search-btn');
const result = document.getElementById('result');
const loading = document.getElementById('loading');
const profileEl = document.getElementById('profile');
const empty = document.getElementById('empty');
const error = document.getElementById('error');
const errorMsg = document.getElementById('error-msg');
const retryBtn = document.getElementById('retry-btn');
const historyList = document.getElementById('history-list');
const historyHint = document.getElementById('history-hint');
const dot = document.getElementById('dot');
const statusText = document.getElementById('status-text');

let db = null;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME, { keyPath: 'login' });
    };
    req.onsuccess = () => {
      db = req.result;
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
}

function getCached(login) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(login);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function putCached(profile) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(profile);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function getAllCached() {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function setOnline(isOnline) {
  dot.classList.toggle('offline', !isOnline);
  statusText.textContent = isOnline ? 'Online' : 'Offline';
}

function showLoading() {
  result.hidden = false;
  loading.hidden = false;
  profileEl.hidden = true;
  empty.hidden = true;
  error.hidden = true;
}

function showProfile(profile) {
  loading.hidden = true;
  profileEl.hidden = false;
  empty.hidden = true;
  error.hidden = true;

  document.getElementById('avatar').src = profile.avatar_url;
  document.getElementById('name').textContent = profile.name || profile.login;
  document.getElementById('login').textContent = profile.login;
  document.getElementById('bio').textContent = profile.bio || 'No bio';
  document.getElementById('followers').textContent = profile.followers;
  document.getElementById('following').textContent = profile.following;
  document.getElementById('repos').textContent = profile.public_repos;
  document.getElementById('location').textContent = profile.location || '-';
  document.getElementById('created').textContent = new Date(profile.created_at).toLocaleDateString();
  document.getElementById('profile-link').href = profile.html_url;
}

function showEmpty() {
  loading.hidden = true;
  profileEl.hidden = true;
  empty.hidden = false;
  error.hidden = true;
}

function showError(msg) {
  loading.hidden = true;
  profileEl.hidden = true;
  empty.hidden = true;
  error.hidden = false;
  errorMsg.textContent = msg;
}

function renderHistory(profiles) {
  historyList.innerHTML = '';
  if (profiles.length === 0) {
    historyHint.hidden = false;
    return;
  }
  historyHint.hidden = true;
  profiles.slice(0, MAX_HISTORY).forEach((p) => {
    const li = document.createElement('li');
    li.textContent = p.login;
    li.title = p.name || p.login;
    li.addEventListener('click', () => showProfile(p));
    historyList.appendChild(li);
  });
}

async function fetchProfile(username) {
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`);
  if (!res.ok) {
    if (res.status === 404) throw new Error('User not found');
    throw new Error(`GitHub API error: ${res.status}`);
  }
  return res.json();
}

async function handleSubmit(e) {
  e.preventDefault();
  const username = input.value.trim();
  if (!username) return;

  searchBtn.disabled = true;
  showLoading();

  try {
    let profile;
    if (navigator.onLine) {
      profile = await fetchProfile(username);
      await putCached(profile);
    } else {
      profile = await getCached(username);
      if (!profile) throw new Error('You are offline and this profile is not cached.');
    }
    showProfile(profile);
    const all = await getAllCached();
    renderHistory(all);
  } catch (err) {
    showError(err.message);
  } finally {
    searchBtn.disabled = false;
  }
}

retryBtn.addEventListener('click', handleSubmit);
form.addEventListener('submit', handleSubmit);

window.addEventListener('online', () => setOnline(true));
window.addEventListener('offline', () => setOnline(false));
setOnline(navigator.onLine);

openDatabase().then(() => {
  return getAllCached();
}).then((profiles) => {
  renderHistory(profiles);
}).catch((err) => {
  console.warn('IndexedDB init failed:', err);
});