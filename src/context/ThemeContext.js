import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_KEY = 'app_theme';

const hexToRgb = (hex) => {
  if (typeof hex !== 'string') return null;
  const cleaned = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;

  const value = parseInt(cleaned, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
};

const getContrastTextColor = (backgroundHex, darkText = '#0F172A', lightText = '#FFFFFF') => {
  const rgb = hexToRgb(backgroundHex);
  if (!rgb) return lightText;

  const toLinear = (channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };

  const luminance = (0.2126 * toLinear(rgb.r)) + (0.7152 * toLinear(rgb.g)) + (0.0722 * toLinear(rgb.b));
  return luminance > 0.5 ? darkText : lightText;
};

const withDerivedColors = (palette) => ({
  ...palette,
  onPrimary: getContrastTextColor(palette.primary),
  onAccent: getContrastTextColor(palette.accent),
  onError: getContrastTextColor(palette.error),
  onSurface: getContrastTextColor(palette.surface),
  onBackground: getContrastTextColor(palette.background),
});

export const themes = {
  blue: {
    primary: '#2563EB',
    primaryDark: '#1E40AF',
    primaryLight: '#93C5FD',
    accent: '#F97316',
    background: '#F7FAFC',
    surface: '#FFFFFF',
    text: '#0F172A',
    textSecondary: '#334155',
    border: '#E6EEF8',
    error: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
  },
  green: {
    primary: '#10B981',
    primaryDark: '#047857',
    primaryLight: '#A7F3D0',
    accent: '#F59E0B',
    background: '#F6FEF6',
    surface: '#FFFFFF',
    text: '#0F172A',
    textSecondary: '#166534',
    border: '#E6F6EE',
    error: '#DC2626',
    success: '#059669',
    warning: '#D97706',
  },
  dark: {
    primary: '#60A5FA',
    primaryDark: '#1D4ED8',
    primaryLight: '#1E3A8A',
    accent: '#F59E0B',
    background: '#0B1220',
    surface: '#0F172A',
    text: '#FFFFFF',
    textSecondary: '#94A3B8',
    border: '#1F2937',
    error: '#F87171',
    success: '#34D399',
    warning: '#FBBF24',
  },
  purple: {
    primary: '#7C3AED',
    primaryDark: '#5B21B6',
    primaryLight: '#C4B5FD',
    accent: '#FB7185',
    background: '#FBF7FF',
    surface: '#FBF7FF',
    text: '#1F1140',
    textSecondary: '#6D28D9',
    border: '#EDE9FE',
    error: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
  },
  pink: {
    primary: '#EC4899',
    primaryDark: '#BE185D',
    primaryLight: '#FBCFE8',
    accent: '#F97316',
    background: '#FFF7FB',
    surface: '#FFF7FB',
    text: '#3F083F',
    textSecondary: '#9F1239',
    border: '#FCE7F3',
    error: '#DC2626',
    success: '#059669',
    warning: '#D97706',
  },
  orange: {
    primary: '#F97316',
    primaryDark: '#C2410C',
    primaryLight: '#FED7AA',
    accent: '#2563EB',
    background: '#FFF9F2',
    surface: '#FFF9F2',
    text: '#3A1F0B',
    textSecondary: '#92400E',
    border: '#FFF1E6',
    error: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
  },
  teal: {
    primary: '#14B8A6',
    primaryDark: '#0F766E',
    primaryLight: '#99F6E4',
    accent: '#7C3AED',
    background: '#F5FFFC',
    surface: '#F5FFFC',
    text: '#07332F',
    textSecondary: '#0E7490',
    border: '#E6FFFA',
    error: '#F87171',
    success: '#059669',
    warning: '#FBBF24',
  },
  red: {
    primary: '#EF4444',
    primaryDark: '#B91C1C',
    primaryLight: '#FECACA',
    accent: '#2563EB',
    background: '#FFFBF9',
    surface: '#FFF6F6',
    text: '#3B0F0F',
    textSecondary: '#7F1D1D',
    border: '#FFF1F1',
    error: '#B91C1C',
    success: '#10B981',
    warning: '#F59E0B',
  },
  gray: {
    primary: '#6B7280',
    primaryDark: '#374151',
    primaryLight: '#D1D5DB',
    accent: '#2563EB',
    background: '#F8FAFC',
    surface: '#F8FAFC',
    text: '#0F172A',
    textSecondary: '#6B7280',
    border: '#E5E7EB',
    error: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
  },
  midnight: {
    primary: '#38BDF8',
    primaryDark: '#0284C7',
    primaryLight: '#0C4A6E',
    accent: '#A78BFA',
    background: '#020617',
    surface: '#071024',
    text: '#E6EEF8',
    textSecondary: '#94A3B8',
    border: '#0B1220',
    error: '#F87171',
    success: '#34D399',
    warning: '#FBBF24',
  },
};

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [themeName, setThemeName] = useState('blue');
  const [colors, setColors] = useState(withDerivedColors(themes.blue));

  useEffect(() => {
    const load = async () => {
      try {
        const saved = await AsyncStorage.getItem(THEME_KEY);
        if (saved && themes[saved]) {
          setThemeName(saved);
          setColors(withDerivedColors(themes[saved]));
        }
      } catch (e) {
        // ignore
      }
    };
    load();
  }, []);

  const setTheme = async (name) => {
    if (!themes[name]) return;
    setThemeName(name);
    setColors(withDerivedColors(themes[name]));
    try { await AsyncStorage.setItem(THEME_KEY, name); } catch (e) { /* ignore */ }
  };

  return (
    <ThemeContext.Provider value={{ themeName, colors, setTheme, themes }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

export default ThemeContext;
