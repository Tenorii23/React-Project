import React, { useContext } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PetContext } from '../context/PetContext';
import { useTheme } from '../context/ThemeContext';
import PetCard from '../components/PetCard';

export default function PetListScreen({ navigation }) {
  const { pets, loading } = useContext(PetContext);
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const renderPet = ({ item }) => (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => navigation.navigate('PetDetail', { petId: item.id })}
      style={styles.itemWrapper}
    >
      <PetCard pet={item} />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={pets}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={styles.column}
        renderItem={renderPet}
        ListEmptyComponent={<Text style={styles.empty}>No pets yet. Add one!</Text>}
        contentContainerStyle={pets.length === 0 && styles.emptyContainer}
      />
      <TouchableOpacity
        style={[styles.fab, styles.activityFab]}
        onPress={() => navigation.navigate('AddEditActivity')}
        activeOpacity={0.9}
      >
        <Ionicons name="clipboard-outline" size={24} color={colors.onAccent} />
      </TouchableOpacity>
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => navigation.navigate('AddEditPet')}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={30} color={colors.onPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingVertical: 8 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: colors.textSecondary },
  emptyContainer: { flex: 1, justifyContent: 'center' },
  column: { justifyContent: 'space-between', paddingHorizontal: 12 },
  itemWrapper: { flex: 1, marginVertical: 8, marginHorizontal: 6 },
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
  activityFab: {
    bottom: 88,
    backgroundColor: colors.accent,
  },
  empty: { textAlign: 'center', fontSize: 16, color: colors.textSecondary },
});
