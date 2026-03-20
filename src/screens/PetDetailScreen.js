import React, { useContext, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, Image, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PetContext } from '../context/PetContext';
import { useTheme } from '../context/ThemeContext';

export default function PetDetailScreen({ navigation, route }) {
  const { petId } = route.params;
  const normalizedPetId = String(petId);
  const { pets, deletePet, activities, reminders } = useContext(PetContext);
  const pet = pets.find(p => String(p.id) === normalizedPetId);
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const recentActivities = useMemo(() => {
    return activities
      .filter(a => String(a.petId) === normalizedPetId)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 3);
  }, [activities, normalizedPetId]);

  const petReminderCount = useMemo(
    () => reminders.filter(r => String(r.petId) === normalizedPetId).length,
    [reminders, normalizedPetId],
  );

  const handleDelete = () => {
    const performDelete = async () => {
      try {
        await deletePet(petId);
        if (navigation.canGoBack()) {
          navigation.goBack();
        } else {
          navigation.navigate('PetList');
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to delete pet. Please try again.');
      }
    };

    if (Platform.OS === 'web') {
      const confirmed = typeof window !== 'undefined'
        ? window.confirm(`Are you sure you want to delete ${pet?.name}?`)
        : true;
      if (confirmed) {
        performDelete();
      }
      return;
    }

    Alert.alert(
      'Delete Pet',
      `Are you sure you want to delete ${pet?.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: performDelete,
        },
      ],
    );
  };

  if (!pet) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyStateText}>Pet not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        {pet.photo ? (
          <Image source={{ uri: pet.photo }} style={styles.photo} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name="paw" size={50} color={colors.text} />
          </View>
        )}
        <Text style={styles.name}>{pet.name}</Text>
        <Text style={styles.species}>
          {pet.species}
          {pet.breed ? ` - ${pet.breed}` : ''}
        </Text>
      </View>

      <View style={styles.stats}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{activities.filter(a => String(a.petId) === normalizedPetId).length}</Text>
          <Text style={styles.statLabel}>Activities</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{petReminderCount}</Text>
          <Text style={styles.statLabel}>Reminders</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('ActivityLog', { petId })}
          activeOpacity={0.85}
        >
          <Ionicons name="list-outline" size={18} color={colors.primary} />
          <Text style={styles.actionText}>Log</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('AddEditActivity', { petId })}
          activeOpacity={0.85}
        >
          <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.actionText}>Add</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('History', { petId })}
          activeOpacity={0.85}
        >
          <Ionicons name="bar-chart-outline" size={18} color={colors.primary} />
          <Text style={styles.actionText}>History</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() =>
            navigation.navigate('Reminders', {
              screen: 'RemindersList',
              params: { petId, petName: pet.name },
            })
          }
          activeOpacity={0.85}
        >
          <Ionicons name="notifications-outline" size={18} color={colors.primary} />
          <Text style={styles.actionText}>Reminders</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Activities</Text>
        {recentActivities.length === 0 ? (
          <Text style={styles.emptyText}>No activities yet.</Text>
        ) : (
          recentActivities.map(act => (
            <View key={act.id} style={styles.activityItem}>
              <Text style={styles.activityType}>{act.type}</Text>
              <Text style={styles.activityDate}>{new Date(act.date).toLocaleDateString()}</Text>
            </View>
          ))
        )}
        <TouchableOpacity onPress={() => navigation.navigate('ActivityLog', { petId })} activeOpacity={0.8}>
          <Text style={styles.viewAll}>View All</Text>
        </TouchableOpacity>
      </View>

      {pet.notes ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notes</Text>
          <Text style={styles.notes}>{pet.notes}</Text>
        </View>
      ) : null}

      <TouchableOpacity
        style={styles.editButton}
        onPress={() => navigation.navigate('AddEditPet', { petId })}
        activeOpacity={0.9}
      >
        <Text style={styles.editButtonText}>Edit Pet</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.9}>
        <Text style={styles.deleteButtonText}>Delete Pet</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 12,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
  },
  species: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 4,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    backgroundColor: colors.surface,
    marginTop: 8,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
  },
  statLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    padding: 8,
    backgroundColor: colors.surface,
    marginTop: 8,
  },
  actionButton: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    minWidth: 76,
    alignItems: 'center',
    borderRadius: 10,
    gap: 4,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  section: {
    backgroundColor: colors.surface,
    padding: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: colors.text,
  },
  activityItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  activityType: {
    fontSize: 16,
    textTransform: 'capitalize',
    color: colors.text,
  },
  activityDate: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    padding: 16,
  },
  viewAll: {
    textAlign: 'center',
    color: colors.primary,
    marginTop: 8,
    fontWeight: '600',
  },
  notes: {
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },
  editButton: {
    backgroundColor: colors.primary,
    padding: 13,
    margin: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  editButtonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: colors.error,
    padding: 13,
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: colors.onError,
    fontSize: 16,
    fontWeight: '600',
  },
  emptyStateText: {
    color: colors.textSecondary,
  },
});
