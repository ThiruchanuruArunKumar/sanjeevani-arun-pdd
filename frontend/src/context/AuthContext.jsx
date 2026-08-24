import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = async () => {
    const token = localStorage.getItem('sanjeevani_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
    } catch (error) {
      console.error('Failed to resolve auth session:', error);
      localStorage.removeItem('sanjeevani_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user: userData } = res.data;
      localStorage.setItem('sanjeevani_token', token);
      setUser(userData);
      return userData;
    } catch (error) {
      localStorage.removeItem('sanjeevani_token');
      setUser(null);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    localStorage.removeItem('sanjeevani_token');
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
