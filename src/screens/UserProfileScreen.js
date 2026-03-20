import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function UserProfileScreen() {
  const { user, signOut } = useAuth();
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const handleLogout = async () => {
    await signOut();
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Ionicons name="person-circle-outline" size={72} color={colors.primary} />
        <Text style={styles.title}>User Profile</Text>
        <Text style={styles.label}>Signed in as</Text>
        <Text style={styles.username}>{user?.username || 'Unknown user'}</Text>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.9}>
        <Ionicons name="log-out-outline" size={18} color={colors.onError} />
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 16,
    justifyContent: 'space-between',
  },
  card: {
    marginTop: 16,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    alignItems: 'center',
  },
  title: {
    marginTop: 8,
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  label: {
    marginTop: 18,
    fontSize: 13,
    color: colors.textSecondary,
  },
  username: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  logoutButton: {
    marginBottom: 16,
    backgroundColor: colors.error,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: {
    color: colors.onError,
    fontSize: 16,
    fontWeight: '700',
  },
});
