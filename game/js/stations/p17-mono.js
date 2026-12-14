import { runRounds } from "../engine/rounds.js";
import { nextGesture } from "../logic/monoqueue.js";

export const windowRounds = [
  {
    nums: [1, 3, -1, -3, 5, 3, 6, 7],
    k: 3,
    note: "窗宽 3。队里从左到右必须越来越暗，队首才是窗里最亮的。",
  },
  {
    nums: [4, 2, 5, 1, 6],
    k: 2,
    note: "窗宽 2。手势不标。读出每一扇窗的最大值。",
  },
];

const gestureLabel = {
  popBack: "丢掉队尾：它不可能再当最大",
  push: "把这一天放进队尾",
  popFront: "丢掉队首：它已经出窗",
  advance: "窗还没满，看下一天",
};

export function mountWindow(body, round, api) {
  const { nums, k } = round;
  const dq = [];
  const answers = [];
  let index = 0;
  let entered = false;

  const paint = () => {
    const gesture = nextGesture(nums, k, index, dq, entered, answers);
    const windowStart = Math.max(0, index - k + 1);
    const cells = nums
      .map((value, at) => {
        const inWindow = entered ? at >= windowStart && at <= index : at >= windowStart && at < index;
        const current = at === index && !entered;
        return `<span class="cell ${inWindow ? "now" : ""} ${current ? "hot" : ""}">${value}</span>`;
      })
      .join("");
    const lanterns = dq
      .map((at, order) => `<button type="button" class="lantern" data-read="${order}">${nums[at]}<small>第${at + 1}</small></button>`)
      .join("");
    const showButton = gesture === "popBack" || gesture === "push" || gesture === "popFront" || gesture === "advance";
    body.innerHTML = `
      <p class="round-tag">${api.total ? `第 ${api.index + 1} / ${api.total} 张 · ` : ""}${round.note}</p>
      <div class="cell-row">${cells}</div>
      <p class="fine">窗里读到的最大值：${answers.join("，") || "还没有"}</p>
      <div class="lantern-row">${lanterns || `<span class="fine">队列是空的</span>`}</div>
      <div class="btn-row">
        ${["popBack", "push", "popFront", "advance"]
          .map((name) => {
            const pulse = api.guided && gesture === name ? "pulse" : "";
            const primary = gesture === name ? "primary" : "";
            return `<button type="button" data-act="${name}" class="${primary} ${pulse}" ${showButton ? "" : "disabled"}>${gestureLabel[name]}</button>`;
          })
          .join("")}
      </div>
      ${gesture === "read" ? `<p>点队列最左边那盏，它才是这扇窗的最大。</p>` : ""}
    `;
    body.querySelectorAll("[data-act]").forEach((button) => {
      button.addEventListener("click", () => act(button.dataset.act));
    });
    body.querySelectorAll("[data-read]").forEach((button) => {
      button.addEventListener("click", () => read(Number(button.dataset.read)));
    });
  };

  const act = (name) => {
    const gesture = nextGesture(nums, k, index, dq, entered, answers);
    if (name !== gesture) {
      api.blot(reason(gesture, nums, k, index, dq));
      return;
    }
    if (name === "popBack") dq.pop();
    if (name === "push") {
      dq.push(index);
      entered = true;
    }
    if (name === "popFront") dq.shift();
    if (name === "advance") {
      index += 1;
      entered = false;
    }
    if (nextGesture(nums, k, index, dq, entered, answers) === "done") {
      api.pass();
      return;
    }
    paint();
  };

  const read = (order) => {
    const gesture = nextGesture(nums, k, index, dq, entered, answers);
    if (gesture !== "read") {
      api.say("还没到读窗的时候。");
      return;
    }
    if (order !== 0) {
      api.blot("单调递减的队列，最大在队首。队尾那些更小，留着只是防备队首滑出窗口。");
      return;
    }
    answers.push(nums[dq[0]]);
    const follow = nextGesture(nums, k, index, dq, entered, answers);
    if (follow === "advance") {
      index += 1;
      entered = false;
    }
    if (nextGesture(nums, k, index, dq, entered, answers) === "done") {
      api.say(`窗口最大值：${answers.join("，")}`);
      api.pass();
      return;
    }
    api.say(`记下 ${answers[answers.length - 1]}。`);
    paint();
  };

  api.say("新来的从队尾挤掉所有不比它大的。队首下标出了窗口就丢掉。存的是下标，不是光秃秃的值。");
  paint();
  return () => {};
}

function reason(gesture) {
  if (gesture === "popBack") return "队尾不比新来的大，它再也不可能成为后面任何窗口的最大。先丢掉。";
  if (gesture === "push") return "队尾已经比新来的大了，可以把新下标放进去。";
  if (gesture === "popFront") return "队首的下标已经滑出这扇窗。";
  if (gesture === "read") return "先读队首，那才是窗口最大。";
  if (gesture === "advance") return "这扇窗还没凑满，或者已经读过了。看下一天。";
  return "看队列现在该做哪一步。";
}

export default {
  id: "p17-mono",
  patternId: "P17",
  day: 3,
  need: null,
  zone: "day3",
  x: 2260,
  y: 190,
  title: "窗棱",
  client: "廊下挂着一排灯，你只能看见最近 k 盏里最亮的那盏。灯会一盏盏到来，旧的会滑出窗口。",
  pitfall: "队列里存下标，才能判断它是否离开窗口。入队前从队尾丢掉不比新值大的；队首过期才从队首丢。相等的旧值也丢掉，因为新的更晚过期。",
  gain: "窗棱嵌进了丙字厢。用它把另一排灯的窗口最大值读出来，甲字厢南边通往丁字厢的门才会开。",
  line: "单调队列就是滑动窗口加上单调性。队首是当前最优，队尾负责把不可能再最优的扔掉。",
  unlocked: "窗棱装上了。去读丙字厢南边那排短灯，读完回甲字厢，南门通向丁字厢。",
  mount(body, api) {
    return runRounds(body, api, windowRounds, (host, round, roundApi) =>
      mountWindow(host, round, { ...roundApi, pass: roundApi.passRound }),
    );
  },
};
