import React, { createContext, useState, useEffect } from 'react';
import { getPets, savePets, getActivities, saveActivities, getReminders, saveReminders } from '../utils/storage';
import { useSettings } from './SettingsContext';
import { useAuth } from './AuthContext';
import { scheduleReminder, cancelReminder } from '../utils/notifications';

export const PetContext = createContext();

const RECURRING_LOOKAHEAD_DAYS = 45;
const DAY_MS = 24 * 60 * 60 * 1000;

const createReminderId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const getReminderTime = (dueDate) => {
  const timestamp = new Date(dueDate).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
};

const getRecurrence = (reminder) => reminder?.recurrence || reminder?.repeat || 'none';

const getNextRecurringDate = (date, recurrence) => {
  const next = new Date(date);
  if (recurrence === 'daily') {
    next.setDate(next.getDate() + 1);
    return next;
  }
  if (recurrence === 'weekly') {
    next.setDate(next.getDate() + 7);
    return next;
  }
  if (recurrence === 'monthly') {
    next.setMonth(next.getMonth() + 1);
    return next;
  }
  return null;
};

const hydrateRecurringReminders = (rawReminders = []) => {
  let changed = false;

  const normalized = rawReminders.map((reminder) => {
    const { seriesId: previousSeriesId, ...baseReminder } = reminder;
    const recurrence = getRecurrence(reminder);
    const normalizedId = reminder?.id ? String(reminder.id) : createReminderId();
    const normalizedReminder = {
      ...baseReminder,
      id: normalizedId,
      recurrence,
      repeat: recurrence,
      ...(recurrence !== 'none' ? { seriesId: previousSeriesId || normalizedId } : {}),
    };

    if (
      reminder.id !== normalizedReminder.id ||
      reminder.recurrence !== normalizedReminder.recurrence ||
      reminder.repeat !== normalizedReminder.repeat ||
      (recurrence !== 'none' && previousSeriesId !== normalizedReminder.seriesId) ||
      (recurrence === 'none' && previousSeriesId != null)
    ) {
      changed = true;
    }

    return normalizedReminder;
  });

  const recurringSeries = new Map();
  normalized.forEach((reminder) => {
    if (reminder.recurrence === 'none') return;
    const seriesId = reminder.seriesId || reminder.id;
    if (!seriesId) return;
    if (!recurringSeries.has(seriesId)) recurringSeries.set(seriesId, []);
    recurringSeries.get(seriesId).push(reminder);
  });

  const generated = [];
  const horizon = Date.now() + RECURRING_LOOKAHEAD_DAYS * DAY_MS;

  recurringSeries.forEach((seriesReminders) => {
    const sorted = [...seriesReminders].sort((a, b) => (getReminderTime(a.dueDate) ?? 0) - (getReminderTime(b.dueDate) ?? 0));
    if (sorted.length === 0) return;

    const template = sorted[sorted.length - 1];
    let cursorTime = getReminderTime(template.dueDate);
    if (cursorTime == null) return;

    const existingTimes = new Set(
      sorted
        .map(item => getReminderTime(item.dueDate))
        .filter(time => time != null),
    );

    while (cursorTime <= horizon) {
      const nextDate = getNextRecurringDate(new Date(cursorTime), template.recurrence);
      if (!nextDate) break;

      const nextTime = nextDate.getTime();
      if (!Number.isFinite(nextTime) || nextTime > horizon) break;

      if (!existingTimes.has(nextTime)) {
        generated.push({
          ...template,
          id: createReminderId(),
          dueDate: nextDate.toISOString(),
          isCompleted: false,
          recurrence: template.recurrence,
          repeat: template.recurrence,
          seriesId: template.seriesId || template.id,
        });
        existingTimes.add(nextTime);
      }

      cursorTime = nextTime;
    }
  });

  if (generated.length > 0) changed = true;

  const hydrated = [...normalized, ...generated].sort(
    (a, b) => (getReminderTime(a.dueDate) ?? Number.MAX_SAFE_INTEGER) - (getReminderTime(b.dueDate) ?? Number.MAX_SAFE_INTEGER),
  );

  return { reminders: hydrated, changed };
};

export const PetProvider = ({ children }) => {
  const { user } = useAuth();
  const { settings } = useSettings();
  const [pets, setPets] = useState([]);
  const [activities, setActivities] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setPets([]);
      setActivities([]);
      setReminders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    loadAllData(user.username);
  }, [user]);

  useEffect(() => {
    // Keep scheduled notifications in sync with reminders + notification toggle.
    const syncNotifications = async () => {
      const now = Date.now();

      if (settings.notificationsEnabled) {
        for (const reminder of reminders) {
          if (!reminder?.id) continue;
          await cancelReminder(String(reminder.id)).catch(() => {});
          if (reminder.dueDate && new Date(reminder.dueDate).getTime() > now) {
            await scheduleReminder(reminder).catch(() => {});
          }
        }
      } else {
        for (const reminder of reminders) {
          if (!reminder?.id) continue;
          await cancelReminder(String(reminder.id)).catch(() => {});
        }
      }
    };

    syncNotifications().catch(() => {});
  }, [settings.notificationsEnabled, reminders]);

  const loadAllData = async (userId) => {
    try {
      const [petsData, activitiesData, remindersData] = await Promise.all([
        getPets(userId),
        getActivities(userId),
        getReminders(userId),
      ]);
      const { reminders: hydratedReminders, changed } = hydrateRecurringReminders(remindersData);

      setPets(petsData);
      setActivities(activitiesData);
      setReminders(hydratedReminders);

      if (changed) {
        await saveReminders(hydratedReminders, userId);
      }
    } finally {
      setLoading(false);
    }
  };

  const reloadAllData = async () => {
    if (!user) return;
    setLoading(true);
    await loadAllData(user.username);
  };

  // Pets
  const addPet = async (pet) => {
    const newPet = { ...pet, id: Date.now().toString() };
    const updated = [...pets, newPet];
    setPets(updated);
    await savePets(updated, user?.username);
  };

  const updatePet = async (updatedPet) => {
    const normalizedUpdatedId = String(updatedPet.id);
    const normalizedUpdatedPet = { ...updatedPet, id: normalizedUpdatedId };
    const updated = pets.map(p => (
      String(p.id) === normalizedUpdatedId
        ? normalizedUpdatedPet
        : p
    ));
    setPets(updated);
    await savePets(updated, user?.username);
  };

  const deletePet = async (petId) => {
    const normalizedPetId = String(petId);

    // Delete the pet
    const updatedPets = pets.filter(p => String(p.id) !== normalizedPetId);
    setPets(updatedPets);
    await savePets(updatedPets, user?.username);

    // Delete related activities
    const updatedActivities = activities.filter(a => String(a.petId) !== normalizedPetId);
    setActivities(updatedActivities);
    await saveActivities(updatedActivities, user?.username);

    // Delete related reminders
    const deletedReminderIds = reminders
      .filter(r => String(r.petId) === normalizedPetId)
      .map(r => String(r.id));
    const updatedReminders = reminders.filter(r => String(r.petId) !== normalizedPetId);
    setReminders(updatedReminders);
    await saveReminders(updatedReminders, user?.username);

    await Promise.all(
      deletedReminderIds.map(id => cancelReminder(id).catch(() => {})),
    );
  };

  // Activities
  const addActivity = async (activity) => {
    const newActivity = { ...activity, id: Date.now().toString() };
    const updated = [...activities, newActivity];
    setActivities(updated);
    await saveActivities(updated, user?.username);
  };

  const updateActivity = async (updatedActivity) => {
    const updated = activities.map(a => a.id === updatedActivity.id ? updatedActivity : a);
    setActivities(updated);
    await saveActivities(updated, user?.username);
  };

  const deleteActivity = async (activityId) => {
    const updated = activities.filter(a => a.id !== activityId);
    setActivities(updated);
    await saveActivities(updated, user?.username);
  };

  const restoreAllData = async ({ pets: newPets = [], activities: newActivities = [], reminders: newReminders = [] }) => {
    setPets(newPets);
    setActivities(newActivities);
    setReminders(newReminders);
    await Promise.all([
      savePets(newPets, user?.username),
      saveActivities(newActivities, user?.username),
      saveReminders(newReminders, user?.username),
    ]);
  };

  // Reminders
  const addReminder = async (reminder) => {
    const { seriesId: incomingSeriesId, ...baseReminder } = reminder;
    const newReminderId = createReminderId();
    const recurrence = getRecurrence(baseReminder);
    const newReminder = {
      ...baseReminder,
      id: newReminderId,
      isCompleted: false,
      recurrence,
      repeat: recurrence,
      ...(recurrence !== 'none' ? { seriesId: incomingSeriesId || newReminderId } : {}),
    };

    const { reminders: updated } = hydrateRecurringReminders([...reminders, newReminder]);
    setReminders(updated);
    await saveReminders(updated, user?.username);

    if (settings.notificationsEnabled) {
      const due = new Date(newReminder.dueDate).getTime();
      if (due > Date.now()) {
        scheduleReminder(newReminder).catch(() => {});
      }
    }
  };

  const updateReminder = async (updatedReminder) => {
    const { seriesId: existingSeriesId, ...baseReminder } = updatedReminder;
    const recurrence = getRecurrence(baseReminder);
    const normalizedId = String(updatedReminder.id);
    const normalizedReminder = {
      ...baseReminder,
      id: normalizedId,
      recurrence,
      repeat: recurrence,
      ...(recurrence !== 'none' ? { seriesId: existingSeriesId || normalizedId } : {}),
    };
    const updated = reminders.map((reminder) => (
      String(reminder.id) === String(normalizedReminder.id)
        ? normalizedReminder
        : reminder
    ));
    const { reminders: hydratedUpdated } = hydrateRecurringReminders(updated);
    setReminders(hydratedUpdated);
    await saveReminders(hydratedUpdated, user?.username);

    // Reschedule (cancel + schedule) to keep notification in sync
    if (normalizedReminder.id) {
      await cancelReminder(String(normalizedReminder.id)).catch(() => {});
      if (settings.notificationsEnabled) {
        const due = new Date(normalizedReminder.dueDate).getTime();
        if (due > Date.now()) {
          scheduleReminder(normalizedReminder).catch(() => {});
        }
      }
    }
  };

  const deleteReminder = async (reminderId) => {
    const updated = reminders.filter(reminder => String(reminder.id) !== String(reminderId));
    setReminders(updated);
    await saveReminders(updated, user?.username);
    await cancelReminder(String(reminderId)).catch(() => {});
  };

  const markRemindersComplete = async (reminderIds = []) => {
    if (!Array.isArray(reminderIds) || reminderIds.length === 0) return;

    const idSet = new Set(reminderIds.map(id => String(id)));
    const updated = reminders.map((reminder) => (
      idSet.has(String(reminder.id))
        ? { ...reminder, isCompleted: true }
        : reminder
    ));

    const { reminders: hydratedUpdated } = hydrateRecurringReminders(updated);
    setReminders(hydratedUpdated);
    await saveReminders(hydratedUpdated, user?.username);

    await Promise.all(
      reminderIds.map(id => cancelReminder(String(id)).catch(() => {})),
    );
  };

  return (
    <PetContext.Provider value={{
      pets, activities, reminders, loading,
      addPet, updatePet, deletePet,
      addActivity, updateActivity, deleteActivity,
      addReminder, updateReminder, deleteReminder,
      markRemindersComplete, reloadAllData,
      restoreAllData,
    }}>
      {children}
    </PetContext.Provider>
  );
};
