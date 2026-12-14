import { runRounds } from "../engine/rounds.js";
import { createUF } from "../logic/union.js";
import { stonesRemoved } from "../logic/posts.js";

const rounds = [
  {
    stones: [
      [0, 0],
      [0, 1],
      [1, 0],
    ],
    note: "三块石。同行或同列就能借桩连上。不要把石头直接互相绑。",
  },
  {
    stones: [
      [0, 0],
      [1, 1],
    ],
    note: "两块石不同行也不同列。每伙最后得留一块，撤不下的就不要硬撤。",
  },
];

export function mountPosts(body, round, api) {
  const uf = createUF();
  let index = 0;
  let tiedRow = false;
  const removed = new Set();
  let phase = "tie";

  const root = (stone) => uf.find(`r${stone[0]}`);

  const paint = () => {
    const rows = [...new Set(round.stones.map((stone) => stone[0]))].sort((a, b) => a - b);
    const cols = [...new Set(round.stones.map((stone) => stone[1]))].sort((a, b) => a - b);
    const stones = round.stones
      .map((stone, at) => {
        const gone = removed.has(at);
        const tied = phase === "take" || at < index;
        return `<button type="button" class="seat ${gone ? "ghost" : ""}" data-stone="${at}" ${phase === "tie" ? "disabled" : ""}>${gone ? "撤" : `(${stone[0]},${stone[1]})`}${tied && !gone ? "" : ""}</button>`;
      })
      .join("");
    const stone = round.stones[index];
    body.innerHTML = `
      <p class="round-tag">第 ${api.index + 1} / ${api.total} 张 · ${round.note}</p>
      <p class="fine">行桩 ${rows.join("、")} · 列桩 ${cols.join("、")}</p>
      <div class="seat-row">${stones}</div>
      ${
        phase === "tie"
          ? `<p>石头 ${index + 1} 在 (${stone[0]}, ${stone[1]})。</p>
             <div class="btn-row">
               <button type="button" data-act="row" class="${api.guided && !tiedRow ? "pulse primary" : ""}">系到行桩 ${stone[0]}</button>
               <button type="button" data-act="col" class="${api.guided && tiedRow ? "pulse primary" : ""}">系到列桩 ${stone[1]}</button>
               <button type="button" data-act="peer">绑到另一块石头上</button>
             </div>`
          : `<p>同一伙只留一块。点掉多余的石头。</p>`
      }
    `;
    body.querySelector("[data-act=row]")?.addEventListener("click", tieRow);
    body.querySelector("[data-act=col]")?.addEventListener("click", tieCol);
    body.querySelector("[data-act=peer]")?.addEventListener("click", () => {
      api.blot("石头不两两互绑。每块只系自己的行桩和列桩，桩会把它们连成一伙。");
    });
    body.querySelectorAll("[data-stone]").forEach((button) => {
      button.addEventListener("click", () => take(Number(button.dataset.stone)));
    });
  };

  const tieRow = () => {
    if (phase !== "tie" || tiedRow) {
      api.say(tiedRow ? "行桩已经系上了。再系列桩。" : "");
      return;
    }
    tiedRow = true;
    api.say("行桩系上了。列桩还空着。");
    paint();
  };

  const tieCol = () => {
    if (phase !== "tie") return;
    if (!tiedRow) {
      api.blot("先系行桩，再系列桩。两个桩一连，这块石头才入伙。");
      return;
    }
    const stone = round.stones[index];
    uf.unite(`r${stone[0]}`, `c${stone[1]}`);
    tiedRow = false;
    index += 1;
    if (index >= round.stones.length) {
      phase = "take";
      api.say(`能撤下 ${stonesRemoved(round.stones)} 块。每伙留下一块。`);
    } else api.say("这块入伙了。下一块。");
    paint();
  };

  const take = (at) => {
    if (phase !== "take" || removed.has(at)) return;
    const key = root(round.stones[at]);
    const left = round.stones.filter((stone, index) => !removed.has(index) && root(stone) === key);
    if (left.length <= 1) {
      api.blot("这是这一伙的最后一块。撤了，这行这列就断了。");
      return;
    }
    removed.add(at);
    const target = stonesRemoved(round.stones);
    if (removed.size === target) {
      api.pass();
      return;
    }
    api.say(`已撤 ${removed.size} 块。`);
    paint();
  };

  api.say("中介是行桩和列桩。石头只连到自己的行和列，同桩的石头自然一伙。一伙里除一块以外都能撤。");
  paint();
  return () => {};
}

export const rackStones = [
  [0, 1],
  [0, 2],
  [2, 2],
];

export default {
  id: "p28-posts",
  patternId: "P28",
  day: 4,
  need: "p27-union",
  zone: "day4",
  x: 660,
  y: 1080,
  title: "行列桩",
  client: "晒纸不能两两打结，否则绳子会成平方。每张纸只扣在自己的行桩和列桩上。",
  pitfall: "行号和列号要错开编号，避免行 0 和列 0 被当成同一个点。连通块里留下一块，其余都能移除，所以答案是石头数减去连通块数。",
  gain: "夜庭里多了一架按行桩、列桩扣纸的晾架。纸不再互相绑。",
  line: "中介并查集用行、列当中介。元素只连属性，属性相同的元素就进了同一集合，边数从平方降下来。",
  unlocked: "晾架在夜庭。丁字厢的桥还是原来的三根绳子，不经过这里。",
  mount(body, api) {
    return runRounds(body, api, rounds, (host, round, roundApi) =>
      mountPosts(host, round, { ...roundApi, pass: roundApi.passRound }),
    );
  },
};
