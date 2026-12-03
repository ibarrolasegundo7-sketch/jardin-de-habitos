/**
 * Servicio de notificaciones locales compatible con Capacitor LocalNotifications.
 * - Identificadores numéricos deterministas y estables.
 * - Múltiples horarios y días específicos por hábito.
 * - Diferenciación clara de permisos, plataforma web y errores.
 */

export function stableNotificationId(key) {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (Math.abs(hash) % 2000000000) + 1000;
}

export function buildNotificationSchedulePlan(state) {
  const items = [];
  const globalRem = state.settings?.globalReminder;

  if (globalRem && globalRem.enabled && globalRem.time) {
    const [hour, minute] = globalRem.time.split(":").map(Number);
    items.push({
      id: stableNotificationId("global-daily"),
      title: "🌱 Tu jardín te espera",
      body: "Tómate un respiro para regar tus hábitos de hoy.",
      schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true }
    });
  }

  for (const habit of state.habits || []) {
    if (habit.paused || habit.archived) continue;
    const reminders = Array.isArray(habit.reminders) ? habit.reminders : [];
    reminders.forEach((rem, idx) => {
      if (!rem.time) return;
      const [hour, minute] = rem.time.split(":").map(Number);
      const days = Array.isArray(rem.days) && rem.days.length ? rem.days : [0,1,2,3,4,5,6];

      if (days.length === 7) {
        items.push({
          id: stableNotificationId(`${habit.id}-${idx}-all`),
          title: `${habit.emoji} ${habit.name}`,
          body: "Momento de cuidar tu planta en el jardín.",
          schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true }
        });
      } else {
        days.forEach((dow) => {
          // Capacitor usa weekday 1=Domingo .. 7=Sábado
          items.push({
            id: stableNotificationId(`${habit.id}-${idx}-d${dow}`),
            title: `${habit.emoji} ${habit.name}`,
            body: "Recordatorio programado de tu hábito.",
            schedule: { on: { weekday: dow + 1, hour, minute }, repeats: true, allowWhileIdle: true }
          });
        });
      }
    });
  }

  return items;
}

export async function syncLocalNotifications(state, plugins = null) {
  const capPlugins = plugins || (typeof window !== "undefined" && window.Capacitor?.Plugins) || {};
  const LN = capPlugins.LocalNotifications;

  if (!LN) {
    return {
      status: "unsupported_web",
      scheduledCount: 0,
      message: "En navegador web las notificaciones nativas están deshabilitadas; se activarán al compilar en Android o iOS."
    };
  }

  try {
    const perm = await LN.checkPermissions();
    let display = perm?.display;
    if (display !== "granted") {
      const req = await LN.requestPermissions();
      display = req?.display;
    }

    if (display !== "granted") {
      return {
        status: "denied",
        scheduledCount: 0,
        message: "Permiso de notificaciones rechazado. Actívalo en los ajustes del sistema."
      };
    }

    const pending = await LN.getPending();
    if (pending?.notifications?.length) {
      await LN.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    }

    const plan = buildNotificationSchedulePlan(state);
    if (plan.length > 0) {
      await LN.schedule({ notifications: plan });
    }

    return {
      status: "scheduled",
      scheduledCount: plan.length,
      message: plan.length > 0
        ? `Se programaron ${plan.length} recordatorios locales.`
        : "Todos los recordatorios fueron cancelados."
    };
  } catch (err) {
    return {
      status: "error",
      scheduledCount: 0,
      message: `Error al programar notificaciones: ${err.message}`
    };
  }
}
