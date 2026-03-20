import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  PETS: 'pets',
  ACTIVITIES: 'activities',
  REMINDERS: 'reminders',
  SETTINGS: 'settings',
};

const userKey = (base, userId) => {
  if (!userId) return base;
  return `user_${userId}_${base}`;
};

const getData = async (key) => {
  try {
    const json = await AsyncStorage.getItem(key);
    return json != null ? JSON.parse(json) : [];
  } catch (e) {
    console.error('Failed to load data', e);
    return [];
  }
};

const saveData = async (key, data) => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save data', e);
  }
};

export const getPets = (userId) => getData(userKey(KEYS.PETS, userId));
export const savePets = (pets, userId) => saveData(userKey(KEYS.PETS, userId), pets);

export const getActivities = (userId) => getData(userKey(KEYS.ACTIVITIES, userId));
export const saveActivities = (activities, userId) => saveData(userKey(KEYS.ACTIVITIES, userId), activities);

export const getReminders = (userId) => getData(userKey(KEYS.REMINDERS, userId));
export const saveReminders = (reminders, userId) => saveData(userKey(KEYS.REMINDERS, userId), reminders);

export const getSettings = async (userId) => {
  const settings = await getData(userKey(KEYS.SETTINGS, userId));
  if (!settings || Array.isArray(settings)) return {};
  return settings;
};

export const saveSettings = (settings, userId) => saveData(userKey(KEYS.SETTINGS, userId), settings);