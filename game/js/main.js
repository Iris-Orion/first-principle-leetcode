import { createAudio } from "./audio.js";
import { openCourt, openHelp, openLedger, openLetter, openShelf } from "./engine/books.js";
import { openDesk } from "./engine/desk.js";
import { loaders as featureLoaders } from "./features/manifest.js";
import { loaders as stationLoaders } from "./stations/manifest.js";
import { loadState, saveState } from "./state.js";
import { nextGoal, zones } from "./world/map.js";
import { startWorld } from "./world/world.js";

if (new URLSearchParams(location.search).has("reset")) {
  localStorage.removeItem("night-ledger-v1");
}

const state = loadState();
const audio = createAudio();
audio.setMuted(!!state.mute);
const stations = [];
for (const load of stationLoaders) stations.push((await load()).default);
const features = [];
for (const load of featureLoaders) features.push((await load()).default);

const game = {
  state,
  stations,
  features,
  zones,
  audio,
  sim: null,
  goal() {
    return nextGoal(stations, state);
  },
  save() {
    if (game.sim) {
      state.x = game.sim.x;
      state.y = game.sim.y;
    }
    saveState(state);
  },
  toast(message) {
    const item = document.createElement("div");
    item.className = "toast";
    item.textContent = message;
    document.getElementById("toasts").append(item);
    setTimeout(() => item.remove(), 4600);
  },
  refresh() {
    renderHud();
  },
  openStation(station) {
    audio.knock();
    openDesk(game, station);
  },
  openLetter() {
    openLetter(game);
  },
  openFixture(fixture) {
    audio.knock();
    if (fixture.id === "letter") openLetter(game);
    else if (fixture.id === "ledger") openLedger(game);
    else if (fixture.id === "shelf") openShelf(game);
    else if (fixture.id === "court") openCourt(game);
  },
};

function renderHud() {
  const solved = Object.keys(state.solved).length;
  document.getElementById("count").textContent = `${solved} / ${stations.length}`;
  const pins = state.belt.pins.map((pin) => pin.title);
  document.getElementById("belt").textContent = pins.length
    ? `架上 ${state.belt.cap} 格：${pins.join(" · ")}`
    : `旧物架空着，容量 ${state.belt.cap}`;
  document.getElementById("mute").textContent = state.mute ? "声关" : "声开";
}

document.getElementById("mute").addEventListener("click", () => {
  state.mute = !state.mute;
  audio.setMuted(state.mute);
  game.save();
  renderHud();
});
document.getElementById("help").addEventListener("click", () => openHelp(game));
renderHud();
startWorld(document.getElementById("house"), game);
