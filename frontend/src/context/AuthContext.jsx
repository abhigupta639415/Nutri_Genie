// import React, { createContext, useState, useContext, useEffect } from 'react';
// import axios from 'axios';

// const AuthContext = createContext();

// export const useAuth = () => {
//   const context = useContext(AuthContext);
//   if (!context) {
//     throw new Error('useAuth must be used within an AuthProvider');
//   }
//   return context;
// };

// export const AuthProvider = ({ children }) => {
//   const [user, setUser] = useState(null);
//   const [token, setToken] = useState(localStorage.getItem('token'));
//   const [loading, setLoading] = useState(true);

//   // Set axios default authorization header
//   useEffect(() => {
//     if (token) {
//       axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
//       fetchUserProfile();
//     } else {
//       setLoading(false);
//     }
//   }, [token]);

//   const fetchUserProfile = async () => {
//     try {
//       const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/auth/profile`);
//       setUser(response.data);
//     } catch (error) {
//       console.error('Error fetching profile:', error);
//       logout();
//     } finally {
//       setLoading(false);
//     }
//   };

//   const register = async (userData) => {
//     const response = await axios.post(`${process.env.REACT_APP_API_URL}/api/auth/register`, userData);
//     const { token: newToken, ...userInfo } = response.data;
//     setToken(newToken);
//     setUser(userInfo);
//     localStorage.setItem('token', newToken);
//     axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
//   };

//   const login = async (credentials) => {
//     const response = await axios.post(`${process.env.REACT_APP_API_URL}/api/auth/login`, credentials);
//     const { token: newToken, ...userInfo } = response.data;
//     setToken(newToken);
//     setUser(userInfo);
//     localStorage.setItem('token', newToken);
//     axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
//   };

//   const logout = () => {
//     setToken(null);
//     setUser(null);
//     localStorage.removeItem('token');
//     delete axios.defaults.headers.common['Authorization'];
//   };

//   const updateProfile = async (updates) => {
//     const response = await axios.put(`${process.env.REACT_APP_API_URL}/api/auth/profile`, updates);
//     setUser(response.data);
//   };

//   const value = {
//     user,
//     token,
//     loading,
//     register,
//     login,
//     logout,
//     updateProfile,
//   };

//   return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
// };


import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  // Set api default authorization header
  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUserProfile();
    } else {
      delete api.defaults.headers.common['Authorization'];
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const fetchUserProfile = async () => {
    try {
      const response = await api.get('/api/auth/profile');
      setUser(response.data);
    } catch (error) {
      console.error('Error fetching profile:', error);
      // Only clear token on real auth failure (401/403), not temporary server wake-up errors
      if (error.response?.status === 401 || error.response?.status === 403) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  };

  // NOTE: registration no longer logs the user in — the backend doesn't
  // issue a token until the email is verified. Returns { success, message, email, emailSent, emailError }
  // so the caller can route to the verify-email screen.
  const register = async (userData) => {
    const response = await api.post('/api/auth/register', userData);
    return response.data;
  };

  const login = async (credentials) => {
    const response = await api.post('/api/auth/login', credentials);
    const { token: newToken, ...userInfo } = response.data;
    setToken(newToken);
    setUser(userInfo);
    localStorage.setItem('token', newToken);
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
  };

  // Confirms the 6-digit OTP code and logs the user in
  const verifyOtp = async (email, otp) => {
    const response = await api.post('/api/auth/verify-otp', {
      email,
      otp
    });
    const { token: newToken, ...userInfo } = response.data;
    setToken(newToken);
    setUser(userInfo);
    localStorage.setItem('token', newToken);
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    return response.data;
  };

  // Dispatches a fresh 6-digit OTP to user's email
  const sendOtp = async (email) => {
    const response = await api.post('/api/auth/send-otp', { email });
    return response.data;
  };

  // Requests a password reset link to be sent via email
  const forgotPassword = async (email) => {
    const response = await api.post('/api/auth/forgot-password', { email });
    return response.data;
  };

  // Resets password using the received token
  const resetPassword = async (resetToken, newPassword) => {
    const response = await api.post('/api/auth/reset-password', {
      token: resetToken,
      newPassword
    });
    return response.data;
  };

  // Aliases for backward compatibility
  const verifyEmail = verifyOtp;
  const resendVerificationCode = sendOtp;

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
  };

  const updateProfile = async (updates) => {
    const response = await api.put('/api/auth/profile', updates);
    setUser(response.data);
  };

  const value = {
    user,
    token,
    loading,
    register,
    login,
    logout,
    updateProfile,
    sendOtp,
    verifyOtp,
    verifyEmail,
    resendVerificationCode,
    forgotPassword,
    resetPassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};