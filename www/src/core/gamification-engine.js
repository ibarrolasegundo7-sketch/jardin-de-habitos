/**
 * Motor de gamificación ética (sin dinero real ni cajas aleatorias):
 * - Monedas virtuales, XP, nivel del jardín, logros y tienda.
 * - Protección anti-duplicación: cada par (hábito + fecha) solo otorga monedas/XP una vez.
 */

export const SHOP_DECORATIONS = Object.freeze([
  { id: "stone_path", name: "Camino de piedra", icon: "🪨", cost: 20, desc: "Sendero acogedor entre parcelas." },
  { id: "wood_fence", name: "Cerca de madera", icon: "🪵", cost: 25, desc: "Delimita tu rincón botánico." },
  { id: "garden_bench", name: "Banco de jardín", icon: "🪑", cost: 40, desc: "Para descansar mirando tus plantas." },
  { id: "lantern", name: "Farol cálido", icon: "🏮", cost: 50, desc: "Ilumina suavemente de noche." },
  { id: "fountain", name: "Fuente de agua", icon: "⛲", cost: 80, desc: "Sonido relajante de agua fresca." },
  { id: "pond", name: "Estanque koi", icon: "🪷", cost: 110, desc: "Pequeño estanque con nenúfares." }
]);

export const ACHIEVEMENTS_CATALOG = Object.freeze([
  { id: "first_water", icon: "🌱", title: "Primer riego", desc: "Completa tu primer hábito." },
  { id: "week_streak", icon: "🗓️", title: "Primera semana", desc: "Alcanza una racha de 7 días." },
  { id: "month_habit", icon: "🌿", title: "Constancia de raíz", desc: "Acumula 30 cumplimientos en un hábito." },
  { id: "centenarian", icon: "🌳", title: "Centenario", desc: "Alcanza una racha de 100 días." },
  { id: "five_blooms", icon: "🌸", title: "Jardín en flor", desc: "Ten 5 plantas en etapa de floración o superior." },
  { id: "rescue_plant", icon: "💧", title: "Rescate botánico", desc: "Recupera una planta que estaba marchita." },
  { id: "decorator", icon: "🏡", title: "Paisajista", desc: "Coloca tu primera decoración en el jardín." }
]);

export function getLevelFromXP(xp) {
  const safeXp = Math.max(0, Number(xp) || 0);
  const level = Math.floor(Math.sqrt(safeXp / 25)) + 1;
  const currentLevelXp = Math.pow(level - 1, 2) * 25;
  const nextLevelXp = Math.pow(level, 2) * 25;
  return {
    level,
    xp: safeXp,
    progressPct: Math.min(100, Math.round(((safeXp - currentLevelXp) / Math.max(1, nextLevelXp - currentLevelXp)) * 100)),
    nextLevelXp
  };
}

/**
 * Otorga monedas y XP por un cumplimiento únicamente si ese (habitId, dateKey)
 * no ha sido recompensado previamente.
 */
export function grantCompletionReward(gamification, habitId, dateKey, streakCount = 1) {
  const g = {
    coins: Number(gamification?.coins) || 0,
    xp: Number(gamification?.xp) || 0,
    rewardedKeys: { ...(gamification?.rewardedKeys || {}) },
    unlockedSpecies: Array.isArray(gamification?.unlockedSpecies) ? [...gamification.unlockedSpecies] : [],
    unlockedDecorations: Array.isArray(gamification?.unlockedDecorations) ? [...gamification.unlockedDecorations] : [],
    achievements: Array.isArray(gamification?.achievements) ? [...gamification.achievements] : []
  };

  const ledgerKey = `${habitId}:${dateKey}`;
  if (g.rewardedKeys[ledgerKey]) {
    return { gamification: g, granted: false, coinsEarned: 0, xpEarned: 0 };
  }

  const streakBonus = streakCount >= 30 ? 5 : streakCount >= 7 ? 3 : 0;
  const coinsEarned = 10 + streakBonus;
  const xpEarned = 15 + streakBonus * 2;

  g.coins += coinsEarned;
  g.xp += xpEarned;
  g.rewardedKeys[ledgerKey] = true;

  return { gamification: g, granted: true, coinsEarned, xpEarned };
}

export function purchaseUnlockable(gamification, type, itemId, cost) {
  const g = {
    ...gamification,
    unlockedSpecies: [...(gamification.unlockedSpecies || [])],
    unlockedDecorations: [...(gamification.unlockedDecorations || [])]
  };
  const targetList = type === "species" ? g.unlockedSpecies : g.unlockedDecorations;
  if (targetList.includes(itemId)) {
    return { gamification: g, ok: false, reason: "already_unlocked" };
  }
  if (g.coins < cost) {
    return { gamification: g, ok: false, reason: "insufficient_coins" };
  }
  g.coins -= cost;
  targetList.push(itemId);
  return { gamification: g, ok: true };
}
