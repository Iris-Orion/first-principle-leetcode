import { openInstrument } from "../engine/desk.js";
import { floorTape, mountSuccessor } from "../stations/p29-successor.js";

export default {
  id: "tape",
  place: { zone: "day4", x: 820, y: 1080, label: "倒带机" },
  ready(state) {
    return !!state.solved["p29-successor"];
  },
  done(state) {
    return !!state.gates.tape;
  },
  open(game) {
    const first = !game.state.gates.tape;
    openInstrument(game, {
      kicker: "丁字厢 · 只倒这一段墨",
      title: "倒带机",
      client: "机子只吃地上这两格。倒完，侧厢的地面从墨里露出来。你盖过的印还在，这不是把一夜撤掉。",
      doneTitle: "地面按逆序补上了",
      doneBody: "刮掉的墨从最后一笔加回。侧厢的门还扣着异或锁，钥匙在东墙。",
      toast: first
        ? game.state.gates.xor
          ? "地面露出来了，锁也配过了。侧厢开了，在丁字厢南边。"
          : "地面露出来了。侧厢的异或锁还没配。"
        : "这段墨又倒过一遍。",
      onClear(state) {
        state.gates.tape = true;
      },
      mount(body, api) {
        return mountSuccessor(body, floorTape, { say: api.say, blot: api.blot, guided: false, pass: () => api.finish() });
      },
    });
  },
  draw(ctx, game) {
    const restored = !!game.state.gates.tape;
    ctx.save();
    ctx.fillStyle = restored ? "rgba(180, 80, 42, 0.15)" : "rgba(36, 28, 22, 0.55)";
    ctx.fillRect(700, 1130, 180, 22);
    ctx.fillStyle = restored ? "#b4502a" : "#cfc3b0";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(restored ? "墨已倒回" : "墨盖着路", 706, 1146);
    ctx.restore();
  },
};
