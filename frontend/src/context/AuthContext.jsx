import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import api from '../services/api';
import {
  clearSessionToken,
  getSessionToken,
  purgeLegacySharedToken,
  setSessionToken
} from '../utils/sessionAuth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    purgeLegacySharedToken();
    const token = getSessionToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      // Always validate identity, role, and status from backend database
      const res = await api.get('/auth/me');
      const verifiedUser = res.data;
      if (!verifiedUser || verifiedUser.status !== 'APPROVED') {
        clearSessionToken();
        setUser(null);
        return null;
      }
      setUser(verifiedUser);
      return verifiedUser;
    } catch (error) {
      console.error('Failed to resolve auth session:', error);
      clearSessionToken();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();

    const handleUnauthorized = () => {
      clearSessionToken();
      setUser(null);
    };

    window.addEventListener('sanjeevani:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('sanjeevani:unauthorized', handleUnauthorized);
  }, [checkAuth]);

  const login = async (email, password, expectedRole = null) => {
    const payload = expectedRole ? { email, password, expectedRole } : { email, password };
    const res = await api.post('/auth/login', payload);
    const { token, user: userData } = res.data;

    // Enforce portal/role isolation before committing session to this tab
    if (expectedRole && userData?.role !== expectedRole) {
      throw new Error(`Invalid credentials for the ${expectedRole} portal.`);
    }

    setSessionToken(token);
    setUser(userData);
    return userData;
  };

  const logout = () => {
    clearSessionToken();
    setUser(null);
  };

  const registerPatient = async (patientData) => {
    return await api.post('/auth/register/patient', patientData);
  };

  const registerDoctor = async (doctorData) => {
    return await api.post('/auth/register/doctor', doctorData);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkAuth, registerPatient, registerDoctor }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
