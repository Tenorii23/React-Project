import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import PetListScreen from '../screens/PetListScreen';
import PetDetailScreen from '../screens/PetDetailScreen';
import AddEditPetScreen from '../screens/AddEditPetScreen';
import ActivityLogScreen from '../screens/ActivityLogScreen';
import AddEditActivityScreen from '../screens/AddEditActivityScreen';
import HistoryScreen from '../screens/HistoryScreen';
import { useTheme } from '../context/ThemeContext';

const Stack = createStackNavigator();

export default function PetsStack() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.onPrimary,
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen name="PetList" component={PetListScreen} options={{ title: 'My Pets' }} />
      <Stack.Screen name="PetDetail" component={PetDetailScreen} options={{ title: 'Pet Details' }} />
      <Stack.Screen name="AddEditPet" component={AddEditPetScreen} options={{ title: 'Add / Edit Pet' }} />
      <Stack.Screen name="ActivityLog" component={ActivityLogScreen} options={{ title: 'Activity Log' }} />
      <Stack.Screen name="AddEditActivity" component={AddEditActivityScreen} options={{ title: 'Activity' }} />
      <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'History' }} />
    </Stack.Navigator>
  );
}
