import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildNotificationSchedulePlan, syncLocalNotifications } from "../../src/services/notifications.js";
import { StorageService, createDefaultState } from "../../src/services/storage.js";
import { createHabit } from "../../src/core/habit-engine.js";

describe("Integración: Notificaciones y Recuperación de almacenamiento", () => {
  it("programa notificaciones con IDs estables y detecta permiso denegado vs web", async () => {
    const state = createDefaultState("2026-12-03");
    state.settings.globalReminder = { enabled: true, time: "08:30" };
    state.habits.push(createHabit({
      id: "h-med",
      name: "Meditar",
      reminders: [{ time: "21:00", days: [1, 3, 5] }]
    }, "2026-12-03"));

    const plan = buildNotificationSchedulePlan(state);
    assert.equal(plan.length, 4); // 1 global + 3 días específicos

    const webRes = await syncLocalNotifications(state, {});
    assert.equal(webRes.status, "unsupported_web");

    const deniedRes = await syncLocalNotifications(state, {
      LocalNotifications: {
        checkPermissions: async () => ({ display: "denied" }),
        requestPermissions: async () => ({ display: "denied" })
      }
    });
    assert.equal(deniedRes.status, "denied");
  });

  it("detecta datos corruptos en localStorage sin sobrescribirlos silenciosamente", async () => {
    const fakeStore = {
      data: { primary_state: "{json_corrupto" },
      getItem(k) { return this.data[k] ?? null; },
      setItem(k, v) { this.data[k] = v; }
    };
    const svc = new StorageService(fakeStore);
    const res = await svc.load();
    assert.equal(res.ok, false);
    assert.equal(res.corrupted, true);
    assert.equal(fakeStore.data.primary_state, "{json_corrupto");
  });
});
