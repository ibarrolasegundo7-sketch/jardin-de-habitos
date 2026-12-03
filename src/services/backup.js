import { todayKey } from "../core/date-utils.js";
import { calculateHabitStreaks } from "../core/streak-engine.js";
import { CURRENT_SCHEMA_VERSION, validateAndMigrateState } from "./storage.js";

/**
 * Servicio de copias de seguridad (JSON versionado y CSV) con:
 * - Validación estricta y límite de tamaño (2 MB).
 * - Vista previa previa a la importación.
 * - Modo Reemplazar o Combinar con detección de duplicados.
 * - Integración nativa Share / Filesystem en Capacitor.
 */

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

export function buildExportPayload(state) {
  return {
    app: "jardin-de-habitos",
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: validateAndMigrateState(state)
  };
}

export function generateCSVReport(state, refDateKey = todayKey()) {
  const header = [
    "ID", "Nombre", "Categoria", "Especie", "Frecuencia",
    "RachaActual", "MejorRacha", "TotalCumplimientos", "TiempoMinutos", "PorcentajeHistorico", "Estado"
  ].join(",");

  const rows = (state.habits || []).map((h) => {
    const s = calculateHabitStreaks(h, refDateKey, state.settings?.vacationMode);
    const status = h.archived ? "Archivado" : h.paused ? "Pausado" : "Activo";
    const safeName = `"${String(h.name).replace(/"/g, '""')}"`;
    return [
      h.id, safeName, h.category, h.plantType, h.frequencyType,
      s.currentStreak, s.bestStreak, s.totalCompletions, s.accumulatedMinutes, `${s.historicalRate}%`, status
    ].join(",");
  });

  return [header, ...rows].join("\n");
}

export function parseAndPreviewImport(rawText, currentState) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    throw new Error("El archivo está vacío");
  }
  if (rawText.length > MAX_IMPORT_BYTES) {
    throw new Error("El archivo supera el tamaño máximo permitido (2 MB)");
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (_) {
    throw new Error("El archivo no tiene formato JSON válido");
  }

  const candidate = parsed && parsed.app === "jardin-de-habitos" && parsed.data ? parsed.data : parsed;
  const validated = validateAndMigrateState(candidate);

  const existingIds = new Set((currentState.habits || []).map((h) => h.id));
  const existingNames = new Set((currentState.habits || []).map((h) => h.name.toLowerCase()));

  let duplicates = 0;
  let totalLogs = 0;
  for (const h of validated.habits) {
    if (existingIds.has(h.id) || existingNames.has(h.name.toLowerCase())) {
      duplicates++;
    }
    totalLogs += Object.keys(h.logs || {}).length;
  }

  return {
    state: validated,
    preview: {
      habitsCount: validated.habits.length,
      totalLogs,
      duplicates,
      schemaVersion: validated.schemaVersion
    }
  };
}

export function mergeImportedState(currentState, importedState) {
  const current = validateAndMigrateState(currentState);
  const imported = validateAndMigrateState(importedState);
  const mergedHabits = [...current.habits];
  const byId = new Map(mergedHabits.map((h) => [h.id, h]));

  for (const inc of imported.habits) {
    const match = byId.get(inc.id) || mergedHabits.find((h) => h.name.toLowerCase() === inc.name.toLowerCase());
    if (match) {
      // Combinar registros sin sobrescribir cumplimientos locales
      match.logs = { ...inc.logs, ...match.logs };
      match.extraDates = [...new Set([...(match.extraDates || []), ...(inc.extraDates || [])])].sort();
    } else {
      mergedHabits.push(inc);
    }
  }

  return validateAndMigrateState({
    ...current,
    habits: mergedHabits,
    gamification: {
      ...current.gamification,
      unlockedSpecies: [...new Set([...current.gamification.unlockedSpecies, ...imported.gamification.unlockedSpecies])],
      unlockedDecorations: [...new Set([...current.gamification.unlockedDecorations, ...imported.gamification.unlockedDecorations])],
      achievements: [...new Set([...current.gamification.achievements, ...imported.gamification.achievements])]
    }
  });
}
