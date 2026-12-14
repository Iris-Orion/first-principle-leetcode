import { openInstrument } from "../engine/desk.js";
import { lockRound, mountXor } from "../stations/p26-xor.js";

export default {
  id: "xorlock",
  place: { zone: "day4", x: 1140, y: 1120, label: "异或锁" },
  ready(state) {
    return !!state.solved["p26-xor"];
  },
  done(state) {
    return !!state.gates.xor;
  },
  open(game) {
    const first = !game.state.gates.xor;
    openInstrument(game, {
      kicker: "侧厢门口",
      title: "异或锁",
      client: "锁不认顺序来的钥匙，认最大的那次异或。地面若还盖着墨，锁配开了也还进不去。",
      doneTitle: "锁齿配上了",
      doneBody: "相反的齿走出最大异或。倒带若已经把地面补开，侧厢就能进。",
      toast: first
        ? game.state.gates.tape
          ? "锁开了，地面也露着。侧厢在南边。"
          : "锁开了。地面的墨还要用倒带机补回去。"
        : "锁又核过一遍。",
      onClear(state) {
        state.gates.xor = true;
      },
      mount(body, api) {
        return mountXor(body, lockRound, { say: api.say, blot: api.blot, guided: false, pass: () => api.finish() });
      },
    });
  },
};
