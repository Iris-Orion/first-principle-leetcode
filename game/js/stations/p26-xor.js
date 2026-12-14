import { runRounds } from "../engine/rounds.js";
import { bitAt, createBitTrie, maxXor, oppositePath } from "../logic/xortrie.js";

const rounds = [
  { nums: [1, 2, 3], bits: 3, note: "三把钥匙，各三齿。先把 1 镶进锁芯，后来的钥匙每一齿都尽量走相反的那一侧。" },
  { nums: [6, 1, 7], bits: 3, note: "6、1、7。还是高位优先走相反齿。最大异或会在这些路径里出现。" },
];

function bitsOf(value, bits) {
  return Array.from({ length: bits }, (_, index) => bitAt(value, bits, index)).join("");
}

export function mountXor(body, round, api) {
  const trie = createBitTrie();
  let index = 0;
  let depth = 0;
  let node = 0;
  let phase = "insert";
  let best = 0;

  const paint = () => {
    const value = round.nums[index];
    const heading =
      phase === "insert"
        ? `把 ${value}（${bitsOf(value, round.bits)}）镶进去`
        : `拿 ${value}（${bitsOf(value, round.bits)}）去配相反的齿`;
    const bit = phase === "done" ? "" : bitAt(value, round.bits, depth);
    body.innerHTML = `
      <p class="round-tag">${api.total ? `第 ${api.index + 1} / ${api.total} 张 · ` : ""}${round.note}</p>
      <p>${heading}</p>
      <p class="fine">已经配出的最大异或：${best}</p>
      ${
        phase === "done"
          ? ""
          : `<p>第 ${depth + 1} 齿是 ${bit}。${phase === "query" ? "有相反的齿就走相反的。" : "有旧齿就沿着走，没有就新开。"}</p>
             <div class="btn-row">
               <button type="button" data-bit="0">走 0</button>
               <button type="button" data-bit="1">走 1</button>
             </div>`
      }
    `;
    if (phase !== "done" && api.guided) {
      const correct = correctBit();
      body.querySelector(`[data-bit="${correct}"]`)?.classList.add("pulse", "primary");
    }
    body.querySelectorAll("[data-bit]").forEach((button) => {
      button.addEventListener("click", () => choose(Number(button.dataset.bit)));
    });
  };

  const correctBit = () => {
    const value = round.nums[index];
    const bit = bitAt(value, round.bits, depth);
    if (phase === "insert") return trie.has(node, bit) ? bit : bit;
    const want = 1 - bit;
    return trie.has(node, want) ? want : bit;
  };

  const choose = (tooth) => {
    const value = round.nums[index];
    const bit = bitAt(value, round.bits, depth);
    const correct = correctBit();
    if (tooth !== correct) {
      api.blot(
        phase === "query"
          ? `这一齿是 ${bit}。相反的是 ${1 - bit}，只有那边真有齿才走。`
          : "镶钥匙时跟着自己的齿走。旧齿有就拉，没有才开。",
      );
      return;
    }
    node = phase === "insert" ? trie.open(node, tooth) : trie.pull(node, tooth);
    depth += 1;
    if (depth < round.bits) {
      paint();
      return;
    }
    if (phase === "query") {
      const { xor } = oppositePath(trie, value, round.bits);
      best = Math.max(best, xor);
      trie.insert(value, round.bits);
      api.say(`${value} 配到的异或是 ${xor}。配完才把这把钥匙镶进去。`);
    }
    index += 1;
    depth = 0;
    node = 0;
    if (index >= round.nums.length) {
      if (best !== maxXor(round.nums)) {
        api.blot(`路径走完了，最大却是 ${best}，应当是 ${maxXor(round.nums)}。`);
        return;
      }
      api.pass();
      return;
    }
    phase = "query";
    api.say("下一把先去配相反齿，配完再镶进锁芯。");
    paint();
  };

  api.say("高位在前。查询时每一位尽量走和自己相反的齿，那条路径就是和已有钥匙的最大异或。");
  paint();
  return () => {};
}

export const lockRound = {
  nums: [1, 2],
  bits: 3,
  note: "侧厢的锁里已经能镶两把短钥匙。先镶 1，再用 2 去走相反的齿。配出的异或就是开锁的数。",
};

export default {
  id: "p26-xor",
  patternId: "P26",
  day: 4,
  need: "p27-union",
  zone: "day4",
  x: 1140,
  y: 960,
  title: "对位钥匙",
  client: "锁芯按二进制长齿。新钥匙进来时，每一位都想躲开已有的齿，去相反的那一侧。",
  pitfall: "从高位往低位插。查询时相反子节点存在就走相反，否则才委屈走相同。插完当前数再把它插入树，避免自己配自己。",
  gain: "侧厢门口装上了异或锁。倒带把地面补开之后，这把锁还要单独配一次才进得去。",
  line: "0-1 字典树把整数按二进制挂起来。要最大异或，就在每一位贪心走相反的分支。",
  unlocked: "对位钥匙留在丁字厢东墙。侧厢的锁等地面露出来之后才能用。",
  mount(body, api) {
    return runRounds(body, api, rounds, (host, round, roundApi) =>
      mountXor(host, round, { ...roundApi, pass: roundApi.passRound }),
    );
  },
};
