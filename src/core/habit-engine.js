import {
  sanitizeCategory,
  sanitizeColor,
  sanitizeEmoji,
  sanitizeId,
  sanitizeText,
  sanitizeTime
} from "../utils/sanitize.js";
import { diffDays, getWeekday, isValidDateKey, todayKey } from "./date-utils.js";

/**
 * Motor de gestión avanzada de hábitos:
 * frecuencias con historial, objetivos cuantitativos/temporizados,
 * hábitos positivos o a abandonar, pausas, archivado y modo vacaciones.
 */

export function createFrequencySnapshot(input = {}, effectiveFrom = todayKey()) {
  const type = ["daily", "specific_days", "interval", "weekly_count"].includes(input.frequencyType)
    ? input.frequencyType
    : "daily";
  const daysOfWeek = Array.isArray(input.daysOfWeek) && input.daysOfWeek.length
    ? [...new Set(input.daysOfWeek.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort()
    : [0, 1, 2, 3, 4, 5, 6];
  const intervalDays = Number.isInteger(input.intervalDays) && input.intervalDays >= 2
    ? Math.min(365, input.intervalDays)
    : 2;
  const weeklyTarget = Number.isInteger(input.weeklyTarget) && input.weeklyTarget >= 1
    ? Math.min(7, input.weeklyTarget)
    : 3;

  return {
    effectiveFrom: isValidDateKey(effectiveFrom) ? effectiveFrom : todayKey(),
    frequencyType: type,
    daysOfWeek,
    intervalDays,
    weeklyTarget
  };
}

export function createHabit(input = {}, nowKey = todayKey()) {
  const name = sanitizeText(input.name, 80);
  if (!name) throw new Error("El nombre del hábito es obligatorio");

  const createdAt = isValidDateKey(input.createdAt) ? input.createdAt : nowKey;
  const freq = createFrequencySnapshot(input, createdAt);

  return {
    id: sanitizeId(input.id, "hab"),
    name,
    emoji: sanitizeEmoji(input.emoji),
    plantType: typeof input.plantType === "string" ? input.plantType : "sunflower",
    category: sanitizeCategory(input.category),
    tags: Array.isArray(input.tags)
      ? [...new Set(input.tags.map((t) => sanitizeText(t, 24)).filter(Boolean))].slice(0, 6)
      : [],
    color: sanitizeColor(input.color),
    notes: sanitizeText(input.notes, 300),
    priority: ["low", "medium", "high"].includes(input.priority) ? input.priority : "medium",
    polarity: input.polarity === "quit" ? "quit" : "positive",
    goalType: ["check", "quantitative", "timed"].includes(input.goalType) ? input.goalType : "check",
    targetValue: Number(input.targetValue) > 0 ? Math.min(1440, Math.round(Number(input.targetValue))) : 1,
    unit: sanitizeText(input.unit || "", 16),
    allowMultiplePerDay: Boolean(input.allowMultiplePerDay),
    order: Number.isInteger(input.order) ? input.order : 0,
    paused: Boolean(input.paused),
    archived: Boolean(input.archived),
    createdAt,
    frequencyType: freq.frequencyType,
    daysOfWeek: freq.daysOfWeek,
    intervalDays: freq.intervalDays,
    weeklyTarget: freq.weeklyTarget,
    frequencyHistory: Array.isArray(input.frequencyHistory) && input.frequencyHistory.length
      ? input.frequencyHistory
      : [freq],
    logs: input.logs && typeof input.logs === "object" ? { ...input.logs } : {},
    extraDates: Array.isArray(input.extraDates)
      ? [...new Set(input.extraDates.filter(isValidDateKey))].sort()
      : [],
    reminders: Array.isArray(input.reminders)
      ? input.reminders
          .map((r) => ({
            time: sanitizeTime(r?.time),
            days: Array.isArray(r?.days) ? r.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [0,1,2,3,4,5,6]
          }))
          .filter((r) => r.time)
      : [],
    activeTimer: input.activeTimer && typeof input.activeTimer === "object"
      ? {
          startedAt: typeof input.activeTimer.startedAt === "number" ? input.activeTimer.startedAt : null,
          accumulatedSec: Number(input.activeTimer.accumulatedSec) || 0,
          dateKey: isValidDateKey(input.activeTimer.dateKey) ? input.activeTimer.dateKey : null
        }
      : { startedAt: null, accumulatedSec: 0, dateKey: null }
  };
}

export function getFrequencyForDate(habit, dateKey) {
  const hist = Array.isArray(habit.frequencyHistory) ? habit.frequencyHistory : [];
  if (!hist.length) {
    return {
      frequencyType: habit.frequencyType || "daily",
      daysOfWeek: habit.daysOfWeek || [0,1,2,3,4,5,6],
      intervalDays: habit.intervalDays || 2,
      weeklyTarget: habit.weeklyTarget || 3
    };
  }
  let chosen = hist[0];
  for (const snap of hist) {
    if (snap.effectiveFrom <= dateKey && snap.effectiveFrom >= chosen.effectiveFrom) {
      chosen = snap;
    }
  }
  return chosen;
}

export function updateHabitFrequency(habit, newFreqInput, effectiveFrom = todayKey()) {
  const snap = createFrequencySnapshot(newFreqInput, effectiveFrom);
  const filtered = (habit.frequencyHistory || []).filter((s) => s.effectiveFrom !== snap.effectiveFrom);
  filtered.push(snap);
  filtered.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));

  return {
    ...habit,
    frequencyType: snap.frequencyType,
    daysOfWeek: snap.daysOfWeek,
    intervalDays: snap.intervalDays,
    weeklyTarget: snap.weeklyTarget,
    frequencyHistory: filtered
  };
}

export function isInVacation(vacationMode, dateKey) {
  if (!vacationMode || !vacationMode.enabled) return false;
  if (vacationMode.startDate && dateKey < vacationMode.startDate) return false;
  if (vacationMode.endDate && dateKey > vacationMode.endDate) return false;
  return true;
}

/**
 * Determina si un hábito está programado en una fecha concreta.
 * Respeta createdAt, pausas, archivado y modo vacaciones.
 */
export function isHabitScheduledOn(habit, dateKey, vacationMode = null) {
  if (!isValidDateKey(dateKey)) return false;
  if (dateKey < habit.createdAt) return false;
  if (habit.paused || habit.archived) return false;
  if (isInVacation(vacationMode, dateKey)) return false;

  const freq = getFrequencyForDate(habit, dateKey);
  if (freq.frequencyType === "daily" || freq.frequencyType === "weekly_count") {
    return true;
  }
  if (freq.frequencyType === "specific_days") {
    return freq.daysOfWeek.includes(getWeekday(dateKey));
  }
  if (freq.frequencyType === "interval") {
    const delta = diffDays(habit.createdAt, dateKey);
    return delta >= 0 && delta % Math.max(2, freq.intervalDays) === 0;
  }
  return true;
}

export function isHabitCompletedOn(habit, dateKey) {
  const log = habit.logs && habit.logs[dateKey];
  return Boolean(log && log.completed);
}

/**
 * Registra o revierte un cumplimiento evitando duplicados y días no programados accidentales.
 */
export function toggleHabitLog(habit, dateKey, { vacationMode = null, allowExtra = false, deltaValue = null } = {}) {
  if (!isValidDateKey(dateKey)) {
    return { habit, changed: false, reason: "invalid_date" };
  }
  if (dateKey < habit.createdAt) {
    return { habit, changed: false, reason: "before_created" };
  }

  const scheduled = isHabitScheduledOn(habit, dateKey, vacationMode);
  const logs = { ...(habit.logs || {}) };
  const extraDates = [...(habit.extraDates || [])];
  const existing = logs[dateKey];

  if (!scheduled) {
    if (!allowExtra) {
      return { habit, changed: false, reason: "not_scheduled" };
    }
    const idx = extraDates.indexOf(dateKey);
    if (idx >= 0) {
      extraDates.splice(idx, 1);
      return { habit: { ...habit, extraDates }, changed: true, action: "unextra" };
    }
    extraDates.push(dateKey);
    extraDates.sort();
    return { habit: { ...habit, extraDates }, changed: true, action: "extra" };
  }

  // Hábito cuantitativo o con múltiples registros al día
  if (habit.goalType === "quantitative" && deltaValue !== null) {
    const nextCount = Math.max(0, (existing?.count || 0) + deltaValue);
    const completed = nextCount >= habit.targetValue;
    if (nextCount === 0) {
      delete logs[dateKey];
    } else {
      logs[dateKey] = {
        count: nextCount,
        minutes: existing?.minutes || 0,
        completed,
        updatedAt: Date.now()
      };
    }
    return {
      habit: { ...habit, logs },
      changed: true,
      action: completed ? "completed" : "progress"
    };
  }

  if (existing && existing.completed && !habit.allowMultiplePerDay) {
    delete logs[dateKey];
    return { habit: { ...habit, logs }, changed: true, action: "unchecked" };
  }

  const nextCount = (existing?.count || 0) + 1;
  logs[dateKey] = {
    count: nextCount,
    minutes: habit.goalType === "timed" ? habit.targetValue : existing?.minutes || 0,
    completed: true,
    updatedAt: Date.now()
  };
  return { habit: { ...habit, logs }, changed: true, action: "completed" };
}

export function getCompletedDatesList(habit) {
  return Object.keys(habit.logs || {})
    .filter((k) => isValidDateKey(k) && habit.logs[k]?.completed)
    .sort();
}
