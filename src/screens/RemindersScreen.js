import React, { useContext, useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { PetContext } from '../context/PetContext';
import ReminderItem from '../components/ReminderItem';
import { useTheme } from '../context/ThemeContext';

export default function RemindersScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { reminders, updateReminder, deleteReminder, pets } = useContext(PetContext);
  const { petId, petName } = route.params || {};
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const [filterPetId, setFilterPetId] = useState(petId ? String(petId) : null);

  const filteredReminders = useMemo(() => {
    if (!filterPetId) return reminders;
    return reminders.filter(reminder => String(reminder.petId) === String(filterPetId));
  }, [reminders, filterPetId]);

  const sortedReminders = useMemo(() => {
    return [...filteredReminders].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  }, [filteredReminders]);

  const clearFilter = () => setFilterPetId(null);

  const filterPet = filterPetId ? pets.find(pet => String(pet.id) === String(filterPetId)) : null;

  const renderReminder = ({ item }) => (
    <ReminderItem
      reminder={item}
      onToggleComplete={() => updateReminder({ ...item, isCompleted: !item.isCompleted })}
      onEdit={() => navigation.navigate('AddEditReminder', { reminderId: item.id })}
      onDelete={() => deleteReminder(item.id)}
    />
  );

  return (
    <View style={styles.container}>
      {filterPet && (
        <View style={styles.filterBar}>
          <Text style={styles.filterText}>Showing reminders for {filterPet.name}</Text>
          <TouchableOpacity onPress={clearFilter}>
            <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={sortedReminders}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderReminder}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-off-outline" size={60} color={colors.textSecondary} />
            <Text style={styles.emptyText}>
              {filterPet ? `No reminders for ${filterPet.name}` : 'No reminders yet.'}
            </Text>
          </View>
        }
        contentContainerStyle={sortedReminders.length === 0 && { flex: 1, justifyContent: 'center' }}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddEditReminder', { petId: filterPetId })}
      >
        <Ionicons name="add" size={30} color={colors.onPrimary} />
      </TouchableOpacity>
    </View>
  );
}
const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  filterText: { fontSize: 14, color: colors.text, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  emptyContainer: { alignItems: 'center' },
  emptyText: { marginTop: 16, fontSize: 16, color: colors.textSecondary },
});
