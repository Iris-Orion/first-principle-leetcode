/** Passive house changes. No hotspot, so this file does not collide with station placement. */

const prices = [7, 1, 5, 3, 6, 4];
const tiles = [680, 800, 920, 1040, 1160, 1240];

export function clipReadout(state, x) {
  if (!state.solved["p01-stock"]) return "";
  let min = Infinity;
  let best = 0;
  let seen = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (x < tiles[i] - 28) break;
    const price = prices[i];
    if (min !== Infinity) best = Math.max(best, price - min);
    min = Math.min(min, price);
    seen += 1;
  }
  if (!seen) return "夹子还没咬住米价。往东走过地上的牌子。";
  const clip = min === Infinity ? "空" : min;
  return `夹子 ${clip} · 走到这儿的最大利润 ${best}`;
}

export default {
  id: "scenery",
  draw(ctx, game, font) {
    ctx.save();
    const solved = game.state.solved;
    if (solved["p01-stock"]) {
      tiles.forEach((x, index) => {
        ctx.fillStyle = "#efe2c8";
        ctx.fillRect(x - 22, 548, 44, 36);
        ctx.strokeStyle = "#6b5340";
        ctx.strokeRect(x - 22, 548, 44, 36);
        ctx.fillStyle = "#2a2118";
        ctx.font = `600 16px ${font}`;
        ctx.textAlign = "center";
        ctx.fillText(String(prices[index]), x, 572);
      });
    }
    if (solved["p05-ksum"]) {
      ctx.fillStyle = "rgba(42,33,24,0.75)";
      ctx.font = `14px ${font}`;
      ctx.textAlign = "left";
      ctx.fillText("先查后记", 620, 560);
      ctx.fillText("空前缀已在抽屉", 620, 582);
    }
    if (solved["p09-prefix2d"]) {
      ctx.strokeStyle = "#1f5f7a";
      ctx.strokeRect(1120, 500, 70, 54);
      ctx.strokeRect(1132, 512, 46, 30);
      ctx.font = `12px ${font}`;
      ctx.fillStyle = "#1f5f7a";
      ctx.fillText("容斥", 1134, 530);
    }
    if (solved["p31-fenwick"]) {
      ctx.fillStyle = "rgba(42,33,24,0.8)";
      ctx.font = `14px ${font}`;
      ctx.textAlign = "left";
      ctx.fillText("lowbit 罩住的段", 1320, 1080);
      ctx.fillText("改一页，只送 O(log n) 只活页", 1320, 1102);
    }
    if (game.stations.length > 0 && Object.keys(solved).length >= game.stations.length) {
      ctx.fillStyle = "#b4502a";
      ctx.font = `600 18px ${font}`;
      ctx.textAlign = "left";
      ctx.fillText("夜账合上了", 70, 980);
    }
    ctx.restore();
  },
};
