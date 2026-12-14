# LeetCode 学习指南

本仓库包含一份 LeetCode 学习指南（《LeetCode 常用数据结构题单 · 7 天模板化刷题指南》）。

`leetcode-7day-templates.html` 与 `index.html` 是同一份指南。

GitHub Pages：https://iris-orion.github.io/first-principle-leetcode/

## 夜账

一间能走的账房。解一架衡器，屋子里就留下一件能用的东西，并盖一枚印。玩的时候模式名字先藏着，做成之后才对上题单里的那一式。十架顺着七日计划的主线，从「枚举右、维护左」走到 LRU。

### 怎么跑

不需要安装依赖。在仓库根目录：

```bash
python3 -m http.server 8765
```

浏览器打开 http://localhost:8765/game/

方向键或 W A S D 走动，点地也会走。靠近台子按 E，或直接点它。右下角有方向钮。存档在浏览器的 localStorage。地址加上 `?reset=1` 重开一夜。

```bash
node --test game/test/logic.test.mjs game/test/stations.test.mjs
```

### 这一夜里有的

| 厢房 | 模式 | 做成之后屋子里多什么 |
| --- | --- | --- |
| 甲字厢 | P01 枚举右维护左（121）、P05 前缀和 + 哈希表（560）、P09 二维前缀和（304） | 米价走廊、先查后记、矩形印。三维都盖完，乙字厢的门开 |
| 乙字厢 | P10 一维差分（1109）、P13 邻项消除栈（735） | 粉笔点亮更夫的灯，对撞轨留下。灯亮并且对撞轨做成，丙字厢开 |
| 丙字厢 | P17 单调队列（239） | 用窗棱读短灯。读完，甲字厢南边通向丁字厢 |
| 丁字厢 | P27 并查集（684） | 四根柱子里选三根不成环的绳子，桥拉起，戊字厢开 |
| 戊字厢 | P31 树状数组（307） | 活页账挂上墙，己字厢开 |
| 己字厢 | P37 离线（1697） | 门口的问询按限制从小到大排好，庚字厢开 |
| 庚字厢 | P39 LRU（146） | 门厅旧物架从 2 格加长到 4 格 |

账册里能翻到题单全部 40 个模式的识别信号，文字摘自本仓库的指南。

### 加一关时互不重叠的文件

新的一式各自占用这些文件，不要改别人的台子：

- `game/js/logic/<名字>.js`：纯函数，给测试和台子共用
- `game/js/stations/<名字>.js`：台子。字段见 `game/js/stations/manifest.js` 顶部
- `game/js/stations/manifest.js`：加一行 loader
- 若要新的门或屋子里的用法：`game/js/features/<名字>.js`，再在 `game/js/features/manifest.js` 加一行

房间已经按七天铺好，坐标在 `game/js/world/map.js`。新台子在对应厢房里选一个点即可。`game/test/stations.test.mjs` 会检查点是否落在房间内、是否和现有台子贴太近。

还没有台子的模式：P02、P03、P04、P06、P07、P08、P11、P12、P14、P15、P16、P18、P19、P20、P21、P22、P23、P24、P25、P26、P28、P29、P30、P32、P33、P34、P35、P36、P38、P40。
