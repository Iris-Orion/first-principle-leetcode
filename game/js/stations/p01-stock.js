import { runRounds } from "../engine/rounds.js";
import { maxProfit } from "../logic/stock.js";

const rounds = [
  {
    prices: [7, 1, 5, 3, 6, 4],
    note: "柜上七日的米价，一天揭开一天。只能做一笔：先买后卖。",
  },
  {
    prices: [3, 8, 1, 2],
    note: "另一周。夹子会追着最低价跑，账上那笔买卖未必买在最低价。",
  },
];

export function mountStock(body, round, api) {
  const prices = round.prices;
  let day = 0;
  let min = Infinity;
  let minAt = -1;
  let best = 0;
  let buy = -1;
  let sell = -1;
  let settled = false;
  let lowered = false;
  let phase = "walk";

  const paint = () => {
    const clip = min === Infinity ? "空" : String(min);
    if (phase === "walk") {
      body.innerHTML = `
        <p class="round-tag">第 ${api.index + 1} / ${api.total} 张 · ${round.note}</p>
        <div class="price-now">
          <span>第 ${day + 1} 天</span>
          <b>${prices[day]}</b>
        </div>
        <div class="pair">
          <div><em>左边的夹子</em><strong>${clip}</strong></div>
          <div><em>账上最大利润</em><strong>${best}</strong></div>
        </div>
        <div class="btn-row">
          <button type="button" data-act="settle" class="${api.guided && min !== Infinity ? "pulse" : ""}">用夹子结算今天</button>
          <button type="button" data-act="lower" class="${api.guided && min === Infinity ? "pulse" : ""}">今天更低就把夹子挪过来</button>
          <button type="button" data-act="next" class="primary">这一天看完了</button>
        </div>
        <p class="fine">夹子只留一个数。不能翻回去跟任意一天比。</p>
      `;
    } else {
      const days = prices
        .map(
          (price, index) =>
            `<button type="button" class="day" data-day="${index}">第${index + 1}天<br>${price}</button>`,
        )
        .join("");
      body.innerHTML = `
        <p class="round-tag">夹子最后停在第 ${minAt + 1} 天（价格 ${min}）。账上最大利润 ${best}。</p>
        <p>${phase === "buy" ? "点买入的那一天。" : "点卖出的那一天。"}</p>
        <div class="day-row">${days}</div>
      `;
    }
    body.querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => onClick(button.dataset));
    });
  };

  const onClick = (data) => {
    if (phase === "walk" && data.act === "settle") {
      const price = prices[day];
      if (min === Infinity) {
        api.blot("左边还是空的。先让夹子咬住一个价格。");
        return;
      }
      const profit = price - min;
      if (profit > best) {
        best = profit;
        buy = minAt;
        sell = day;
        api.say(`今天 ${price}，夹子 ${min}，利润 ${profit}。账上改成 ${best}。`);
      } else {
        api.say(`今天 ${price} 减去夹子 ${min} 是 ${profit}，没有超过账上的 ${best}。`);
      }
      settled = true;
      paint();
      return;
    }
    if (phase === "walk" && data.act === "lower") {
      const price = prices[day];
      if (price < min) {
        min = price;
        minAt = day;
        api.say(`夹子挪到第 ${day + 1} 天，咬住 ${min}。`);
      } else {
        api.say(`今天 ${price} 并不比夹子里的 ${min} 更低。`);
      }
      lowered = true;
      paint();
      return;
    }
    if (phase === "walk" && data.act === "next") {
      if (!settled || !lowered) {
        api.blot("结算一次，再看夹子要不要下移。两件都做完才翻到下一天。");
        return;
      }
      if (day < prices.length - 1) {
        day += 1;
        settled = false;
        lowered = false;
        api.say(`第 ${day + 1} 天揭开了。先用旧夹子结算，再决定挪不挪。`);
        paint();
        return;
      }
      if (best !== maxProfit(prices)) {
        api.blot("利润对不上。每一天都要用当时的夹子算一笔。");
        return;
      }
      phase = "buy";
      api.say("日子走完了。夹子的位置，和赚到钱的那天，不一定是同一个。");
      paint();
      return;
    }
    if (phase === "buy" || phase === "sell") {
      const index = Number(data.day);
      if (phase === "buy") {
        if (index !== buy) {
          api.blot(
            index === minAt
              ? "夹子是停在这儿。可最低价若来得太晚，就卖不出前面的高价。利润是在更早的某一天买下的。"
              : "不是这一天买的。回忆：利润变大的那一下，夹子咬着谁。",
          );
          return;
        }
        phase = "sell";
        api.say("买入记下了。卖出是后来的哪一天？");
        paint();
        return;
      }
      if (index !== sell) {
        api.blot("卖出那天，是利润最后一次被改写的那天。");
        return;
      }
      api.passRound();
    }
  };

  api.say(
    api.guided
      ? "第一天左边是空的，先让夹子咬住。从第二天起，先用旧夹子结算，再决定夹子下不下移。"
      : "手势不标了。",
  );
  paint();
  return () => {};
}

export default {
  id: "p01-stock",
  patternId: "P01",
  day: 1,
  need: null,
  zone: "day1",
  x: 760,
  y: 250,
  title: "低价夹",
  client: "米柜按天揭牌。你只能做一笔买卖，而且左边不许留一整排价格，只许留一个夹子。",
  pitfall: "先用夹子结算今天，再把夹子挪到更低的价格。夹子最后停着的最低价，不一定是那笔利润的买入日。",
  gain: "甲字厢地上的米价醒了。你走过去的时候，夹子会自己咬住左边的最低价。",
  line: "双变量的事，把它降成单变量。右边一个个枚举，左边只留你以后还用得上的那个。",
  unlocked: "甲字厢的米价走廊亮了。往东再走两架，乙字厢的门才开。",
  mount(body, api) {
    return runRounds(body, api, rounds, mountStock);
  },
};
