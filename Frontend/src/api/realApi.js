// Real API client: talks to the Django REST API. The backend URL comes from
// the VITE_API_URL environment variable (see .env.example).
const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

const ACCESS_KEY = "medichealth_access";
const REFRESH_KEY = "medichealth_refresh";
const USER_KEY = "medichealth_user";

/* ---------------- helpers ---------------- */

// "Keep me signed in" stores the login in localStorage, so it survives closing
// the browser. Without it the login lives in sessionStorage and ends when the
// browser (or tab) is closed.
function getItem(key) {
  return localStorage.getItem(key) ?? sessionStorage.getItem(key);
}

// The storage that currently holds the signed-in session.
function activeStorage() {
  return localStorage.getItem(REFRESH_KEY) ? localStorage : sessionStorage;
}

function saveSession({ access, refresh, user }, remember) {
  clearSession();
  const target = remember ? localStorage : sessionStorage;
  target.setItem(ACCESS_KEY, access);
  target.setItem(REFRESH_KEY, refresh);
  target.setItem(USER_KEY, JSON.stringify(toUser(user)));
}

function clearSession() {
  for (const storage of [localStorage, sessionStorage]) {
    storage.removeItem(ACCESS_KEY);
    storage.removeItem(REFRESH_KEY);
    storage.removeItem(USER_KEY);
  }
}

// Django sends snake_case; the React pages use camelCase.
function toUser(u) {
  return {
    id: u.id,
    role: u.role,
    firstName: u.first_name,
    lastName: u.last_name,
    email: u.email,
    phone: u.phone,
    gender: u.gender,
    patientId: u.patient_id,
    staffId: u.staff_id,
    specialty: u.specialty,
  };
}

function toAppointment(a) {
  return {
    id: a.id,
    doctorId: a.doctor,
    date: a.appointment_date,
    time: a.appointment_time,
    reason: a.reason,
    status: a.status,
    doctor: a.doctor_detail,
  };
}

// Turn a Django REST Framework error body into one readable sentence.
function readError(data, fallback) {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return readError(data[0], fallback);
  if (data.detail) return readError(data.detail, fallback);
  const first = Object.values(data)[0];
  return first ? readError(first, fallback) : fallback;
}

async function refreshAccessToken() {
  const refresh = getItem(REFRESH_KEY);
  if (!refresh) return false;
  const response = await fetch(`${API_URL}/api/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });
  if (!response.ok) return false;
  const data = await response.json();
  activeStorage().setItem(ACCESS_KEY, data.access);
  if (data.refresh) activeStorage().setItem(REFRESH_KEY, data.refresh);
  return true;
}

async function request(path, { method = "GET", body, auth = true } = {}, retried = false) {
  const headers = { "Content-Type": "application/json" };
  const token = getItem(ACCESS_KEY);
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Check your connection and try again.");
  }

  // The access token expired: get a new one and try the request once more.
  if (response.status === 401 && auth && !retried) {
    if (await refreshAccessToken()) return request(path, { method, body, auth }, true);
    clearSession();
    throw new Error("Your session has expired. Please log in again.");
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      // The server sent HTML (for example a Django error page) instead of JSON.
      throw new Error(
        `The server sent an unexpected reply (status ${response.status}). ` +
          `Check that the backend is running at ${API_URL} and that you ran "python manage.py migrate".`
      );
    }
  }

  if (!response.ok) {
    throw new Error(readError(data, "Something went wrong. Please try again."));
  }
  return data;
}

/* ---------------- authentication ---------------- */

export function getSessionUser() {
  if (!getItem(ACCESS_KEY)) return null;
  try {
    return JSON.parse(getItem(USER_KEY));
  } catch {
    return null;
  }
}

export async function registerUser(role, form) {
  const data = await request("/api/auth/register/", {
    method: "POST",
    auth: false,
    body: {
      role,
      first_name: form.firstName.trim(),
      last_name: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      gender: form.gender,
      password: form.password,
      ...(role === "doctor"
        ? { staff_id: form.staffId.trim(), specialty: form.specialty }
        : {}),
    },
  });
  return toUser(data);
}

export async function loginUser(role, email, password, remember = false) {
  const data = await request("/api/auth/login/", {
    method: "POST",
    auth: false,
    body: { role, email: email.trim(), password },
  });
  saveSession(data, remember);
  return toUser(data.user);
}

export function logoutUser() {
  const refresh = getItem(REFRESH_KEY);
  clearSession(); // sign out in the browser straight away
  if (refresh) {
    // Tell the server to blacklist the refresh token. If this fails the user is
    // still signed out locally, so the error is ignored.
    fetch(`${API_URL}/api/auth/logout/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    }).catch(() => {});
  }
}

export async function changePassword(userId, currentPassword, newPassword) {
  const data = await request("/api/auth/change-password/", {
    method: "POST",
    body: { current_password: currentPassword, new_password: newPassword },
  });
  // The server signed out every old token; keep this device signed in.
  activeStorage().setItem(ACCESS_KEY, data.access);
  activeStorage().setItem(REFRESH_KEY, data.refresh);
}

/* ---------------- doctors ---------------- */

export async function listDoctors() {
  return request("/api/doctors/", { auth: false });
}

export async function getDoctor(id) {
  return request(`/api/doctors/${id}/`, { auth: false });
}

/* ---------------- appointments ---------------- */

export async function getBookedSlots(doctorId, date) {
  const data = await request(`/api/doctors/${doctorId}/booked-slots/?date=${date}`);
  return data.booked;
}

export async function createAppointment(userId, { doctorId, date, time, reason }) {
  const data = await request("/api/appointments/", {
    method: "POST",
    body: {
      doctor: doctorId,
      appointment_date: date,
      appointment_time: time,
      reason: reason || "",
    },
  });
  return toAppointment(data);
}

export async function listAppointments() {
  const data = await request("/api/appointments/");
  return data.map(toAppointment);
}

export async function cancelAppointment(userId, appointmentId) {
  await request(`/api/appointments/${appointmentId}/`, {
    method: "PATCH",
    body: { status: "cancelled" },
  });
}

/* ---------------- doctor view ---------------- */

// Patients who booked this doctor, with the complaint each one gave.
export async function listDoctorAppointments() {
  const data = await request("/api/doctor/appointments/");
  return data.map((a) => ({
    id: a.id,
    date: a.appointment_date,
    time: a.appointment_time,
    reason: a.reason,
    status: a.status,
    patient: {
      id: a.patient.id,
      name: a.patient.name,
      patientId: a.patient.patient_id,
      phone: a.patient.phone,
      gender: a.patient.gender,
    },
  }));
}

export async function completeAppointment(userId, appointmentId) {
  await request(`/api/doctor/appointments/${appointmentId}/`, {
    method: "PATCH",
    body: { status: "completed" },
  });
}
