import { createContext, useContext, useState } from 'react';
import api from '../api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('upms_user') || 'null'); } catch { return null; }
  });

  const login = async (user_code, password) => {
    const { data } = await api.post('/auth/login', { user_code, password });
    localStorage.setItem('upms_token', data.token);
    localStorage.setItem('upms_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const demoLogin = async (role) => {
    const { data } = await api.post('/auth/demo', { role });
    localStorage.setItem('upms_token', data.token);
    localStorage.setItem('upms_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('upms_token');
    localStorage.removeItem('upms_user');
    setUser(null);
  };

  const markPasswordChanged = () => {
    const u = { ...user, must_change_password: false };
    localStorage.setItem('upms_user', JSON.stringify(u));
    setUser(u);
  };

  const updateUser = (patch) => {
    const u = { ...user, ...patch };
    localStorage.setItem('upms_user', JSON.stringify(u));
    setUser(u);
  };

  return <Ctx.Provider value={{ user, login, demoLogin, logout, markPasswordChanged, updateUser }}>{children}</Ctx.Provider>;
}
