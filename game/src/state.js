// Sunhook Lagoon: persistent player state (coins, tackle, journal, day log).
// Saved to localStorage so a returning angler keeps their album and gear.

const KEY = 'sunhook-lagoon-save-v1';

export function freshState() {
  return {
    coins: 60,
    tackle: { rod: 0, line: 0, bait: 0 },
    spot: 'pier',
    phaseIndex: 1,          // start in the morning, the lagoon at its brightest
    castsThisPhase: 0,
    journal: {},            // speciesId -> { count, bestKg }
    today: [],              // { name, kg, coins, rarity } most recent first
    totalCaught: 0,
    totalEarned: 0,
    sound: true,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    const base = freshState();
    return { ...base, ...parsed, tackle: { ...base.tackle, ...(parsed.tackle || {}) } };
  } catch {
    return freshState();
  }
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ }
}

// Derived tackle effects, one place so the shop text and the maths agree.
export function tackleEffects(state) {
  const { rod, line, bait } = state.tackle;
  return {
    sweetWidth: 0.10 + rod * 0.035,        // cast sweet spot half width (power units)
    needleSpeed: 1.15 - rod * 0.12,        // power needle sweep speed
    reelSpeed: 0.16 + rod * 0.035,         // fight progress per second while holding
    tensionRate: 0.55 - line * 0.11,       // tension climb per second while holding
    surgeGrace: 1 + line * 0.45,           // how long red tension is forgiven
    biteWindow: 0.85 + bait * 0.28,        // seconds to react to a real bite
    waitScale: 1 - bait * 0.16,            // shorter waits with better bait
    rareBoost: 1 + bait * 0.55,            // weight multiplier for Rare and up
  };
}

export function todayValue(state) {
  return state.today.reduce((sum, c) => sum + c.coins, 0);
}
