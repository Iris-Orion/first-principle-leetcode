import { runRounds } from "../engine/rounds.js";
import { rectCorners, rectSum, stampCell } from "../logic/prefix2d.js";

const rounds = [
  {
    grid: [
      [2, 1, 3],
      [0, 4, 1],
      [5, 2, 2],
    ],
    query: [1, 1, 2, 2],
    note: "三尺布。先把前缀印盖满，再量从 (1,1) 到 (2,2) 的那一块。下标从 0 数。",
  },
  {
    grid: [
      [1, 2],
      [3, 4],
    ],
    query: [0, 1, 1, 1],
    note: "小一号的布。量右面那一竖条，从 (0,1) 到 (1,1)。",
  },
];

export function mountPrefix2d(body, round, api) {
  const grid = round.grid;
  const n = grid.length;
  const m = grid[0].length;
  const s = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  const filled = Array.from({ length: n + 1 }, () => Array(m + 1).fill(false));
  for (let i = 0; i <= n; i++) filled[i][0] = true;
  for (let j = 0; j <= m; j++) filled[0][j] = true;
  let phase = "build";
  const [r1, c1, r2, c2] = round.query;
  const chosen = [];

  const paint = () => {
    const prefixCells = [];
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= m; j++) {
        const border = i === 0 || j === 0;
        const text = border || filled[i][j] ? s[i][j] : "·";
        const locked = phase === "build" && border;
        prefixCells.push(
          `<button type="button" class="cell ${border ? "border" : ""} ${filled[i][j] ? "done" : ""}" data-i="${i}" data-j="${j}" ${locked ? "disabled" : ""}>${text}</button>`,
        );
      }
    }
    const raw = grid.map((row) => row.map((value) => `<span class="cell done">${value}</span>`).join("")).join("<br>");
    if (phase === "build") {
      body.innerHTML = `
        <p class="round-tag">第 ${api.index + 1} / ${api.total} 张 · ${round.note}</p>
        <p class="formula">s[i+1][j+1] = 左 + 上 − 左上 + 布上这一格</p>
        <div class="split">
          <div><em>布</em><div class="cell-grid" style="--cols:${m}">${raw}</div></div>
          <div><em>前缀印（外圈是 0）</em><div class="cell-grid" style="--cols:${m + 1}">${prefixCells.join("")}</div></div>
        </div>
      `;
    } else {
      const expect = rectSum(s, r1, c1, r2, c2);
      const live = chosen.reduce((sum, corner) => sum + corner.sign * s[corner.r][corner.c], 0);
      body.innerHTML = `
        <p class="round-tag">量矩形 (${r1},${c1}) 到 (${r2},${c2})。四个角按容斥点。</p>
        <p class="formula">s[r2+1][c2+1] − s[r1][c2+1] − s[r2+1][c1] + s[r1][c1]</p>
        <div class="cell-grid" style="--cols:${m + 1}">${prefixCells.join("")}</div>
        <p>已点 ${chosen.map((corner) => `${corner.sign > 0 ? "+" : "−"}${corner.name}`).join(" ") || "还没有"} · 暂计 ${chosen.length ? live : "—"}</p>
        <div class="btn-row">
          <button type="button" data-sign="1">下一格算加</button>
          <button type="button" data-sign="-1">下一格算减</button>
          <button type="button" class="primary" data-act="submit">就按这四角</button>
        </div>
        <p class="fine" data-expect="${expect}"></p>
      `;
    }
    let sign = 1;
    body.querySelectorAll("[data-sign]").forEach((button) => {
      button.addEventListener("click", () => {
        sign = Number(button.dataset.sign);
        api.say(sign > 0 ? "下一格加进去。" : "下一格减掉。");
      });
    });
    body.querySelector("[data-act=submit]")?.addEventListener("click", () => {
      const corners = rectCorners(r1, c1, r2, c2);
      if (chosen.length !== 4) {
        api.blot("要四个角：右下加，上沿减，左沿减，左上加回来。");
        return;
      }
      const same = corners.every((corner) =>
        chosen.some((item) => item.r === corner.r && item.c === corner.c && item.sign === corner.sign),
      );
      if (!same) {
        api.blot("角点或符号不对。减掉的两块叠在左上，那一块被减了两次，要加回来。");
        return;
      }
      api.passRound();
    });
    body.querySelectorAll("[data-i]").forEach((button) => {
      button.addEventListener("click", () => {
        const i = Number(button.dataset.i);
        const j = Number(button.dataset.j);
        if (phase === "build") {
          if (filled[i][j]) return;
          if (!filled[i][j - 1] || !filled[i - 1][j] || !filled[i - 1][j - 1]) {
            api.blot("左、上、左上要先有墨，这一格才能盖。");
            return;
          }
          const value = stampCell(s, grid, i, j);
          s[i][j] = value;
          filled[i][j] = true;
          api.say(`左 ${s[i][j - 1]} + 上 ${s[i - 1][j]} − 左上 ${s[i - 1][j - 1]} + 布 ${grid[i - 1][j - 1]} = ${value}`);
          if (filled.slice(1).every((row) => row.slice(1).every(Boolean))) {
            phase = "query";
            api.say("印盖满了。按公式点四个角。");
          }
          paint();
          return;
        }
        if (chosen.length >= 4) {
          api.blot("四个已经点满。不对就重开这张，或者先看符号。");
          return;
        }
        const corner = rectCorners(r1, c1, r2, c2).find((item) => item.r === i && item.c === j);
        chosen.push({ r: i, c: j, sign, name: corner ? corner.name : `${i},${j}` });
        paint();
      });
    });
  };

  api.say("外圈是 0，不用点。从靠着外圈的那一格开始盖。");
  paint();
  return () => {};
}

export default {
  id: "p09-prefix2d",
  patternId: "P09",
  day: 1,
  need: "p05-ksum",
  zone: "day1",
  x: 900,
  y: 470,
  title: "矩形印",
  client: "柜上是一块布，不是一条绳子。问一块矩形值多少，不能再一格一格加。",
  pitfall: "容斥是右下加、上沿减、左沿减、左上加回来。前缀格子比布多一圈，下标要加 1。",
  gain: "矩形印挂上了墙。乙字厢的门开了，在甲字厢东边。",
  line: "一维前缀是两个数相减。二维就是同一件事做在格子上：加两次、减一次，再把减重的角加回来。",
  unlocked: "乙字厢开了。差分粉笔在东边。",
  mount(body, api) {
    return runRounds(body, api, rounds, mountPrefix2d);
  },
};
