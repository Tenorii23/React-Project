import { format, formatDistance, isToday, isYesterday } from 'date-fns';

export const formatDate = (date) => format(new Date(date), 'MMM dd, yyyy');
export const formatTime = (date) => format(new Date(date), 'hh:mm a');
export const formatRelative = (date) => formatDistance(new Date(date), new Date(), { addSuffix: true });
export const isTodayOrYesterday = (date) => {
  const d = new Date(date);
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return formatDate(d);
};