import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearGuestToken, setGuestToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getProfile()
      .then((data) => {
        if (data.guestToken) setGuestToken(data.guestToken);
        setUser(data.user);
        setHospital(data.hospital || null);
      })
      .catch(() => {
        setUser({
          name: 'Guest Patient',
          email: 'guest@esaral.local',
          role: 'USER',
          sex: 'prefer_not_to_say',
          preferredLanguage: 'en',
          isGuest: true,
          privacyConsentAccepted: false,
        });
        setHospital(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (credentials) => {
    const data = await api.login(credentials);
    clearGuestToken();
    localStorage.setItem('esaral_token', data.token);
    setUser(data.user);
    setHospital(null);
    return data.user;
  };

  const register = async (payload) => {
    const data = await api.register(payload);
    clearGuestToken();
    localStorage.setItem('esaral_token', data.token);
    setUser(data.user);
    setHospital(null);
    return data.user;
  };

  const loginHospital = async (credentials) => {
    const data = await api.loginHospital(credentials);
    clearGuestToken();
    localStorage.setItem('esaral_token', data.token);
    setUser(data.user);
    setHospital(data.hospital || null);
    return { user: data.user, hospital: data.hospital };
  };

  const registerHospital = async (formData) => {
    const data = await api.registerHospital(formData);
    clearGuestToken();
    localStorage.setItem('esaral_token', data.token);
    setUser(data.user);
    setHospital(data.hospital || null);
    return { user: data.user, hospital: data.hospital };
  };

  const loginAdmin = async (credentials) => {
    const data = await api.loginAdmin(credentials);
    clearGuestToken();
    localStorage.setItem('esaral_token', data.token);
    setUser(data.user);
    setHospital(null);
    return data.user;
  };

  const continueAsGuest = async (role = 'USER') => {
    localStorage.removeItem('esaral_token');
    const data = await api.startGuestSession(role);
    if (data.guestToken) setGuestToken(data.guestToken);
    setUser(data.user);
    setHospital(data.hospital || null);
    return data;
  };

  const logout = async () => {
    try {
      if (localStorage.getItem('esaral_token')) {
        await api.logout();
      }
    } catch {
      // ignore expired/network errors on logout
    }
    localStorage.removeItem('esaral_token');
    clearGuestToken();
    try {
      const data = await api.getProfile();
      if (data.guestToken) setGuestToken(data.guestToken);
      setUser(data.user);
      setHospital(data.hospital || null);
    } catch {
      setUser(null);
      setHospital(null);
    }
  };

  const deleteAccount = async () => {
    await api.deleteAccount();
    localStorage.removeItem('esaral_token');
    clearGuestToken();
    try {
      const data = await api.getProfile();
      if (data.guestToken) setGuestToken(data.guestToken);
      setUser(data.user);
      setHospital(data.hospital || null);
    } catch {
      setUser(null);
      setHospital(null);
    }
  };

  const refreshProfile = async () => {
    const data = await api.getProfile();
    if (data.guestToken) setGuestToken(data.guestToken);
    setUser(data.user);
    setHospital(data.hospital || null);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        hospital,
        setUser,
        setHospital,
        loading,
        login,
        register,
        loginHospital,
        registerHospital,
        loginAdmin,
        continueAsGuest,
        logout,
        deleteAccount,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
