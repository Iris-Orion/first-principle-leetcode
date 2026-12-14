import { patterns } from "../content/patterns.js";
import { pinNew, touchPin } from "../state.js";

const catalog = Object.fromEntries(patterns.map((pattern) => [pattern.id, pattern]));

function esc(value) {
  return String(value).replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]);
}

function shell({ kicker, title, client }) {
  const root = document.createElement("section");
  root.className = "desk";
  root.innerHTML = `
    <header class="desk-head">
      <div>
        <div class="kicker">${esc(kicker)}</div>
        <h2>${esc(title)}</h2>
      </div>
      <div class="desk-actions">
        <button type="button" class="text" data-act="hint">问师傅一句</button>
        <button type="button" class="text" data-act="close">起身</button>
      </div>
    </header>
    <p class="client"></p>
    <div class="desk-body"></div>
    <p class="whisper" aria-live="polite"></p>
  `;
  root.querySelector(".client").textContent = client;
  return root;
}

export function openDesk(game, station) {
  const pattern = catalog[station.patternId];
  const overlay = document.getElementById("overlay");
  const root = shell({
    kicker: `${zoneName(game, station.zone)} · 衡器`,
    title: station.title,
    client: station.client,
  });
  const body = root.querySelector(".desk-body");
  const whisper = root.querySelector(".whisper");
  let blots = 0;
  let hints = 0;
  let cleanup = () => {};
  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    cleanup();
    document.removeEventListener("keydown", onKey);
    overlay.classList.remove("open");
    overlay.replaceChildren();
    game.refresh();
  };

  const onKey = (event) => {
    if (event.key === "Escape") close();
  };
  document.addEventListener("keydown", onKey);

  root.querySelector("[data-act=close]").addEventListener("click", close);
  root.querySelector("[data-act=hint]").addEventListener("click", () => {
    hints += 1;
    const text = hints === 1 ? `识别：${pattern.signal}` : `模板：${pattern.principle}`;
    whisper.textContent = text;
  });

  const api = {
    say(text) {
      whisper.textContent = text || "";
    },
    blot(text) {
      blots += 1;
      whisper.textContent = text;
      body.classList.remove("shake");
      void body.offsetWidth;
      body.classList.add("shake");
      game.audio.blot();
    },
    finish() {
      cleanup();
      const first = !game.state.solved[station.id];
      const seal = blots === 0 && hints === 0 ? "cinnabar" : "ink";
      if (first) {
        game.state.solved[station.id] = { seal, blots, hints, at: Date.now() };
        if (station.onSolve) station.onSolve(game.state);
        const dropped = pinNew(game.state, station.id, station.title);
        game.save();
        game.audio.seal();
        for (const item of dropped) {
          game.toast(`旧物架只有 ${game.state.belt.cap} 格，把「${item.title}」放到了架下。`);
        }
        if (station.unlocked) game.toast(station.unlocked);
      } else {
        touchPin(game.state, station.id);
        game.save();
        game.audio.knock();
      }
      showCeremony(root, game, station, pattern, { first, seal });
    },
  };

  overlay.replaceChildren(root);
  overlay.classList.add("open");
  if (game.state.solved[station.id]) touchPin(game.state, station.id);
  cleanup = station.mount(body, api) || (() => {});
}

export function openInstrument(game, opts) {
  const overlay = document.getElementById("overlay");
  const root = shell({
    kicker: opts.kicker,
    title: opts.title,
    client: opts.client,
  });
  const body = root.querySelector(".desk-body");
  const whisper = root.querySelector(".whisper");
  root.querySelector("[data-act=hint]").remove();
  let cleanup = () => {};
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    cleanup();
    document.removeEventListener("keydown", onKey);
    overlay.classList.remove("open");
    overlay.replaceChildren();
    game.refresh();
  };
  const onKey = (event) => {
    if (event.key === "Escape") close();
  };
  document.addEventListener("keydown", onKey);
  root.querySelector("[data-act=close]").addEventListener("click", close);
  const api = {
    say(text) {
      whisper.textContent = text || "";
    },
    blot(text) {
      whisper.textContent = text;
      body.classList.remove("shake");
      void body.offsetWidth;
      body.classList.add("shake");
      game.audio.blot();
    },
    finish() {
      cleanup();
      if (opts.onClear) opts.onClear(game.state);
      game.save();
      game.audio.lamp();
      body.innerHTML = `<div class="done-card"><h3>${esc(opts.doneTitle)}</h3><p>${esc(opts.doneBody)}</p></div>`;
      whisper.textContent = "";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn primary";
      button.textContent = "回到屋子";
      button.addEventListener("click", () => {
        if (opts.toast) game.toast(opts.toast);
        close();
      });
      body.appendChild(button);
    },
  };
  overlay.replaceChildren(root);
  overlay.classList.add("open");
  cleanup = opts.mount(body, api) || (() => {});
}

function showCeremony(root, game, station, pattern, { first, seal }) {
  const cores = (pattern.cores || [])
    .map((core) => `${core.id}. ${core.name}`)
    .join("、");
  const stamp = seal === "cinnabar" ? "朱印" : "墨印";
  const head = first
    ? `这架衡器成了。盖的是${stamp}。`
    : "你又走了一遍。原来的印还在。";
  root.querySelector(".desk-body").innerHTML = `
    <div class="ceremony">
      <div class="seal-slam ${seal}">
        <b>${esc(pattern.id)}</b>
        <span>${esc(pattern.title)}</span>
      </div>
      <p class="lead">${esc(head)}</p>
      <p>${esc(pattern.principle)}</p>
      <p class="pit">${esc(station.pitfall)}</p>
      <p class="gain">${esc(station.gain)}</p>
      <p class="cores">代表题：${esc(cores || "这一式在题单里没有单列核心题。")}</p>
      <p class="master">${esc(station.line)}</p>
    </div>
  `;
  root.querySelector(".whisper").textContent = "";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn primary";
  button.textContent = "回到屋子";
  button.addEventListener("click", () => {
    root.querySelector("[data-act=close]").click();
  });
  root.querySelector(".desk-body").appendChild(button);
}

function zoneName(game, id) {
  const zone = game.zones.find((item) => item.id === id);
  return zone ? zone.name : "";
}
