import { addDays, diffDays, todayKey as getTodayKey } from "./date-utils.js";
import { isHabitCompletedOn, isHabitScheduledOn } from "./habit-engine.js";
import { calculateHabitStreaks } from "./streak-engine.js";

/**
 * Motor de estadísticas reales:
 * - No contabiliza días anteriores a createdAt ni días futuros.
 * - Respeta días programados, pausas, vacaciones e historial de frecuencias.
 */

export function getPeriodCompliance(habits, startDateKey, endDateKey, refDateKey = getTodayKey(), vacationMode = null) {
  const effectiveEnd = endDateKey > refDateKey ? refDateKey : endDateKey;
  if (effectiveEnd < startDateKey) {
    return { scheduled: 0, completed: 0, pending: 0, pausedOrUnscheduled: 0, rate: 0 };
  }

  const span = diffDays(startDateKey, effectiveEnd) + 1;
  let scheduled = 0;
  let completed = 0;
  let pausedOrUnscheduled = 0;

  for (const habit of habits) {
    if (habit.archived) continue;
    let cursor = startDateKey;
    for (let i = 0; i < span; i++) {
      if (cursor >= habit.createdAt) {
        if (isHabitScheduledOn(habit, cursor, vacationMode)) {
          scheduled++;
          if (isHabitCompletedOn(habit, cursor)) {
            completed++;
          }
        } else {
          pausedOrUnscheduled++;
        }
      }
      cursor = addDays(cursor, 1);
    }
  }

  const pending = Math.max(0, scheduled - completed);
  const rate = scheduled > 0 ? Math.round((completed / scheduled) * 100) : 0;
  return { scheduled, completed, pending, pausedOrUnscheduled, rate };
}

export function buildStatisticsSummary(habits, refDateKey = getTodayKey(), vacationMode = null) {
  const activeHabits = habits.filter((h) => !h.archived);

  const daily = getPeriodCompliance(activeHabits, refDateKey, refDateKey, refDateKey, vacationMode);
  const weekly = getPeriodCompliance(activeHabits, addDays(refDateKey, -6), refDateKey, refDateKey, vacationMode);
  const prevWeekly = getPeriodCompliance(activeHabits, addDays(refDateKey, -13), addDays(refDateKey, -7), refDateKey, vacationMode);

  const monthStart = `${refDateKey.slice(0, 7)}-01`;
  const monthly = getPeriodCompliance(activeHabits, monthStart, refDateKey, refDateKey, vacationMode);

  const yearStart = `${refDateKey.slice(0, 4)}-01-01`;
  const annual = getPeriodCompliance(activeHabits, yearStart, refDateKey, refDateKey, vacationMode);

  let bestCurrentStreak = 0;
  let bestHistoricalStreak = 0;
  let totalMinutesInvested = 0;
  const byCategory = {};
  const perHabit = [];

  for (const habit of activeHabits) {
    const streaks = calculateHabitStreaks(habit, refDateKey, vacationMode);
    if (streaks.currentStreak > bestCurrentStreak) bestCurrentStreak = streaks.currentStreak;
    if (streaks.bestStreak > bestHistoricalStreak) bestHistoricalStreak = streaks.bestStreak;
    totalMinutesInvested += streaks.accumulatedMinutes;

    byCategory[habit.category] = (byCategory[habit.category] || 0) + streaks.totalCompletions;

    perHabit.push({
      id: habit.id,
      name: habit.name,
      emoji: habit.emoji,
      category: habit.category,
      ...streaks
    });
  }

  const sortedByRate = [...perHabit].sort((a, b) => b.historicalRate - a.historicalRate);
  const mostConsistent = sortedByRate.slice(0, 3);
  const leastConsistent = [...sortedByRate].reverse().slice(0, 3);

  return {
    daily,
    weekly,
    weeklyDelta: weekly.rate - prevWeekly.rate,
    monthly,
    annual,
    bestCurrentStreak,
    bestHistoricalStreak,
    totalMinutesInvested,
    byCategory,
    perHabit,
    mostConsistent,
    leastConsistent
  };
}

/**
 * Genera matriz tipo GitHub Contributions para las últimas N semanas.
 */
export function buildHeatmapMatrix(habits, weeks = 16, refDateKey = getTodayKey(), vacationMode = null) {
  const totalDays = weeks * 7;
  const start = addDays(refDateKey, -(totalDays - 1));
  const cells = [];
  let cursor = start;

  for (let i = 0; i < totalDays; i++) {
    const comp = getPeriodCompliance(habits, cursor, cursor, refDateKey, vacationMode);
    let level = 0;
    if (comp.completed > 0) {
      if (comp.rate >= 100) level = 4;
      else if (comp.rate >= 66) level = 3;
      else if (comp.rate >= 33) level = 2;
      else level = 1;
    }
    cells.push({
      dateKey: cursor,
      scheduled: comp.scheduled,
      completed: comp.completed,
      rate: comp.rate,
      level
    });
    cursor = addDays(cursor, 1);
  }
  return cells;
}
