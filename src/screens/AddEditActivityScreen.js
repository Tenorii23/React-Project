import React, { useState, useContext } from 'react';
import { Text, TextInput, StyleSheet, ScrollView, Alert, TouchableOpacity, Platform } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { PetContext } from '../context/PetContext';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import CustomButton from '../components/CustomButton';

export default function AddEditActivityScreen({ navigation, route }) {
  const { petId, activityId } = route.params || {};
  const normalizedRoutePetId = petId ? String(petId) : null;
  const { addActivity, updateActivity, activities, pets } = useContext(PetContext);
  const existing = activityId ? activities.find(a => String(a.id) === String(activityId)) : null;
  const { colors } = useTheme();
  const { settings } = useSettings();
  const styles = makeStyles(colors);

  const [selectedPetId, setSelectedPetId] = useState(
    existing?.petId ? String(existing.petId) : (normalizedRoutePetId || (pets[0]?.id ? String(pets[0].id) : '')),
  );
  const [type, setType] = useState(existing?.type || 'feeding');
  const [date, setDate] = useState(existing?.date ? new Date(existing.date) : new Date());
  const [details, setDetails] = useState(existing?.details || '');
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

    const input = window.prompt('Enter date (YYYY-MM-DD)', formatDateInputValue(date));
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

    setDate(prev => mergeDatePart(prev, parsedDate));
    return true;
  };

  const tryHandleWebTimeInput = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;

    const input = window.prompt('Enter time (HH:mm)', formatTimeInputValue(date));
    if (input == null) return true;

    const trimmed = input.trim();
    const match = trimmed.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
    if (!match) {
      Alert.alert('Invalid time', 'Use 24-hour HH:mm format.');
      return true;
    }

    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const parsedTime = new Date(date);
    parsedTime.setHours(hours, minutes, 0, 0);
    setDate(prev => mergeTimePart(prev, parsedTime));
    return true;
  };

  const handleSave = async () => {
    if (!selectedPetId) {
      Alert.alert('Validation', 'Please select a pet for this activity.');
      return;
    }

    const activityData = {
      petId: selectedPetId,
      type,
      date: date.toISOString(),
      details,
    };
    if (existing) {
      await updateActivity({ ...activityData, id: existing.id });
    } else {
      await addActivity(activityData);
    }
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.label}>Pet *</Text>
      <Picker selectedValue={selectedPetId} onValueChange={setSelectedPetId} style={styles.picker}>
        {pets.length === 0 ? (
          <Picker.Item label="No pets available" value="" />
        ) : (
          pets.map(petItem => (
            <Picker.Item key={petItem.id} label={petItem.name} value={String(petItem.id)} />
          ))
        )}
      </Picker>

      <Text style={styles.label}>Activity Type</Text>
      <Picker selectedValue={type} onValueChange={setType} style={styles.picker}>
        <Picker.Item label="Feeding" value="feeding" />
        <Picker.Item label="Walk" value="walk" />
        <Picker.Item label="Vet Visit" value="vet" />
        <Picker.Item label="Medication" value="medication" />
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
        <Text style={styles.dateText}>{date.toLocaleDateString()}</Text>
      </TouchableOpacity>
      {showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          onChange={(event, selected) => {
            setShowDatePicker(false);
            if (event?.type === 'dismissed' || !selected) return;
            setDate(prev => mergeDatePart(prev, selected));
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
          {date.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            hour12: !settings.use24HourTime,
          })}
        </Text>
      </TouchableOpacity>
      {showTimePicker && (
        <DateTimePicker
          value={date}
          mode="time"
          is24Hour={settings.use24HourTime}
          onChange={(event, selected) => {
            setShowTimePicker(false);
            if (event?.type === 'dismissed' || !selected) return;
            setDate(prev => mergeTimePart(prev, selected));
          }}
        />
      )}

      <Text style={styles.label}>Details (optional)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={details}
        onChangeText={setDetails}
        placeholder="e.g., 2 cups of food, 30 min walk"
        placeholderTextColor={colors.textSecondary}
        multiline
      />

      <CustomButton
        title={existing ? 'Update Activity' : 'Add Activity'}
        onPress={handleSave}
        disabled={pets.length === 0}
        style={styles.saveButton}
      />
      {pets.length === 0 ? <Text style={styles.helperText}>Add a pet first to log activities.</Text> : null}
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: colors.surface },
  label: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8, color: colors.text },
  picker: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: colors.background,
    color: colors.text,
  },
  dateButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    backgroundColor: colors.background,
  },
  dateText: { color: colors.text },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  saveButton: { marginTop: 12, marginBottom: 20 },
  helperText: { marginTop: -8, marginBottom: 16, color: colors.textSecondary, fontSize: 13 },
});
