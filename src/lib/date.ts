export function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function parseISODate(value: string): Date {
  return new Date(`${value}T12:00:00`);
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfWeek(date: Date): Date {
  const d = startOfWeek(date);
  d.setDate(d.getDate() + 6);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function getDateRange(start: Date, end: Date): string[] {
  const list: string[] = [];
  let cursor = new Date(start);

  while (cursor <= end) {
    list.push(toDateInputValue(cursor));
    cursor = addDays(cursor, 1);
  }

  return list;
}

export function isDateBetween(
  value: string,
  from?: string,
  to?: string,
): boolean {
  if (from && value < from) {
    return false;
  }

  if (to && value > to) {
    return false;
  }

  return true;
}
