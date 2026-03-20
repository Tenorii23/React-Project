import React, { useContext } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { format } from 'date-fns';
import { PetContext } from '../context/PetContext';
import { useTheme } from '../context/ThemeContext';
export default function PetCard({ pet }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const { activities = [], reminders = [] } = useContext(PetContext);

  const activityCount = activities.filter(a => String(a.petId) === String(pet.id)).length;
  const reminderCount = reminders.filter(r => String(r.petId) === String(pet.id)).length;

  const formatAge = (birth) => {
    if (!birth) return '—';
    const now = new Date();
    const b = new Date(birth);
    let years = now.getFullYear() - b.getFullYear();
    let months = now.getMonth() - b.getMonth();
    if (now.getDate() < b.getDate()) months -= 1;
    if (months < 0) { years -= 1; months += 12; }
    const parts = [];
    if (years > 0) parts.push(`${years}y`);
    if (months > 0) parts.push(`${months}m`);
    return parts.length ? parts.join(' ') : '<1m';
  };

  return (
    <View style={styles.card}>
      {pet.photo ? (
        <View style={styles.imageContainer}>
          <Image source={{ uri: pet.photo }} style={styles.image} resizeMode="cover" />
        </View>
      ) : (
        <View style={styles.imageContainer}>
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>🐾</Text>
          </View>
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.name}>{pet.name}</Text>
        <Text style={styles.breed}>{pet.breed || pet.species}</Text>
        {pet.birthDate && (
          <Text style={styles.detail}>Born: {format(new Date(pet.birthDate), 'MMM d, yyyy')}</Text>
        )}

        <View style={styles.statsRow}>
          <View style={styles.statChip}>
            <Text style={styles.statText}>⏳ {formatAge(pet.birthDate)}</Text>
          </View>
          <View style={styles.statChip}>
            <Text style={styles.statText}>🐶 {activityCount} act</Text>
          </View>
          <View style={styles.statChip}>
            <Text style={styles.statText}>🔔 {reminderCount}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 8,
    marginVertical: 6,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  imageContainer: {
    width: '100%',
    height: 180,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 10,
    backgroundColor: colors.border,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: { fontSize: 36 },
  info: { width: '100%', alignItems: 'flex-start' },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  breed: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  detail: { fontSize: 12, color: colors.textSecondary, marginTop: 6 },
  statsRow: { flexDirection: 'row', marginTop: 8, justifyContent: 'flex-start', flexWrap: 'wrap' },
  statChip: { backgroundColor: colors.primaryLight, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 16, marginRight: 8, borderWidth: 1, borderColor: colors.primary },
  statText: { color: colors.text, fontWeight: '600', fontSize: 12 },
});
