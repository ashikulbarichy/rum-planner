export function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  // Adjust so Monday is 0, Sunday is 6
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export function shiftWeek(date, weeksToShift) {
  const d = new Date(date);
  d.setDate(d.getDate() + weeksToShift * 7);
  return d;
}

export function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

export function getWeekHeader(date) {
  const startOfWeek = getStartOfWeek(date);
  const weekNum = getWeekNumber(startOfWeek);
  const monthName = startOfWeek.toLocaleString('en-US', { month: 'long' });
  return `Week ${weekNum}, ${monthName}`;
}

export function getDaysOfWeek(date) {
  const monday = getStartOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return day;
  });
}

export function formatDateKey(date) {
  const d = new Date(date);
  const tzOffset = d.getTimezoneOffset() * 60000; // offset in milliseconds
  const localISOTime = (new Date(d.getTime() - tzOffset)).toISOString().slice(0, 10);
  return localISOTime;
}
