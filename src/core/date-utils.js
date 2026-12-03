/**
 * Utilidades de calendario y fechas seguras frente a bisiestos,
 * cambios de mes/año, horario de verano (DST) y fechas inexistentes.
 */

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year, month1to12) {
  if (month1to12 === 2) return isLeapYear(year) ? 29 : 28;
  if ([4, 6, 9, 11].includes(month1to12)) return 30;
  return 31;
}

export function isValidDateKey(key) {
  if (typeof key !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > daysInMonth(year, month)) return false;
  return true;
}

export function toKey(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error("Fecha inválida");
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Crea un Date al mediodía local (12:00:00) para evitar saltos de día por DST.
 */
export function fromKey(key) {
  if (!isValidDateKey(key)) {
    throw new Error(`Fecha inexistente o inválida: ${String(key)}`);
  }
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function todayKey(now = new Date()) {
  return toKey(now);
}

export function addDays(key, delta) {
  const dt = fromKey(key);
  dt.setDate(dt.getDate() + delta);
  return toKey(dt);
}

export function diffDays(fromDateKey, toDateKey) {
  const a = fromKey(fromDateKey);
  const b = fromKey(toDateKey);
  // Diferencia en UTC de mediodía para inmunidad total frente a DST
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

export function getWeekday(key) {
  return fromKey(key).getDay();
}

export function getWeekStartMonday(key) {
  const dow = getWeekday(key);
  const offset = (dow + 6) % 7;
  return addDays(key, -offset);
}

export function formatReadableDate(date = new Date()) {
  return date.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
}
