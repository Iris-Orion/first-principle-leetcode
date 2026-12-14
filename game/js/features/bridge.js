import { openInstrument } from "../engine/desk.js";
import { isTree } from "../logic/union.js";

const nodes = [1, 2, 3, 4];
const ropes = [
  [1, 2],
  [2, 3],
  [3, 1],
  [3, 4],
  [1, 4],
];

export default {
  id: "bridge",
  place: { zone: "day4", x: 980, y: 1040, label: "桥柱" },
  ready(state) {
    return !!state.solved["p27-union"];
  },
  done(state) {
    return !!state.gates.bridge;
  },
  open(game) {
    const first = !game.state.gates.bridge;
    openInstrument(game, {
      kicker: "丁字厢 · 把并桌用出去",
      title: "桥",
      client: "四根柱子，只能挂三根绳子。成环的那一组会在夜里被风掀掉。要一棵树，不是一张网。",
      doneTitle: "桥拉起来了",
      doneBody: "三根绳，四个点，没有环。戊字厢在东边。",
      toast: first ? "戊字厢开了，在东边。" : "桥还在。",
      onClear(state) {
        state.gates.bridge = true;
      },
      mount(body, api) {
        const chosen = new Set();
        const paint = () => {
          body.innerHTML = `
            <div class="table-row">${nodes.map((node) => `<span class="table">${node}</span>`).join("")}</div>
            <div class="rope-list">
              ${ropes
                .map(
                  (rope, index) =>
                    `<button type="button" class="${chosen.has(index) ? "primary" : ""}" data-rope="${index}">${rope[0]} — ${rope[1]}${chosen.has(index) ? " · 已挂" : ""}</button>`,
                )
                .join("")}
            </div>
            <button type="button" class="btn primary" data-act="pull">把桥拉起来</button>
          `;
          body.querySelectorAll("[data-rope]").forEach((button) => {
            button.addEventListener("click", () => {
              const index = Number(button.dataset.rope);
              if (chosen.has(index)) chosen.delete(index);
              else chosen.add(index);
              paint();
            });
          });
          body.querySelector("[data-act=pull]").addEventListener("click", () => {
            const edges = [...chosen].map((index) => ropes[index]);
            if (!isTree(nodes, edges)) {
              api.blot(
                edges.length !== nodes.length - 1
                  ? "四根柱子要恰好三根绳。多一根必有环，少一根就有柱子落单。"
                  : "这三根里面有环，于是有的柱子没连上。先 find，再决定这根该不该挂。",
              );
              return;
            }
            api.finish();
          });
        };
        paint();
        return () => {};
      },
    });
  },
};
