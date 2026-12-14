import { runRounds } from "../engine/rounds.js";
import { createUF } from "../logic/union.js";
import { distanceLimitedPathsExist } from "../logic/offline.js";

const names = ["甲", "乙", "丙", "丁"];

const rounds = [
  {
    n: 3,
    edges: [
      [0, 1, 2],
      [1, 2, 5],
      [0, 2, 8],
    ],
    queries: [
      [0, 2, 4],
      [0, 2, 6],
      [0, 1, 3],
    ],
    note: "边长必须严格小于限制才许走。问询可以换顺序，答案要按原来的次序交。",
  },
  {
    n: 2,
    edges: [[0, 1, 4]],
    queries: [
      [0, 1, 4],
      [0, 1, 5],
    ],
    note: "限制等于边长时，边还不能并。严格小于。",
  },
];

export function mountOffline(body, round, api) {
  const edges = [...round.edges].sort((a, b) => a[2] - b[2]);
  let phase = "sort";
  let order = round.queries.map((_, index) => index);
  let qi = 0;
  let ei = 0;
  const uf = createUF();
  const given = [];

  const paint = () => {
    if (phase === "sort") {
      const slips = order
        .map((queryIndex, position) => {
          const query = round.queries[queryIndex];
          return `<div class="slip-row">
            <span>原第 ${queryIndex + 1} 问 · ${names[query[0]]} 到 ${names[query[1]]} · 限制 ${query[2]}</span>
            <button type="button" data-move="up" data-at="${position}">上</button>
            <button type="button" data-move="down" data-at="${position}">下</button>
          </div>`;
        })
        .join("");
      body.innerHTML = `
        <p class="round-tag">第 ${api.index + 1} / ${api.total} 张 · ${round.note}</p>
        <p>边：${round.edges.map((edge) => `${names[edge[0]]}—${names[edge[1]]} 长 ${edge[2]}`).join("，")}</p>
        ${slips}
        <button type="button" class="btn primary" data-act="lock">就按这个顺序回答</button>
      `;
    } else {
      const queryIndex = order[qi];
      const query = queryIndex === undefined ? null : round.queries[queryIndex];
      const edgeLine = edges
        .map((edge, index) => {
          const state = index < ei ? "已并" : "未并";
          return `${names[edge[0]]}—${names[edge[1]]}(${edge[2]}，${state})`;
        })
        .join("  ");
      body.innerHTML = `
        <p class="round-tag">${query ? `限制 ${query[2]} · ${names[query[0]]} 能不能到 ${names[query[1]]}` : "问完了"}</p>
        <p class="fine">${edgeLine}</p>
        <p>已答（按你排的顺序）：${given.map((yes) => (yes ? "通" : "不通")).join("，") || "还没有"}</p>
        <div class="btn-row">
          <button type="button" data-act="add">并入下一根更短的边</button>
          <button type="button" data-act="yes">通</button>
          <button type="button" data-act="no">不通</button>
        </div>
      `;
    }
    body.querySelector("[data-act=lock]")?.addEventListener("click", lock);
    body.querySelector("[data-act=add]")?.addEventListener("click", add);
    body.querySelector("[data-act=yes]")?.addEventListener("click", () => answer(true));
    body.querySelector("[data-act=no]")?.addEventListener("click", () => answer(false));
    body.querySelectorAll("[data-move]").forEach((button) => {
      button.addEventListener("click", () => move(button.dataset.move, Number(button.dataset.at)));
    });
  };

  const move = (dir, at) => {
    const next = dir === "up" ? at - 1 : at + 1;
    if (next < 0 || next >= order.length) return;
    const copy = order.slice();
    [copy[at], copy[next]] = [copy[next], copy[at]];
    order = copy;
    paint();
  };

  const lock = () => {
    const limits = order.map((index) => round.queries[index][2]);
    const sorted = limits.every((limit, index) => index === 0 || limits[index - 1] <= limit);
    if (!sorted) {
      api.blot("限制没有从小到大。边只能越并越长，问询得跟着这个方向走。");
      return;
    }
    phase = "play";
    api.say("顺序定了。限制没到的边，不许提前并。");
    paint();
  };

  const current = () => round.queries[order[qi]];

  const add = () => {
    const query = current();
    if (!query) return;
    if (ei >= edges.length || edges[ei][2] >= query[2]) {
      api.blot("没有严格短于当前限制的边可以并。等于限制也不行。");
      return;
    }
    const edge = edges[ei];
    uf.unite(edge[0], edge[1]);
    ei += 1;
    api.say(`并进 ${names[edge[0]]}—${names[edge[1]]}，长 ${edge[2]}。`);
    paint();
  };

  const answer = (yes) => {
    const query = current();
    if (!query) return;
    if (ei < edges.length && edges[ei][2] < query[2]) {
      api.blot("还有更短的边没并。先把限制之内的边都收进并查集。");
      return;
    }
    const actual = uf.same(query[0], query[1]);
    if (yes !== actual) {
      api.blot(actual ? "已经是一伙，这条路在限制内存在。" : "还不是一伙。");
      return;
    }
    given.push(yes);
    qi += 1;
    if (qi >= order.length) {
      const original = distanceLimitedPathsExist(round.n, round.edges, round.queries);
      api.say(`按原来的问法交卷：${original.map((ok) => (ok ? "通" : "不通")).join("，")}。`);
      api.pass();
      return;
    }
    api.say("这一问记下了。限制放到下一档，能并的边再并。");
    paint();
  };

  api.say("所有问询一次给齐，就可以按限制排序。这是离线，不是来一问答一问。");
  paint();
  return () => {};
}

export default {
  id: "p37-offline",
  patternId: "P37",
  day: 6,
  need: null,
  zone: "day6",
  x: 2060,
  y: 900,
  title: "先问后答",
  client: "夜里的问路一次全递了过来。边有长短，问询有限制。你可以换问的顺序，但不能换交卷的顺序。",
  pitfall: "先把问询按限制从小到大排序，并记住原来的下标。边权严格小于当前限制才并入并查集。答完按原顺序输出。",
  gain: "门口多了一套可以重排的问询条子。按限制从小到大排好，庚字厢的门才开。",
  line: "问询如果可以离线，就不要按到来的顺序硬答。按阈值排序，数据结构只长大、不回头。",
  unlocked: "去排门口的条子。排好之后庚字厢开，旧物架在最里面。",
  mount(body, api) {
    return runRounds(body, api, rounds, (host, round, roundApi) =>
      mountOffline(host, round, { ...roundApi, pass: roundApi.passRound }),
    );
  },
};
