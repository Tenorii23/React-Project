import React, { useState, useContext, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Image, TouchableOpacity, Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { PetContext } from '../context/PetContext';
import { useTheme } from '../context/ThemeContext';
import CustomButton from '../components/CustomButton';

export default function AddEditPetScreen({ navigation, route }) {
  const { addPet, updatePet, pets } = useContext(PetContext);
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const petId = route.params?.petId ? String(route.params.petId) : null;
  const existingPet = petId ? pets.find(p => String(p.id) === petId) : null;

  const [name, setName] = useState(existingPet?.name || '');
  const [species, setSpecies] = useState(existingPet?.species || 'dog');
  const [breed, setBreed] = useState(existingPet?.breed || '');
  const [birthDate, setBirthDate] = useState(existingPet?.birthDate ? new Date(existingPet.birthDate) : new Date());
  const [photo, setPhoto] = useState(existingPet?.photo || null);
  const [notes, setNotes] = useState(existingPet?.notes || '');
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    if (!existingPet) return;
    setName(existingPet.name || '');
    setSpecies(existingPet.species || 'dog');
    setBreed(existingPet.breed || '');
    setBirthDate(existingPet.birthDate ? new Date(existingPet.birthDate) : new Date());
    setPhoto(existingPet.photo || null);
    setNotes(existingPet.notes || '');
  }, [existingPet?.id]);

  const formatDateInputValue = (dateValue) => {
    const year = dateValue.getFullYear();
    const month = String(dateValue.getMonth() + 1).padStart(2, '0');
    const day = String(dateValue.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const tryHandleWebBirthDateInput = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;

    const input = window.prompt('Enter birth date (YYYY-MM-DD)', formatDateInputValue(birthDate));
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

    const nextBirthDate = new Date(birthDate);
    nextBirthDate.setFullYear(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate());
    setBirthDate(nextBirthDate);
    return true;
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Camera permission is required to take a photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation', 'Pet name is required');
      return;
    }
    if (petId && !existingPet) {
      Alert.alert('Please wait', 'Pet data is still loading. Try again in a second.');
      return;
    }
    const petData = {
      name,
      species,
      breed,
      birthDate: birthDate.toISOString(),
      photo,
      notes,
    };
    if (existingPet) {
      await updatePet({ ...petData, id: String(existingPet.id) });
    } else {
      await addPet(petData);
    }
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.imagePicker}>
        <TouchableOpacity onPress={pickImage}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.image} />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderText}>Add Photo</Text>
            </View>
          )}
        </TouchableOpacity>
        <View style={styles.photoActions}>
          <TouchableOpacity style={styles.photoButton} onPress={pickImage}>
            <Text style={styles.photoButtonText}>Choose</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
            <Text style={styles.photoButtonText}>Camera</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.label}>Name *</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Pet's name"
        placeholderTextColor={colors.textSecondary}
      />

      <Text style={styles.label}>Species</Text>
      <View style={styles.row}>
        <TouchableOpacity onPress={() => setSpecies('dog')} style={[styles.speciesButton, species === 'dog' && styles.selected]}>
          <Text style={[styles.speciesText, species === 'dog' && styles.selectedSpeciesText]}>Dog</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setSpecies('cat')} style={[styles.speciesButton, species === 'cat' && styles.selected]}>
          <Text style={[styles.speciesText, species === 'cat' && styles.selectedSpeciesText]}>Cat</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setSpecies('other')} style={[styles.speciesButton, species === 'other' && styles.selected]}>
          <Text style={[styles.speciesText, species === 'other' && styles.selectedSpeciesText]}>Other</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Breed</Text>
      <TextInput
        style={styles.input}
        value={breed}
        onChangeText={setBreed}
        placeholder="Breed (optional)"
        placeholderTextColor={colors.textSecondary}
      />

      <Text style={styles.label}>Birth Date</Text>
      <TouchableOpacity
        onPress={() => {
          if (tryHandleWebBirthDateInput()) return;
          setShowDatePicker(true);
        }}
        style={styles.dateButton}
      >
        <Text style={styles.dateText}>{birthDate.toDateString()}</Text>
      </TouchableOpacity>
      {showDatePicker && (
        <DateTimePicker
          value={birthDate}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);
            if (event?.type === 'dismissed' || !selectedDate) return;
            const nextBirthDate = new Date(birthDate);
            nextBirthDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            setBirthDate(nextBirthDate);
          }}
        />
      )}

      <Text style={styles.label}>Notes</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={notes}
        onChangeText={setNotes}
        placeholder="Additional notes..."
        placeholderTextColor={colors.textSecondary}
        multiline
        numberOfLines={4}
      />

      <CustomButton
        title={existingPet ? 'Update Pet' : 'Add Pet'}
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
    backgroundColor: colors.surface,
    color: colors.text,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  imagePicker: { alignItems: 'center', marginBottom: 16 },
  image: { width: 120, height: 120, borderRadius: 60 },
  placeholder: { width: 120, height: 120, borderRadius: 60, backgroundColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  placeholderText: { color: colors.textSecondary },
  photoActions: { flexDirection: 'row', marginTop: 8 },
  photoButton: { paddingVertical: 8, paddingHorizontal: 14, backgroundColor: colors.primary, borderRadius: 8, marginHorizontal: 6 },
  photoButtonText: { color: colors.onPrimary, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-around' },
  speciesButton: { padding: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 20, minWidth: 70, alignItems: 'center' },
  speciesText: { color: colors.text, fontWeight: '500' },
  selectedSpeciesText: { color: colors.onPrimary },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  dateButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, backgroundColor: colors.background },
  dateText: { color: colors.text },
  saveButton: { marginTop: 12, marginBottom: 20 },
});
