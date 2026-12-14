import { openInstrument } from "../engine/desk.js";
import { lampOrder, mountBooking } from "../stations/p10-diff.js";

export default {
  id: "chalk",
  place: { zone: "day2", x: 1660, y: 340, label: "更夫的灯" },
  ready(state) {
    return !!state.solved["p10-diff"];
  },
  done(state) {
    return !!state.gates.lamps;
  },
  open(game) {
    const first = !game.state.gates.lamps;
    const asteroids = !!game.state.solved["p13-asteroids"];
    openInstrument(game, {
      kicker: "乙字厢 · 把粉笔用出去",
      title: "更夫的灯",
      client: "条子写着六盏灯要多亮。粉笔还是每张单子两截，点完扫一遍前缀。",
      doneTitle: "灯按条子亮了",
      doneBody: "区间加没有一盏盏去涂。端点改完，前缀和把亮度还了回来。",
      toast: first
        ? asteroids
          ? "丙字厢的门开了，在东边。"
          : "灯亮了。对撞轨也做完，东门才一起开。"
        : "灯又核过一遍。",
      onClear(state) {
        state.gates.lamps = true;
      },
      mount(body, api) {
        return mountBooking(body, lampOrder, { say: api.say, blot: api.blot, pass: () => api.finish() });
      },
    });
  },
  draw(ctx, game) {
    const lit = !!game.state.gates.lamps;
    const xs = [1480, 1560, 1640, 1720, 1800, 1880];
    xs.forEach((x, index) => {
      ctx.fillStyle = lit ? "rgba(255, 196, 90, 0.85)" : "#8a8172";
      ctx.beginPath();
      ctx.arc(x, 360, lit ? 8 : 6, 0, Math.PI * 2);
      ctx.fill();
      if (lit) {
        ctx.fillStyle = "rgba(255, 180, 60, 0.18)";
        ctx.beginPath();
        ctx.arc(x, 360, 16 + (index % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    });
  },
};
