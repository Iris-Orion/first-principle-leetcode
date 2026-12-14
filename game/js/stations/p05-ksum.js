import { runRounds } from "../engine/rounds.js";
import { subarraySum } from "../logic/prefixHash.js";

const rounds = [
  { nums: [1, 1, 1], k: 2, note: "三段账都是进项。要数出和为 2 的连续几格。" },
  { nums: [1, -1, 0], k: 0, note: "有退款，还有一个 0。和为 0 的连续段，空前缀那一枚算不算得上？" },
];

export function mountKSum(body, round, api) {
  const { nums, k } = round;
  let index = 0;
  let prefix = 0;
  let count = 0;
  const seen = new Map([[0, 1]]);
  let stage = "add";

  const paint = () => {
    const slips = [...seen.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([key, times]) => {
        const want = stage === "query" && key === prefix - k;
        return `<button type="button" class="slip ${want && api.guided ? "pulse" : ""}" data-key="${key}" ${stage === "query" ? "" : "disabled"}>${key} <small>×${times}</small>${key === 0 ? "<i>空账</i>" : ""}</button>`;
      })
      .join("");
    const cells = nums
      .map((value, at) => `<span class="cell ${at === index ? "now" : ""} ${at < index ? "done" : ""}">${value}</span>`)
      .join("");
    body.innerHTML = `
      <p class="round-tag">第 ${api.index + 1} / ${api.total} 张 · 目标和 k = ${k} · 已经数到 ${count} 段</p>
      <p class="fine">${round.note}</p>
      <div class="cell-row">${cells}</div>
      <div class="pair">
        <div><em>当前前缀和</em><strong>${stage === "add" ? "还没落墨" : prefix}</strong></div>
        <div><em>要找的旧前缀</em><strong>${stage === "query" ? prefix - k : "—"}</strong></div>
      </div>
      <div class="drawer">${slips}</div>
      <div class="btn-row">
        ${stage === "add" ? `<button type="button" class="primary ${api.guided ? "pulse" : ""}" data-act="add">把第 ${index + 1} 格加进前缀</button>` : ""}
        ${stage === "query" ? `<button type="button" data-act="miss" class="${api.guided && !seen.has(prefix - k) ? "pulse" : ""}">抽屉里没有这个前缀</button>` : ""}
        ${stage === "file" ? `<button type="button" class="primary ${api.guided ? "pulse" : ""}" data-act="file">先查完了，把 ${prefix} 放进抽屉</button>` : ""}
      </div>
    `;
    body.querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => onClick(button.dataset));
    });
  };

  const onClick = (data) => {
    if (data.act === "add" && stage === "add") {
      prefix += nums[index];
      stage = "query";
      api.say(`前缀走到 ${prefix}。先查抽屉里有没有 ${prefix - k}，再把 ${prefix} 自己放进去。`);
      paint();
      return;
    }
    if (stage === "query" && data.key !== undefined) {
      const key = Number(data.key);
      if (key !== prefix - k) {
        api.blot(`要查的是当前前缀减 k，也就是 ${prefix - k}。先查后记，不要抓旁边那张。`);
        return;
      }
      count += seen.get(key) || 0;
      stage = "file";
      api.say(`旧前缀 ${key} 出现过 ${seen.get(key) || 0} 次，段数变成 ${count}。现在才可以把 ${prefix} 放进去。`);
      paint();
      return;
    }
    if (data.act === "miss" && stage === "query") {
      if (seen.has(prefix - k)) {
        api.blot(`抽屉里有 ${prefix - k}。空账那张如果是 0，也算有。`);
        return;
      }
      stage = "file";
      api.say("确实没有。这段结尾暂时凑不出和为 k。把当前前缀收进抽屉。");
      paint();
      return;
    }
    if (data.act === "file" && stage === "file") {
      seen.set(prefix, (seen.get(prefix) || 0) + 1);
      index += 1;
      if (index >= nums.length) {
        if (count !== subarraySum(nums, k)) {
          api.blot("段数不对。回想空前缀：什么都没加的时候，前缀 0 已经在抽屉里。");
          return;
        }
        api.passRound();
        return;
      }
      stage = "add";
      api.say("收下了。下一格。");
      paint();
    }
  };

  api.say("子数组和是两个前缀的差。抽屉一开始就有一枚空账：0。");
  paint();
  return () => {};
}

export default {
  id: "p05-ksum",
  patternId: "P05",
  day: 1,
  need: "p01-stock",
  zone: "day1",
  x: 1040,
  y: 250,
  title: "余量抽屉",
  client: "账上有进有退，窗格推不动。师傅留下一只抽屉，专收已经见过的前缀和。",
  pitfall: "计数前先放一枚空前缀 cnt[0]=1。每一格都是先查 prefix−k，再把当前前缀写进抽屉，否则会把自己配上。",
  gain: "抽屉装上了。墙上留着师傅的批注：先查后记。",
  line: "这还是枚举右、维护左。只是左边维护的不再是原数，而是前缀和。",
  unlocked: "抽屉在甲字厢。再往南，布匹等着盖矩形印。",
  mount(body, api) {
    return runRounds(body, api, rounds, mountKSum);
  },
};
