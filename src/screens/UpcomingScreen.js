import React, { useCallback, useContext, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, SectionList, Alert, Platform, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Picker } from '@react-native-picker/picker';
import * as Calendar from 'expo-calendar';
import { format, isToday, isTomorrow } from 'date-fns';
import { PetContext } from '../context/PetContext';
import ReminderItem from '../components/ReminderItem';
import { useTheme } from '../context/ThemeContext';

const DAY_MS = 24 * 60 * 60 * 1000;
const UPCOMING_WINDOW_DAYS = 7;
const CALENDAR_MARKER = 'PetPlannerReminderId:';
const IOS_CALENDAR_EPOCH_MS = Date.UTC(2001, 0, 1);
const APP_CALENDAR_NAME = 'Pet Planner';

const getSectionTitle = (date) => {
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  const now = new Date();
  return date.getFullYear() === now.getFullYear()
    ? format(date, 'MMMM d')
    : format(date, 'MMMM d, yyyy');
};

const extractReminderIdFromNotes = (notes = '') => {
  const markerIndex = notes.indexOf(CALENDAR_MARKER);
  if (markerIndex < 0) return null;

  const markerValue = notes.slice(markerIndex + CALENDAR_MARKER.length);
  return markerValue.split('\n')[0].trim() || null;
};

const hasCalendarAccess = (permission) => Boolean(permission?.granted || permission?.status === 'granted');

export default function UpcomingScreen() {
  const navigation = useNavigation();
  const { reminders, updateReminder, deleteReminder, pets, markRemindersComplete, reloadAllData } = useContext(PetContext);
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const [filterPetId, setFilterPetId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [calendarSyncing, setCalendarSyncing] = useState(false);

  const petNameById = useMemo(() => (
    pets.reduce((acc, pet) => {
      acc[String(pet.id)] = pet.name;
      return acc;
    }, {})
  ), [pets]);

  const matchingReminders = useMemo(() => {
    const now = Date.now();
    const windowEnd = now + UPCOMING_WINDOW_DAYS * DAY_MS;
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return reminders
      .filter(reminder => !reminder.isCompleted)
      .filter((reminder) => {
        if (filterPetId === 'all') return true;
        return String(reminder.petId) === String(filterPetId);
      })
      .filter((reminder) => {
        if (!normalizedSearch) return true;
        const petName = petNameById[String(reminder.petId)] || '';
        const searchableText = `${reminder.title || ''} ${reminder.notes || ''} ${petName}`.toLowerCase();
        return searchableText.includes(normalizedSearch);
      })
      .map((reminder) => ({
        ...reminder,
        _dueTime: new Date(reminder.dueDate).getTime(),
      }))
      .filter((reminder) => Number.isFinite(reminder._dueTime))
      .filter((reminder) => {
        if (reminder._dueTime < now) return true;
        return reminder._dueTime <= windowEnd;
      })
      .sort((a, b) => a._dueTime - b._dueTime);
  }, [reminders, filterPetId, searchQuery, petNameById]);

  const overdueReminders = useMemo(() => {
    const now = Date.now();
    return matchingReminders.filter(reminder => reminder._dueTime < now);
  }, [matchingReminders]);

  const upcomingReminders = useMemo(() => {
    const now = Date.now();
    return matchingReminders.filter(reminder => reminder._dueTime >= now);
  }, [matchingReminders]);

  const sections = useMemo(() => {
    const builtSections = [];

    if (overdueReminders.length > 0) {
      builtSections.push({
        key: 'overdue',
        title: 'Overdue',
        kind: 'overdue',
        data: overdueReminders,
      });
    }

    const groupedByDay = upcomingReminders.reduce((acc, reminder) => {
      const date = new Date(reminder.dueDate);
      const key = format(date, 'yyyy-MM-dd');
      if (!acc[key]) {
        acc[key] = {
          key,
          title: getSectionTitle(date),
          kind: 'date',
          data: [],
        };
      }
      acc[key].data.push(reminder);
      return acc;
    }, {});

    const orderedDateSections = Object.values(groupedByDay)
      .sort((a, b) => new Date(a.key) - new Date(b.key));

    return [...builtSections, ...orderedDateSections];
  }, [overdueReminders, upcomingReminders]);

  const visibleReminderCount = overdueReminders.length + upcomingReminders.length;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reloadAllData?.();
    } finally {
      setRefreshing(false);
    }
  }, [reloadAllData]);

  const openCalendarApp = useCallback(async (focusTime) => {
    if (Platform.OS === 'web') {
      try {
        await Linking.openURL('https://calendar.google.com/calendar/u/0/r');
        return true;
      } catch (_error) {
        return false;
      }
    }

    if (Platform.OS === 'ios') {
      try {
        const secondsFromAppleEpoch = Math.floor((focusTime - IOS_CALENDAR_EPOCH_MS) / 1000);
        await Linking.openURL(`calshow:${secondsFromAppleEpoch}`);
        return true;
      } catch (_error) {
        // Continue to generic fallback below.
      }
    }

    if (Platform.OS === 'android') {
      try {
        await Linking.openURL(`content://com.android.calendar/time/${focusTime}`);
        return true;
      } catch (_error) {
        // Continue to generic fallback below.
      }
    }

    try {
      await Linking.openURL('https://calendar.google.com/calendar/u/0/r');
      return true;
    } catch (_error) {
      return false;
    }
  }, []);

  const getWritableCalendar = useCallback(async () => {
    const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);

    const existingWritable =
      calendars.find(calendar => calendar.allowsModifications) ||
      calendars.find(calendar => calendar.accessLevel === Calendar.CalendarAccessLevel.OWNER) ||
      calendars.find(calendar => calendar.accessLevel === Calendar.CalendarAccessLevel.EDITOR);

    if (existingWritable) return existingWritable;

    try {
      if (Platform.OS === 'ios') {
        const defaultCalendar = await Calendar.getDefaultCalendarAsync();
        const calendarId = await Calendar.createCalendarAsync({
          title: APP_CALENDAR_NAME,
          color: colors.primary,
          entityType: Calendar.EntityTypes.EVENT,
          sourceId: defaultCalendar.source.id,
          source: defaultCalendar.source,
          name: APP_CALENDAR_NAME,
          ownerAccount: 'personal',
          accessLevel: Calendar.CalendarAccessLevel.OWNER,
        });

        return { id: calendarId };
      }

      if (Platform.OS === 'android') {
        const calendarId = await Calendar.createCalendarAsync({
          title: APP_CALENDAR_NAME,
          color: colors.primary,
          entityType: Calendar.EntityTypes.EVENT,
          name: APP_CALENDAR_NAME,
          ownerAccount: 'personal',
          accessLevel: Calendar.CalendarAccessLevel.OWNER,
          source: { isLocalAccount: true, name: APP_CALENDAR_NAME, type: 'LOCAL' },
        });

        return { id: calendarId };
      }
    } catch (_error) {
      // Fall through to null below.
    }

    return null;
  }, [colors.primary]);

  const handleCalendarSync = useCallback(async () => {
    if (upcomingReminders.length === 0) {
      Alert.alert('No upcoming reminders', 'There are no upcoming reminders to export.');
      return;
    }

    if (Platform.OS === 'web') {
      const opened = await openCalendarApp(Date.now());
      if (!opened) {
        Alert.alert('Open failed', 'Could not open your calendar.');
      }
      return;
    }

    setCalendarSyncing(true);

    try {
      const permission = await Calendar.requestCalendarPermissionsAsync();
      if (!hasCalendarAccess(permission)) {
        Alert.alert('Permission needed', 'Calendar access is required to export reminders.');
        return;
      }

      const writableCalendar = await getWritableCalendar();
      if (!writableCalendar) {
        Alert.alert('No writable calendar', 'Please enable calendar write access or add a local calendar.');
        return;
      }

      const earliestTime = Math.min(...upcomingReminders.map(reminder => reminder._dueTime)) - DAY_MS;
      const latestTime = Math.max(...upcomingReminders.map(reminder => reminder._dueTime)) + DAY_MS;
      const existingEvents = await Calendar.getEventsAsync(
        [writableCalendar.id],
        new Date(earliestTime),
        new Date(latestTime),
      );

      const existingByReminderId = new Map();
      existingEvents.forEach((event) => {
        const reminderId = extractReminderIdFromNotes(event.notes || '');
        if (reminderId) {
          existingByReminderId.set(reminderId, event);
        }
      });

      let createdCount = 0;
      let updatedCount = 0;

      for (const reminder of upcomingReminders) {
        const dueDate = new Date(reminder.dueDate);
        const endDate = new Date(dueDate.getTime() + 30 * 60 * 1000);
        const petName = petNameById[String(reminder.petId)] || 'Unknown pet';
        const marker = `${CALENDAR_MARKER}${reminder.id}`;
        const eventNotes = [reminder.notes, marker].filter(Boolean).join('\n');
        const eventPayload = {
          title: `${reminder.title} (${petName})`,
          startDate: dueDate,
          endDate,
          notes: eventNotes,
        };

        const existingEvent = existingByReminderId.get(String(reminder.id));
        if (existingEvent?.id) {
          await Calendar.updateEventAsync(existingEvent.id, eventPayload);
          updatedCount += 1;
        } else {
          await Calendar.createEventAsync(writableCalendar.id, eventPayload);
          createdCount += 1;
        }
      }

      const didOpenCalendar = await openCalendarApp(upcomingReminders[0]._dueTime);

      Alert.alert(
        'Calendar synced',
        `${createdCount + updatedCount} reminder${createdCount + updatedCount === 1 ? '' : 's'} synced.${didOpenCalendar ? '' : ' Open your calendar app to view them.'}`,
      );
    } catch (_error) {
      Alert.alert('Sync failed', 'Could not export reminders to your calendar.');
    } finally {
      setCalendarSyncing(false);
    }
  }, [upcomingReminders, petNameById, openCalendarApp, getWritableCalendar]);

  const handleMarkAllComplete = useCallback(() => {
    const reminderIds = [...overdueReminders, ...upcomingReminders].map(reminder => reminder.id);
    if (reminderIds.length < 2) return;

    Alert.alert(
      'Mark all complete?',
      `This will complete ${reminderIds.length} reminders.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark All',
          style: 'destructive',
          onPress: async () => {
            await markRemindersComplete(reminderIds);
          },
        },
      ],
    );
  }, [overdueReminders, upcomingReminders, markRemindersComplete]);

  const renderReminder = ({ item, section }) => (
    <ReminderItem
      reminder={item}
      onToggleComplete={() => {
        const { _dueTime, ...baseReminder } = item;
        updateReminder({ ...baseReminder, isCompleted: !baseReminder.isCompleted });
      }}
      onEdit={() => navigation.navigate('Reminders', { screen: 'AddEditReminder', params: { reminderId: item.id } })}
      onDelete={() => deleteReminder(item.id)}
      itemStyle={section.kind === 'overdue' ? styles.overdueItem : null}
    />
  );

  const renderSectionHeader = ({ section }) => (
    <View style={[styles.sectionHeader, section.kind === 'overdue' && styles.overdueSectionHeader]}>
      <Text style={[styles.sectionTitle, section.kind === 'overdue' && styles.overdueSectionTitle]}>
        {section.title}
      </Text>
    </View>
  );

  const emptyMessage = searchQuery.trim()
    ? 'No reminders matched your search.'
    : filterPetId !== 'all'
      ? 'No reminders for this pet in the next 7 days.'
      : 'No overdue or upcoming reminders in the next 7 days.';

  return (
    <View style={styles.container}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderReminder}
        renderSectionHeader={renderSectionHeader}
        stickySectionHeadersEnabled={false}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={(
          <View>
            <View style={styles.topHeaderRow}>
              <Text style={styles.header}>Upcoming (next 7 days)</Text>
              {visibleReminderCount > 1 && (
                <TouchableOpacity style={styles.markAllButton} onPress={handleMarkAllComplete} activeOpacity={0.8}>
                  <Text style={styles.markAllText}>Mark All Complete</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.searchWrapper}>
              <Ionicons name="search" size={18} color={colors.textSecondary} />
              <TextInput
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search title, pet, or notes"
                placeholderTextColor={colors.textSecondary}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                  <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.filterRow}>
              <Text style={styles.filterLabel}>Filter by pet</Text>
              <TouchableOpacity
                style={[styles.calendarButton, calendarSyncing && styles.calendarButtonDisabled]}
                onPress={handleCalendarSync}
                disabled={calendarSyncing}
                activeOpacity={0.8}
              >
                <Ionicons name="calendar-outline" size={16} color={colors.onPrimary} />
                <Text style={styles.calendarButtonText}>{calendarSyncing ? 'Syncing...' : 'Open Calendar'}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.pickerWrap}>
              <Picker selectedValue={filterPetId} onValueChange={setFilterPetId} style={styles.picker}>
                <Picker.Item label="All pets" value="all" />
                {pets.map((pet) => (
                  <Picker.Item key={pet.id} label={pet.name} value={String(pet.id)} />
                ))}
              </Picker>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-clear" size={60} color={colors.textSecondary} />
            <Text style={styles.emptyText}>{emptyMessage}</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('Reminders', {
          screen: 'AddEditReminder',
          params: filterPetId !== 'all' ? { petId: filterPetId } : undefined,
        })}
      >
        <Ionicons name="add" size={30} color={colors.onPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { paddingBottom: 84 },
  topHeaderRow: {
    paddingHorizontal: 16,
    paddingTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  header: { fontSize: 18, fontWeight: '700', color: colors.text, flex: 1 },
  markAllButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  markAllText: { color: colors.onPrimary, fontSize: 12, fontWeight: '700' },
  searchWrapper: {
    marginHorizontal: 16,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 44,
  },
  searchInput: {
    flex: 1,
    marginHorizontal: 8,
    color: colors.text,
    fontSize: 15,
  },
  filterRow: {
    marginHorizontal: 16,
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  pickerWrap: {
    marginHorizontal: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    marginBottom: 6,
  },
  picker: { color: colors.text },
  calendarButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  calendarButtonDisabled: { opacity: 0.65 },
  calendarButtonText: { color: colors.onPrimary, fontSize: 12, fontWeight: '700' },
  sectionHeader: {
    marginTop: 10,
    marginHorizontal: 16,
    paddingVertical: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  overdueSectionHeader: {
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
    paddingLeft: 8,
  },
  overdueSectionTitle: {
    color: colors.error,
  },
  overdueItem: {
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
    backgroundColor: `${colors.error}12`,
  },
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
  emptyContainer: { alignItems: 'center', paddingHorizontal: 24, marginTop: 32 },
  emptyText: { marginTop: 16, fontSize: 16, color: colors.textSecondary },
});
