import { addDays, diffDays, todayKey as getTodayKey } from "./date-utils.js";
import { getCompletedDatesList, isHabitCompletedOn, isHabitScheduledOn, isInVacation } from "./habit-engine.js";

/**
 * Motor de crecimiento y salud de plantas.
 * - 9 etapas de crecimiento según cumplimientos acumulados.
 * - Salud basada únicamente en días programados incumplidos (nunca en días de descanso o pausa).
 */

export const GROWTH_STAGES = Object.freeze([
  { level: 1, minCompletions: 0,   label: "Semilla" },
  { level: 2, minCompletions: 3,   label: "Germinación" },
  { level: 3, minCompletions: 7,   label: "Brote" },
  { level: 4, minCompletions: 15,  label: "Planta joven" },
  { level: 5, minCompletions: 30,  label: "Planta adulta" },
  { level: 6, minCompletions: 60,  label: "Floración" },
  { level: 7, minCompletions: 90,  label: "Madurez" },
  { level: 8, minCompletions: 180, label: "Planta especial" },
  { level: 9, minCompletions: 365, label: "Planta legendaria" }
]);

export function getPlantStage(totalCompletions) {
  const count = Math.max(0, Number(totalCompletions) || 0);
  let current = GROWTH_STAGES[0];
  let next = GROWTH_STAGES[1] || null;

  for (let i = 0; i < GROWTH_STAGES.length; i++) {
    if (count >= GROWTH_STAGES[i].minCompletions) {
      current = GROWTH_STAGES[i];
      next = GROWTH_STAGES[i + 1] || null;
    }
  }
  return {
    ...current,
    totalCompletions: count,
    nextStage: next,
    remainingToNext: next ? Math.max(0, next.minCompletions - count) : 0
  };
}

/**
 * Calcula el estado de salud real de la planta:
 * - Sana, Sedienta (1-2 días programados perdidos), Marchita (3+ días programados perdidos),
 *   Recuperándose (primer día cumplido tras estar marchita), En descanso (pausa, vacaciones o día no programado sin atrasos).
 */
export function getPlantHealth(habit, refDateKey = getTodayKey(), vacationMode = null) {
  if (habit.paused || isInVacation(vacationMode, refDateKey)) {
    return { state: "resting", label: "En descanso", icon: "🌙", missedScheduledDays: 0 };
  }

  const completedToday = isHabitCompletedOn(habit, refDateKey);
  const scheduledToday = isHabitScheduledOn(habit, refDateKey, vacationMode);
  const completedDates = getCompletedDatesList(habit);
  const beforeToday = completedDates.filter((d) => d < refDateKey);
  const lastCompletedBefore = beforeToday.length ? beforeToday[beforeToday.length - 1] : null;

  // Contar solo días PROGRAMADOS perdidos entre el último cumplimiento (o creación) y ayer
  const startScan = lastCompletedBefore ? addDays(lastCompletedBefore, 1) : habit.createdAt;
  const yesterday = addDays(refDateKey, -1);

  let missedScheduledDays = 0;
  if (startScan <= yesterday) {
    const span = Math.min(3650, diffDays(startScan, yesterday) + 1);
    let cursor = startScan;
    for (let i = 0; i < span; i++) {
      if (isHabitScheduledOn(habit, cursor, vacationMode) && !isHabitCompletedOn(habit, cursor)) {
        missedScheduledDays++;
      }
      cursor = addDays(cursor, 1);
    }
  }

  if (completedToday) {
    // Recuperación gradual: tras 3+ incumplimientos programados, pasa por 1 día en recuperación
    if (missedScheduledDays >= 3) {
      return { state: "recovering", label: "Recuperándose", icon: "🌦️", missedScheduledDays };
    }
    return { state: "healthy", label: "Sana", icon: "✨", missedScheduledDays: 0 };
  }

  if (missedScheduledDays >= 3) {
    return { state: "wilted", label: "Marchita", icon: "🍂", missedScheduledDays };
  }
  if (missedScheduledDays >= 1) {
    return { state: "thirsty", label: "Sedienta", icon: "💧", missedScheduledDays };
  }

  if (!scheduledToday) {
    return { state: "resting", label: "En descanso", icon: "🌿", missedScheduledDays: 0 };
  }

  return { state: "healthy", label: "Sana", icon: "🌿", missedScheduledDays: 0 };
}
