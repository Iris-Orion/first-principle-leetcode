import { openInstrument } from "../engine/desk.js";

const slips = [
  { word: "枚举", head: "枚" },
  { word: "前缀", head: "前" },
  { word: "前夜", head: "前" },
  { word: "差分", head: "差" },
];

export default {
  id: "index",
  place: { zone: "hall", x: 400, y: 400, label: "前缀索引" },
  ready(state) {
    return !!state.solved["p24-trie"];
  },
  open(game) {
    openInstrument(game, {
      kicker: "门厅 · 账册边上",
      title: "前缀索引",
      client: "同一个字头的条子挂在同一列。点字头，不要把整本账翻开。",
      doneTitle: "索引认字头",
      doneBody: "「前」下面是前缀和前夜。共享的抽屉只开一次。",
      toast: "前缀索引留在账册边上。",
      onClear() {},
      mount(body, api) {
        let head = "";
        const paint = () => {
          const shown = head ? slips.filter((slip) => slip.head === head) : slips;
          body.innerHTML = `
            <div class="btn-row">
              ${["枚", "前", "差"].map((ch) => `<button type="button" data-head="${ch}" class="${head === ch ? "primary" : ""}">${ch}</button>`).join("")}
            </div>
            <div class="drawer">${shown.map((slip) => `<span class="slip">${slip.word}</span>`).join("")}</div>
            <button type="button" class="btn primary" data-act="done">字头对上了</button>
          `;
          body.querySelectorAll("[data-head]").forEach((button) => {
            button.addEventListener("click", () => {
              head = button.dataset.head;
              api.say(head === "前" ? "两张条子共用「前」。" : `「${head}」下面只有一张。`);
              paint();
            });
          });
          body.querySelector("[data-act=done]").addEventListener("click", () => {
            if (head !== "前") {
              api.blot("先点开「前」，看两张条子是不是挂在同一列。");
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
