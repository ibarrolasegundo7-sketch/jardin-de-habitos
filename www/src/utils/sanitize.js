/**
 * Utilidades de sanitización y prevención de XSS.
 * Nunca confía en datos externos o JSON importados.
 */

export const ALLOWED_EMOJIS = Object.freeze([
  "💧", "📖", "🏃", "🧘", "🥗", "🎸", "✍️", "💤", "🧹", "☀️",
  "🌱", "🌿", "🌸", "🎨", "🧠", "🚴", "🍵", "🐾", "💪", "🎯", "⏰", "🚭"
]);

export const ALLOWED_CATEGORIES = Object.freeze([
  "Salud", "Mente", "Movimiento", "Estudio", "Hogar", "Creatividad", "Otro"
]);

export const ALLOWED_COLORS = Object.freeze([
  "#4c8c57", "#3a8fb7", "#d9822b", "#d15b7c", "#8b6bb7", "#5b7c8d", "#7a8c4c"
]);

export function sanitizeText(value, maxLen = 120) {
  if (typeof value !== "string") return "";
  // Elimina caracteres de control invisibles y espacios extremos
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

export function sanitizeId(value, fallbackPrefix = "id") {
  if (typeof value === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(value)) {
    return value;
  }
  return `${fallbackPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function sanitizeEmoji(value) {
  return typeof value === "string" && ALLOWED_EMOJIS.includes(value) ? value : "🌱";
}

export function sanitizeCategory(value) {
  return typeof value === "string" && ALLOWED_CATEGORIES.includes(value) ? value : "Otro";
}

export function sanitizeColor(value) {
  return typeof value === "string" && ALLOWED_COLORS.includes(value) ? value : "#4c8c57";
}

export function sanitizeTime(value) {
  if (typeof value !== "string") return "";
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  return match ? `${match[1]}:${match[2]}` : "";
}

/**
 * Constructor seguro de elementos DOM (usa textContent, nunca innerHTML para datos de usuario).
 */
export function createSafeEl(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val === undefined || val === null) continue;
    if (key === "className") {
      node.className = String(val);
    } else if (key === "text") {
      node.textContent = String(val);
    } else if (key === "dataset" && typeof val === "object") {
      for (const [dk, dv] of Object.entries(val)) {
        node.dataset[dk] = String(dv);
      }
    } else if (key.startsWith("aria-") || key === "role" || key === "type" || key === "id" || key === "title" || key === "for") {
      node.setAttribute(key, String(val));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined) continue;
    if (typeof child === "string") {
      node.appendChild(document.createTextNode(child));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

/**
 * Busca un elemento por data-habit-id sin construir selectores CSS con datos externos.
 */
export function findByDataset(container, attrName, value) {
  if (!container) return null;
  const target = String(value);
  for (const child of container.children) {
    if (child.dataset && child.dataset[attrName] === target) {
      return child;
    }
  }
  return null;
}
