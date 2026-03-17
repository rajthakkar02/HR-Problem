import React, { createContext, useContext, useState, useEffect } from "react";
import { api } from "../api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export default function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token  = localStorage.getItem("hf_token");
    const stored = localStorage.getItem("hf_user");
    if (token && stored) {
      try { setUser(JSON.parse(stored)); } catch {}
    }
    setLoading(false);
  }, []);

  async function login(email, password) {
    const { data } = await api.login({ email, password });
    localStorage.setItem("hf_token", data.token);
    localStorage.setItem("hf_user", JSON.stringify(data));
    setUser(data);
    return data;
  }

  async function register(name, email, password, invite_code) {
    const { data } = await api.register({ name, email, password });
    localStorage.setItem("hf_token", data.token);
    localStorage.setItem("hf_user", JSON.stringify(data));
    setUser(data);
    if (invite_code?.trim()) {
      try { await api.joinDrive({ invite_code: invite_code.trim().toUpperCase() }); }
      catch (e) { console.warn("Drive join failed:", e.message); }
    }
    return data;
  }

  function logout() {
    api.logout().catch(() => {});
    localStorage.removeItem("hf_token");
    localStorage.removeItem("hf_user");
    setUser(null);
  }

  return (
    <Ctx.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </Ctx.Provider>
  );
}
