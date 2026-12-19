import { createContext, useContext, useState } from "react";
import * as api from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Restore the signed-in user (if any) when the page loads or refreshes.
  const [user, setUser] = useState(() => api.getSessionUser());

  async function login(role, email, password, remember = false) {
    const loggedIn = await api.loginUser(role, email, password, remember);
    setUser(loggedIn);
    return loggedIn;
  }

  function logout() {
    api.logoutUser();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, login, logout, register: api.registerUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
