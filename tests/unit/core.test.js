import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { addDays, diffDays, isLeapYear, isValidDateKey } from "../../src/core/date-utils.js";
import {
  createHabit,
  isHabitScheduledOn,
  toggleHabitLog,
  updateHabitFrequency
} from "../../src/core/habit-engine.js";
import { getPlantHealth, getPlantStage } from "../../src/core/plant-engine.js";
import { calculateHabitStreaks } from "../../src/core/streak-engine.js";
import { buildStatisticsSummary } from "../../src/core/statistics-engine.js";
import { grantCompletionReward, purchaseUnlockable } from "../../src/core/gamification-engine.js";

describe("DateUtils - Fechas, bisiestos y validación estricta", () => {
  it("rechaza fechas inexistentes como 31 de febrero o 29 de febrero no bisiesto", () => {
    assert.equal(isValidDateKey("2026-02-31"), false);
    assert.equal(isValidDateKey("2025-02-29"), false);
    assert.equal(isValidDateKey("2024-02-29"), true);
    assert.equal(isLeapYear(2024), true);
    assert.equal(isLeapYear(2025), false);
  });

  it("calcula diferencias exactas cruzando años y bisiestos", () => {
    assert.equal(diffDays("2024-02-28", "2024-03-01"), 2);
    assert.equal(diffDays("2025-02-28", "2025-03-01"), 1);
    assert.equal(addDays("2024-12-31", 1), "2025-01-01");
  });
});

describe("PlantEngine - Salud sin castigar días de descanso y 9 etapas", () => {
  it("hábito de los lunes cumplido el lunes permanece sano/en descanso el resto de la semana", () => {
    // 2026-11-30 es lunes
    const habit = createHabit({
      name: "Correr lunes",
      frequencyType: "specific_days",
      daysOfWeek: [1],
      createdAt: "2026-11-30"
    }, "2026-11-30");

    const { habit: afterMonday } = toggleHabitLog(habit, "2026-11-30");
    // Martes a Domingo de esa misma semana
    for (const day of ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]) {
      const health = getPlantHealth(afterMonday, day);
      assert.ok(health.state === "healthy" || health.state === "resting", `Falló en ${day}: ${health.state}`);
    }
  });

  it("hábito pausado o en vacaciones no pierde salud", () => {
    const habit = createHabit({ name: "Leer", paused: true, createdAt: "2026-11-01" }, "2026-11-01");
    assert.equal(getPlantHealth(habit, "2026-12-02").state, "resting");

    const active = createHabit({ name: "Leer", createdAt: "2026-11-01" }, "2026-11-01");
    assert.equal(getPlantHealth(active, "2026-12-02", { enabled: true }).state, "resting");
  });

  it("etapas progresivas hasta 365 cumplimientos sin perder crecimiento", () => {
    assert.equal(getPlantStage(0).label, "Semilla");
    assert.equal(getPlantStage(3).label, "Germinación");
    assert.equal(getPlantStage(60).label, "Floración");
    assert.equal(getPlantStage(365).label, "Planta legendaria");
  });
});

describe("StreakEngine y StatisticsEngine - Rachas > 800 días y 100% mismo día", () => {
  it("calcula correctamente una racha de 850 días sin topes artificiales", () => {
    const start = "2024-01-01";
    const logs = {};
    let cursor = start;
    for (let i = 0; i < 850; i++) {
      logs[cursor] = { count: 1, minutes: 0, completed: true, updatedAt: 1 };
      cursor = addDays(cursor, 1);
    }
    const endKey = addDays(start, 849);
    const habit = createHabit({ name: "Agua", createdAt: start, logs }, start);
    const streaks = calculateHabitStreaks(habit, endKey);
    assert.equal(streaks.currentStreak, 850);
    assert.equal(streaks.bestStreak, 850);
  });

  it("hábito creado y completado hoy muestra 100% de cumplimiento", () => {
    const today = "2026-12-03";
    const h = createHabit({ name: "Meditar", createdAt: today }, today);
    const { habit: done } = toggleHabitLog(h, today);
    const summary = buildStatisticsSummary([done], today);
    assert.equal(summary.daily.rate, 100);
    assert.equal(summary.weekly.rate, 100);
  });

  it("editar frecuencia no altera retroactivamente el historial", () => {
    const h = createHabit({ name: "Gym", frequencyType: "daily", createdAt: "2026-11-01" }, "2026-11-01");
    const updated = updateHabitFrequency(h, { frequencyType: "specific_days", daysOfWeek: [1, 3, 5] }, "2026-12-01");
    assert.equal(isHabitScheduledOn(updated, "2026-11-15"), true); // Domingo pasado era diario
    assert.equal(isHabitScheduledOn(updated, "2026-12-02"), true); // Miércoles
    assert.equal(isHabitScheduledOn(updated, "2026-12-03"), false); // Jueves nuevo descanso
  });
});

describe("GamificationEngine - Prevención de monedas infinitas", () => {
  it("no otorga monedas duplicadas al marcar y desmarcar el mismo día", () => {
    const g0 = { coins: 0, xp: 0, rewardedKeys: {}, unlockedSpecies: [], unlockedDecorations: [], achievements: [] };
    const r1 = grantCompletionReward(g0, "hab-1", "2026-12-03", 1);
    assert.equal(r1.granted, true);
    assert.equal(r1.gamification.coins, 10);

    const r2 = grantCompletionReward(r1.gamification, "hab-1", "2026-12-03", 1);
    assert.equal(r2.granted, false);
    assert.equal(r2.gamification.coins, 10);

    const buy = purchaseUnlockable(r2.gamification, "decoration", "stone_path", 20);
    assert.equal(buy.ok, false);
  });
});
