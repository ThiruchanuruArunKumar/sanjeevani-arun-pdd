import axios from 'axios';
import { clearSessionToken, getSessionToken, getTabId } from '../utils/sessionAuth';

// Backend runs on port 5000 by default
const API_URL = import.meta.env.VITE_API_URL || 'https://sanjeevani-backend-keei.onrender.com/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor: inject this tab's isolated sessionStorage JWT token
api.interceptors.request.use(
  (config) => {
    const token = getSessionToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.headers['X-Tab-Session-Id'] = getTabId();
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: clear only the current tab's session on 401 token failure
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';
    const isAuthAttempt = reqUrl.includes('/auth/login') || reqUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      clearSessionToken();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sanjeevani:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
