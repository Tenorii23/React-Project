import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useTheme } from '../context/ThemeContext';

export default function ReminderItem({ reminder, onToggleComplete, onEdit, onDelete, itemStyle }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  return (
    <View style={[styles.item, reminder.isCompleted && styles.completed, itemStyle]}>
      <TouchableOpacity onPress={onToggleComplete} style={styles.checkbox} activeOpacity={0.7}>
        <Ionicons
          name={reminder.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
          size={24}
          color={reminder.isCompleted ? colors.success : colors.textSecondary}
        />
      </TouchableOpacity>
      <View style={styles.details}>
        <Text style={styles.title}>{reminder.title}</Text>
        <Text style={styles.date}>{format(new Date(reminder.dueDate), 'MMM d, yyyy h:mm a')}</Text>
        {reminder.notes ? <Text style={styles.notes}>{reminder.notes}</Text> : null}
      </View>
      <View style={styles.actions}>
        <TouchableOpacity onPress={onEdit} style={styles.actionButton} activeOpacity={0.7}>
          <Ionicons name="pencil" size={18} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete} style={styles.actionButton} activeOpacity={0.7}>
          <Ionicons name="trash" size={18} color={colors.error} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  item: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: 12,
    marginVertical: 4,
    marginHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  completed: { opacity: 0.7, backgroundColor: colors.primaryLight },
  checkbox: { marginRight: 12 },
  details: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600', color: colors.text },
  date: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  notes: { fontSize: 14, marginTop: 4, color: colors.textSecondary },
  actions: { flexDirection: 'row', gap: 12 },
  actionButton: { padding: 4 },
});
