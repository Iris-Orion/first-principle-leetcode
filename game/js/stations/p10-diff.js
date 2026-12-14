import { runRounds } from "../engine/rounds.js";
import { flightBookings, marksFor } from "../logic/diff.js";

export const bookingRounds = [
  {
    n: 5,
    bookings: [
      [1, 2, 10],
      [2, 3, 20],
      [2, 5, 25],
    ],
    note: "五班船。每张预订单只给你两截粉笔。",
  },
  {
    n: 4,
    bookings: [
      [1, 3, 5],
      [2, 4, 3],
    ],
    note: "四班船。还是只点两个端点，最后再扫一遍。",
  },
];

export const lampOrder = {
  n: 6,
  bookings: [
    [1, 3, 1],
    [2, 5, 2],
  ],
  note: "更夫要的亮度是 1，3，3，2，2，0。仍然每张单子两截粉笔。",
};

export function mountBooking(body, round, api) {
  const { n, bookings } = round;
  const diff = Array(n + 2).fill(0);
  let card = 0;
  let placed = 0;
  let swept = null;

  const paint = () => {
    const seats = [];
    for (let index = 1; index <= n + 1; index++) {
      const ghost = index === n + 1;
      const mark = diff[index];
      const shown = swept ? (index <= n ? swept[index - 1] : "") : mark ? (mark > 0 ? `+${mark}` : mark) : "";
      seats.push(
        `<button type="button" class="seat ${ghost ? "ghost" : ""}" data-index="${index}"><small>${ghost ? "外" : index}</small><b>${shown === "" ? "·" : shown}</b></button>`,
      );
    }
    const current = bookings[card];
    body.innerHTML = `
      <p class="round-tag">${api.total ? `第 ${api.index + 1} / ${api.total} 张 · ` : ""}${round.note}</p>
      <div class="seat-row">${seats.join("")}</div>
      <div class="btn-row">
        ${
          current
            ? `<button type="button" data-act="naive">把第 ${current[0]} 到 ${current[1]} 班逐个涂上 ${current[2]}</button>`
            : ""
        }
        <button type="button" class="primary" data-act="sweep">沿座位扫一遍前缀</button>
      </div>
      <p class="fine">${current ? `当前这张单：第 ${current[0]} 班到第 ${current[1]} 班，每班 ${current[2]} 人。点起点的加，再点终点后一格的减。` : "端点都点完了。"}</p>
    `;
    body.querySelectorAll(".seat").forEach((button) => {
      button.addEventListener("click", () => place(Number(button.dataset.index)));
    });
    body.querySelector("[data-act=naive]")?.addEventListener("click", () => {
      api.blot("粉笔每张单子只掰成两截。区间有多长都只点两个位置：起点加，终点的后一格减。");
    });
    body.querySelector("[data-act=sweep]").addEventListener("click", sweep);
  };

  const place = (index) => {
    const booking = bookings[card];
    if (!booking) {
      api.say("单子用完了。扫一遍前缀。");
      return;
    }
    const marks = marksFor(booking);
    const expect = marks[placed];
    if (index !== expect.index) {
      api.blot(
        expect.delta > 0
          ? `这张单从第 ${expect.index} 班开始，加在起点。`
          : `减号放在终点的后一格，也就是第 ${expect.index} 格。闭区间的右端点自己并不减。`,
      );
      return;
    }
    diff[index] += expect.delta;
    placed += 1;
    if (placed === 2) {
      card += 1;
      placed = 0;
      api.say(card >= bookings.length ? "端点齐了。前缀一扫，每班人数就出来。" : "这张单落成两个端点。下一张。");
    } else {
      api.say("加号落下了。减号在区间结束后的那一格。");
    }
    paint();
  };

  const sweep = () => {
    if (card < bookings.length) {
      api.blot("还有单子没点端点。");
      return;
    }
    const result = [];
    let running = 0;
    for (let index = 1; index <= n; index++) {
      running += diff[index];
      result.push(running);
    }
    const expect = flightBookings(bookings, n);
    swept = result;
    paint();
    if (result.every((value, index) => value === expect[index])) {
      api.say(`座位是 ${result.join("，")}。`);
      api.pass();
      return;
    }
    api.blot(`扫出来是 ${result.join("，")}，和船期对不上。`);
  };

  api.say("差分是前缀和的逆运算。区间加，只改两个端点。");
  paint();
  return () => {};
}

export default {
  id: "p10-diff",
  patternId: "P10",
  day: 2,
  need: null,
  zone: "day2",
  x: 1560,
  y: 200,
  title: "区间粉笔",
  client: "航班预订单堆在柜上。若一班一班去涂，粉笔不够。师傅只准每张单子点两个位置。",
  pitfall: "闭区间 [l, r] 加 v：d[l] += v，d[r+1] -= v。差分数组要多开一格。全部点完再做一次前缀和。",
  gain: "粉笔挂在乙字厢。南边一排灯等着你用它点亮，亮度必须跟更夫的条子一致。",
  line: "前缀和回答「这段一共多少」。差分回答它的反问题：我想让一整段一起变，就只改两个端点。",
  unlocked: "粉笔能用了。去点更夫的灯，丙字厢才肯开。对撞轨也在这间。",
  mount(body, api) {
    const puzzles = bookingRounds.map((round) => ({ ...round }));
    return runRounds(body, api, puzzles, (host, round, roundApi) =>
      mountBooking(host, round, { ...roundApi, pass: roundApi.passRound }),
    );
  },
};
