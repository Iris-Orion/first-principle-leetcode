import { openInstrument } from "../engine/desk.js";
import { mountWindow } from "../stations/p17-mono.js";

const round = {
  nums: [2, 1, 4, 3, 5],
  k: 3,
  note: "窗宽 3。用装上的窗棱读出每一扇窗的最大，门认的是这一串。",
};

export default {
  id: "visor",
  place: { zone: "day3", x: 2320, y: 330, label: "短灯" },
  ready(state) {
    return !!state.solved["p17-mono"];
  },
  done(state) {
    return !!state.gates.visor;
  },
  open(game) {
    const first = !game.state.gates.visor;
    openInstrument(game, {
      kicker: "丙字厢 · 把窗棱用出去",
      title: "短灯",
      client: "这排灯不在台上。窗口最大值读对，甲字厢南边的门才开。",
      doneTitle: "窗棱认出这串灯了",
      doneBody: "队首是窗里最亮的。门开在甲字厢南边，不在这间。",
      toast: first ? "回甲字厢，南边的门通向丁字厢。" : "这串灯又读过一遍。",
      onClear(state) {
        state.gates.visor = true;
      },
      mount(body, api) {
        return mountWindow(body, round, {
          say: api.say,
          blot: api.blot,
          guided: false,
          pass: () => api.finish(),
        });
      },
    });
  },
};
