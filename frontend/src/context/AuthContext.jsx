
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';

import { api } from '../api/client.js';
import { MOCK_AUTH } from '../config.js';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

const TOKEN_KEY = 'lapanganku_token';
const USER_KEY = 'lapanganku_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Memeriksa sesi ketika aplikasi pertama kali dibuka
  useEffect(() => {
    let aktif = true;

    async function cekSesi() {
      if (MOCK_AUTH) {
        setLoading(false);
        return;
      }

      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        if (aktif) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const response = await api.get('/auth/me');

        if (aktif) {
          const userData = response.data.user;

          localStorage.setItem(
            USER_KEY,
            JSON.stringify(userData)
          );

          setUser(userData);
        }
      } catch (error) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);

        if (aktif) {
          setUser(null);
        }
      } finally {
        if (aktif) {
          setLoading(false);
        }
      }
    }

    cekSesi();

    return () => {
      aktif = false;
    };
  }, []);

  // LOGIN
  const login = useCallback(async (username, password) => {
    if (MOCK_AUTH) {
      throw new Error(
        'Mode Mock Auth masih aktif. Nonaktifkan terlebih dahulu.'
      );
    }

    const response = await api.post('/auth/login', {
      username,
      password,
    });

    const { token, user: userData } = response.data;

    if (!token || !userData) {
      throw new Error('Respons login dari server tidak valid.');
    }

    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));

    setUser(userData);

    return userData;
  }, []);

  // LOGOUT
  const logout = useCallback(async () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
