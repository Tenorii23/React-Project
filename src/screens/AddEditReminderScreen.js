import React, { useState, useContext } from 'react';
import { Text, TextInput, StyleSheet, ScrollView, Alert, TouchableOpacity, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { useRoute, useNavigation } from '@react-navigation/native';
import { PetContext } from '../context/PetContext';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import CustomButton from '../components/CustomButton';

export default function AddEditReminderScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { reminderId, petId: passedPetId } = route.params || {};
  const { reminders, addReminder, updateReminder, pets } = useContext(PetContext);
  const existing = reminderId ? reminders.find(r => String(r.id) === String(reminderId)) : null;
  const { colors } = useTheme();
  const { settings } = useSettings();
  const styles = makeStyles(colors);

  const [title, setTitle] = useState(existing?.title || '');
  const [type, setType] = useState(existing?.type || 'vet');
  const [dueDate, setDueDate] = useState(existing?.dueDate ? new Date(existing.dueDate) : new Date());
  const [petId, setPetId] = useState(
    existing?.petId ? String(existing.petId) : (passedPetId ? String(passedPetId) : (pets[0]?.id ? String(pets[0].id) : '')),
  );
  const [notes, setNotes] = useState(existing?.notes || '');
  const [repeat, setRepeat] = useState(existing?.recurrence || existing?.repeat || 'none');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const mergeDatePart = (baseDate, pickedDate) => {
    const merged = new Date(baseDate);
    merged.setFullYear(pickedDate.getFullYear(), pickedDate.getMonth(), pickedDate.getDate());
    return merged;
  };

  const mergeTimePart = (baseDate, pickedTime) => {
    const merged = new Date(baseDate);
    merged.setHours(pickedTime.getHours(), pickedTime.getMinutes(), 0, 0);
    return merged;
  };

  const formatDateInputValue = (dateValue) => {
    const year = dateValue.getFullYear();
    const month = String(dateValue.getMonth() + 1).padStart(2, '0');
    const day = String(dateValue.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatTimeInputValue = (dateValue) => {
    const hours = String(dateValue.getHours()).padStart(2, '0');
    const minutes = String(dateValue.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const tryHandleWebDateInput = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;

    const input = window.prompt('Enter date (YYYY-MM-DD)', formatDateInputValue(dueDate));
    if (input == null) return true;

    const trimmed = input.trim();
    const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
      Alert.alert('Invalid date', 'Use YYYY-MM-DD format.');
      return true;
    }

    const year = Number(match[1]);
    const monthIndex = Number(match[2]) - 1;
    const day = Number(match[3]);
    const parsedDate = new Date(year, monthIndex, day);
    if (
      parsedDate.getFullYear() !== year ||
      parsedDate.getMonth() !== monthIndex ||
      parsedDate.getDate() !== day
    ) {
      Alert.alert('Invalid date', 'Please enter a real calendar date.');
      return true;
    }

    setDueDate(prev => mergeDatePart(prev, parsedDate));
    return true;
  };

  const tryHandleWebTimeInput = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;

    const input = window.prompt('Enter time (HH:mm)', formatTimeInputValue(dueDate));
    if (input == null) return true;

    const trimmed = input.trim();
    const match = trimmed.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
    if (!match) {
      Alert.alert('Invalid time', 'Use 24-hour HH:mm format.');
      return true;
    }

    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const parsedTime = new Date(dueDate);
    parsedTime.setHours(hours, minutes, 0, 0);
    setDueDate(prev => mergeTimePart(prev, parsedTime));
    return true;
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation', 'Title is required');
      return;
    }
    if (!petId) {
      Alert.alert('Validation', 'Please select a pet');
      return;
    }
    const reminderData = {
      title,
      type,
      dueDate: dueDate.toISOString(),
      petId,
      notes,
      recurrence: repeat,
      repeat,
      isCompleted: existing?.isCompleted || false,
    };
    if (existing) {
      await updateReminder({ ...reminderData, id: existing.id });
    } else {
      await addReminder(reminderData);
    }
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.label}>Title *</Text>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholder="e.g., Vet appointment"
        placeholderTextColor={colors.textSecondary}
      />

      <Text style={styles.label}>Pet *</Text>
      <Picker selectedValue={petId} onValueChange={setPetId} style={styles.picker}>
        {pets.map(pet => (
          <Picker.Item key={pet.id} label={pet.name} value={String(pet.id)} />
        ))}
      </Picker>

      <Text style={styles.label}>Type</Text>
      <Picker selectedValue={type} onValueChange={setType} style={styles.picker}>
        <Picker.Item label="Vet" value="vet" />
        <Picker.Item label="Medication" value="medication" />
        <Picker.Item label="Grooming" value="grooming" />
        <Picker.Item label="Other" value="other" />
      </Picker>

      <Text style={styles.label}>Date & Time</Text>
      <TouchableOpacity
        onPress={() => {
          if (tryHandleWebDateInput()) return;
          setShowDatePicker(true);
        }}
        style={styles.dateButton}
      >
        <Text style={styles.dateText}>{dueDate.toLocaleDateString()}</Text>
      </TouchableOpacity>
      {showDatePicker && (
        <DateTimePicker
          value={dueDate}
          mode="date"
          onChange={(event, selected) => {
            setShowDatePicker(false);
            if (event?.type === 'dismissed' || !selected) return;
            setDueDate(prev => mergeDatePart(prev, selected));
          }}
        />
      )}

      <TouchableOpacity
        onPress={() => {
          if (tryHandleWebTimeInput()) return;
          setShowTimePicker(true);
        }}
        style={styles.dateButton}
      >
        <Text style={styles.dateText}>
          {dueDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: !settings.use24HourTime })}
        </Text>
      </TouchableOpacity>
      {showTimePicker && (
        <DateTimePicker
          value={dueDate}
          mode="time"
          is24Hour={settings.use24HourTime}
          onChange={(event, selected) => {
            setShowTimePicker(false);
            if (event?.type === 'dismissed' || !selected) return;
            setDueDate(prev => mergeTimePart(prev, selected));
          }}
        />
      )}

      <Text style={styles.label}>Repeat</Text>
      <Picker selectedValue={repeat} onValueChange={setRepeat} style={styles.picker}>
        <Picker.Item label="None" value="none" />
        <Picker.Item label="Daily" value="daily" />
        <Picker.Item label="Weekly" value="weekly" />
        <Picker.Item label="Monthly" value="monthly" />
      </Picker>

      <Text style={styles.label}>Notes (optional)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={notes}
        onChangeText={setNotes}
        placeholder="Additional details..."
        placeholderTextColor={colors.textSecondary}
        multiline
        numberOfLines={3}
      />

      <CustomButton
        title={existing ? 'Update Reminder' : 'Add Reminder'}
        onPress={handleSave}
        style={styles.saveButton}
      />
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: colors.surface },
  label: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8, color: colors.text },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  picker: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: colors.background,
    color: colors.text,
  },
  dateButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 8, backgroundColor: colors.background },
  dateText: { color: colors.text },
  saveButton: { marginTop: 12, marginBottom: 20 },
});
