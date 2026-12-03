import { addDays, diffDays, todayKey as getTodayKey } from "./date-utils.js";
import { getCompletedDatesList, isHabitCompletedOn, isHabitScheduledOn } from "./habit-engine.js";

/**
 * Motor de rachas sin límites artificiales (soporta rachas de 800+ días o varios años).
 */

export function calculateHabitStreaks(habit, refDateKey = getTodayKey(), vacationMode = null) {
  const completedList = getCompletedDatesList(habit);
  const totalCompletions = completedList.length + (habit.extraDates ? habit.extraDates.length : 0);

  let accumulatedMinutes = 0;
  if (habit.logs) {
    for (const k of Object.keys(habit.logs)) {
      const log = habit.logs[k];
      if (log && log.completed) {
        accumulatedMinutes += Number(log.minutes) || (habit.goalType === "timed" ? habit.targetValue : 0);
      }
    }
  }

  if (completedList.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      consecutiveScheduled: 0,
      totalCompletions,
      accumulatedMinutes,
      historicalRate: 0
    };
  }

  const startDate = habit.createdAt <= completedList[0] ? habit.createdAt : completedList[0];
  const endDate = refDateKey;
  const totalSpan = Math.max(1, diffDays(startDate, endDate) + 1);

  let bestStreak = 0;
  let runningStreak = 0;
  let scheduledDaysCount = 0;
  let scheduledCompletedCount = 0;

  let cursor = startDate;
  for (let i = 0; i < totalSpan; i++) {
    const scheduled = isHabitScheduledOn(habit, cursor, vacationMode);
    const completed = isHabitCompletedOn(habit, cursor);

    if (scheduled) {
      scheduledDaysCount++;
      if (completed) {
        scheduledCompletedCount++;
        runningStreak++;
        if (runningStreak > bestStreak) bestStreak = runningStreak;
      } else if (cursor < endDate) {
        // Solo rompe la racha si el día programado ya pasó (hoy aún está en curso)
        runningStreak = 0;
      }
    } else if (completed) {
      runningStreak++;
      if (runningStreak > bestStreak) bestStreak = runningStreak;
    }

    cursor = addDays(cursor, 1);
  }

  // Si hoy es día programado y aún no se completó, runningStreak conserva la racha activa hasta ayer
  const currentStreak = runningStreak;
  const historicalRate = scheduledDaysCount > 0
    ? Math.round((scheduledCompletedCount / scheduledDaysCount) * 100)
    : 0;

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    consecutiveScheduled: currentStreak,
    totalCompletions,
    accumulatedMinutes,
    historicalRate
  };
}
