import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function CustomButton({
  title,
  onPress,
  type = 'primary',
  disabled = false,
  style,
  textStyle,
}) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const buttonStyles = [
    styles.button,
    type === 'primary' ? styles.primary : styles.secondary,
    disabled && styles.disabled,
    style,
  ];

  const labelStyles = [
    styles.text,
    type === 'primary' ? styles.textPrimary : styles.textSecondary,
    textStyle,
  ];

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={buttonStyles}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <Text style={labelStyles}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary },
  disabled: { opacity: 0.6 },
  text: { fontSize: 16, fontWeight: '700' },
  textPrimary: { color: colors.onPrimary },
  textSecondary: { color: colors.onSurface },
});
