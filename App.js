import React from 'react';
import { ThemeProvider } from './src/context/ThemeContext';
import { SettingsProvider } from './src/context/SettingsContext';
import { PetProvider } from './src/context/PetContext';
import { AuthProvider } from './src/context/AuthContext';
import RootNavigator from './src/navigation/RootNavigator';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SettingsProvider>
          <PetProvider>
            <RootNavigator />
          </PetProvider>
        </SettingsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}