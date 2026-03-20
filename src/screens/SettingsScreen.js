import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, LayoutAnimation, Platform, UIManager, Switch, Share, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { PetContext } from '../context/PetContext';

export default function SettingsScreen() {
  const { themeName, themes, setTheme, colors } = useTheme();
  const { settings, updateSetting } = useSettings();
  const { pets, activities, reminders, restoreAllData } = useContext(PetContext);
  const [open, setOpen] = useState(false);
  const styles = makeStyles(colors);

  useEffect(() => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  const handleExport = async () => {
    const exportData = {
      settings,
      pets,
      activities,
      reminders,
    };

    const fileName = `pet-planner-backup-${Date.now()}.json`;
    const fileUri = `${FileSystem.documentDirectory}${fileName}`;

    try {
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(exportData, null, 2), {
        encoding: FileSystem.EncodingType.UTF8,
      });

      await Share.share({
        url: fileUri,
        title: 'Pet Planner Backup',
      });
    } catch (e) {
      Alert.alert('Export failed', 'Unable to export data.');
    }
  };

  const handleImportFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
      if (res.type !== 'success' || !res.uri) return;

      const fileContents = await FileSystem.readAsStringAsync(res.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const parsed = JSON.parse(fileContents);

      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');

      if (parsed.settings && typeof parsed.settings === 'object') {
        Object.entries(parsed.settings).forEach(([k, v]) => {
          updateSetting(k, v);
        });
      }

      await restoreAllData({
        pets: Array.isArray(parsed.pets) ? parsed.pets : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      });

      Alert.alert('Import complete', 'Data has been restored.');
    } catch (e) {
      Alert.alert('Import failed', 'Please make sure the file is valid JSON and matches the expected format.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>General</Text>
      <Text style={styles.subtitle}>Settings that affect app behavior</Text>

      <View style={styles.settingRow}>
        <View style={styles.settingInfo}>
          <Text style={[styles.optionTitle, { color: colors.text }]}>Notifications</Text>
          <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Enable reminders and alerts</Text>
        </View>
        <Switch
          value={settings.notificationsEnabled}
          onValueChange={(value) => updateSetting('notificationsEnabled', value)}
          trackColor={{ false: colors.border, true: colors.primary }}
          thumbColor={settings.notificationsEnabled ? colors.primary : colors.surface}
        />
      </View>

      <View style={styles.settingRow}>
        <View style={styles.settingInfo}>
          <Text style={[styles.optionTitle, { color: colors.text }]}>24â€‘hour time</Text>
          <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Use 24â€‘hour time format</Text>
        </View>
        <Switch
          value={settings.use24HourTime}
          onValueChange={(value) => updateSetting('use24HourTime', value)}
          trackColor={{ false: colors.border, true: colors.primary }}
          thumbColor={settings.use24HourTime ? colors.primary : colors.surface}
        />
      </View>

      <Text style={styles.title}>Import / Export</Text>
      <Text style={styles.subtitle}>Save a backup or restore from JSON</Text>

      <View style={styles.settingRow}>
        <View style={styles.settingInfo}>
          <Text style={[styles.optionTitle, { color: colors.text }]}>Export data</Text>
          <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Create a JSON backup you can share</Text>
        </View>
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.primary }]} onPress={handleExport}>
          <Text style={styles.actionButtonText}>Export</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.settingRow}>
        <View style={styles.settingInfo}>
          <Text style={[styles.optionTitle, { color: colors.text }]}>Import data</Text>
          <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Select a JSON backup file to restore</Text>
        </View>
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.primary }]} onPress={handleImportFile}>
          <Text style={styles.actionButtonText}>Import</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>Appearance</Text>
      <Text style={styles.subtitle}>Choose a color scheme</Text>

      <TouchableOpacity
        style={[styles.dropdownToggle, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          setOpen(o => !o);
        }}
        activeOpacity={0.8}
      >
        <View style={styles.dropdownLabel}>
          <Text style={[styles.optionTitle, { color: colors.text }]}>{themeName.charAt(0).toUpperCase() + themeName.slice(1)}</Text>
          <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Tap to change</Text>
        </View>
        <Text style={[styles.dropdownChevron, { color: colors.textSecondary }]}>{open ? 'â–²' : 'â–¼'}</Text>
      </TouchableOpacity>

      {open && (
        <View style={styles.options}>
          {Object.keys(themes).map(key => {
            const t = themes[key];
            const active = key === themeName;
            return (
              <TouchableOpacity
                key={key}
                style={[styles.option, active && { borderColor: colors.primary, borderWidth: 2 }]}
                onPress={() => {
                  setTheme(key);
                  setOpen(false);
                }}
              >
                <View style={styles.preview}>
                  <View style={[styles.navPreview, { backgroundColor: t.primary }]} />
                  <View style={[styles.cardPreview, { backgroundColor: t.surface, borderColor: t.border }]}> 
                    <Text style={[styles.cardTitle, { color: t.text }]} numberOfLines={1}>{key.charAt(0).toUpperCase() + key.slice(1)} preview</Text>
                    <View style={[styles.chipsRow]}>
                      <View style={[styles.previewChip, { backgroundColor: t.primaryLight, borderColor: t.primary }]}>
                        <Text style={{ color: t.text, fontSize: 11 }}>â³ 2m</Text>
                      </View>
                      <View style={[styles.previewChip, { backgroundColor: t.primaryLight, borderColor: t.primary }]}>
                        <Text style={{ color: t.text, fontSize: 11 }}>ðŸ¶ 4</Text>
                      </View>
                    </View>
                  </View>
                </View>
                <View style={styles.optionInfo}>
                  <Text style={[styles.optionTitle, { color: colors.text }]}>{key.charAt(0).toUpperCase() + key.slice(1)}</Text>
                  <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>Primary: {t.primary}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { padding: 16, backgroundColor: colors.background, minHeight: '100%' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 8, color: colors.text },
  subtitle: { color: colors.textSecondary, marginBottom: 12 },
  options: {},
  option: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, backgroundColor: colors.surface, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  active: { borderWidth: 2 },
  swatch: { width: 48, height: 48, borderRadius: 8, marginRight: 12 },
  preview: { width: 120, marginRight: 12 },
  navPreview: { height: 28, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  cardPreview: { padding: 8, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, borderWidth: 1 },
  cardTitle: { fontSize: 12, fontWeight: '700' },
  chipsRow: { flexDirection: 'row', marginTop: 6 },
  previewChip: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 12, marginRight: 6, borderWidth: 1 },
  optionInfo: {},
  optionTitle: { fontWeight: '700' },
  optionDesc: { fontSize: 12 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: 10,
  },
  settingInfo: {
    flex: 1,
    marginRight: 12,
  },
  actionButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  actionButtonText: {
    color: colors.onPrimary,
    fontWeight: '700',
  },
  dropdownToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  dropdownLabel: {
    flex: 1,
    marginRight: 12,
  },
  dropdownChevron: {
    fontSize: 18,
    lineHeight: 20,
  },
});


