const KEY = "night-ledger-v1";

export function defaultState() {
  return {
    v: 1,
    x: 230,
    y: 380,
    seenIntro: false,
    solved: {},
    gates: { lamps: false, visor: false, bridge: false, slips: false, tape: false, xor: false },
    belt: { cap: 2, pins: [] },
    archive: [],
    mute: false,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      gates: { ...base.gates, ...(parsed.gates || {}) },
      belt: {
        cap: parsed.belt?.cap || base.belt.cap,
        pins: Array.isArray(parsed.belt?.pins) ? parsed.belt.pins : [],
      },
      archive: Array.isArray(parsed.archive) ? parsed.archive : [],
      solved: parsed.solved && typeof parsed.solved === "object" ? parsed.solved : {},
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function clearState() {
  localStorage.removeItem(KEY);
}

/** Refresh a seal already on the shelf. Does not evict. */
export function touchPin(state, id) {
  const at = state.belt.pins.findIndex((pin) => pin.id === id);
  if (at < 0) return;
  const [pin] = state.belt.pins.splice(at, 1);
  state.belt.pins.unshift(pin);
}

/** First time a station is solved: put its seal at the front and evict the tail. */
export function pinNew(state, id, title) {
  if (state.belt.pins.some((pin) => pin.id === id)) {
    touchPin(state, id);
    return [];
  }
  state.belt.pins.unshift({ id, title });
  const dropped = [];
  while (state.belt.pins.length > state.belt.cap) {
    const old = state.belt.pins.pop();
    dropped.push(old);
    if (!state.archive.some((item) => item.id === old.id)) state.archive.unshift(old);
  }
  return dropped;
}
