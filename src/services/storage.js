import { isValidDateKey, todayKey } from "../core/date-utils.js";
import { createHabit } from "../core/habit-engine.js";
import { sanitizeTime } from "../utils/sanitize.js";
import { idbAddBackup, idbGet, idbListBackups, idbSet } from "./database.js";

/**
 * Capa de persistencia con versionado de esquema, migración desde versiones
 * anteriores (localStorage), cola secuencial contra escrituras simultáneas
 * y manejo explícito de errores sin sobrescribir datos reales.
 */

export const CURRENT_SCHEMA_VERSION = 2;
const STATE_KEY = "primary_state";
const LEGACY_KEYS = ["jardin_habitos_mobile_v1", "jardin_habitos_v1"];

const BASE_PLOTS_COUNT = 12;

export function createInitialGardenLayout(plotsCount = BASE_PLOTS_COUNT) {
  const plots = [];
  for (let i = 0; i < plotsCount; i++) {
    plots.push({ index: i, type: "empty", itemId: null });
  }
  return {
    rows: Math.ceil(plotsCount / 4),
    cols: 4,
    plotsCount,
    plots
  };
}

export function createDefaultState(nowKey = todayKey()) {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    onboardingDone: false,
    lastActiveDate: nowKey,
    settings: {
      theme: "auto", // light | dark | auto | forest
      soundEnabled: true,
      animationsEnabled: true,
      hemisphere: "south", // south | north
      seasonOverride: "auto", // auto | spring | summer | autumn | winter
      weatherOverride: "auto", // auto | clear | rain | snow
      vacationMode: { enabled: false, startDate: null, endDate: null },
      globalReminder: { enabled: false, time: "20:00" }
    },
    gamification: {
      coins: 30,
      xp: 0,
      rewardedKeys: {},
      unlockedSpecies: ["sunflower", "lavender", "cactus", "bonsai", "fresa"],
      unlockedDecorations: [],
      achievements: []
    },
    garden: createInitialGardenLayout(BASE_PLOTS_COUNT),
    habits: []
  };
}

/**
 * Valida y migra cualquier versión previa (v1 monolítica o v2) a esquema v2 seguro.
 */
export function validateAndMigrateState(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("El objeto de estado no es válido");
  }

  const base = createDefaultState();

  // Migración v1 -> v2: hábitos antiguos tenían completedDates[] y plantType
  const rawHabits = Array.isArray(raw.habits) ? raw.habits : [];
  const habits = rawHabits.map((h, idx) => {
    const logs = h.logs && typeof h.logs === "object" ? { ...h.logs } : {};
    if (Array.isArray(h.completedDates)) {
      for (const dk of h.completedDates) {
        if (isValidDateKey(dk) && !logs[dk]) {
          logs[dk] = { count: 1, minutes: 0, completed: true, updatedAt: Date.now() };
        }
      }
    }
    const reminders = Array.isArray(h.reminders) ? h.reminders : [];
    if (typeof h.reminderTime === "string" && sanitizeTime(h.reminderTime)) {
      reminders.push({ time: sanitizeTime(h.reminderTime), days: [0,1,2,3,4,5,6] });
    }
    return createHabit({
      ...h,
      frequencyType: h.frequencyType || (h.frequency === "custom" ? "specific_days" : "daily"),
      logs,
      reminders,
      order: Number.isInteger(h.order) ? h.order : idx
    });
  });

  const rawSettings = raw.settings || {};
  const themeVal = ["light", "dark", "auto", "forest"].includes(rawSettings.theme || raw.theme)
    ? (rawSettings.theme || raw.theme)
    : "auto";

  const plotsCount = Number.isInteger(raw.garden?.plotsCount) && raw.garden.plotsCount >= 12
    ? Math.min(32, raw.garden.plotsCount)
    : BASE_PLOTS_COUNT;
  const garden = createInitialGardenLayout(plotsCount);
  if (Array.isArray(raw.garden?.plots)) {
    raw.garden.plots.forEach((p, idx) => {
      if (idx < garden.plots.length && p && ["empty", "habit", "decoration"].includes(p.type)) {
        garden.plots[idx] = {
          index: idx,
          type: p.type,
          itemId: typeof p.itemId === "string" ? p.itemId.slice(0, 64) : null
        };
      }
    });
  }

  // Asegurar que cada hábito no archivado tenga una parcela asignada si hay espacio
  habits.forEach((h) => {
    if (!h.archived && !garden.plots.some((p) => p.type === "habit" && p.itemId === h.id)) {
      const free = garden.plots.find((p) => p.type === "empty");
      if (free) {
        free.type = "habit";
        free.itemId = h.id;
      }
    }
  });

  const g = raw.gamification || {};
  const state = {
    ...base,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    onboardingDone: raw.onboardingDone !== undefined ? Boolean(raw.onboardingDone) : habits.length > 0,
    lastActiveDate: isValidDateKey(raw.lastActiveDate) ? raw.lastActiveDate : todayKey(),
    settings: {
      ...base.settings,
      theme: themeVal,
      soundEnabled: rawSettings.soundEnabled !== false,
      animationsEnabled: rawSettings.animationsEnabled !== false,
      hemisphere: rawSettings.hemisphere === "north" ? "north" : "south",
      seasonOverride: ["auto", "spring", "summer", "autumn", "winter"].includes(rawSettings.seasonOverride)
        ? rawSettings.seasonOverride
        : "auto",
      weatherOverride: ["auto", "clear", "rain", "snow"].includes(rawSettings.weatherOverride)
        ? rawSettings.weatherOverride
        : "auto",
      vacationMode: {
        enabled: Boolean(rawSettings.vacationMode?.enabled),
        startDate: isValidDateKey(rawSettings.vacationMode?.startDate) ? rawSettings.vacationMode.startDate : null,
        endDate: isValidDateKey(rawSettings.vacationMode?.endDate) ? rawSettings.vacationMode.endDate : null
      },
      globalReminder: {
        enabled: Boolean((rawSettings.globalReminder || raw.globalReminder)?.enabled),
        time: sanitizeTime((rawSettings.globalReminder || raw.globalReminder)?.time) || "20:00"
      }
    },
    gamification: {
      coins: Number.isFinite(Number(g.coins)) ? Math.max(0, Number(g.coins)) : 30,
      xp: Number.isFinite(Number(g.xp)) ? Math.max(0, Number(g.xp)) : 0,
      rewardedKeys: g.rewardedKeys && typeof g.rewardedKeys === "object" ? { ...g.rewardedKeys } : {},
      unlockedSpecies: Array.isArray(g.unlockedSpecies) && g.unlockedSpecies.length
        ? [...new Set(g.unlockedSpecies)]
        : base.gamification.unlockedSpecies,
      unlockedDecorations: Array.isArray(g.unlockedDecorations) ? [...new Set(g.unlockedDecorations)] : [],
      achievements: Array.isArray(g.achievements || raw.achievements)
        ? [...new Set(g.achievements || raw.achievements)]
        : []
    },
    garden,
    habits
  };

  return state;
}

/**
 * Cola secuencial para proteger contra escrituras simultáneas.
 */
let writeQueue = Promise.resolve();

export class StorageService {
  constructor(fallbackStore = null) {
    this.fallback = fallbackStore || (typeof localStorage !== "undefined" ? localStorage : null);
  }

  async load() {
    // 1. Intentar leer desde IndexedDB
    try {
      const idbData = await idbGet(STATE_KEY);
      if (idbData) {
        const validated = validateAndMigrateState(idbData);
        return { ok: true, state: validated, source: "indexeddb" };
      }
    } catch (err) {
      // Si falla IndexedDB pero existe respaldo en localStorage, continuamos abajo
      if (err && err.message && err.message.includes("no válido")) {
        return { ok: false, corrupted: true, error: err.message, state: createDefaultState() };
      }
    }

    // 2. Migración automática desde localStorage (versiones previas)
    if (this.fallback) {
      for (const key of [STATE_KEY, ...LEGACY_KEYS]) {
        const rawText = this.fallback.getItem(key);
        if (!rawText) continue;
        try {
          const parsed = JSON.parse(rawText);
          const migrated = validateAndMigrateState(parsed);
          await this.save(migrated);
          return { ok: true, state: migrated, source: `migrated:${key}` };
        } catch (err) {
          return {
            ok: false,
            corrupted: true,
            error: `Datos dañados en almacenamiento local (${err.message})`,
            rawCorrupted: rawText,
            state: createDefaultState()
          };
        }
      }
    }

    return { ok: true, state: createDefaultState(), source: "fresh" };
  }

  save(state) {
    const validated = validateAndMigrateState(state);
    writeQueue = writeQueue.then(async () => {
      let idbOk = false;
      try {
        await idbSet(STATE_KEY, validated);
        idbOk = true;
      } catch (_) {}

      if (this.fallback) {
        try {
          this.fallback.setItem(STATE_KEY, JSON.stringify(validated));
        } catch (err) {
          if (!idbOk) throw new Error(`Error al guardar datos: ${err.message}`);
        }
      }
      return true;
    });
    return writeQueue;
  }

  async createBackup(label, state) {
    try {
      return await idbAddBackup(label, validateAndMigrateState(state));
    } catch (_) {
      return null;
    }
  }

  async listBackups() {
    try {
      return await idbListBackups();
    } catch (_) {
      return [];
    }
  }
}
