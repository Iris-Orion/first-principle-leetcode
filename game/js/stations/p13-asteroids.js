import { runRounds } from "../engine/rounds.js";
import { asteroidCollision, collides, collisionKind } from "../logic/asteroids.js";

const rounds = [
  { asteroids: [10, 2, -5], note: "右边来的小，会一路撞下去。弹飞一颗之后看还撞不撞。" },
  { asteroids: [8, -8, 4, -4], note: "一样大就两败。手势不标。" },
];

function label(value) {
  return value > 0 ? `→${value}` : `←${Math.abs(value)}`;
}

export function mountAsteroids(body, round, api) {
  const incoming = round.asteroids;
  let cursor = 0;
  const stack = [];
  let pending = null;
  let done = false;
  let alive = true;
  const timers = [];

  const later = (fn, ms) => {
    const id = setTimeout(() => {
      if (alive) fn();
    }, ms);
    timers.push(id);
  };

  const paint = () => {
    const waiting = incoming.slice(cursor).map((value) => `<span class="rock wait">${label(value)}</span>`).join("");
    const piled = stack.map((value) => `<span class="rock ${value > 0 ? "right" : "left"}">${label(value)}</span>`).join("");
    const flying = pending === null ? "" : `<span class="rock fly">${label(pending)}</span>`;
    const hot = pending !== null && stack.length && collides(stack[stack.length - 1], pending);
    body.innerHTML = `
      <p class="round-tag">第 ${api.index + 1} / ${api.total} 张 · ${round.note}</p>
      <div class="rail">
        <div class="pile">${piled || `<span class="fine">轨道是空的</span>`}</div>
        <div class="fly-slot">${flying}</div>
        <div class="wait-row">${waiting}</div>
      </div>
      ${
        hot
          ? `<div class="btn-row">
              <button type="button" data-kind="pop" class="${api.guided ? "" : ""}">栈顶较小，弹飞它</button>
              <button type="button" data-kind="both">一样大，两颗都碎</button>
              <button type="button" data-kind="die">进来的较小，它自己碎</button>
            </div>`
          : `<p class="fine">同向的不会迎面碰上。向左的一串只是排在轨道上。</p>`
      }
    `;
    if (hot && api.guided) {
      const kind = collisionKind(stack[stack.length - 1], pending);
      body.querySelector(`[data-kind="${kind}"]`)?.classList.add("pulse");
    }
    body.querySelectorAll("[data-kind]").forEach((button) => {
      button.addEventListener("click", () => choose(button.dataset.kind));
    });
  };

  const finishIfReady = () => {
    if (done || pending !== null || cursor < incoming.length) return;
    const expect = asteroidCollision(incoming);
    if (stack.join(",") !== expect.join(",")) {
      api.blot(`剩下 ${stack.map(label).join(" ") || "空轨道"}，不对。`);
      return;
    }
    done = true;
    api.pass();
  };

  const pump = () => {
    if (done || pending !== null) return;
    if (cursor >= incoming.length) {
      paint();
      finishIfReady();
      return;
    }
    pending = incoming[cursor];
    cursor += 1;
    if (stack.length && collides(stack[stack.length - 1], pending)) {
      paint();
      api.say("迎面碰上了。可能一颗碎，可能两颗碎，碎完还可能继续撞下一颗。");
      return;
    }
    stack.push(pending);
    pending = null;
    paint();
    later(pump, 320);
  };

  const choose = (kind) => {
    if (pending === null || !stack.length) return;
    const top = stack[stack.length - 1];
    if (!collides(top, pending)) return;
    if (collisionKind(top, pending) !== kind) {
      api.blot("比的是绝对值。栈顶向右、新来的向左才会相遇，别的方向根本碰不到。");
      return;
    }
    if (kind === "pop") {
      stack.pop();
      if (stack.length && collides(stack[stack.length - 1], pending)) {
        paint();
        api.say("又碰上了。消除可以连锁，不能只看一次。");
        return;
      }
      stack.push(pending);
    } else if (kind === "both") {
      stack.pop();
    }
    pending = null;
    paint();
    later(pump, 280);
  };

  api.say("从左到右送上轨道。还没被撞碎的留在栈里。");
  paint();
  later(pump, 250);
  return () => {
    alive = false;
    timers.forEach(clearTimeout);
  };
}

export default {
  id: "p13-asteroids",
  patternId: "P13",
  day: 2,
  need: "p10-diff",
  zone: "day2",
  x: 1800,
  y: 200,
  title: "对撞轨",
  client: "石子在一根轨道上。正数向右，负数向左。只有迎面相撞才会碎，而且可能一颗接一颗。",
  pitfall: "只有栈顶向右、当前向左才会撞。消除可能连锁，用 while 而不是 if。一样大则两颗都消失。",
  gain: "对撞轨留在乙字厢。丙字厢的门还要等灯点亮，才和这架一起开。",
  line: "栈里留的是还没解决的邻项。新来的只跟栈顶比，每个石头最多进栈出栈一次。",
  unlocked: "轨道装好了。若灯已经按更夫的条子亮着，东边丙字厢就开了。",
  mount(body, api) {
    return runRounds(body, api, rounds, (host, round, roundApi) =>
      mountAsteroids(host, round, { ...roundApi, pass: roundApi.passRound }),
    );
  },
};
