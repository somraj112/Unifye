import React, { createContext, useState, useEffect, useContext } from 'react';
import toast from 'react-hot-toast';
import authService from '../services/auth.service';
import { setApiToken } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // True once the student has explicitly signed out in this session. Used to
  // send them to the public landing page instead of the login screen.
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const onStorage = (event) => {
      if (event.storageArea !== localStorage || (event.key && event.key !== 'token')) return;
      if (sessionStorage.getItem('token')) return;
      // A different tab replaced or removed the remembered login.
      cancelled = true;
      setApiToken(null);
      setUser(null);
      setSignedOut(true);
      setLoading(false);
    };
    window.addEventListener('storage', onStorage);
    const initAuth = async () => {
      const token = authService.restoreSession();
      if (token) {
        try {
          const data = await authService.getCurrentUser();
          if (!cancelled) setUser(data.me);
        } catch (error) {
          if (cancelled) return;
          if (error.response?.status === 401) {
            authService.clearSession();
            toast.error('Your session expired. Please log in again.');
          } else {
            setApiToken(null);
            toast.error('Could not restore your session. Refresh to try again.');
          }
        }
      }
      if (!cancelled) setLoading(false);
    };

    initAuth();
    return () => {
      cancelled = true;
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const login = async (credentials, rememberMe) => {
    const data = await authService.login(credentials, rememberMe);
    setUser(data.user);
    setSignedOut(false);

    return data;
  };

  const register = async (userData) => {
    const data = await authService.register(userData);
    setUser(data.user);
    setSignedOut(false);
    return data;
  };

  const logout = () => {
    setUser(null);
    setSignedOut(true);
    return authService.logout();
  };

  const updateProfile = async (formData) => {
    const data = await authService.updateProfile(formData);
    setUser(current => current?._id === data.user._id ? data.user : current);
    return data;
  };

  const value = {
    user,
    loading,
    signedOut,
    login,
    register,
    logout,
    updateProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
