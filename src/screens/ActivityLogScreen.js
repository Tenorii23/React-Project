import React, { useContext, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PetContext } from '../context/PetContext';
import ActivityItem from '../components/ActivityItem';
import { useTheme } from '../context/ThemeContext';

export default function ActivityLogScreen({ navigation, route }) {
  const { petId } = route.params;
  const { activities } = useContext(PetContext);
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  
  const petActivities = useMemo(() => {
    return activities
      .filter(a => a.petId === petId)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [activities, petId]);

  const renderActivity = ({ item }) => (
    <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('AddEditActivity', { activityId: item.id, petId })}>
      <ActivityItem activity={item} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={petActivities}
        keyExtractor={(item) => item.id}
        renderItem={renderActivity}
        ListEmptyComponent={<Text style={styles.empty}>No activities logged yet.</Text>}
        contentContainerStyle={petActivities.length === 0 && styles.emptyContainer}
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddEditActivity', { petId })}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={30} color={colors.onPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  emptyContainer: { flex: 1, justifyContent: 'center' },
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
  empty: { textAlign: 'center', fontSize: 16, color: colors.textSecondary },
});
