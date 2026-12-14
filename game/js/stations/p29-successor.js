import { runRounds } from "../engine/rounds.js";
import { createSegments, mergeChoice } from "../logic/successor.js";

const rounds = [
  {
    nums: [3, 1, 4],
    remove: [1, 0, 2],
    note: "三格墨被按 1、0、2 刮掉。倒着加回来，加之前先读最大段和。",
  },
  {
    nums: [1, 2, 3],
    remove: [0, 2, 1],
    note: "另一条带子。相邻的活段要并，隔着空格的不要并。",
  },
];

const choiceLabel = {
  alone: "单独成段",
  left: "只和左边的活段并",
  right: "只和右边的活段并",
  both: "左右活段都并上",
};

export function mountSuccessor(body, round, api) {
  const { nums, remove } = round;
  const board = createSegments(nums.length);
  let step = remove.length - 1;
  let phase = "read";

  const paint = () => {
    const cells = nums
      .map((value, index) => {
        const on = board.alive[index];
        const next = phase === "merge" && remove[step] === index;
        return `<span class="cell ${on ? "done" : ""} ${next ? "hot" : ""}">${on ? value : "·"}</span>`;
      })
      .join("");
    const segments = board.segments();
    let controls = "";
    if (phase === "read") {
      controls =
        board.best() === 0
          ? `<button type="button" class="primary ${api.guided ? "pulse" : ""}" data-read="empty">没有活段，最大是 0</button>`
          : segments
              .map(
                (segment) =>
                  `<button type="button" data-sum="${segment.sum}" class="${segment.sum === board.best() && api.guided ? "pulse" : ""}">这段和是 ${segment.sum}</button>`,
              )
              .join("");
    } else {
      const index = remove[step];
      const sides = board.neighbors(index);
      const correct = mergeChoice(sides.left, sides.right);
      controls = `<p>把第 ${index} 格的 ${nums[index]} 加回来。</p><div class="btn-row">${["alone", "left", "right", "both"]
        .map(
          (choice) =>
            `<button type="button" data-merge="${choice}" class="${api.guided && choice === correct ? "pulse primary" : ""}">${choiceLabel[choice]}</button>`,
        )
        .join("")}</div>`;
    }
    body.innerHTML = `
      <p class="round-tag">${api.total ? `第 ${api.index + 1} / ${api.total} 张 · ` : ""}${round.note}</p>
      <p class="fine">刮掉的顺序：${remove.join(" → ")}。现在从最后一刮倒着补。</p>
      <div class="cell-row">${cells}</div>
      <div class="btn-row">${controls}</div>
    `;
    body.querySelectorAll("[data-read], [data-sum]").forEach((button) => {
      button.addEventListener("click", () => read(button.dataset));
    });
    body.querySelectorAll("[data-merge]").forEach((button) => {
      button.addEventListener("click", () => merge(button.dataset.merge));
    });
  };

  const read = (data) => {
    if (phase !== "read") return;
    const best = board.best();
    const ok = best === 0 ? data.read === "empty" : Number(data.sum) === best;
    if (!ok) {
      api.blot(best === 0 ? "带子上还没有活墨。" : `最大是 ${best}。点那段，不要点较小的。`);
      return;
    }
    phase = "merge";
    api.say(`删掉第 ${remove[step]} 格之后，最大段和是 ${best}。现在把这格加回来。`);
    paint();
  };

  const merge = (choice) => {
    if (phase !== "merge") return;
    const index = remove[step];
    const sides = board.neighbors(index);
    if (choice !== mergeChoice(sides.left, sides.right)) {
      api.blot("只和还活着的相邻格并。中间隔着空格就不是同一段。");
      return;
    }
    board.add(index, nums[index]);
    step -= 1;
    if (step < 0) {
      api.pass();
      return;
    }
    phase = "read";
    api.say("并完了。先读现在的最大段和，再加回更早刮掉的那一格。");
    paint();
  };

  api.say("正着删会把段拆开。倒序加回时，用并查集把相邻活段接上。每一问的答案，是加回这一格之前的最大段和。");
  paint();
  return () => {};
}

export const floorTape = {
  nums: [2, 5],
  remove: [0, 1],
  note: "地上这两格墨，只倒这一小段。补完，侧厢的地面才露出来。这不是把整晚的账撤掉。",
};

export default {
  id: "p29-successor",
  patternId: "P29",
  day: 4,
  need: "p27-union",
  zone: "day4",
  x: 660,
  y: 800,
  title: "倒带",
  client: "有人按顺序刮掉了带子上的墨。正着追每一问，段会被拆碎。师傅把刮痕倒过来放。",
  pitfall: "从最后一次删除往前加回。加回下标 i 时，若 i-1 或 i+1 已活着就并段。本问的最大段和要在加回之前读。",
  gain: "丁字厢多了一架只作用于地面墨痕的倒带机。它不撤回你做过的衡器。补完那两格，侧厢的地面才从墨里露出来。",
  line: "后继并查集跳过已经删掉的空格。删除的逆序里，相邻活段并一次，每个位置最多被接上一次。",
  unlocked: "倒带机在并桌北面。它只倒地上的墨，侧厢还另有一把锁。",
  mount(body, api) {
    return runRounds(body, api, rounds, (host, round, roundApi) =>
      mountSuccessor(host, round, { ...roundApi, pass: roundApi.passRound }),
    );
  },
};
