import { SPECIES_CATALOG } from "./species-catalog.js";

/**
 * Renderizador SVG Pixel Art procedural para 15 especies x 9 etapas x 5 estados de salud
 * y decoraciones del jardín. Usa únicamente coordenadas numéricas internas (libre de XSS).
 */

function makeRects() {
  const list = [];
  const px = (x, y, w, h, fill) => {
    list.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`);
  };
  return { list, px };
}

export function renderPlantPixelSVG(speciesId, stageLevel = 1, healthState = "healthy", doneToday = false) {
  const sp = SPECIES_CATALOG[speciesId] || SPECIES_CATALOG.sunflower;
  let { leaf, leafDark, petal, center } = sp;
  let soil = doneToday ? "#5b3b24" : "#8b6443";

  if (healthState === "thirsty") {
    leaf = "#8fa864";
    leafDark = "#6e8549";
    soil = "#b38c67";
  } else if (healthState === "wilted") {
    leaf = "#9c8964";
    leafDark = "#786647";
    petal = "#b38a7c";
    soil = "#c2a88c";
  } else if (healthState === "recovering") {
    leaf = "#6fb379";
    leafDark = "#4f8a58";
  } else if (healthState === "resting") {
    leaf = "#6a9e74";
    leafDark = "#487350";
  }

  const { list, px } = makeRects();

  // Maceta base (y=11..15)
  px(3, 11, 10, 1, sp.potRim);
  px(4, 12, 8, 3, sp.pot);
  px(5, 15, 6, 1, sp.pot);
  px(4, 12, 1, 3, "#00000018");
  px(4, 10, 8, 1, soil);

  // Etapas iniciales compartidas con variación sutil
  if (stageLevel === 1) {
    px(7, 9, 2, 2, "#b5834c");
    px(7, 9, 1, 1, "#d9a96c");
  } else if (stageLevel === 2) {
    px(7, 8, 2, 3, leafDark);
    px(6, 7, 1, 2, leaf);
    px(9, 7, 1, 2, leaf);
  } else if (stageLevel === 3) {
    px(7, 6, 2, 5, leafDark);
    px(4, 7, 3, 2, leaf);
    px(9, 6, 3, 2, leaf);
  } else if (stageLevel === 4) {
    px(7, 5, 2, 6, leafDark);
    px(4, 7, 3, 2, leaf);
    px(9, 6, 3, 2, leaf);
    px(5, 4, 2, 2, leaf);
    px(9, 4, 2, 2, leaf);
  } else {
    // Etapas 5..9: Siluetas únicas por especie
    const isLush = stageLevel >= 6;
    const isLegendary = stageLevel >= 8;

    switch (sp.id) {
      case "cactus":
        px(6, 4, 4, 7, leaf);
        px(7, 4, 1, 6, leafDark);
        px(4, 6, 2, 3, leaf);
        px(10, 5, 2, 3, leaf);
        if (isLush) { px(6, 2, 4, 2, petal); px(7, 2, 2, 1, center); }
        break;
      case "lavender":
        px(7, 6, 2, 5, leafDark);
        px(4, 8, 3, 2, leaf);
        px(9, 8, 3, 2, leaf);
        px(6, 2, 4, 4, petal);
        px(7, 1, 2, 4, center);
        if (isLush) { px(4, 4, 2, 3, petal); px(10, 4, 2, 3, petal); }
        break;
      case "bonsai":
        px(7, 6, 2, 5, "#6b472b");
        px(5, 7, 2, 2, "#6b472b");
        px(4, 4, 8, 3, leaf);
        px(5, 3, 6, 2, leafDark);
        if (isLush) { px(4, 3, 2, 1, petal); px(9, 4, 2, 1, petal); px(7, 2, 2, 1, petal); }
        break;
      case "fresa":
        px(7, 6, 2, 5, leafDark);
        px(4, 6, 8, 2, leaf);
        px(5, 4, 6, 2, leaf);
        if (isLush) { px(4, 7, 2, 2, petal); px(10, 7, 2, 2, petal); px(4, 7, 1, 1, center); }
        break;
      case "bambu":
        px(6, 2, 2, 9, leaf);
        px(6, 5, 2, 1, leafDark);
        px(6, 8, 2, 1, leafDark);
        px(9, 4, 2, 7, leafDark);
        if (isLush) { px(4, 3, 2, 2, center); px(10, 3, 3, 2, leaf); }
        break;
      case "aloe":
        px(7, 3, 2, 8, leaf);
        px(5, 5, 2, 6, leafDark);
        px(9, 5, 2, 6, leafDark);
        px(3, 7, 2, 4, leaf);
        px(11, 7, 2, 4, leaf);
        if (isLush) { px(7, 1, 2, 2, center); }
        break;
      case "monstera":
        px(7, 6, 2, 5, leafDark);
        px(3, 3, 4, 4, leaf);
        px(9, 3, 4, 4, leaf);
        px(4, 5, 1, 1, "#00000022");
        px(11, 5, 1, 1, "#00000022");
        if (isLush) { px(5, 2, 6, 3, leafDark); }
        break;
      case "sakura":
        px(7, 6, 2, 5, "#5c3d28");
        px(3, 2, 10, 4, petal);
        px(5, 1, 6, 2, center);
        px(4, 5, 2, 1, leaf);
        px(10, 5, 2, 1, leaf);
        break;
      case "tulipan":
        px(7, 5, 2, 6, leafDark);
        px(5, 7, 2, 3, leaf);
        px(9, 7, 2, 3, leaf);
        px(6, 2, 4, 4, petal);
        px(7, 1, 1, 1, petal);
        px(9, 1, 1, 1, petal);
        if (isLush) { px(7, 2, 2, 2, center); }
        break;
      case "orquidea":
        px(7, 5, 2, 6, leafDark);
        px(4, 8, 8, 2, leaf);
        px(5, 2, 3, 3, petal);
        px(8, 3, 3, 3, petal);
        px(7, 3, 2, 2, center);
        break;
      case "rosa":
        px(7, 5, 2, 6, leafDark);
        px(4, 7, 3, 2, leaf);
        px(9, 7, 3, 2, leaf);
        px(5, 2, 6, 4, petal);
        px(6, 3, 4, 2, center);
        break;
      case "margarita":
        px(7, 5, 2, 6, leafDark);
        px(4, 7, 3, 2, leaf);
        px(5, 1, 6, 5, petal);
        px(7, 3, 2, 2, center);
        break;
      case "trebol":
        px(7, 6, 2, 5, leafDark);
        px(4, 4, 3, 3, leaf);
        px(9, 4, 3, 3, leaf);
        px(6, 2, 4, 3, center);
        if (isLush) { px(6, 5, 4, 3, leaf); }
        break;
      case "helecho":
        px(7, 7, 2, 4, leafDark);
        px(3, 5, 4, 2, leaf);
        px(9, 5, 4, 2, leaf);
        px(4, 3, 3, 2, center);
        px(9, 3, 3, 2, center);
        break;
      default: // sunflower
        px(7, 5, 2, 6, leafDark);
        px(4, 7, 3, 2, leaf);
        px(9, 7, 3, 2, leaf);
        px(5, 1, 6, 5, petal);
        px(6, 2, 4, 3, center);
        break;
    }

    // Aura dorada sutil para etapas especiales/legendarias (8 y 9)
    if (isLegendary && healthState !== "wilted") {
      px(2, 2, 1, 1, "#ffd166");
      px(13, 3, 1, 1, "#ffd166");
      px(3, 7, 1, 1, "#ffeaa7");
    }
  }

  if (healthState === "thirsty") {
    px(13, 2, 1, 1, "#5bb5df");
    px(12, 3, 3, 2, "#3a8fb7");
  } else if (healthState === "recovering") {
    px(12, 2, 2, 2, "#7bc787");
  }

  return `<svg viewBox="0 0 16 16" width="100%" height="100%" shape-rendering="crispEdges" aria-hidden="true">${list.join("")}</svg>`;
}

export function renderDecorationPixelSVG(decoId) {
  const { list, px } = makeRects();
  switch (decoId) {
    case "stone_path":
      px(2, 11, 5, 3, "#9ca3a8");
      px(8, 9, 6, 3, "#b4bcc2");
      px(4, 6, 5, 2, "#878f94");
      break;
    case "wood_fence":
      px(2, 6, 2, 8, "#8c5b38");
      px(7, 6, 2, 8, "#8c5b38");
      px(12, 6, 2, 8, "#8c5b38");
      px(1, 8, 14, 2, "#a87048");
      px(1, 11, 14, 2, "#a87048");
      break;
    case "garden_bench":
      px(2, 7, 12, 3, "#a87048");
      px(2, 10, 12, 2, "#8c5b38");
      px(3, 12, 2, 3, "#593b25");
      px(11, 12, 2, 3, "#593b25");
      break;
    case "lantern":
      px(7, 5, 2, 10, "#4a4e54");
      px(5, 2, 6, 4, "#f4c430");
      px(4, 1, 8, 1, "#3b3f45");
      break;
    case "fountain":
      px(3, 11, 10, 4, "#9ca3a8");
      px(5, 8, 6, 3, "#b4bcc2");
      px(7, 4, 2, 4, "#5bb5df");
      px(5, 5, 6, 2, "#8ad4f5");
      break;
    case "pond":
      px(2, 8, 12, 6, "#3a8fb7");
      px(4, 9, 8, 4, "#5bb5df");
      px(5, 10, 2, 2, "#4e9a51");
      px(10, 11, 2, 1, "#f7a8c4");
      break;
    default:
      px(6, 10, 4, 4, "#9ca3a8");
  }
  return `<svg viewBox="0 0 16 16" width="100%" height="100%" shape-rendering="crispEdges" aria-hidden="true">${list.join("")}</svg>`;
}
