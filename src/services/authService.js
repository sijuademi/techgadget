import { apiRequest } from "./apiClient";

export async function register({ fullName, email, password, phoneNumber }) {
  const payload = await apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({ fullName, email, password, phoneNumber }),
  });
  return payload?.data || payload;
}

export async function login({ email, password }) {
  const payload = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return payload?.data || payload;
}

export async function loginWithGoogle(credential) {
  const payload = await apiRequest("/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
  return payload?.data || payload;
}

export async function logout() {
  return apiRequest("/auth/logout", {
    method: "POST",
  });
}

export async function getMe(options = {}) {
  const payload = await apiRequest("/auth/me", options);
  return payload?.data || payload;
}
