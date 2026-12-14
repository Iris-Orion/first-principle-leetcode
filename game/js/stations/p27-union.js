import { runRounds } from "../engine/rounds.js";
import { createUF } from "../logic/union.js";

const rounds = [
  {
    nodes: [1, 2, 3],
    edges: [
      [1, 2],
      [1, 3],
      [2, 3],
    ],
    reveal: true,
    note: "三张桌子。绳子按这个顺序来。已经一伙的，再系就是多余。",
  },
  {
    nodes: [1, 2, 3, 4, 5],
    edges: [
      [1, 2],
      [2, 3],
      [4, 5],
      [3, 4],
      [2, 5],
      [1, 5],
    ],
    reveal: false,
    note: "五张桌子。颜色不直接给你，先探再决定。多余的那根不一定在最后。",
  },
];

const palette = ["#b4502a", "#1f5f7a", "#2f6b4f", "#8a5a12", "#5c3d73", "#8d3b4b"];

export function mountUnion(body, round, api) {
  const uf = createUF();
  let edgeIndex = 0;
  let note = "";

  const paint = () => {
    const rootColor = new Map();
    let color = 0;
    const nodes = round.nodes
      .map((node) => {
        const root = round.reveal ? uf.find(node) : null;
        let ink = "#3d342c";
        if (root !== null) {
          if (!rootColor.has(root)) rootColor.set(root, palette[color++ % palette.length]);
          ink = rootColor.get(root);
        }
        return `<span class="table" style="--ink:${ink}">${node}</span>`;
      })
      .join("");
    const edge = round.edges[edgeIndex];
    body.innerHTML = `
      <p class="round-tag">第 ${api.index + 1} / ${api.total} 张 · ${round.note}</p>
      <div class="table-row">${nodes}</div>
      <p>下一根绳子：${edge ? `${edge[0]} — ${edge[1]}` : "没有了"}</p>
      <p class="fine">${note}</p>
      <div class="btn-row">
        <button type="button" data-act="probe">探一探两头是不是一伙</button>
        <button type="button" data-act="tie" class="primary">系上</button>
        <button type="button" data-act="cut">这根是多余的</button>
      </div>
    `;
    body.querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => onClick(button.dataset.act));
    });
  };

  const onClick = (act) => {
    const edge = round.edges[edgeIndex];
    if (!edge) return;
    const [a, b] = edge;
    if (act === "probe") {
      note = uf.same(a, b) ? `${a} 和 ${b} 已经是一伙。` : `${a} 和 ${b} 还不是一伙。`;
      api.say(note);
      paint();
      return;
    }
    if (act === "tie") {
      if (uf.same(a, b)) {
        api.blot("两头已经连通。再系就成环，这根正是多余的绳子。");
        return;
      }
      uf.unite(a, b);
      edgeIndex += 1;
      note = `${a} 和 ${b} 并到一桌了。`;
      api.say(note);
      if (edgeIndex >= round.edges.length) {
        api.blot("绳子用完了还没有多余的。中途有一根不该系。");
      }
      paint();
      return;
    }
    if (act === "cut") {
      if (!uf.same(a, b)) {
        api.blot("两头还不是一伙。砍了这根，有的桌子就拼不到一起。");
        return;
      }
      api.say(`多余的是 ${a}—${b}。`);
      api.pass();
    }
  };

  api.say(round.reveal ? "同色就是同一集合。先 find，再决定 merge 还是宣布冗余。" : "这张不涂色。探，就是 find。");
  paint();
  return () => {};
}

export default {
  id: "p27-union",
  patternId: "P27",
  day: 4,
  need: null,
  zone: "day4",
  x: 760,
  y: 900,
  title: "并桌",
  client: "夜席要拼桌子。绳子按顺序递过来。树不能有环，多出来的那一根要当场认出来。",
  pitfall: "先 find 两端。同一代表元就不要再 merge，这根边就是冗余边。合并前先判断。",
  gain: "并桌的规矩留下了。丁字厢南边有四根柱子，选三根不成环的绳子，桥才拉得起来。",
  line: "并查集维护的是「谁跟谁已经是一伙」。连通了还去连，就是环。",
  unlocked: "去拉桥。桥一好，戊字厢就开。",
  mount(body, api) {
    return runRounds(body, api, rounds, (host, round, roundApi) =>
      mountUnion(host, round, { ...roundApi, pass: roundApi.passRound }),
    );
  },
};
