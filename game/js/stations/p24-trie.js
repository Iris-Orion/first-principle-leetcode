import { runRounds } from "../engine/rounds.js";
import { createTrie, wordBreak } from "../logic/trie.js";

const rounds = [
  {
    note: "字屉按字挂。先挂「墨」「账」，再挂「墨账」。查词要看到成词印，查前缀走到那一层即可。",
    ops: [
      { kind: "insert", word: "墨" },
      { kind: "insert", word: "账" },
      { kind: "insert", word: "墨账" },
      { kind: "search", word: "墨", expect: true },
      { kind: "search", word: "茶", expect: false },
      { kind: "prefix", word: "墨", expect: true },
    ],
  },
  {
    note: "第二张是单词拆分。抽屉里已有的词能不能把整句切完。",
    ops: [
      { kind: "insert", word: "墨" },
      { kind: "insert", word: "账" },
      { kind: "break", text: "墨账", expect: true },
      { kind: "break", text: "茶", expect: false },
    ],
  },
];

export function mountTrie(body, round, api) {
  const trie = createTrie();
  const words = [];
  let opIndex = 0;
  let node = 0;
  let charIndex = 0;

  const op = () => round.ops[opIndex];

  const paint = () => {
    const current = op();
    const title = !current
      ? "这张做完了"
      : current.kind === "insert"
        ? `挂上「${current.word}」`
        : current.kind === "search"
          ? `查「${current.word}」整词在不在`
          : current.kind === "prefix"
            ? `查前缀「${current.word}」`
            : `把「${current.text}」切开`;
    const path = current && current.word ? current.word.slice(0, charIndex) : "";
    let controls = "";
    if (current && (current.kind === "insert" || current.kind === "search" || current.kind === "prefix")) {
      if (charIndex >= current.word.length) {
        if (current.kind === "insert") controls = `<button type="button" class="primary ${api.guided ? "pulse" : ""}" data-act="mark">在这一层盖成词印</button>`;
        if (current.kind === "search") {
          controls = `<button type="button" data-act="end-yes" class="${api.guided && trie.nodes[node].end ? "pulse" : ""}">这一层有成词印</button>
            <button type="button" data-act="end-no" class="${api.guided && !trie.nodes[node].end ? "pulse" : ""}">只走到了，没有成词印</button>`;
        }
        if (current.kind === "prefix") controls = `<button type="button" class="primary ${api.guided ? "pulse" : ""}" data-act="prefix-yes">前缀的屉都在</button>`;
      } else {
        const ch = current.word[charIndex];
        const exists = trie.has(node, ch);
        controls = `<p>下一字「${ch}」</p><div class="btn-row">
          <button type="button" data-act="pull" class="${api.guided && exists ? "pulse primary" : ""}">拉开已有的「${ch}」屉</button>
          <button type="button" data-act="open" class="${api.guided && !exists ? "pulse primary" : ""}">为「${ch}」新开一屉</button>
          <button type="button" data-act="missing">这里没有「${ch}」</button>
        </div>`;
      }
    }
    if (current && current.kind === "break") {
      const rest = current.left || current.text;
      controls = `<p>待切：${rest}</p><div class="btn-row">${words
        .map((word) => `<button type="button" data-word="${word}">用「${word}」切一刀</button>`)
        .join("")}<button type="button" data-act="stuck" class="${api.guided && !current.expect ? "pulse" : ""}">切不开</button></div>`;
    }
    const hanging = words.length ? words.map((word) => `<span class="slip">${word}</span>`).join("") : `<span class="fine">还没挂词</span>`;
    body.innerHTML = `
      <p class="round-tag">${api.total ? `第 ${api.index + 1} / ${api.total} 张 · ` : ""}${round.note}</p>
      <p>${title}</p>
      <p class="fine">当前走到：${path || "屉口"}</p>
      <div class="drawer">${hanging}</div>
      ${controls}
    `;
    body.querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => onClick(button.dataset));
    });
  };

  const advanceOp = (text) => {
    opIndex += 1;
    node = 0;
    charIndex = 0;
    api.say(text);
    if (opIndex >= round.ops.length) {
      api.pass();
      return;
    }
    paint();
  };

  const stepChar = (created) => {
    const current = op();
    const ch = current.word[charIndex];
    const exists = trie.has(node, ch);
    if (created) {
      if (exists) {
        api.blot("这只屉已经在了。插入时已有的字直接拉开，不要另开一屉。");
        return;
      }
      if (current.kind !== "insert") {
        api.blot("查询不开新屉。没有这只屉，这条词就不在里面。");
        return;
      }
      node = trie.open(node, ch);
    } else if (!exists) {
      api.blot("没有这只屉。插入才新开，查询就说明走不到。");
      return;
    } else node = trie.pull(node, ch);
    charIndex += 1;
    paint();
  };

  const onClick = (data) => {
    const current = op();
    if (!current) return;
    if (data.act === "pull") {
      stepChar(false);
      return;
    }
    if (data.act === "open") {
      stepChar(true);
      return;
    }
    if (data.act === "missing") {
      const ch = current.word[charIndex];
      if (current.kind === "insert" || trie.has(node, ch)) {
        api.blot(trie.has(node, ch) ? "屉在。拉开它。" : "挂词的时候，没有就开，不要说没有。");
        return;
      }
      const expectMiss = current.expect === false;
      if (!expectMiss) {
        api.blot("这条路还没断。");
        return;
      }
      advanceOp(`「${current.word}」走不到。`);
      return;
    }
    if (data.act === "mark") {
      trie.mark(node);
      if (!words.includes(current.word)) words.push(current.word);
      advanceOp(`「${current.word}」挂好了。`);
      return;
    }
    if (data.act === "end-yes" || data.act === "end-no") {
      const said = data.act === "end-yes";
      if (said !== trie.nodes[node].end) {
        api.blot(trie.nodes[node].end ? "这一层盖过成词印。" : "走到了不代表成词。前缀可以停在半路。");
        return;
      }
      if (said !== current.expect) {
        api.blot("和这问要的结果不一致。");
        return;
      }
      advanceOp(said ? "整词在。" : "不是整词。");
      return;
    }
    if (data.act === "prefix-yes") {
      if (!current.expect) {
        api.blot("前缀并不都在。");
        return;
      }
      advanceOp("前缀走到了。");
      return;
    }
    if (data.word) {
      if (current.left == null) current.left = current.text;
      if (!current.left.startsWith(data.word)) {
        api.blot(`「${current.left}」不是用「${data.word}」开头。`);
        return;
      }
      current.left = current.left.slice(data.word.length);
      if (current.left.length === 0) {
        if (!current.expect) {
          api.blot("这句不该切得开。");
          return;
        }
        advanceOp("切完了。");
        return;
      }
      api.say(`还剩「${current.left}」。`);
      paint();
      return;
    }
    if (data.act === "stuck") {
      if (current.left == null) current.left = current.text;
      if (wordBreak(current.text, words)) {
        api.blot(current.left === current.text ? "切得开。用已经挂上的词，从左边切。" : "还没切完。");
        return;
      }
      advanceOp("这句确实切不开。");
    }
  };

  api.say("每个字一只屉。插入是往下开或往下走，查词还要看最后一层有没有成词印。");
  paint();
  return () => {};
}

export default {
  id: "p24-trie",
  patternId: "P24",
  day: 4,
  need: "p27-union",
  zone: "day4",
  x: 980,
  y: 800,
  title: "字屉",
  client: "活字不摊在桌上。同一个字头的词，挂进同一列抽屉。查的时候只拉开存在的那几只。",
  pitfall: "插入时已有的字符直接走下去，没有才新建。search 要走到结尾并且该节点是单词结尾；startsWith 只要走得通。",
  gain: "门厅账册旁边多了一架前缀索引。点一个字头，挂着同一个开头的词会自己靠拢。",
  line: "字典树按字符往下分叉。共享前缀的词共用上面的抽屉，查一次就是顺着屉走。",
  unlocked: "字屉留在丁字厢。前缀索引钉在门厅账册边上。",
  mount(body, api) {
    return runRounds(body, api, rounds, (host, round, roundApi) => {
      const copy = {
        note: round.note,
        ops: round.ops.map((item) => ({ ...item })),
      };
      return mountTrie(host, copy, { ...roundApi, pass: roundApi.passRound });
    });
  },
};
