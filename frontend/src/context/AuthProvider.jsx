import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { AuthContext } from './AuthContext';
import authService from '../services/auth.service';
import { setApiToken } from '../services/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // True once the student has explicitly signed out in this session. Used to
  // send them to the public landing page instead of the login screen.
  const [signedOut, setSignedOut] = useState(false);
  const pending = useRef(null);
  const cancelSignIn = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    const onStorage = (event) => {
      if (event.storageArea !== localStorage || (event.key && event.key !== 'token')) return;
      if (sessionStorage.getItem('token')) return;
      // A different tab replaced or removed the remembered login.
      cancelled = true;
      cancelSignIn();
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
      cancelSignIn();
      window.removeEventListener('storage', onStorage);
    };
  }, [cancelSignIn]);

  const authenticate = async (request, fields, remember) => {
    cancelSignIn();
    const attempt = new AbortController();
    pending.current = attempt;
    try {
      const data = await request(fields, { signal: attempt.signal });
      // Only the latest active form can change either the token or the UI.
      if (attempt.signal.aborted) return null;
      authService.saveSession(data.token, remember);
      setUser(data.user);
      setSignedOut(false);
      return data;
    } catch (error) {
      if (attempt.signal.aborted) return null;
      throw error;
    } finally {
      if (pending.current === attempt) pending.current = null;
    }
  };

  const login = (credentials, rememberMe) => authenticate(authService.login, credentials, rememberMe);
  const register = userData => authenticate(authService.register, userData, true);

  const logout = () => {
    cancelSignIn();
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
    cancelSignIn,
    logout,
    updateProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
