# LeetCode 学习指南

本仓库包含一份 LeetCode 学习指南（《LeetCode 常用数据结构题单 · 7 天模板化刷题指南》）。

`leetcode-7day-templates.html` 与 `index.html` 是同一份指南。

GitHub Pages：https://iris-orion.github.io/first-principle-leetcode/

## 《连锁反击》

三维生存弹幕，用 Three.js 画。鼠标移动躲避，点击开火，Shift 冲刺。装上差分之后，右键拖出一段就是区间爆裂。

页面在 `chain-counter/`，全是静态文件，相对路径引用 Three.js。GitHub Pages 上的地址：

https://iris-orion.github.io/first-principle-leetcode/chain-counter/

指南页里有「玩《连锁反击》」。

本地预览用静态服务器（不要用 `file://` 打开，模块脚本需要 HTTP）：

```bash
npx --yes serve@14.2.4 --no-clipboard -p 8765 .
```

然后打开 http://localhost:8765/chain-counter/

```bash
node --test chain-counter/logic.test.js
```
