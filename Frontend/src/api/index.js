// One place that decides which API the pages use.
//   VITE_USE_MOCK=true   -> mockApi.js (no backend needed, data in localStorage)
//   anything else        -> realApi.js (Django REST API at VITE_API_URL)
import * as mock from "./mockApi";
import * as real from "./realApi";

const api = import.meta.env.VITE_USE_MOCK === "true" ? mock : real;

export const getSessionUser = api.getSessionUser;
export const registerUser = api.registerUser;
export const loginUser = api.loginUser;
export const logoutUser = api.logoutUser;
export const changePassword = api.changePassword;
export const listDoctors = api.listDoctors;
export const getDoctor = api.getDoctor;
export const getBookedSlots = api.getBookedSlots;
export const createAppointment = api.createAppointment;
export const listAppointments = api.listAppointments;
export const cancelAppointment = api.cancelAppointment;
export const listDoctorAppointments = api.listDoctorAppointments;
export const completeAppointment = api.completeAppointment;

// Shared constants (identical for both APIs).
export { todayString, TIME_SLOTS } from "./mockApi";
