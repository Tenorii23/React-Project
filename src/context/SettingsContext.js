import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { getSettings, saveSettings } from '../utils/storage';

const SettingsContext = createContext();

export const SettingsProvider = ({ children }) => {
  const { user } = useAuth();
  const [settings, setSettings] = useState({
    notificationsEnabled: true,
    use24HourTime: false,
  });

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const saved = await getSettings(user.username);
      setSettings(prev => ({ ...prev, ...saved }));
    };

    load();
  }, [user]);

  const updateSetting = async (key, value) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
    if (user) {
      await saveSettings(next, user.username);
    }
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSetting }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);

export default SettingsContext;
