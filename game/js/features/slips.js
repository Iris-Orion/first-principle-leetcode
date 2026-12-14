import { openInstrument } from "../engine/desk.js";

const slips = [
  { limit: 8, label: "甲到丙 · 限制 8" },
  { limit: 3, label: "甲到乙 · 限制 3" },
  { limit: 10, label: "乙到丙 · 限制 10" },
  { limit: 1, label: "乙到丁 · 限制 1" },
];

export default {
  id: "slips",
  place: { zone: "day6", x: 2080, y: 1060, label: "门口的条子" },
  ready(state) {
    return !!state.solved["p37-offline"];
  },
  done(state) {
    return !!state.gates.slips;
  },
  open(game) {
    const first = !game.state.gates.slips;
    openInstrument(game, {
      kicker: "己字厢 · 把离线用出去",
      title: "门口的条子",
      client: "门不认你进门的顺序，只认限制从小到大。边上画着长 2、5、9 的三条路，提醒你等于限制的边还不能走。",
      doneTitle: "条子按限制排好了",
      doneBody: "问询可以重排。庚字厢在东边，旧物架在最里面。",
      toast: first ? "庚字厢开了。" : "顺序还是对的。",
      onClear(state) {
        state.gates.slips = true;
      },
      mount(body, api) {
        let order = slips.map((_, index) => index);
        const paint = () => {
          body.innerHTML = `
            <p class="fine">路边：甲—乙 长 2，乙—丙 长 5，甲—丙 长 9。门要的是问询的顺序。</p>
            ${order
              .map((index, position) => {
                const slip = slips[index];
                return `<div class="slip-row"><span>${slip.label}</span>
                  <button type="button" data-move="up" data-at="${position}">上</button>
                  <button type="button" data-move="down" data-at="${position}">下</button></div>`;
              })
              .join("")}
            <button type="button" class="btn primary" data-act="open">按这个顺序开门</button>
          `;
          body.querySelectorAll("[data-move]").forEach((button) => {
            button.addEventListener("click", () => {
              const at = Number(button.dataset.at);
              const next = button.dataset.move === "up" ? at - 1 : at + 1;
              if (next < 0 || next >= order.length) return;
              const copy = order.slice();
              [copy[at], copy[next]] = [copy[next], copy[at]];
              order = copy;
              paint();
            });
          });
          body.querySelector("[data-act=open]").addEventListener("click", () => {
            const limits = order.map((index) => slips[index].limit);
            const ok = limits.every((limit, index) => index === 0 || limits[index - 1] <= limit);
            if (!ok) {
              api.blot("还不是从小到大。离线的第一步就是按阈值排序。");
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
