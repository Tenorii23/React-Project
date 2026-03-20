import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_KEY = 'auth_user';
const USERS_KEY = 'auth_users';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const saved = await AsyncStorage.getItem(AUTH_KEY);
        if (saved) {
          setUser(JSON.parse(saved));
        }
      } catch (e) {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const signIn = async (username, password) => {
    const rawUsers = await AsyncStorage.getItem(USERS_KEY);
    const users = rawUsers ? JSON.parse(rawUsers) : {};
    if (users[username] && users[username] === password) {
      const u = { username };
      setUser(u);
      await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(u));
      return true;
    }
    return false;
  };

  const signUp = async (username, password) => {
    const rawUsers = await AsyncStorage.getItem(USERS_KEY);
    const users = rawUsers ? JSON.parse(rawUsers) : {};
    if (users[username]) {
      return false; // already exists
    }
    users[username] = password;
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
    const u = { username };
    setUser(u);
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(u));
    return true;
  };

  const signOut = async () => {
    try {
      await AsyncStorage.removeItem(AUTH_KEY);
    } catch (e) {
      // ignore storage errors and still force logout in memory
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, signUp }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

export default AuthContext;
