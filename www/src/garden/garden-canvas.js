import { SHOP_DECORATIONS } from "../core/gamification-engine.js";
import { getPlantHealth, getPlantStage } from "../core/plant-engine.js";
import { createSafeEl } from "../utils/sanitize.js";
import { renderDecorationPixelSVG, renderPlantPixelSVG } from "./pixel-art.js";

/**
 * Jardín interactivo 2D cozy con parcelas, colocación/movimiento de plantas y decoraciones,
 * ampliación del terreno, ciclo día/noche, estaciones y clima ambiental ligero.
 */

export function getActiveSeason(hemisphere = "south", override = "auto", now = new Date()) {
  if (override && override !== "auto") return override;
  const month = now.getMonth() + 1; // 1..12
  const northSeason = month >= 3 && month <= 5 ? "spring"
    : month >= 6 && month <= 8 ? "summer"
    : month >= 9 && month <= 11 ? "autumn" : "winter";
  if (hemisphere === "north") return northSeason;
  const flip = { spring: "autumn", summer: "winter", autumn: "spring", winter: "summer" };
  return flip[northSeason];
}

export function isNightTime(now = new Date()) {
  const h = now.getHours();
  return h < 6 || h >= 20;
}

export function renderInteractiveGarden(container, {
  state,
  todayKey,
  selectedPlotIndex,
  moveSourceIndex,
  onSelectPlot
}) {
  container.innerHTML = "";
  const season = getActiveSeason(state.settings.hemisphere, state.settings.seasonOverride);
  const night = isNightTime();
  const weather = state.settings.weatherOverride === "auto"
    ? (season === "winter" ? "snow" : season === "autumn" ? "rain" : "clear")
    : state.settings.weatherOverride;

  const scene = createSafeEl("div", {
    className: `cozy-garden-scene season-${season} ${night ? "is-night" : "is-day"} weather-${weather} ${state.settings.animationsEnabled ? "anims-on" : "anims-off"}`
  });

  // Capa ambiental ligera (lluvia, nieve o mariposas)
  const fxLayer = createSafeEl("div", { className: "garden-fx-layer", "aria-hidden": "true" });
  if (state.settings.animationsEnabled) {
    const particleCount = weather === "clear" ? 3 : 10;
    for (let i = 0; i < particleCount; i++) {
      const p = createSafeEl("span", {
        className: weather === "rain" ? "fx-rain" : weather === "snow" ? "fx-snow" : "fx-butterfly",
        text: weather === "clear" ? "🦋" : ""
      });
      p.style.left = `${(i * 11 + 7) % 92}%`;
      p.style.animationDelay = `${(i * 0.45) % 3}s`;
      fxLayer.appendChild(p);
    }
  }
  scene.appendChild(fxLayer);

  const grid = createSafeEl("div", { className: "parcel-grid", role: "grid", "aria-label": "Parcelas del jardín" });
  const habitsById = new Map(state.habits.map((h) => [h.id, h]));

  state.garden.plots.forEach((plot, idx) => {
    const isSelected = selectedPlotIndex === idx;
    const isMoveSource = moveSourceIndex === idx;
    const cell = createSafeEl("button", {
      type: "button",
      className: `parcel-cell ${isSelected ? "selected" : ""} ${isMoveSource ? "moving" : ""}`,
      dataset: { plotIndex: idx }
    });

    if (plot.type === "habit" && habitsById.has(plot.itemId)) {
      const habit = habitsById.get(plot.itemId);
      const completedCount = Object.values(habit.logs || {}).filter((l) => l?.completed).length;
      const stage = getPlantStage(completedCount);
      const health = getPlantHealth(habit, todayKey, state.settings.vacationMode);
      const doneToday = Boolean(habit.logs?.[todayKey]?.completed);

      cell.setAttribute("aria-label", `Parcela ${idx + 1}: ${habit.name}, ${stage.label}, ${health.label}`);
      const sprite = createSafeEl("div", { className: `parcel-sprite health-${health.state}` });
      sprite.innerHTML = renderPlantPixelSVG(habit.plantType, stage.level, health.state, doneToday);

      const label = createSafeEl("span", { className: "parcel-label", text: `${habit.emoji} ${habit.name}` });
      const badge = createSafeEl("span", {
        className: `parcel-badge ${doneToday ? "done" : health.state}`,
        text: doneToday ? "✓" : health.icon
      });
      cell.append(sprite, label, badge);
    } else if (plot.type === "decoration" && plot.itemId) {
      const deco = SHOP_DECORATIONS.find((d) => d.id === plot.itemId);
      cell.setAttribute("aria-label", `Parcela ${idx + 1}: ${deco ? deco.name : "Decoración"}`);
      const sprite = createSafeEl("div", { className: "parcel-sprite" });
      sprite.innerHTML = renderDecorationPixelSVG(plot.itemId);
      const label = createSafeEl("span", { className: "parcel-label", text: deco ? deco.name : "Adorno" });
      cell.append(sprite, label);
    } else {
      cell.classList.add("is-empty");
      cell.setAttribute("aria-label", `Parcela ${idx + 1}: vacía`);
      const plus = createSafeEl("span", { className: "parcel-empty-mark", text: moveSourceIndex !== null ? "⬇ Mover aquí" : "🌱" });
      cell.appendChild(plus);
    }

    cell.addEventListener("click", () => onSelectPlot(idx));
    grid.appendChild(cell);
  });

  scene.appendChild(grid);
  container.appendChild(scene);
}
