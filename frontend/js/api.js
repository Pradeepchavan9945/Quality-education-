const IS_LOCAL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const PROD_BACKEND = 'https://open-edu-review-backend.onrender.com';

const API_BASE = IS_LOCAL ? 'http://localhost:5000/api' : `${PROD_BACKEND}/api`;
const FILE_BASE = IS_LOCAL ? 'http://localhost:5000/' : `${PROD_BACKEND}/`;

function getToken() {
  return localStorage.getItem('token');
}

function getUser() {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
}

async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const headers = options.headers || {};

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
}
