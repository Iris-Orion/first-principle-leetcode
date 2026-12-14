# LeetCode 学习指南

本仓库是拆分后的 LeetCode 指南（《LeetCode 常用数据结构题单 · 7 天模板化刷题指南》）。

## 页面

- [index.html](index.html)：总览
- [plan.html](plan.html)：7 天计划
- [templates.html](templates.html)：算法模板与动画
- [core.html](core.html)：核心题
- [problems.html](problems.html)：全部题目索引
- [notes.html](notes.html)：编译记录与来源

动画在 [templates.html](templates.html)。

[leetcode-7day-templates.html](leetcode-7day-templates.html) 是较早的单页版本。

GitHub Pages：https://iris-orion.github.io/first-principle-leetcode/

## 《连锁反击》

浏览器里的生存弹幕。鼠标移动躲避，点击开火，Shift 冲刺。右键拖出一段，是装上差分之后的区间爆裂。

在仓库根目录执行：

```bash
python3 -m http.server 8765
```

然后打开 http://localhost:8765/chain-counter/

直接打开 `chain-counter/index.html` 也可以。学习指南仍是根目录的 `index.html`。

```bash
node --test chain-counter/logic.test.js
```
