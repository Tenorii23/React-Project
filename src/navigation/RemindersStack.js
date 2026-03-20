import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import RemindersScreen from '../screens/RemindersScreen';
import AddEditReminderScreen from '../screens/AddEditReminderScreen';
import { useTheme } from '../context/ThemeContext';

const Stack = createStackNavigator();

export default function RemindersStack() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.onPrimary,
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen name="RemindersList" component={RemindersScreen} options={{ title: 'All Reminders' }} />
      <Stack.Screen name="AddEditReminder" component={AddEditReminderScreen} options={{ title: 'Reminder' }} />
    </Stack.Navigator>
  );
}
