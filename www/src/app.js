import { isValidDateKey, formatReadableDate, todayKey } from "./core/date-utils.js";
import {
  ACHIEVEMENTS_CATALOG,
  SHOP_DECORATIONS,
  getLevelFromXP,
  grantCompletionReward,
  purchaseUnlockable
} from "./core/gamification-engine.js";
import {
  createHabit,
  isHabitCompletedOn,
  isHabitScheduledOn,
  toggleHabitLog,
  updateHabitFrequency
} from "./core/habit-engine.js";
import { getPlantHealth, getPlantStage } from "./core/plant-engine.js";
import { buildHeatmapMatrix, buildStatisticsSummary } from "./core/statistics-engine.js";
import { ambientAudio } from "./garden/ambient-audio.js";
import { renderInteractiveGarden } from "./garden/garden-canvas.js";
import { renderDecorationPixelSVG, renderPlantPixelSVG } from "./garden/pixel-art.js";
import { SPECIES_CATALOG } from "./garden/species-catalog.js";
import {
  buildExportPayload,
  generateCSVReport,
  mergeImportedState,
  parseAndPreviewImport
} from "./services/backup.js";
import {
  hideSplashScreen,
  isNativePlatform,
  registerNativeLifecycle,
  shareOrDownloadFile,
  syncStatusBarTheme,
  triggerHaptic
} from "./services/native-bridge.js";
import { syncLocalNotifications } from "./services/notifications.js";
import { StorageService, createDefaultState, createInitialGardenLayout } from "./services/storage.js";
import { ALLOWED_CATEGORIES, ALLOWED_EMOJIS, createSafeEl, sanitizeText } from "./utils/sanitize.js";

/**
 * Orquestador principal de Jardín de Hábitos (modular, local-first, XSS-safe).
 */

const storage = new StorageService();
let state = createDefaultState();
let activeTab = "panel-garden";
let selectedPlotIndex = null;
let moveSourceIndex = null;
let searchQuery = "";
let filterCategory = "Todas";
let pendingImport = null;
let onboardingStep = 0;
let actionLock = false;

const ONBOARDING_STEPS = [
  { title: "1. Tu jardín de hábitos", text: "Cada hábito que cultivas es una planta pixel art que crece contigo día a día." },
  { title: "2. Crea tus hábitos", text: "Configura hábitos diarios, días específicos, metas cuantitativas o temporizadores." },
  { title: "3. Riega con un toque", text: "Cumple tus metas en la pestaña Hoy o tocando tu planta en el jardín." },
  { title: "4. Crecimiento sin culpa", text: "9 etapas de evolución. Los días de descanso o pausa nunca marchitan tus plantas." },
  { title: "5. Personaliza tu espacio", text: "Gana monedas al cumplir y desbloquea 15 especies y decoraciones para tu jardín 2D." },
  { title: "6. Recordatorios amables", text: "Programa notificaciones locales en tu teléfono sin depender de servidores." },
  { title: "7. Privacidad total", text: "Tus datos viven 100 % en tu dispositivo con copias automáticas locales y exportación JSON/CSV." }
];

function showToast(message) {
  const box = document.getElementById("toast-container");
  if (!box) return;
  const t = createSafeEl("div", { className: "toast", text: message });
  box.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

function resolveTheme(pref) {
  if (pref === "auto") {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return pref;
}

function applyTheme() {
  const effective = resolveTheme(state.settings.theme);
  document.documentElement.setAttribute("data-theme", effective);
  syncStatusBarTheme(effective === "dark");
}

function renderTopHUD() {
  const nowKey = todayKey();
  const dateEl = document.getElementById("today-label");
  if (dateEl) dateEl.textContent = formatReadableDate(new Date());

  const brandLogo = document.getElementById("brand-pixel-icon");
  if (brandLogo) brandLogo.innerHTML = renderPlantPixelSVG("sunflower", 6, "healthy", true);

  const lvl = getLevelFromXP(state.gamification.xp);
  const hudEl = document.getElementById("hud-pills");
  if (hudEl) {
    hudEl.innerHTML = "";
    hudEl.append(
      createSafeEl("span", { className: "hud-chip", text: `🪙 ${state.gamification.coins}` }),
      createSafeEl("span", { className: "hud-chip", text: `⭐ Nv.${lvl.level}` })
    );
  }

  const due = state.habits.filter((h) => isHabitScheduledOn(h, nowKey, state.settings.vacationMode));
  const pending = due.filter((h) => !isHabitCompletedOn(h, nowKey)).length;
  const remTitle = document.getElementById("reminder-title");
  if (remTitle) {
    remTitle.textContent = state.habits.length === 0
      ? "Tu jardín espera su primera semilla"
      : pending === 0
        ? "¡Hoy no te falta ningún hábito!"
        : `Hoy te ${pending === 1 ? "falta 1 hábito" : `faltan ${pending} hábitos`}`;
  }
}

function renderGardenSection() {
  const mount = document.getElementById("interactive-garden-mount");
  if (!mount) return;
  const nowKey = todayKey();

  renderInteractiveGarden(mount, {
    state,
    todayKey: nowKey,
    selectedPlotIndex,
    moveSourceIndex,
    onSelectPlot: (idx) => handlePlotClick(idx)
  });

  const inspector = document.getElementById("plot-inspector");
  if (!inspector) return;
  inspector.innerHTML = "";

  if (selectedPlotIndex === null) {
    inspector.appendChild(createSafeEl("p", {
      className: "habit-freq",
      text: "Toca cualquier parcela para regar, mover o decorar tu jardín."
    }));
    return;
  }

  const plot = state.garden.plots[selectedPlotIndex];
  const row = createSafeEl("div", { style: "display:flex;gap:8px;flex-wrap:wrap;align-items:center;" });

  if (plot?.type === "habit") {
    const habit = state.habits.find((h) => h.id === plot.itemId);
    if (habit) {
      const done = isHabitCompletedOn(habit, nowKey);
      const count = Object.values(habit.logs || {}).filter((l) => l?.completed).length;
      const stage = getPlantStage(count);
      const health = getPlantHealth(habit, nowKey, state.settings.vacationMode);

      inspector.appendChild(createSafeEl("p", {
        style: "margin:0 0 8px;font-weight:800;",
        text: `${habit.emoji} ${habit.name} · ${stage.label} (${count}) · ${health.icon} ${health.label}`
      }));

      const waterBtn = createSafeEl("button", {
        type: "button",
        className: "btn-primary",
        text: done ? "✓ Regado hoy (Deshacer)" : "💧 Regar hoy"
      });
      waterBtn.addEventListener("click", () => handleToggleHabit(habit.id));

      const moveBtn = createSafeEl("button", {
        type: "button",
        className: "btn-secondary",
        text: moveSourceIndex === selectedPlotIndex ? "Cancelar mover" : "↕️ Mover parcela"
      });
      moveBtn.addEventListener("click", () => {
        moveSourceIndex = moveSourceIndex === selectedPlotIndex ? null : selectedPlotIndex;
        renderGardenSection();
      });

      const editBtn = createSafeEl("button", { type: "button", className: "btn-secondary", text: "⚙️ Editar" });
      editBtn.addEventListener("click", () => openHabitModal(habit.id));

      row.append(waterBtn, moveBtn, editBtn);
    }
  } else if (plot?.type === "decoration") {
    const deco = SHOP_DECORATIONS.find((d) => d.id === plot.itemId);
    inspector.appendChild(createSafeEl("p", { style: "margin:0 0 8px;font-weight:800;", text: `Decoración: ${deco ? deco.name : "Adorno"}` }));
    const removeBtn = createSafeEl("button", { type: "button", className: "btn-danger", text: "Quitar adorno" });
    removeBtn.addEventListener("click", async () => {
      state.garden.plots[selectedPlotIndex] = { index: selectedPlotIndex, type: "empty", itemId: null };
      await storage.save(state);
      renderGardenSection();
    });
    row.appendChild(removeBtn);
  } else {
    inspector.appendChild(createSafeEl("p", { style: "margin:0 0 8px;font-weight:800;", text: `Parcela #${selectedPlotIndex + 1} libre` }));
    const plantBtn = createSafeEl("button", { type: "button", className: "btn-primary", text: "+ Plantar hábito aquí" });
    plantBtn.addEventListener("click", () => openHabitModal(null, selectedPlotIndex));
    row.appendChild(plantBtn);

    if (state.gamification.unlockedDecorations.length > 0) {
      const select = createSafeEl("select", { className: "form-input", style: "width:auto;min-width:160px;" });
      state.gamification.unlockedDecorations.forEach((dId) => {
        const d = SHOP_DECORATIONS.find((x) => x.id === dId);
        if (d) select.appendChild(createSafeEl("option", { text: `${d.icon} ${d.name}` }));
        if (d) select.lastChild.value = d.id;
      });
      const placeBtn = createSafeEl("button", { type: "button", className: "btn-secondary", text: "Colocar" });
      placeBtn.addEventListener("click", async () => {
        state.garden.plots[selectedPlotIndex] = { index: selectedPlotIndex, type: "decoration", itemId: select.value };
        await storage.save(state);
        renderGardenSection();
      });
      row.append(select, placeBtn);
    }
  }

  inspector.appendChild(row);
}

async function handlePlotClick(idx) {
  if (moveSourceIndex !== null && moveSourceIndex !== idx) {
    const tmp = state.garden.plots[moveSourceIndex];
    state.garden.plots[moveSourceIndex] = { ...state.garden.plots[idx], index: moveSourceIndex };
    state.garden.plots[idx] = { ...tmp, index: idx };
    moveSourceIndex = null;
    selectedPlotIndex = idx;
    await storage.save(state);
    renderGardenSection();
    showToast("Parcela movida.");
    return;
  }
  selectedPlotIndex = idx;
  renderGardenSection();
}

function renderTodaySection() {
  const listEl = document.getElementById("today-list");
  if (!listEl) return;
  listEl.innerHTML = "";
  const nowKey = todayKey();

  const filtered = state.habits
    .filter((h) => !h.archived)
    .filter((h) => filterCategory === "Todas" || h.category === filterCategory)
    .filter((h) => !searchQuery || h.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  if (filtered.length === 0) {
    listEl.appendChild(createSafeEl("div", { className: "section-card", text: "No hay hábitos que coincidan con tu filtro. ¡Crea uno nuevo!" }));
    return;
  }

  filtered.forEach((habit) => {
    const scheduled = isHabitScheduledOn(habit, nowKey, state.settings.vacationMode);
    const done = isHabitCompletedOn(habit, nowKey);
    const log = habit.logs?.[nowKey];

    const row = createSafeEl("div", { className: `today-row ${done ? "done" : ""}` });
    const left = createSafeEl("div", { style: "min-width:0;flex:1;" });
    left.appendChild(createSafeEl("strong", {
      style: "display:block;overflow-wrap:anywhere;",
      text: `${habit.emoji} ${habit.name}`
    }));

    let subtitle = `${habit.category} · ${scheduled ? "Programado hoy" : habit.paused ? "Pausado" : "Día de descanso"}`;
    if (habit.goalType === "quantitative") {
      subtitle += ` · ${log?.count || 0}/${habit.targetValue} ${habit.unit || "uds"}`;
    } else if (habit.goalType === "timed") {
      const elapsedSec = habit.activeTimer?.startedAt
        ? (habit.activeTimer.accumulatedSec || 0) + Math.floor((Date.now() - habit.activeTimer.startedAt) / 1000)
        : (habit.activeTimer?.accumulatedSec || 0);
      subtitle += ` · ${Math.floor(elapsedSec / 60)}/${habit.targetValue} min`;
    }
    left.appendChild(createSafeEl("span", { style: "font-size:0.78rem;color:var(--text-muted);", text: subtitle }));

    const actions = createSafeEl("div", { style: "display:flex;gap:6px;align-items:center;" });
    if (habit.goalType === "timed" && scheduled && !done) {
      const running = Boolean(habit.activeTimer?.startedAt);
      const tBtn = createSafeEl("button", {
        type: "button",
        className: "btn-secondary",
        text: running ? "⏸ Pausar" : "▶ Iniciar"
      });
      tBtn.addEventListener("click", () => handleToggleTimer(habit.id));
      actions.appendChild(tBtn);
    }

    const btn = createSafeEl("button", {
      type: "button",
      className: done ? "btn-primary" : "btn-secondary",
      text: !scheduled ? "Extra +" : habit.goalType === "quantitative" && !done ? "+1" : done ? "✓ Hecho" : "💧 Regar"
    });
    btn.addEventListener("click", () => handleToggleHabit(habit.id, !scheduled));
    actions.appendChild(btn);

    row.append(left, actions);
    listEl.appendChild(row);
  });
}

async function handleToggleTimer(habitId) {
  const idx = state.habits.findIndex((h) => h.id === habitId);
  if (idx < 0) return;
  const h = state.habits[idx];
  const nowKey = todayKey();
  const timer = { ...(h.activeTimer || { startedAt: null, accumulatedSec: 0, dateKey: nowKey }) };

  if (timer.dateKey !== nowKey) {
    timer.accumulatedSec = 0;
    timer.startedAt = null;
    timer.dateKey = nowKey;
  }

  if (timer.startedAt) {
    timer.accumulatedSec += Math.floor((Date.now() - timer.startedAt) / 1000);
    timer.startedAt = null;
    if (timer.accumulatedSec >= h.targetValue * 60) {
      await handleToggleHabit(habitId, false);
      return;
    }
  } else {
    timer.startedAt = Date.now();
  }

  state.habits[idx] = { ...h, activeTimer: timer };
  await storage.save(state);
  renderTodaySection();
}

async function handleToggleHabit(habitId, asExtra = false) {
  if (actionLock) return;
  actionLock = true;
  try {
    const idx = state.habits.findIndex((h) => h.id === habitId);
    if (idx < 0) return;

    const nowKey = todayKey();
    const prevHabit = state.habits[idx];
    const prevCount = Object.values(prevHabit.logs || {}).filter((l) => l?.completed).length;
    const prevStage = getPlantStage(prevCount).level;

    const res = toggleHabitLog(prevHabit, nowKey, {
      vacationMode: state.settings.vacationMode,
      allowExtra: asExtra,
      deltaValue: prevHabit.goalType === "quantitative" ? 1 : null
    });

    if (!res.changed) return;
    state.habits[idx] = res.habit;

    if (res.action === "completed" || res.action === "extra") {
      const reward = grantCompletionReward(state.gamification, habitId, nowKey, 1);
      state.gamification = reward.gamification;
      const newCount = Object.values(res.habit.logs || {}).filter((l) => l?.completed).length;
      const newStage = getPlantStage(newCount).level;

      if (newStage > prevStage) {
        triggerHaptic("success");
        ambientAudio.playBloom(state.settings.soundEnabled);
        showToast(`🌸 ¡${res.habit.name} subió a ${getPlantStage(newCount).label}!`);
      } else {
        triggerHaptic("light");
        ambientAudio.playWater(state.settings.soundEnabled);
        if (reward.granted) showToast(`💧 +${reward.coinsEarned} monedas`);
      }
    } else {
      triggerHaptic("light");
    }

    await storage.save(state);
    renderAll();
  } finally {
    actionLock = false;
  }
}

function renderStatsSection() {
  const kpisEl = document.getElementById("stats-kpis");
  const heatEl = document.getElementById("stats-heatmap");
  const listEl = document.getElementById("stats-habits-list");
  if (!kpisEl || !heatEl || !listEl) return;

  const nowKey = todayKey();
  const summary = buildStatisticsSummary(state.habits, nowKey, state.settings.vacationMode);

  kpisEl.innerHTML = "";
  const cards = [
    ["Hoy", `${summary.daily.rate}%`],
    ["Semanal", `${summary.weekly.rate}% (${summary.weeklyDelta >= 0 ? "+" : ""}${summary.weeklyDelta}%)`],
    ["Mensual / Anual", `${summary.monthly.rate}% / ${summary.annual.rate}%`],
    ["Racha máx.", `🔥 ${summary.bestHistoricalStreak}d`]
  ];
  cards.forEach(([label, val]) => {
    const c = createSafeEl("div", { className: "kpi-card" }, [
      createSafeEl("p", { className: "kpi-label", text: label }),
      createSafeEl("p", { className: "kpi-value", text: val })
    ]);
    kpisEl.appendChild(c);
  });

  heatEl.innerHTML = "";
  const cells = buildHeatmapMatrix(state.habits, 16, nowKey, state.settings.vacationMode);
  cells.forEach((cell) => {
    const d = createSafeEl("div", {
      className: `heat-cell lvl-${cell.level}`,
      title: `${cell.dateKey}: ${cell.completed}/${cell.scheduled} (${cell.rate}%)`
    });
    heatEl.appendChild(d);
  });

  listEl.innerHTML = "";
  summary.perHabit.forEach((item) => {
    listEl.appendChild(createSafeEl("div", { className: "today-row" }, [
      createSafeEl("span", { text: `${item.emoji} ${item.name}` }),
      createSafeEl("span", { text: `🔥 ${item.currentStreak}d · Mejor ${item.bestStreak}d · ${item.historicalRate}%` })
    ]));
  });
}

function renderCollectionSection() {
  const speciesEl = document.getElementById("collection-species");
  const shopEl = document.getElementById("collection-shop");
  const achEl = document.getElementById("collection-achievements");
  if (!speciesEl || !shopEl || !achEl) return;

  speciesEl.innerHTML = "";
  Object.values(SPECIES_CATALOG).forEach((sp) => {
    const unlocked = state.gamification.unlockedSpecies.includes(sp.id);
    const card = createSafeEl("div", { className: "kpi-card", style: "display:flex;flex-direction:column;align-items:center;gap:6px;" });
    const icon = createSafeEl("div", { style: "width:48px;height:48px;" });
    icon.innerHTML = renderPlantPixelSVG(sp.id, 6, "healthy", true);
    card.append(icon, createSafeEl("strong", { style: "font-size:0.8rem;", text: sp.name }));
    if (unlocked) {
      card.appendChild(createSafeEl("span", { style: "font-size:0.74rem;color:var(--accent-green);", text: "Desbloqueada" }));
    } else {
      const buyBtn = createSafeEl("button", { type: "button", className: "btn-secondary", text: `🪙 ${sp.cost}` });
      buyBtn.addEventListener("click", async () => {
        const res = purchaseUnlockable(state.gamification, "species", sp.id, sp.cost);
        if (!res.ok) { showToast("Monedas insuficientes."); return; }
        state.gamification = res.gamification;
        await storage.save(state);
        renderAll();
        showToast(`🌱 ¡${sp.name} desbloqueada!`);
      });
      card.appendChild(buyBtn);
    }
    speciesEl.appendChild(card);
  });

  shopEl.innerHTML = "";
  SHOP_DECORATIONS.forEach((deco) => {
    const unlocked = state.gamification.unlockedDecorations.includes(deco.id);
    const row = createSafeEl("div", { className: "today-row" });
    const svgWrap = createSafeEl("div", { style: "width:36px;height:36px;flex-shrink:0;" });
    svgWrap.innerHTML = renderDecorationPixelSVG(deco.id);
    row.append(
      createSafeEl("div", { style: "display:flex;align-items:center;gap:10px;" }, [
        svgWrap,
        createSafeEl("div", {}, [
          createSafeEl("strong", { text: deco.name }),
          createSafeEl("p", { style: "margin:0;font-size:0.76rem;color:var(--text-muted);", text: deco.desc })
        ])
      ]),
      unlocked
        ? createSafeEl("span", { style: "font-weight:700;color:var(--accent-green);", text: "En inventario" })
        : (() => {
            const b = createSafeEl("button", { type: "button", className: "btn-secondary", text: `🪙 ${deco.cost}` });
            b.addEventListener("click", async () => {
              const res = purchaseUnlockable(state.gamification, "decoration", deco.id, deco.cost);
              if (!res.ok) { showToast("Monedas insuficientes."); return; }
              state.gamification = res.gamification;
              await storage.save(state);
              renderAll();
              showToast(`🏡 ¡${deco.name} adquirida!`);
            });
            return b;
          })()
    );
    shopEl.appendChild(row);
  });

  achEl.innerHTML = "";
  ACHIEVEMENTS_CATALOG.forEach((a) => {
    const unlocked = state.gamification.achievements.includes(a.id);
    achEl.appendChild(createSafeEl("div", { className: `today-row ${unlocked ? "done" : ""}` }, [
      createSafeEl("span", { text: `${unlocked ? a.icon : "🔒"} ${a.title} — ${a.desc}` })
    ]));
  });
}

function renderAll() {
  applyTheme();
  renderTopHUD();
  renderGardenSection();
  renderTodaySection();
  renderStatsSection();
  renderCollectionSection();
}

function openHabitModal(habitId = null, targetPlot = null) {
  const modal = document.getElementById("habit-modal");
  const habit = habitId ? state.habits.find((h) => h.id === habitId) : null;
  document.getElementById("habit-id").value = habit ? habit.id : "";
  document.getElementById("habit-plot-target").value = targetPlot !== null ? String(targetPlot) : "";
  document.getElementById("habit-name-input").value = habit ? habit.name : "";
  document.getElementById("habit-emoji-select").value = habit ? habit.emoji : ALLOWED_EMOJIS[0];
  document.getElementById("habit-cat-select").value = habit ? habit.category : ALLOWED_CATEGORIES[0];
  document.getElementById("habit-species-select").value = habit ? habit.plantType : "sunflower";
  document.getElementById("habit-freq-select").value = habit ? habit.frequencyType : "daily";
  document.getElementById("habit-goal-select").value = habit ? habit.goalType : "check";
  document.getElementById("habit-target-input").value = habit ? String(habit.targetValue) : "1";
  document.getElementById("habit-reminder-input").value = habit?.reminders?.[0]?.time || "";
  document.getElementById("btn-delete-habit").style.display = habit ? "inline-flex" : "none";
  modal.classList.add("open");
}

function renderOnboarding() {
  const modal = document.getElementById("onboarding-modal");
  if (!modal) return;
  if (state.onboardingDone) {
    modal.classList.remove("open");
    return;
  }
  const step = ONBOARDING_STEPS[onboardingStep];
  document.getElementById("onb-title").textContent = step.title;
  document.getElementById("onb-text").textContent = step.text;
  document.getElementById("onb-next").textContent = onboardingStep === ONBOARDING_STEPS.length - 1 ? "Crear mi primera planta" : "Siguiente";
  modal.classList.add("open");
}

function populateStaticSelects() {
  const emSel = document.getElementById("habit-emoji-select");
  ALLOWED_EMOJIS.forEach((e) => emSel.appendChild(createSafeEl("option", { text: e })));

  const catSel = document.getElementById("habit-cat-select");
  ALLOWED_CATEGORIES.forEach((c) => catSel.appendChild(createSafeEl("option", { text: c })));

  const spSel = document.getElementById("habit-species-select");
  Object.values(SPECIES_CATALOG).forEach((sp) => {
    const opt = createSafeEl("option", { text: sp.name });
    opt.value = sp.id;
    spSel.appendChild(opt);
  });
}

function bindEvents() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-item").forEach((b) => b.setAttribute("aria-selected", "false"));
      document.querySelectorAll(".view-panel").forEach((p) => p.classList.remove("active"));
      btn.setAttribute("aria-selected", "true");
      activeTab = btn.getAttribute("aria-controls");
      document.getElementById(activeTab)?.classList.add("active");
    });
  });

  document.getElementById("btn-new-habit").addEventListener("click", () => openHabitModal());
  document.getElementById("btn-close-modal").addEventListener("click", () => document.getElementById("habit-modal").classList.remove("open"));

  document.getElementById("habit-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("habit-id").value;
    const plotTarget = document.getElementById("habit-plot-target").value;
    const name = sanitizeText(document.getElementById("habit-name-input").value, 80);
    if (!name) return;

    const payload = {
      name,
      emoji: document.getElementById("habit-emoji-select").value,
      category: document.getElementById("habit-cat-select").value,
      plantType: document.getElementById("habit-species-select").value,
      frequencyType: document.getElementById("habit-freq-select").value,
      goalType: document.getElementById("habit-goal-select").value,
      targetValue: Number(document.getElementById("habit-target-input").value) || 1,
      reminders: document.getElementById("habit-reminder-input").value
        ? [{ time: document.getElementById("habit-reminder-input").value, days: [0,1,2,3,4,5,6] }]
        : []
    };

    if (id) {
      const idx = state.habits.findIndex((h) => h.id === id);
      if (idx >= 0) {
        let updated = updateHabitFrequency(state.habits[idx], payload, todayKey());
        updated = { ...updated, ...payload, frequencyHistory: updated.frequencyHistory };
        state.habits[idx] = updated;
      }
    } else {
      const newHabit = createHabit(payload, todayKey());
      state.habits.push(newHabit);
      const freePlot = plotTarget !== "" && state.garden.plots[Number(plotTarget)]?.type === "empty"
        ? state.garden.plots[Number(plotTarget)]
        : state.garden.plots.find((p) => p.type === "empty");
      if (freePlot) {
        freePlot.type = "habit";
        freePlot.itemId = newHabit.id;
      }
    }

    await storage.save(state);
    await syncLocalNotifications(state);
    document.getElementById("habit-modal").classList.remove("open");
    renderAll();
    showToast("Hábito guardado.");
  });

  document.getElementById("btn-delete-habit").addEventListener("click", async () => {
    const id = document.getElementById("habit-id").value;
    state.habits = state.habits.filter((h) => h.id !== id);
    state.garden.plots = state.garden.plots.map((p) => (p.type === "habit" && p.itemId === id ? { ...p, type: "empty", itemId: null } : p));
    await storage.save(state);
    await syncLocalNotifications(state);
    document.getElementById("habit-modal").classList.remove("open");
    selectedPlotIndex = null;
    renderAll();
    showToast("Hábito eliminado.");
  });

  document.getElementById("btn-expand-garden").addEventListener("click", async () => {
    if (state.gamification.coins < 60) { showToast("Necesitas 60 monedas para ampliar el jardín."); return; }
    state.gamification.coins -= 60;
    const nextLayout = createInitialGardenLayout(state.garden.plotsCount + 4);
    state.garden.plots.forEach((p, i) => { nextLayout.plots[i] = p; });
    state.garden = nextLayout;
    await storage.save(state);
    renderAll();
    showToast("🌿 ¡Jardín ampliado con 4 nuevas parcelas!");
  });

  // Ajustes: tema, clima, vacaciones, notificaciones, export/import
  document.getElementById("setting-theme").addEventListener("change", async (e) => {
    state.settings.theme = e.target.value;
    await storage.save(state);
    applyTheme();
  });

  document.getElementById("setting-sound").addEventListener("change", async (e) => {
    state.settings.soundEnabled = e.target.checked;
    await storage.save(state);
  });

  document.getElementById("setting-anims").addEventListener("change", async (e) => {
    state.settings.animationsEnabled = e.target.checked;
    await storage.save(state);
    renderGardenSection();
  });

  document.getElementById("setting-vacation").addEventListener("change", async (e) => {
    state.settings.vacationMode.enabled = e.target.checked;
    await storage.save(state);
    renderAll();
  });

  document.getElementById("btn-save-global-notif").addEventListener("click", async () => {
    state.settings.globalReminder = {
      enabled: document.getElementById("setting-notif-enabled").checked,
      time: document.getElementById("setting-notif-time").value || "20:00"
    };
    await storage.save(state);
    const res = await syncLocalNotifications(state);
    showToast(res.message);
  });

  document.getElementById("btn-export-json").addEventListener("click", async () => {
    const payload = JSON.stringify(buildExportPayload(state), null, 2);
    const res = await shareOrDownloadFile(`jardin-habitos-${todayKey()}.json`, payload, "application/json");
    if (res.ok) showToast("Copia JSON generada.");
    else showToast(`Error al exportar: ${res.error}`);
  });

  document.getElementById("btn-export-csv").addEventListener("click", async () => {
    const csv = generateCSVReport(state, todayKey());
    const res = await shareOrDownloadFile(`jardin-estadisticas-${todayKey()}.csv`, csv, "text/csv");
    if (res.ok) showToast("Reporte CSV generado.");
    else showToast(`Error al exportar CSV: ${res.error}`);
  });

  const fileInput = document.getElementById("import-file-input");
  document.getElementById("btn-import-json").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        pendingImport = parseAndPreviewImport(String(reader.result), state);
        document.getElementById("import-preview-text").textContent =
          `Hábitos: ${pendingImport.preview.habitsCount} · Registros: ${pendingImport.preview.totalLogs} · Duplicados detectados: ${pendingImport.preview.duplicates}`;
        document.getElementById("import-modal").classList.add("open");
      } catch (err) {
        showToast(err.message);
      }
      fileInput.value = "";
    };
    reader.readAsText(file);
  });

  document.getElementById("btn-import-replace").addEventListener("click", async () => {
    if (!pendingImport) return;
    await storage.createBackup("pre-import-replace", state);
    state = pendingImport.state;
    await storage.save(state);
    document.getElementById("import-modal").classList.remove("open");
    renderAll();
    showToast("Datos reemplazados (copia previa guardada).");
  });

  document.getElementById("btn-import-merge").addEventListener("click", async () => {
    if (!pendingImport) return;
    await storage.createBackup("pre-import-merge", state);
    state = mergeImportedState(state, pendingImport.state);
    await storage.save(state);
    document.getElementById("import-modal").classList.remove("open");
    renderAll();
    showToast("Datos combinados correctamente.");
  });

  document.getElementById("btn-import-cancel").addEventListener("click", () => {
    pendingImport = null;
    document.getElementById("import-modal").classList.remove("open");
  });

  // Onboarding
  document.getElementById("onb-skip").addEventListener("click", async () => {
    state.onboardingDone = true;
    await storage.save(state);
    renderOnboarding();
  });
  document.getElementById("onb-next").addEventListener("click", async () => {
    if (onboardingStep < ONBOARDING_STEPS.length - 1) {
      onboardingStep++;
      renderOnboarding();
    } else {
      state.onboardingDone = true;
      await storage.save(state);
      renderOnboarding();
      openHabitModal();
    }
  });

  // Ciclo de vida y pausa en segundo plano
  const checkMidnight = async () => {
    const now = todayKey();
    if (state.lastActiveDate !== now) {
      state.lastActiveDate = now;
      await storage.save(state);
      renderAll();
    }
  };
  setInterval(checkMidnight, 30000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      ambientAudio.stopAmbient();
    } else {
      checkMidnight();
    }
  });

  registerNativeLifecycle({
    onResume: checkMidnight,
    onPause: () => ambientAudio.stopAmbient(),
    onBackButton: () => {
      const openModal = document.querySelector(".modal-backdrop.open");
      if (openModal) openModal.classList.remove("open");
    }
  });
}

async function init() {
  populateStaticSelects();
  const loadRes = await storage.load();
  state = loadRes.state;
  if (loadRes.corrupted) {
    showToast("⚠️ Se detectaron datos dañados. No se sobrescribió tu historial; revisa Ajustes.");
  }

  document.getElementById("setting-theme").value = state.settings.theme;
  document.getElementById("setting-sound").checked = state.settings.soundEnabled;
  document.getElementById("setting-anims").checked = state.settings.animationsEnabled;
  document.getElementById("setting-vacation").checked = state.settings.vacationMode.enabled;
  document.getElementById("setting-notif-enabled").checked = state.settings.globalReminder.enabled;
  document.getElementById("setting-notif-time").value = state.settings.globalReminder.time;

  bindEvents();
  renderAll();
  renderOnboarding();
  hideSplashScreen();

  // Registrar Service Worker únicamente en navegador web (nunca dentro de Capacitor nativo)
  if (!isNativePlatform() && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

init();
