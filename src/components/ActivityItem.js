import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { format } from 'date-fns';
import { useTheme } from '../context/ThemeContext';

const activityIcons = {
  feeding: '🍲',
  walk: '🚶',
  vet: '🏥',
  medication: '💊',
  other: '📌',
};

export default function ActivityItem({ activity }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const icon = activityIcons[activity.type] || '📌';

  return (
    <View style={styles.item}>
      <Text style={styles.icon}>{icon}</Text>
      <View style={styles.details}>
        <Text style={styles.type}>{activity.type}</Text>
        <Text style={styles.date}>{format(new Date(activity.date), 'MMM d, yyyy h:mm a')}</Text>
        {activity.details ? <Text style={styles.detailsText}>{activity.details}</Text> : null}
      </View>
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  item: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: 16,
    marginVertical: 4,
    marginHorizontal: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  icon: { fontSize: 24, marginRight: 16 },
  details: { flex: 1 },
  type: { fontSize: 16, fontWeight: '600', textTransform: 'capitalize', color: colors.text },
  date: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  detailsText: { fontSize: 14, marginTop: 4, color: colors.textSecondary },
});
