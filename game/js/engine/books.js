import { patterns } from "../content/patterns.js";
import { clearState } from "../state.js";

function esc(value) {
  return String(value).replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]);
}

const preface = [
  "我走的时候，七间厢房的算盘都没穿完。你不要背题号。",
  "把衡器做出来，屋子才认你。做完一架，就有一件东西留在屋里，能用，不是一枚徽章。",
  "走动用方向键或 W A S D，也可以点地。靠近台子按 E，或直接点那张台子。",
  "问师傅会把印盖成墨色。不问、也不走错，才是朱印。错了可以继续，这屋子不赶人。",
  "门厅的旧物架只有两格。它会自己丢掉最久没碰的那枚印。等你做懂了，架子才肯加长。",
];

export function openSheet(title, html) {
  const overlay = document.getElementById("overlay");
  const root = document.createElement("section");
  root.className = "desk sheet";
  root.innerHTML = `<header class="desk-head"><h2></h2><button type="button" class="text" data-act="close">合上</button></header><div class="desk-body"></div>`;
  root.querySelector("h2").textContent = title;
  root.querySelector(".desk-body").innerHTML = html;
  const close = () => {
    overlay.classList.remove("open");
    overlay.replaceChildren();
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (event) => {
    if (event.key === "Escape") close();
  };
  root.querySelector("[data-act=close]").addEventListener("click", close);
  document.addEventListener("keydown", onKey);
  overlay.replaceChildren(root);
  overlay.classList.add("open");
}

export function openLetter(game) {
  const lines = preface.map((line) => `<p>${esc(line)}</p>`).join("");
  const earned = game.stations
    .filter((station) => game.state.solved[station.id])
    .map((station) => `<p class="master">${esc(station.line)}</p>`)
    .join("");
  openSheet("师傅的信", `${lines}<hr>${earned || "<p class='fine'>后头的话，要等衡器一架一架做成。</p>"}`);
  if (!game.state.seenIntro) {
    game.state.seenIntro = true;
    game.save();
  }
}

export function openLedger(game) {
  const byPattern = new Map(game.stations.map((station) => [station.patternId, station]));
  const html = patterns
    .map((pattern) => {
      const station = byPattern.get(pattern.id);
      let mark = "题单里有，今夜还没有台面";
      if (station && game.state.solved[station.id]) {
        const seal = game.state.solved[station.id].seal === "cinnabar" ? "朱印" : "墨印";
        mark = `${seal} · ${station.title}`;
      } else if (station) mark = `台子在${game.zones.find((zone) => zone.id === station.zone).name}：${station.title}`;
      return `<article class="ledger-row"><header><b>${esc(pattern.id)}</b> ${esc(pattern.title)}<span>第 ${pattern.day} 天 · ${esc(pattern.family)}</span></header><p>${esc(pattern.signal)}</p><p class="fine">${esc(mark)}</p></article>`;
    })
    .join("");
  openSheet("题单账册", `<p class="fine">四十个模式都在这本账上，文字来自仓库里的 7 天指南。盖过印的，是你已经做成衡器的那几式。</p>${html}`);
}

export function openShelf(game) {
  const pins = game.state.belt.pins.map((pin) => `<li>${esc(pin.title)}</li>`).join("") || "<li>空的</li>";
  const archive = game.state.archive.map((pin) => `<li>${esc(pin.title)}</li>`).join("") || "<li>架下还没有</li>";
  const cap = game.state.belt.cap;
  const moral =
    cap === 2
      ? "容量是 2。新盖的印放在最前，放不下时最久没碰的那枚落到架下。你还没把这个规矩做成衡器。"
      : "你把容量改成了 4。用过的仍会挪到最前，只是不那么容易被挤下去。";
  openSheet("旧物架", `<p>${moral}</p><h3>架上</h3><ol>${pins}</ol><h3>架下</h3><ul>${archive}</ul>`);
}

export function openCourt(game) {
  const done = Object.keys(game.state.solved).length;
  const all = done >= game.stations.length;
  const body = all
    ? `<p class="lead">${done} 架都穿上了。米价、抽屉、矩形印、粉笔、对撞轨、窗棱、并桌、倒带、字屉、对位钥匙、行列桩、活页、离线、旧物架。</p><p>账册里还写着没有台面的模式。侧厢要倒带和异或锁一起开，那两样不撤回已经盖上的印。</p><p class="master">先掌握模板，再用下一张单子看自己会不会迁移。今夜你迁移过的那些，才算数。</p>`
    : `<p>做成 ${done} / ${game.stations.length} 架。茶要等这些衡器都盖过印。</p><p class="fine">${esc(game.goal())}</p>`;
  openSheet("夜庭", body);
}

export function openHelp(game) {
  openSheet(
    "怎么坐这间屋子",
    `<p>方向键或 W A S D 走动，点地也会走过去。靠近后按 E，或直接点台子、灯、信、账册。</p>
     <p>每架衡器对应题单里的一个模式。做完才告诉你它的名字。第二张单子不标手势，用来看你是不是只会第一组数。</p>
     <p>有的门不靠再做一题，而靠把已经做成的衡器用出去：点灯、读窗、拉桥、排序。</p>
     <p><button type="button" id="reset-night">重开一夜</button></p>`,
  );
  document.getElementById("reset-night").addEventListener("click", () => {
    clearState();
    location.reload();
  });
}
