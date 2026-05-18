import React, { createContext, useContext, useState, useEffect } from 'react';

const QueueContext = createContext();

export const QueueProvider = ({ children }) => {
  const [userRole, setUserRole] = useState(localStorage.getItem('userRole') || null);
  const [selectedClinic, setSelectedClinic] = useState(null);
  const [tokenInfo, setTokenInfo] = useState(JSON.parse(localStorage.getItem('tokenInfo')) || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [isDarkMode, setIsDarkMode] = useState(localStorage.getItem('theme') === 'dark');

  // Apply dark mode class to <html> element
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(prev => !prev);

  // Persistence
  useEffect(() => {
    if (userRole) localStorage.setItem('userRole', userRole);
    else localStorage.removeItem('userRole');
  }, [userRole]);

  useEffect(() => {
    if (tokenInfo) localStorage.setItem('tokenInfo', JSON.stringify(tokenInfo));
    else localStorage.removeItem('tokenInfo');
  }, [tokenInfo]);

  useEffect(() => {
    if (user) localStorage.setItem('user', JSON.stringify(user));
    else localStorage.removeItem('user');
  }, [user]);

  const login = (userData, role) => {
    setUser(userData);
    setUserRole(role);
  };

  const logout = () => {
    setUser(null);
    setUserRole(null);
    setSelectedClinic(null);
    setTokenInfo(null);
    localStorage.clear();
    // Preserve theme preference after logout
    if (isDarkMode) localStorage.setItem('theme', 'dark');
  };

  const joinQueue = (clinic, tokenData) => {
    setSelectedClinic(clinic);
    setTokenInfo(tokenData);
  };

  const value = {
    userRole,
    setUserRole,
    selectedClinic,
    setSelectedClinic,
    tokenInfo,
    setTokenInfo,
    user,
    setUser,
    login,
    logout,
    joinQueue,
    isDarkMode,
    toggleDarkMode,
  };

  return (
    <QueueContext.Provider value={value}>
      {children}
    </QueueContext.Provider>
  );
};

export const useQueue = () => {
  const context = useContext(QueueContext);
  if (!context) {
    throw new Error('useQueue must be used within a QueueProvider');
  }
  return context;
};
