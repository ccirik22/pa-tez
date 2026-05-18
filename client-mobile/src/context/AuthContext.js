import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

const TOKEN_KEY = 'adaptai_token_v1';

const getExpoHostBasedUrl = () => {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoClient?.hostUri ||
    Constants.manifest?.debuggerHost ||
    '';
  const host = hostUri.split(':')[0];
  return host ? `http://${host}:5001` : '';
};

const getApiBaseUrl = () => {
  const envUrl = (process.env.EXPO_PUBLIC_API_BASE_URL || '').trim();
  const expoHostUrl = getExpoHostBasedUrl();

  // Expo Go'da Wi-Fi değişince host da değişebilir; bu yüzden hostUri tabanlı adresi önceliklendir.
  if (expoHostUrl) return expoHostUrl;
  if (envUrl) return envUrl;
  return 'http://10.0.2.2:5001';
};

const API_BASE_URL = getApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'ngrok-skip-browser-warning': '1',
    'bypass-tunnel-reminder': '1',
  },
});

const formatApiError = (error, fallbackMessage) => {
  if (error.response?.data?.error) {
    return error.response.data.error;
  }
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (typeof error.response?.data === 'string') {
    const body = error.response.data.toLowerCase();
    if (body.includes('tunnel') || body.includes('loca.lt') || body.includes('ngrok')) {
      return 'Tunnel engeline takildi. Uygulamayi yeniden ac ve tekrar dene; olmazsa LAN IP ile devam edelim.';
    }
    if (body.trim().length > 0) {
      return `Sunucu yaniti: ${error.response.data.slice(0, 140)}`;
    }
  }
  if (error.response?.status) {
    return `Request failed (${error.response.status}).`;
  }
  if (error.code === 'ECONNABORTED' || !error.response) {
    return 'Sunucuya ulasilamadi. Telefon kullaniyorsan EXPO_PUBLIC_API_BASE_URL degerini bilgisayarinin LAN IP adresi ile guncelle.';
  }
  return fallbackMessage;
};

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (!token) {
          setLoading(false);
          return;
        }

        api.defaults.headers.common.Authorization = `Bearer ${token}`;
        const response = await api.get('/api/users/profile');
        setUser(response.data);
      } catch (error) {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        delete api.defaults.headers.common.Authorization;
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await api.post('/api/auth/login', { email, password });
      const { token, user: userData } = response.data;
      await SecureStore.setItemAsync(TOKEN_KEY, token);
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
      setUser(userData);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: formatApiError(error, 'Login failed'),
      };
    }
  };

  const register = async (payload) => {
    try {
      const response = await api.post('/api/auth/register', payload);
      const { token, user: userData } = response.data;
      await SecureStore.setItemAsync(TOKEN_KEY, token);
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
      setUser(userData);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: formatApiError(error, 'Registration failed'),
      };
    }
  };

  const refreshProfile = async () => {
    const response = await api.get('/api/users/profile');
    setUser(response.data);
    return response.data;
  };

  const completeAuth = async (token, userData) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    setUser(userData);
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    delete api.defaults.headers.common.Authorization;
    setUser(null);
  };

  const value = useMemo(
    () => ({
      api,
      apiBaseUrl: API_BASE_URL,
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      completeAuth,
      refreshProfile,
      logout,
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
