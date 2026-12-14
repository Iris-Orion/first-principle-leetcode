import { runRounds } from "../engine/rounds.js";
import { coveredRange, fenwickRun, lowbit, queryPath, updatePath } from "../logic/fenwick.js";

const rounds = [
  {
    n: 8,
    tasks: [
      ["add", 3, 5],
      ["add", 5, 2],
      ["query", 5],
    ],
    note: "八只活页。先把第 3 页加 5，第 5 页加 2，再问前 5 页的和。",
  },
  {
    n: 8,
    tasks: [
      ["add", 1, 4],
      ["add", 2, 1],
      ["query", 2],
    ],
    note: "第 1 页加 4，第 2 页加 1，问前 2 页。路径自己用 lowbit 找。",
  },
];

export function mountFenwick(body, round, api) {
  const { n, tasks } = round;
  const bit = Array(n + 1).fill(0);
  let taskIndex = 0;
  let step = 0;
  let hover = 1;

  const pathOf = (task) => (task[0] === "add" ? updatePath(task[1], n) : queryPath(task[1]));

  const paint = () => {
    const task = tasks[taskIndex];
    const path = task ? pathOf(task) : [];
    const cups = [];
    for (let index = 1; index <= n; index++) {
      const [left, right] = coveredRange(index);
      const onPath = path[step] === index;
      cups.push(
        `<button type="button" class="cup ${onPath && api.guided ? "pulse" : ""}" data-i="${index}">
          <small>${index}</small><b>${bit[index]}</b><em>${left}–${right}</em>
        </button>`,
      );
    }
    const title = !task
      ? "问完了"
      : task[0] === "add"
        ? `单点加：第 ${task[1]} 页 +${task[2]}。沿 i += lowbit(i) 往上送。`
        : `前缀和：问前 ${task[1]} 页。沿 i -= lowbit(i) 把罩住的段加起来。`;
    const [left, right] = coveredRange(hover);
    body.innerHTML = `
      <p class="round-tag">第 ${api.index + 1} / ${api.total} 张 · ${round.note}</p>
      <p>${title}</p>
      <div class="cup-row">${cups.join("")}</div>
      <p class="fine">第 ${hover} 只的 lowbit = ${lowbit(hover)}，它罩住 ${left} 到 ${right}。下一步该点的是路径上的第 ${step + 1} 只。</p>
    `;
    body.querySelectorAll(".cup").forEach((button) => {
      button.addEventListener("mouseenter", () => {
        hover = Number(button.dataset.i);
      });
      button.addEventListener("click", () => clickCup(Number(button.dataset.i)));
    });
  };

  const clickCup = (index) => {
    const task = tasks[taskIndex];
    if (!task) return;
    const path = pathOf(task);
    if (index !== path[step]) {
      const way = task[0] === "add" ? "往上：当前位置加上 lowbit。" : "往下：当前位置减去 lowbit。";
      api.blot(`不是这只。${way} 下标从 1 开始。`);
      return;
    }
    if (task[0] === "add") bit[index] += task[2];
    step += 1;
    if (step >= path.length) {
      if (task[0] === "query") {
        const sum = path.reduce((total, at) => total + bit[at], 0);
        const answers = fenwickRun(n, tasks.slice(0, taskIndex + 1));
        const got = answers[answers.length - 1];
        if (sum !== got) {
          api.blot(`这几只加起来是 ${sum}，账上应该是 ${got}。`);
          return;
        }
        api.say(`前 ${task[1]} 页的和是 ${sum}。这 ${path.length} 只活页刚好拼成它。`);
      } else {
        api.say(`+${task[2]} 送到了 ${path.join("、")}。`);
      }
      taskIndex += 1;
      step = 0;
      if (taskIndex >= tasks.length) {
        paint();
        api.pass();
        return;
      }
    }
    paint();
  };

  api.say("树状数组不存原数组的每一格给查询用。每只活页罩住一段，长度是 lowbit。");
  paint();
  return () => {};
}

export default {
  id: "p31-fenwick",
  patternId: "P31",
  day: 5,
  need: null,
  zone: "day5",
  x: 1480,
  y: 920,
  title: "活页账",
  client: "账可以改一页，还要立刻回答前缀和。一页一页重加就太慢。活页按 lowbit 叠着。",
  pitfall: "下标从 1 开始。单点加沿 i += lowbit(i) 向上；前缀和沿 i -= lowbit(i) 把互不重叠的段加起来。",
  gain: "活页账挂上了墙。己字厢的门开了，在东边。",
  line: "前缀和能回答区间，可一改就要全部重算。树状数组把前缀拆成 O(log n) 段，改一处也只动 O(log n) 段。",
  unlocked: "己字厢开了。离线的问询在东边。",
  mount(body, api) {
    return runRounds(body, api, rounds, (host, round, roundApi) =>
      mountFenwick(host, round, { ...roundApi, pass: roundApi.passRound }),
    );
  },
};
