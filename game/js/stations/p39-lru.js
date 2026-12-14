import { runRounds } from "../engine/rounds.js";
import { createLRU } from "../logic/lru.js";

const rounds = [
  {
    cap: 2,
    ops: [
      ["put", 1, 1],
      ["put", 2, 2],
      ["get", 1],
      ["put", 3, 3],
      ["get", 2],
      ["put", 4, 4],
      ["get", 1],
      ["get", 3],
      ["get", 4],
    ],
    note: "容量 2。左端是刚用过的，右端最久没动。这是题面那一组操作。",
  },
  {
    cap: 2,
    ops: [
      ["put", 1, 1],
      ["put", 2, 2],
      ["get", 1],
      ["put", 3, 3],
      ["get", 2],
      ["get", 3],
    ],
    note: "再来一架。get 也会把那枚挪到左端，所以下一轮被请下去的人变了。",
  },
];

export function mountLRU(body, round, api) {
  const cache = createLRU(round.cap);
  let cursor = 0;

  const paint = () => {
    const op = round.ops[cursor];
    const shelf = cache.order
      .map(
        (key, index) =>
          `<button type="button" class="seal-pin" data-key="${key}">${key}<small>${cache.values.get(key)}</small>${index === cache.order.length - 1 ? "<i>最久</i>" : ""}</button>`,
      )
      .join("");
    const headline = !op
      ? "这一夜的操作做完了。"
      : op[0] === "get"
        ? `取 ${op[1]}`
        : `放入 ${op[1]} → ${op[2]}`;
    const exists = op && op[0] === "put" && cache.values.has(op[1]);
    const full = cache.order.length >= round.cap;
    body.innerHTML = `
      <p class="round-tag">第 ${api.index + 1} / ${api.total} 张 · 容量 ${round.cap} · ${round.note}</p>
      <p>${headline}</p>
      <div class="shelf">${shelf || `<span class="fine">架子是空的</span>`}<span class="fine">左 · 刚用过</span></div>
      <div class="btn-row">
        ${op && op[0] === "get" ? `<button type="button" data-act="miss">架子上没有</button>` : ""}
        ${op && op[0] === "put" && exists ? `<button type="button" class="primary" data-act="refresh">这枚已经在，挪到最前并改值</button>` : ""}
        ${op && op[0] === "put" && !exists && !full ? `<button type="button" class="primary" data-act="place">放到最前</button>` : ""}
        ${op && op[0] === "put" && !exists && full ? `<span class="fine">点右端那枚，请它下去，再把新的放到最前。</span>` : ""}
      </div>
    `;
    body.querySelector("[data-act=miss]")?.addEventListener("click", miss);
    body.querySelector("[data-act=refresh]")?.addEventListener("click", () => putExisting());
    body.querySelector("[data-act=place]")?.addEventListener("click", () => putNew());
    body.querySelectorAll("[data-key]").forEach((button) => {
      button.addEventListener("click", () => pick(Number(button.dataset.key)));
    });
  };

  const advance = (text) => {
    cursor += 1;
    api.say(text);
    if (cursor >= round.ops.length) {
      api.pass();
      return;
    }
    paint();
  };

  const miss = () => {
    const op = round.ops[cursor];
    if (!op || op[0] !== "get") return;
    if (cache.values.has(op[1])) {
      api.blot("在架子上。点它，它就会被拿到最前。");
      return;
    }
    const value = cache.get(op[1]);
    advance(`没有 ${op[1]}，记 ${value}。`);
  };

  const pick = (key) => {
    const op = round.ops[cursor];
    if (!op) return;
    if (op[0] === "get") {
      if (!cache.values.has(op[1])) {
        api.blot("架子上没有这枚。该说没有。");
        return;
      }
      if (key !== op[1]) {
        api.blot(`这一步是取 ${op[1]}。`);
        return;
      }
      const value = cache.get(key);
      advance(`取到 ${value}，并且把它挪到了最前。`);
      return;
    }
    if (cache.values.has(op[1]) || cache.order.length < round.cap) {
      api.say("这一步不用赶人。");
      return;
    }
    const lru = cache.order[cache.order.length - 1];
    if (key !== lru) {
      api.blot("请下去的是最久没被用过的那枚，在右端。刚 get 过的不会在右端。");
      return;
    }
    cache.put(op[1], op[2]);
    advance(`${key} 下去了，${op[1]} 放到最前。`);
  };

  const putExisting = () => {
    const op = round.ops[cursor];
    cache.put(op[1], op[2]);
    advance(`${op[1]} 更新成 ${op[2]}，挪到最前。`);
  };

  const putNew = () => {
    const op = round.ops[cursor];
    cache.put(op[1], op[2]);
    advance(`${op[1]} 放到最前。`);
  };

  api.say("哈希表负责找到那一枚，顺序靠你自己维持：用过的放到头，满了就丢掉尾。");
  paint();
  return () => {};
}

export default {
  id: "p39-lru",
  patternId: "P39",
  day: 7,
  need: null,
  zone: "day7",
  x: 2620,
  y: 920,
  title: "旧物架",
  client: "门厅那只旧物架从你进门就在丢东西。容量只有两格。今晚把它的规矩做明白，架子就肯加长。",
  pitfall: "get 和 put 命中都算一次使用，要挪到表头。只有放入新键且已满时，才删除表尾。删的时候哈希表和链表一起删。",
  gain: "旧物架从两格加长到四格。常用的印还是放在最前，太久不用的会落到架下，但不再那么容易被挤掉。",
  line: "O(1) 地找到、O(1) 地改顺序：哈希表管位置，双向链表管谁新谁旧。你在门厅用的就是这个。",
  unlocked: "架子加长了。侧厢不靠这只架子，夜庭的茶等衡器都盖完。",
  onSolve(state) {
    state.belt.cap = 4;
  },
  mount(body, api) {
    return runRounds(body, api, rounds, (host, round, roundApi) =>
      mountLRU(host, round, { ...roundApi, pass: roundApi.passRound }),
    );
  },
};
