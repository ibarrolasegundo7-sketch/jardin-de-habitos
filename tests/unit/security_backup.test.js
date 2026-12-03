import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { sanitizeEmoji, sanitizeId, sanitizeText, sanitizeTime } from "../../src/utils/sanitize.js";
import { mergeImportedState, parseAndPreviewImport } from "../../src/services/backup.js";
import { createDefaultState, validateAndMigrateState } from "../../src/services/storage.js";

describe("Seguridad XSS y Validación de JSON importado", () => {
  it("neutraliza payloads XSS en emoji, reminderTime, id y texto", () => {
    assert.equal(sanitizeEmoji('<img src=x onerror=alert(1)>'), "🌱");
    assert.equal(sanitizeTime('20:00"><script>alert(1)</script>'), "");
    assert.ok(!sanitizeId('hab-1"][onclick="alert(1)').includes('"'));
    assert.equal(sanitizeText("Leer\u0000\u0007 libro", 50), "Leer libro");
  });

  it("valida y limpia un JSON malicioso al previsualizar importación", () => {
    const malicious = JSON.stringify({
      habits: [
        {
          id: 'bad"id<script>',
          name: "Hábito seguro",
          emoji: "<script>alert(1)</script>",
          reminderTime: "99:99<svg onload=alert(1)>",
          completedDates: ["2026-02-31", "2026-12-01"]
        }
      ]
    });

    const current = createDefaultState("2026-12-03");
    const res = parseAndPreviewImport(malicious, current);
    const importedHabit = res.state.habits[0];

    assert.equal(importedHabit.emoji, "🌱");
    assert.equal(importedHabit.reminders.length, 0);
    assert.equal(Boolean(importedHabit.logs["2026-02-31"]), false);
    assert.equal(Boolean(importedHabit.logs["2026-12-01"]), true);
  });

  it("migra esquema v1 manteniendo historial y combina sin perder datos", () => {
    const legacyV1 = {
      theme: "dark",
      habits: [{ id: "h1", name: "Agua", emoji: "💧", completedDates: ["2026-12-01"] }]
    };
    const migrated = validateAndMigrateState(legacyV1);
    assert.equal(migrated.schemaVersion, 2);
    assert.equal(migrated.habits[0].logs["2026-12-01"].completed, true);

    const current = validateAndMigrateState({
      habits: [{ id: "h1", name: "Agua", emoji: "💧", completedDates: ["2026-12-02"] }]
    });
    const merged = mergeImportedState(current, migrated);
    assert.equal(merged.habits[0].logs["2026-12-01"].completed, true);
    assert.equal(merged.habits[0].logs["2026-12-02"].completed, true);
  });
});
