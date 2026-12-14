import { openInstrument } from "../engine/desk.js";
import { rackStones } from "../stations/p28-posts.js";
import { stonesRemoved } from "../logic/posts.js";

export default {
  id: "rack",
  place: { zone: "court", x: 420, y: 820, label: "晾架" },
  ready(state) {
    return !!state.solved["p28-posts"];
  },
  open(game) {
    const removed = stonesRemoved(rackStones);
    openInstrument(game, {
      kicker: "夜庭 · 行桩列桩",
      title: "晾架",
      client: "纸扣在行桩和列桩上，不互相打结。这一架能撤下的张数，就是纸数减去连通块数。",
      doneTitle: "晾架按桩扣好了",
      doneBody: `三张纸，能撤下 ${removed} 张。留下的那张守着自己的行和列。`,
      toast: "晾架留在夜庭。桥还是丁字厢原来的那三根绳子。",
      onClear() {},
      mount(body, api) {
        body.innerHTML = `
          <div class="seat-row">
            ${rackStones.map(([row, col]) => `<span class="seat">(${row},${col})</span>`).join("")}
          </div>
          <p class="fine">行 0 上有两张，列 2 上有两张。它们会通过桩并成一伙。</p>
          <button type="button" class="btn primary" data-act="count">能撤下 ${removed} 张</button>
          <button type="button" data-act="wrong">能撤下 ${rackStones.length} 张</button>
        `;
        body.querySelector("[data-act=count]").addEventListener("click", () => api.finish());
        body.querySelector("[data-act=wrong]").addEventListener("click", () => {
          api.blot("每伙要留一张。全部撤掉，行和列就空了。");
        });
        return () => {};
      },
    });
  },
};
