import React, { createContext, useContext, useState, useEffect } from 'react';
import axiosClient from '../../../api/axiosClient';
import { API_ENDPOINTS } from '../../../api/endpoints';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('taskflow_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('taskflow_access_token');
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await axiosClient.get(API_ENDPOINTS.AUTH.ME);
        if (res.data) {
          setUser(res.data);
          localStorage.setItem('taskflow_user', JSON.stringify(res.data));
        }
      } catch (err) {
        console.warn('Session verification failed, logging out');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = (userData, accessToken, refreshToken) => {
    setUser(userData);
    localStorage.setItem('taskflow_user', JSON.stringify(userData));
    localStorage.setItem('taskflow_access_token', accessToken);
    if (refreshToken) {
      localStorage.setItem('taskflow_refresh_token', refreshToken);
    }
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('taskflow_refresh_token');
      if (refreshToken) {
        await axiosClient.post(API_ENDPOINTS.AUTH.LOGOUT, { refreshToken });
      }
    } catch (err) {
      console.warn('Logout API call failed:', err);
    } finally {
      setUser(null);
      localStorage.removeItem('taskflow_user');
      localStorage.removeItem('taskflow_access_token');
      localStorage.removeItem('taskflow_refresh_token');
      localStorage.removeItem('taskflow_current_workspace_id');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAuthenticated: !!user }}>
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
