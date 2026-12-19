// Single place for talking to the backend.
// Set VITE_API_URL in Frontend/.env to point somewhere other than localhost:5000.
export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const SESSIONS = {
  user: { token: "userToken", profile: "user", login: "/login" },
  admin: { token: "adminToken", profile: "admin", login: "/admin/login" },
};

export const getToken = (role) => localStorage.getItem(SESSIONS[role].token);

export const getProfile = (role) => {
  try {
    return JSON.parse(localStorage.getItem(SESSIONS[role].profile));
  } catch {
    return null;
  }
};

export const saveSession = (role, token, profile) => {
  localStorage.setItem(SESSIONS[role].token, token);
  localStorage.setItem(SESSIONS[role].profile, JSON.stringify(profile));
};

export const clearSession = (role) => {
  localStorage.removeItem(SESSIONS[role].token);
  localStorage.removeItem(SESSIONS[role].profile);
};

export const loginPath = (role) => SESSIONS[role].login;

/**
 * fetch wrapper: sends JSON, attaches the token for `auth` ("user" | "admin"),
 * returns the parsed body, and throws an Error carrying the server's message.
 * If a logged-in request comes back 401 the session has expired, so it is
 * cleared and the browser goes to the matching login page.
 */
export async function api(path, { method = "GET", body, auth } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = auth ? getToken(auth) : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // empty or non-JSON body
  }

  if (res.status === 401 && token) {
    clearSession(auth);
    window.location.assign(loginPath(auth));
  }
  if (!res.ok) {
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Reads an <input type="file"> image as a data URL so it can be sent as JSON.
export const readImageFile = (file, maxBytes = 5 * 1024 * 1024) =>
  new Promise((resolve, reject) => {
    if (!file) return resolve("");
    if (file.size > maxBytes) return reject(new Error("Image must be smaller than 5 MB"));
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the image file"));
    reader.readAsDataURL(file);
  });
