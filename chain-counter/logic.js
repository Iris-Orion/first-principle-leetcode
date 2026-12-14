/* 《连锁反击》规则层。
 * 关卡按学习指南里的模板来，玩家先亲手做完规则，名字才出现：
 *   P13 邻项消除栈 · 735 小行星碰撞
 *   P01 枚举右，维护左 · 121 买卖股票的最佳时机
 *   P17 单调队列 · 239 滑动窗口最大值
 *   P10 一维差分 · 1109 航班预订统计
 * P21 反悔堆、P27 并查集只留位置，这一趟不点亮。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ChainLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ORDER = ['P13', 'P01', 'P17', 'P10'];

  const PATTERNS = {
    P13: {
      id: 'P13',
      title: '邻项消除栈',
      line: '向右的栈顶才会迎上向左的来者。小的碎，一样大一起碎，连锁要一路砸到底。',
      weapon: '碰撞预判',
      weaponLine: '下一串碰撞先以残影走一遍。',
      guide: '735',
    },
    P01: {
      id: 'P01',
      title: '枚举右，维护左',
      line: '右边逐个报出价格，左边只留历史最低。差价就是之后的伤害。',
      weapon: '低价倍率',
      weaponLine: '见过的最低价，会把之后的每一击放大。',
      guide: '121',
    },
    P17: {
      id: 'P17',
      title: '单调队列',
      line: '队首永远是窗口里最大的数。更小的从队尾砸掉，滑出窗口的从队首丢掉。',
      weapon: '窗口锁敌',
      weaponLine: '扫过的窗口会咬住里面最大的那颗。',
      guide: '239',
    },
    P10: {
      id: 'P10',
      title: '一维差分',
      line: '区间只钉起点，和终点的后一格。前缀和扫过，中间自己长出来。',
      weapon: '区间爆裂',
      weaponLine: '只钉两端，整段一起炸开。',
      guide: '1109',
    },
  };

  const FUTURE = [
    {
      id: 'P21',
      title: '反悔堆',
      line: '先选上，发现亏了再丢掉已选里最重的。',
      guide: '630',
      playable: false,
    },
    {
      id: 'P27',
      title: '并查集',
      line: '已经连通的，不必再连一次。',
      guide: '684',
      playable: false,
    },
  ];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function rng() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function sameArray(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function hypot(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return Math.hypot(dx, dy);
  }

  /* —— 指南里的四个模板，和操作关卡分开，单独可对答案 —— */

  // P13：只有栈顶向右、当前向左才会撞。小的爆炸，相等一起爆炸，当前这颗可能连撞多次。
  function collideAsteroids(asteroids) {
    const stack = [];
    for (const a of asteroids) {
      let alive = true;
      while (alive && stack.length && stack[stack.length - 1] > 0 && a < 0) {
        const top = stack[stack.length - 1];
        if (top < -a) stack.pop();
        else if (top === -a) {
          stack.pop();
          alive = false;
        } else alive = false;
      }
      if (alive) stack.push(a);
    }
    return stack;
  }

  // P01：枚举卖出日，左边只维护历史最低价。
  function maxProfit(prices) {
    let min = Infinity;
    let best = 0;
    for (const p of prices) {
      if (p < min) min = p;
      else if (p - min > best) best = p - min;
    }
    return best;
  }

  // P17：单调递减队列，队首是窗口最大值。
  function maxSlidingWindow(nums, k) {
    const ans = [];
    const q = [];
    for (let i = 0; i < nums.length; i++) {
      while (q.length && nums[q[q.length - 1]] <= nums[i]) q.pop();
      q.push(i);
      const left = i - k + 1;
      if (q[0] < left) q.shift();
      if (left >= 0) ans.push(nums[q[0]]);
    }
    return ans;
  }

  // P10：闭区间 [l, r] 加 v，只写 d[l] += v、d[r+1] -= v，最后前缀和还原。下标与 1109 一致，从 1 开始。
  function applyBookings(n, bookings) {
    const d = new Array(n + 2).fill(0);
    for (const [L, R, v] of bookings) {
      d[L] += v;
      d[R + 1] -= v;
    }
    const a = [];
    let cur = 0;
    for (let i = 1; i <= n; i++) {
      cur += d[i];
      a.push(cur);
    }
    return a;
  }

  // 战斗里的区间爆裂用同一份差分，列下标从 0 开始，end 含在里面。
  function differenceBlast(n, start, end, value) {
    const d = new Array(n + 1).fill(0);
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    d[lo] += value;
    d[hi + 1] -= value;
    const a = [];
    let cur = 0;
    for (let i = 0; i < n; i++) {
      cur += d[i];
      a.push(cur);
    }
    return a;
  }

  function approaching(a, b) {
    if (!a.vx || !b.vx) return false;
    if (Math.sign(a.vx) === Math.sign(b.vx)) return false;
    const left = a.x <= b.x ? a : b;
    const right = a.x <= b.x ? b : a;
    return left.vx > 0 && right.vx < 0;
  }

  function applyHit(a, b) {
    const aa = Math.abs(a.value);
    const bb = Math.abs(b.value);
    const lost = [];
    if (aa < bb) {
      a.alive = false;
      lost.push(a);
    } else if (bb < aa) {
      b.alive = false;
      lost.push(b);
    } else {
      a.alive = false;
      b.alive = false;
      lost.push(a, b);
    }
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      lost: lost.map((r) => ({ id: r.id, value: r.value })),
      kept: [a, b].filter((r) => r.alive).map((r) => ({ id: r.id, value: r.value })),
    };
  }

  function resolveOpposites(rocks) {
    const events = [];
    let guard = 0;
    while (guard++ < 16) {
      let found = null;
      for (let i = 0; i < rocks.length && !found; i++) {
        for (let j = i + 1; j < rocks.length; j++) {
          const a = rocks[i];
          const b = rocks[j];
          if (!a.alive || !b.alive) continue;
          if (!approaching(a, b)) continue;
          const rr = a.r + b.r;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          if (dx * dx + dy * dy <= rr * rr) {
            found = [a, b];
            break;
          }
        }
      }
      if (!found) break;
      events.push(applyHit(found[0], found[1]));
    }
    return events;
  }

  function predictImpactChain(rocks, dt, steps) {
    const sim = [];
    const paths = new Map();
    for (const r of rocks) {
      if (r.alive === false) continue;
      const copy = {
        id: r.id,
        value: r.value,
        x: r.x,
        y: r.y,
        vx: r.vx,
        vy: r.vy || 0,
        r: r.r,
        alive: true,
      };
      sim.push(copy);
      paths.set(copy.id, [{ x: copy.x, y: copy.y }]);
    }
    const impacts = [];
    const stepDt = dt || 0.05;
    const n = steps || 48;
    for (let s = 0; s < n; s++) {
      for (const r of sim) {
        if (!r.alive) continue;
        r.x += r.vx * stepDt;
        r.y += r.vy * stepDt;
        paths.get(r.id).push({ x: r.x, y: r.y });
      }
      const hits = resolveOpposites(sim);
      for (const hit of hits) {
        impacts.push({
          x: hit.x,
          y: hit.y,
          t: (s + 1) * stepDt,
          lost: hit.lost,
          kept: hit.kept,
        });
      }
    }
    return {
      impacts,
      paths: [...paths.entries()].map(([id, pts]) => ({ id, pts })),
    };
  }

  function windowMax(rocks, sweep, half) {
    let best = null;
    for (const rock of rocks) {
      if (!rock.alive || rock.demo) continue;
      if (Math.abs(rock.x - sweep) > half) continue;
      if (!best || rock.value > best.value) best = rock;
    }
    return best;
  }

  function damageOf(state, rock) {
    if (!state.abilities.minPrice || state.player.minPrice == null) return 1;
    const gap = Math.abs(rock.value) - state.player.minPrice;
    return clamp(gap, 1, 6);
  }

  function noteMistake(drill, hint, note) {
    drill.mistakes += 1;
    if (drill.mistakes >= 2) drill.hint = hint;
    return { ok: false, note, hint: drill.hint };
  }

  function clearMistake(drill) {
    drill.mistakes = 0;
    drill.hint = null;
  }

  function correctP13Target(drill) {
    if (drill.incoming == null || !drill.stack.length) return null;
    const top = drill.stack[drill.stack.length - 1];
    const ta = Math.abs(top);
    const aa = Math.abs(drill.incoming);
    if (ta < aa) return 'stack';
    if (ta > aa) return 'incoming';
    return 'both';
  }

  function loadP13Round(drill) {
    const round = drill.rounds[drill.round];
    drill.stack = [];
    drill.queue = round.seq.slice();
    drill.incoming = null;
    drill.phase = 'push';
    drill.chain = false;
    drill.prompt = '把下一颗推进栈膛';
  }

  function finishP13Round(drill) {
    const expected = drill.rounds[drill.round].expected;
    drill.lastStack = drill.stack.slice();
    if (!sameArray(drill.stack, expected)) {
      loadP13Round(drill);
      drill.prompt = '这一列没对齐，再推一次';
      return { ok: false, desync: true };
    }
    drill.round += 1;
    if (drill.round >= drill.rounds.length) {
      drill.complete = true;
      drill.phase = 'done';
      drill.prompt = '';
      return { ok: true, advanced: true, done: true, stack: drill.lastStack.slice() };
    }
    drill.phase = 'pause';
    drill.lock = 0.5;
    drill.prompt = '这一列消停了';
    drill.incoming = null;
    return { ok: true, advanced: true, stack: drill.lastStack.slice() };
  }

  function actP13(drill, action) {
    if (drill.phase === 'pause' || drill.phase === 'done') return { ok: false, locked: true };
    if (action.type === 'push') {
      if (drill.phase !== 'push') return { ok: false, locked: true };
      if (!drill.queue.length) return { ok: false };
      const a = drill.queue.shift();
      const top = drill.stack[drill.stack.length - 1];
      if (drill.stack.length && top > 0 && a < 0) {
        drill.incoming = a;
        drill.phase = 'resolve';
        drill.chain = false;
        drill.prompt = '砸碎该碎的那颗';
        return { ok: true, collision: true };
      }
      drill.stack.push(a);
      drill.incoming = null;
      if (!drill.queue.length) return finishP13Round(drill);
      return { ok: true, stack: drill.stack.slice() };
    }
    if (action.type === 'strike') {
      if (drill.phase !== 'resolve') return { ok: false, locked: true };
      const correct = correctP13Target(drill);
      if (action.target !== correct) {
        const note = correct === 'both' ? '势均力敌，砸接缝' : '不是这颗';
        return noteMistake(drill, correct, note);
      }
      clearMistake(drill);
      const incoming = drill.incoming;
      if (action.target === 'stack' || action.target === 'both') drill.stack.pop();
      if (action.target === 'incoming' || action.target === 'both') {
        drill.incoming = null;
        drill.phase = 'push';
        drill.chain = false;
        drill.prompt = drill.queue.length ? '把下一颗推进栈膛' : '';
        if (!drill.queue.length) return finishP13Round(drill);
        return { ok: true, stack: drill.stack.slice() };
      }
      const top = drill.stack[drill.stack.length - 1];
      if (drill.stack.length && top > 0 && incoming < 0) {
        drill.phase = 'resolve';
        drill.chain = true;
        drill.prompt = '它又撞上了下一颗';
        return { ok: true, chain: true };
      }
      drill.stack.push(incoming);
      drill.incoming = null;
      drill.phase = 'push';
      drill.chain = false;
      if (!drill.queue.length) return finishP13Round(drill);
      return { ok: true, stack: drill.stack.slice() };
    }
    return { ok: false };
  }

  function actP01(drill, action) {
    if (drill.phase === 'done') return { ok: false, locked: true };
    const price = drill.prices[drill.i];
    if (action.type === 'keep') {
      if (drill.min !== null && price >= drill.min) {
        return noteMistake(drill, 'core', '左边只留更低的');
      }
      drill.min = price;
    } else if (action.type === 'sell') {
      if (drill.min === null || price < drill.min) {
        return noteMistake(drill, 'price', '这是新的最低价，留在左边');
      }
      const profit = price - drill.min;
      if (profit > drill.best) drill.best = profit;
    } else return { ok: false };
    clearMistake(drill);
    drill.i += 1;
    if (drill.i >= drill.prices.length) {
      drill.complete = drill.best === maxProfit(drill.prices);
      drill.phase = 'done';
      drill.prompt = '';
      return { ok: true, done: drill.complete, best: drill.best, min: drill.min };
    }
    drill.prompt = '更低的才留在左边';
    return { ok: true, best: drill.best, min: drill.min, price: drill.prices[drill.i] };
  }

  function refreshP17(drill) {
    if (drill.complete || drill.phase === 'lock' || drill.phase === 'done') return;
    if (drill.i >= drill.nums.length) {
      drill.complete = sameArray(drill.answers, drill.expected);
      drill.phase = 'done';
      drill.prompt = '';
      return;
    }
    const nums = drill.nums;
    const i = drill.i;
    if (drill.deque.length && nums[drill.deque[drill.deque.length - 1]] <= nums[i]) {
      drill.phase = 'trim-tail';
      drill.prompt = '砸掉队尾里成不了最大的';
      return;
    }
    const left = i - drill.k + 1;
    if (drill.deque.length && drill.deque[0] < left) {
      drill.phase = 'trim-head';
      drill.prompt = '它已经滑出窗口';
      return;
    }
    drill.phase = 'enter';
    drill.prompt = '让新的数从右边进来';
  }

  function actP17(drill, action) {
    if (drill.phase === 'done') return { ok: false, locked: true };
    if (action.type === 'eject-tail') {
      if (drill.phase !== 'trim-tail') return noteMistake(drill, 'tail', '从队尾砸');
      const last = drill.deque.length - 1;
      if (action.index != null && action.index !== last) {
        return noteMistake(drill, 'tail', '从队尾砸');
      }
      drill.deque.pop();
      clearMistake(drill);
      drill.phase = 'trim-tail';
      refreshP17(drill);
      return { ok: true };
    }
    if (action.type === 'eject-head') {
      if (drill.phase !== 'trim-head') return noteMistake(drill, 'head', '滑出窗口的是队首');
      if (action.index != null && action.index !== 0) {
        return noteMistake(drill, 'head', '滑出窗口的是队首');
      }
      drill.deque.shift();
      clearMistake(drill);
      drill.phase = 'trim-tail';
      refreshP17(drill);
      return { ok: true };
    }
    if (action.type === 'enter') {
      if (drill.phase !== 'enter') return noteMistake(drill, 'enter', '还没轮到它进来');
      drill.deque.push(drill.i);
      clearMistake(drill);
      const left = drill.i - drill.k + 1;
      if (left >= 0) {
        drill.phase = 'lock';
        drill.prompt = '锁住队首，它就是窗口最大';
        return { ok: true };
      }
      drill.i += 1;
      drill.phase = 'trim-tail';
      refreshP17(drill);
      return { ok: true };
    }
    if (action.type === 'lock') {
      if (drill.phase !== 'lock') return noteMistake(drill, 'lock', '先锁队首');
      if (action.index != null && action.index !== 0) {
        return noteMistake(drill, 'lock', '队首才是窗口最大');
      }
      drill.answers.push(drill.nums[drill.deque[0]]);
      clearMistake(drill);
      drill.i += 1;
      if (drill.i >= drill.nums.length) {
        drill.complete = sameArray(drill.answers, drill.expected);
        drill.phase = 'done';
        drill.prompt = '';
        return { ok: true, done: drill.complete, answers: drill.answers.slice() };
      }
      drill.phase = 'trim-tail';
      refreshP17(drill);
      return { ok: true, answers: drill.answers.slice() };
    }
    return { ok: false };
  }

  function restoreDiff(drill) {
    const a = [];
    let cur = 0;
    for (let i = 1; i <= drill.n; i++) {
      cur += drill.diff[i];
      a.push(cur);
    }
    return a;
  }

  function actP10(drill, action) {
    if (drill.phase === 'done') return { ok: false, locked: true };
    if (action.type === 'mark') {
      const [L, R, v] = drill.bookings[drill.bi];
      if (drill.phase === 'start') {
        if (action.cell !== L) {
          const middle = action.cell > L && action.cell <= R;
          return noteMistake(drill, L, middle ? '中间不用一颗颗点' : '起点才钉');
        }
        drill.diff[L] += v;
        clearMistake(drill);
        drill.phase = 'end';
        drill.prompt = '再钉终点的后一格';
        return { ok: true };
      }
      if (drill.phase === 'end') {
        if (action.cell !== R + 1) return noteMistake(drill, R + 1, '终点的后一格');
        drill.diff[R + 1] -= v;
        clearMistake(drill);
        drill.bi += 1;
        if (drill.bi >= drill.bookings.length) {
          drill.phase = 'sweep';
          drill.prompt = '把前缀扫过去';
        } else {
          drill.phase = 'start';
          drill.prompt = '钉住区间的起点';
        }
        return { ok: true };
      }
      return { ok: false, locked: true };
    }
    if (action.type === 'sweep') {
      if (drill.phase !== 'sweep') return { ok: false, locked: true };
      drill.restored = restoreDiff(drill);
      drill.complete = sameArray(drill.restored, drill.expected);
      drill.phase = 'done';
      drill.prompt = '';
      return { ok: true, done: drill.complete, restored: drill.restored.slice() };
    }
    return { ok: false };
  }

  function createDrill(id) {
    if (id === 'P13') {
      const rounds = [
        { seq: [5, 10, -5] },
        { seq: [8, -8] },
        { seq: [10, 2, -5] },
      ].map((round) => ({ seq: round.seq, expected: collideAsteroids(round.seq) }));
      const drill = {
        id,
        rounds,
        round: 0,
        stack: [],
        queue: [],
        incoming: null,
        phase: 'push',
        chain: false,
        mistakes: 0,
        hint: null,
        lock: 0,
        complete: false,
        prompt: '',
        lastStack: [],
      };
      loadP13Round(drill);
      return drill;
    }
    if (id === 'P01') {
      const prices = [7, 1, 5, 3, 6, 4];
      return {
        id,
        prices,
        i: 0,
        min: null,
        best: 0,
        phase: 'act',
        mistakes: 0,
        hint: null,
        complete: false,
        prompt: '更低的才留在左边',
        expected: maxProfit(prices),
      };
    }
    if (id === 'P17') {
      const nums = [1, 3, -1, -3, 5, 3, 6, 7];
      const k = 3;
      const drill = {
        id,
        nums,
        k,
        i: 0,
        deque: [],
        phase: 'trim-tail',
        answers: [],
        expected: maxSlidingWindow(nums, k),
        mistakes: 0,
        hint: null,
        complete: false,
        prompt: '',
      };
      refreshP17(drill);
      return drill;
    }
    if (id === 'P10') {
      const n = 5;
      const bookings = [
        [1, 2, 10],
        [2, 3, 20],
        [2, 5, 25],
      ];
      return {
        id,
        n,
        bookings,
        bi: 0,
        diff: new Array(n + 2).fill(0),
        phase: 'start',
        restored: null,
        expected: applyBookings(n, bookings),
        mistakes: 0,
        hint: null,
        complete: false,
        prompt: '钉住区间的起点',
      };
    }
    return null;
  }

  function applyDrillAction(drill, action) {
    if (!drill || drill.complete) return { ok: false, locked: true };
    if (drill.phase === 'pause') return { ok: false, locked: true };
    if (drill.id === 'P13') return actP13(drill, action);
    if (drill.id === 'P01') return actP01(drill, action);
    if (drill.id === 'P17') return actP17(drill, action);
    if (drill.id === 'P10') return actP10(drill, action);
    return { ok: false };
  }

  function resumePaused(drill) {
    if (!drill || drill.phase !== 'pause') return;
    if (drill.id === 'P13') loadP13Round(drill);
  }

  function layoutOf(state) {
    const drill = state.drill;
    if (!drill) return [];
    if (drill.id === 'P13') return layoutP13(state);
    if (drill.id === 'P01') return layoutP01(state);
    if (drill.id === 'P17') return layoutP17(state);
    if (drill.id === 'P10') return layoutP10(state);
    return [];
  }

  function layoutP13(state) {
    const drill = state.drill;
    const x = state.w * 0.36;
    const topY = state.h * 0.46;
    const gap = Math.min(96, state.h * 0.13);
    const nodes = [];
    const n = drill.stack.length;
    for (let i = 0; i < n; i++) {
      const fromTop = n - 1 - i;
      nodes.push({
        role: i === n - 1 ? 'stack-top' : 'stack',
        index: i,
        value: drill.stack[i],
        x,
        y: topY + fromTop * gap,
        r: 34,
      });
    }
    nodes.push({
      role: 'frame',
      x,
      y: topY,
      r: 0,
      plates: Math.max(3, n),
      gap,
    });
    if (drill.phase === 'push' && drill.queue.length) {
      const nextX = x + Math.min(260, state.w * 0.22);
      nodes.push({
        role: 'next',
        value: drill.queue[0],
        x: nextX,
        y: topY,
        r: 36,
      });
      drill.queue.slice(1, 4).forEach((value, i) => {
        nodes.push({
          role: 'wait',
          value,
          x: nextX + 78 + i * 52,
          y: topY + 78,
          r: 16,
        });
      });
    }
    if (drill.phase === 'resolve' && drill.incoming != null) {
      nodes.push({
        role: 'incoming',
        value: drill.incoming,
        x: x + 138,
        y: topY,
        r: 34,
      });
      nodes.push({
        role: 'seam',
        x: x + 69,
        y: topY,
        r: 16,
      });
    }
    return nodes;
  }

  function layoutP01(state) {
    const drill = state.drill;
    const nodes = [
      {
        role: 'core',
        x: state.w * 0.3,
        y: state.h * 0.56,
        r: 74,
        value: drill.min,
      },
    ];
    if (drill.i < drill.prices.length) {
      nodes.push({
        role: 'price',
        x: state.w * 0.64,
        y: state.h * 0.48,
        r: 50,
        value: drill.prices[drill.i],
      });
    }
    drill.prices.slice(drill.i + 1, drill.i + 4).forEach((value, i) => {
      nodes.push({
        role: 'wait',
        value,
        x: state.w * 0.78 + i * 46,
        y: state.h * 0.7,
        r: 16,
      });
    });
    nodes.push({
      role: 'blade',
      x: state.w * 0.3,
      y: state.h * 0.56,
      r: 0,
      best: drill.best,
    });
    return nodes;
  }

  function layoutP17(state) {
    const drill = state.drill;
    const nodes = [];
    const cell = Math.min(70, (state.w * 0.72) / drill.nums.length);
    const left = state.w * 0.5 - ((drill.nums.length - 1) * cell) / 2;
    const winL = Math.max(0, drill.i - drill.k + 1);
    const winR = Math.min(drill.nums.length - 1, drill.i);
    drill.nums.forEach((value, i) => {
      nodes.push({
        role: 'tape',
        index: i,
        value,
        x: left + i * cell,
        y: state.h * 0.28,
        r: 18,
        hot: i >= winL && i <= winR,
      });
    });
    const dx0 = state.w * 0.28;
    drill.deque.forEach((src, di) => {
      nodes.push({
        role: 'deque',
        index: di,
        src,
        value: drill.nums[src],
        x: dx0 + di * 84,
        y: state.h * 0.56,
        r: 32,
        isHead: di === 0,
        isTail: di === drill.deque.length - 1,
      });
    });
    if (drill.i < drill.nums.length && drill.phase !== 'done') {
      nodes.push({
        role: 'incoming',
        value: drill.nums[drill.i],
        index: drill.i,
        x: state.w * 0.78,
        y: state.h * 0.56,
        r: 36,
      });
    }
    return nodes;
  }

  function layoutP10(state) {
    const drill = state.drill;
    const nodes = [];
    const gap = Math.min(104, state.w * 0.11);
    const x0 = state.w * 0.5 - (drill.n * gap) / 2;
    for (let cell = 1; cell <= drill.n + 1; cell++) {
      nodes.push({
        role: 'cell',
        cell,
        x: x0 + (cell - 1) * gap,
        y: state.h * 0.52,
        r: cell > drill.n ? 34 : 40,
        sentinel: cell > drill.n,
        mark: drill.diff[cell],
      });
    }
    if (drill.phase === 'sweep' || drill.phase === 'done') {
      nodes.push({
        role: 'sweep',
        x: state.w * 0.5,
        y: state.h * 0.74,
        r: drill.phase === 'sweep' ? 42 : 0,
      });
    }
    if (drill.restored) {
      drill.restored.forEach((value, i) => {
        nodes.push({
          role: 'restored',
          index: i,
          value,
          x: x0 + i * gap,
          y: state.h * 0.34,
          r: 0,
        });
      });
    }
    return nodes;
  }

  function pointerAction(state, x, y) {
    const drill = state.drill;
    if (!drill || drill.phase === 'pause' || drill.phase === 'done') return null;
    const nodes = layoutOf(state);
    let best = null;
    let bestD = Infinity;
    for (const n of nodes) {
      if (!n.r) continue;
      if (n.role === 'tape' || n.role === 'wait' || n.role === 'frame' || n.role === 'blade') continue;
      const d = hypot(n.x, n.y, x, y);
      if (d <= n.r && d < bestD) {
        best = n;
        bestD = d;
      }
    }
    if (!best) return null;
    if (drill.id === 'P13') {
      if (best.role === 'next') return { type: 'push' };
      if (best.role === 'stack-top') return { type: 'strike', target: 'stack' };
      if (best.role === 'incoming') return { type: 'strike', target: 'incoming' };
      if (best.role === 'seam') return { type: 'strike', target: 'both' };
    }
    if (drill.id === 'P01') {
      if (best.role === 'core') return { type: 'keep' };
      if (best.role === 'price') return { type: 'sell' };
    }
    if (drill.id === 'P17') {
      if (best.role === 'incoming') return { type: 'enter' };
      if (best.role === 'deque' && drill.phase === 'trim-tail') return { type: 'eject-tail', index: best.index };
      if (best.role === 'deque' && drill.phase === 'trim-head') return { type: 'eject-head', index: best.index };
      if (best.role === 'deque' && drill.phase === 'lock') return { type: 'lock', index: best.index };
    }
    if (drill.id === 'P10') {
      if (best.role === 'cell') return { type: 'mark', cell: best.cell };
      if (best.role === 'sweep') return { type: 'sweep' };
    }
    return null;
  }

  function spawnRock(state, spec) {
    const value = spec.value;
    const abs = Math.abs(value);
    const hp = spec.hp || Math.max(1, Math.ceil(abs / 2));
    const rock = {
      id: state.nextId++,
      value,
      x: spec.x,
      y: spec.y,
      vx: spec.vx,
      vy: spec.vy || 0,
      r: spec.r || 18 + Math.min(22, abs * 1.9),
      hp,
      maxHp: hp,
      alive: true,
      spin: state.rng() * Math.PI * 2,
      spinV: (state.rng() - 0.5) * 1.6,
      demo: !!spec.demo,
    };
    state.rocks.push(rock);
    return rock;
  }

  function seedOpening(state) {
    const w = state.w;
    const h = state.h;
    const rows = [
      { value: 7, x: w * 0.12, y: h * 0.26, vx: 340, vy: 0 },
      { value: -3, x: w * 0.86, y: h * 0.26, vx: -340, vy: 0 },
      { value: 4, x: w * 0.14, y: h * 0.74, vx: 300, vy: 0 },
      { value: -4, x: w * 0.84, y: h * 0.74, vx: -300, vy: 0 },
      { value: 5, x: w * 0.05, y: h * 0.4, vx: 190, vy: 0 },
      { value: 9, x: w * 0.24, y: h * 0.4, vx: 230, vy: 0 },
      { value: -8, x: w * 0.93, y: h * 0.6, vx: -200, vy: 0 },
      { value: -2, x: w * 0.72, y: h * 0.6, vx: -250, vy: 0 },
      { value: 6, x: -30, y: h * 0.9, vx: 210, vy: 0 },
      { value: -7, x: w + 24, y: h * 0.9, vx: -180, vy: 0 },
      { value: 3, x: -140, y: h * 0.34, vx: 110, vy: 0 },
      { value: 8, x: w * 0.28, y: h * 0.14, vx: 260, vy: 0 },
      { value: -6, x: w * 0.96, y: h * 0.84, vx: -200, vy: 0 },
      { value: -9, x: w * 0.68, y: h * 0.84, vx: -250, vy: 0 },
    ];
    for (const row of rows) spawnRock(state, row);
  }

  function slamWave(state) {
    for (let i = 0; i < 7; i++) {
      const mag = 4 + (i % 5);
      spawnRock(state, {
        value: mag,
        x: state.w * (0.06 + i * 0.12),
        y: state.h * (0.8 + (i % 2) * 0.06),
        vx: 80 + (i % 3) * 16,
        vy: 0,
      });
    }
  }

  function spawnShowcase(state) {
    const y = state.h * 0.36;
    const specs = [
      { value: 10, x: state.w * 0.16, vx: 210 },
      { value: 2, x: state.w * 0.4, vx: 210 },
      { value: -5, x: state.w * 0.78, vx: -210 },
    ];
    for (const spec of specs) {
      spawnRock(state, {
        value: spec.value,
        x: spec.x,
        y,
        vx: spec.vx,
        vy: 0,
        demo: true,
        hp: 99,
      });
    }
  }

  function createRun(opts) {
    opts = opts || {};
    const w = opts.w || 1280;
    const h = opts.h || 720;
    const state = {
      w,
      h,
      rng: mulberry32(opts.seed == null ? 1 : opts.seed),
      t: 0,
      mode: 'combat',
      player: {
        x: w / 2,
        y: h / 2,
        cracks: 0,
        maxCracks: 4,
        invuln: 0,
        fireCd: 0,
        blastCd: 0,
        blastMax: 2.4,
        dashCd: 0,
        minPrice: null,
        blade: 0,
        r: 20,
        trail: [],
        aimX: w / 2 + 80,
        aimY: h / 2,
      },
      rocks: [],
      shots: [],
      shards: [],
      sparks: [],
      floaters: [],
      combo: 0,
      comboTimer: 0,
      comboPop: 0,
      maxCombo: 0,
      kills: 0,
      killsAtInstall: 0,
      combatSince: 0,
      spawnCd: 1,
      spawnEvery: 1.15,
      wave: 1,
      abilities: { preview: false, minPrice: false, window: false, interval: false },
      installed: [],
      drillIndex: 0,
      drill: null,
      launcher: 0,
      reveal: null,
      shake: 0,
      flash: 0,
      burstLeft: 0,
      burstCd: 0,
      showcaseLeft: 0,
      nextId: 1,
      banner: null,
      ore: false,
      beam: null,
      window: null,
      blastAnim: null,
      _prompt: '',
    };
    seedOpening(state);
    return state;
  }

  function floater(state, text, x, y, size) {
    state.floaters.push({ text: String(text), x, y, life: 0.85, max: 0.85, size: size || 28 });
    if (state.floaters.length > 24) state.floaters.shift();
  }

  function banner(state, text, life) {
    state.banner = { text, life: life == null ? 1.5 : life };
  }

  function bumpCombo(state, n, x, y, ev) {
    state.combo += n;
    state.comboTimer = 2.8;
    state.comboPop = 1;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    floater(state, state.combo, x, y - 28, 26 + Math.min(40, state.combo * 2));
    ev.push({ type: 'combo', combo: state.combo, x, y });
    ev.push({
      type: 'sfx',
      cue: state.combo > 0 && state.combo % 5 === 0 ? 'combo-peak' : 'combo',
      combo: state.combo,
    });
  }

  function shatter(state, rock, ev, withCombo) {
    // resolveOpposites already flips alive so the chain can continue.
    // The shatter itself still has to drop shards and bump the combo once.
    if (rock.shattered) return;
    rock.shattered = true;
    rock.alive = false;
    state.kills += 1;
    state.shards.push({
      x: rock.x,
      y: rock.y,
      vx: (state.rng() * 2 - 1) * 220,
      vy: (state.rng() - 0.55) * 220,
      life: 1.7,
      number: rock.value,
    });
    for (let i = 0; i < 7; i++) {
      state.sparks.push({
        x: rock.x,
        y: rock.y,
        vx: (state.rng() * 2 - 1) * 320,
        vy: (state.rng() * 2 - 1) * 320,
        life: 0.28 + state.rng() * 0.28,
      });
    }
    state.shake = Math.min(18, state.shake + 3 + Math.abs(rock.value) * 0.25);
    ev.push({ type: 'sfx', cue: 'shatter', combo: state.combo, value: rock.value });
    if (withCombo !== false) bumpCombo(state, 1, rock.x, rock.y, ev);
  }

  function clearScreen(state, ev) {
    const alive = state.rocks.filter((r) => r.alive);
    state.rocks = [];
    state.shots = [];
    if (!alive.length) {
      ev.push({ type: 'screen-clear', count: 0 });
      return;
    }
    for (const rock of alive) {
      state.shards.push({
        x: rock.x,
        y: rock.y,
        vx: (state.rng() * 2 - 1) * 360,
        vy: (state.rng() * 2 - 1) * 360,
        life: 0.85,
        number: rock.value,
      });
    }
    state.kills += alive.length;
    bumpCombo(state, alive.length, state.w / 2, state.h * 0.48, ev);
    state.flash = 1;
    state.shake = 18;
    ev.push({ type: 'screen-clear', count: alive.length });
    ev.push({ type: 'sfx', cue: 'clear' });
  }

  function installPattern(state, id, drill, ev) {
    const pattern = PATTERNS[id];
    state.installed.push(id);
    state.reveal = {
      id,
      title: pattern.title,
      line: pattern.line,
      weapon: pattern.weapon,
      weaponLine: pattern.weaponLine,
      guide: pattern.guide,
      life: 3.3,
      max: 3.3,
    };
    if (id === 'P13') state.abilities.preview = true;
    if (id === 'P01') {
      state.abilities.minPrice = true;
      state.player.blade = drill.best || 0;
    }
    if (id === 'P17') state.abilities.window = true;
    if (id === 'P10') {
      state.abilities.interval = true;
      state.ore = true;
    }
    const before = state.spawnEvery;
    state.spawnEvery = Math.max(0.32, state.spawnEvery * 0.68);
    state.wave += 1;
    state.drill = null;
    state._prompt = '';
    state.banner = null;
    clearScreen(state, ev);
    state.killsAtInstall = state.kills;
    state.combatSince = 0;
    if (id === 'P13') {
      spawnShowcase(state);
      state.mode = 'showcase';
      state.showcaseLeft = 3.5;
    } else {
      state.mode = 'combat';
      state.showcaseLeft = 0;
    }
    state.burstLeft = 10 + state.installed.length * 3;
    state.burstCd = 0.05;
    state.flash = 1;
    state.shock = { life: 0.85, max: 0.85 };
    slamWave(state);
    ev.push({
      type: 'install',
      id,
      weapon: pattern.weapon,
      spawnEvery: state.spawnEvery,
      previousSpawnEvery: before,
      burst: state.burstLeft,
      wave: state.wave,
    });
    ev.push({ type: 'sfx', cue: 'install' });
    banner(state, pattern.weapon, 2.4);
  }

  function beginDrill(state, ev) {
    const id = ORDER[state.drillIndex];
    state.mode = 'drill';
    state.drill = createDrill(id);
    state.launcher = Math.max(state.launcher, 0.15);
    state._prompt = '';
    ev.push({ type: 'drill-start', id });
  }

  function maybeOpenDrill(state, ev) {
    if (state.mode !== 'combat') return;
    if (state.player.cracks >= state.player.maxCracks) return;
    if (state.drillIndex >= ORDER.length) return;
    if (state.drillIndex === 0) {
      if (state.t >= 6) state.launcher = clamp((state.t - 6) / 1.35, 0, 1);
      if (state.t >= 7.4) beginDrill(state, ev);
      return;
    }
    const kills = state.kills - state.killsAtInstall;
    if (kills >= 8 || state.combatSince >= 18) beginDrill(state, ev);
  }

  function separateSameDirection(rocks) {
    for (let i = 0; i < rocks.length; i++) {
      for (let j = i + 1; j < rocks.length; j++) {
        const a = rocks[i];
        const b = rocks[j];
        if (!a.alive || !b.alive) continue;
        if (!a.vx || !b.vx || Math.sign(a.vx) !== Math.sign(b.vx)) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const rr = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (rr - d) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
      }
    }
  }

  function trackMin(state, ev) {
    if (!state.abilities.minPrice) return;
    for (const rock of state.rocks) {
      if (!rock.alive) continue;
      const price = Math.abs(rock.value);
      if (state.player.minPrice == null || price < state.player.minPrice) {
        state.player.minPrice = price;
        ev.push({ type: 'min-price', price });
      }
    }
  }

  function damageRock(state, rock, dmg, ev) {
    rock.hp -= dmg;
    if (rock.hp <= 0) shatter(state, rock, ev, true);
    else {
      state.sparks.push({
        x: rock.x,
        y: rock.y,
        vx: (state.rng() * 2 - 1) * 80,
        vy: (state.rng() * 2 - 1) * 80,
        life: 0.15,
      });
      ev.push({ type: 'sfx', cue: 'ping' });
    }
  }

  function fireShot(state, ev) {
    const p = state.player;
    if (p.fireCd > 0) return;
    p.fireCd = 0.15;
    const ang = Math.atan2(p.aimY - p.y, p.aimX - p.x);
    state.shots.push({
      x: p.x + Math.cos(ang) * 26,
      y: p.y + Math.sin(ang) * 26,
      vx: Math.cos(ang) * 760,
      vy: Math.sin(ang) * 760,
      life: 0.7,
      r: 5,
    });
    ev.push({ type: 'sfx', cue: 'shot' });
  }

  function applyBlast(state, blast, ev) {
    const p = state.player;
    if (!state.abilities.interval || p.blastCd > 0) return null;
    if (state.mode === 'drill' || state.mode === 'dead') return null;
    const cols = 32;
    const L = Math.min(blast.x0, blast.x1);
    const R = Math.max(blast.x0, blast.x1);
    if (R - L < 24) return null;
    let c0 = clamp(Math.floor((L / state.w) * cols), 0, cols - 1);
    let c1 = clamp(Math.floor((R / state.w) * cols), 0, cols - 1);
    if (c1 < c0) {
      const swap = c0;
      c0 = c1;
      c1 = swap;
    }
    const columns = differenceBlast(cols, c0, c1, 8);
    p.blastCd = p.blastMax;
    const y = blast.y;
    let hit = 0;
    for (const rock of state.rocks) {
      if (!rock.alive || rock.demo) continue;
      const c = clamp(Math.floor((rock.x / state.w) * cols), 0, cols - 1);
      if (columns[c] <= 0) continue;
      if (Math.abs(rock.y - y) > 150) continue;
      damageRock(state, rock, columns[c], ev);
      hit += 1;
    }
    state.blastAnim = { L, R, y, life: 0.48, max: 0.48 };
    state.shake = Math.min(16, state.shake + 8);
    ev.push({ type: 'interval', start: L, end: R, hit, marks: 2 });
    ev.push({ type: 'sfx', cue: 'blast' });
    return { start: L, end: R, hit, columns };
  }

  function hitPlayer(state, rock, ev) {
    const p = state.player;
    rock.alive = false;
    state.sparks.push({
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      life: 0.2,
    });
    p.cracks += 1;
    p.invuln = 1.15;
    state.combo = 0;
    state.comboTimer = 0;
    state.shake = 14;
    ev.push({ type: 'hit', cracks: p.cracks });
    ev.push({ type: 'sfx', cue: 'hit' });
    if (p.cracks >= p.maxCracks) {
      state.mode = 'dead';
      state.flash = 1;
      ev.push({ type: 'dead', maxCombo: state.maxCombo, installed: state.installed.slice() });
      ev.push({ type: 'sfx', cue: 'dead' });
    }
  }

  function simulateCombat(state, dt, input, ev) {
    const p = state.player;
    if (input.pointer) {
      p.aimX = input.pointer.x;
      p.aimY = input.pointer.y;
      const k = 1 - Math.exp(-12 * dt);
      p.x += (input.pointer.x - p.x) * k;
      p.y += (input.pointer.y - p.y) * k;
    }
    const keys = input.keys || {};
    let ax = 0;
    let ay = 0;
    if (keys.a || keys.arrowleft) ax -= 1;
    if (keys.d || keys.arrowright) ax += 1;
    if (keys.w || keys.arrowup) ay -= 1;
    if (keys.s || keys.arrowdown) ay += 1;
    if (ax || ay) {
      const m = Math.hypot(ax, ay) || 1;
      p.x += (ax / m) * 460 * dt;
      p.y += (ay / m) * 460 * dt;
      p.aimX = p.x + (ax / m) * 90;
      p.aimY = p.y + (ay / m) * 90;
    }
    if (input.dash && p.dashCd <= 0) {
      const ang = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      p.x += Math.cos(ang) * 78;
      p.y += Math.sin(ang) * 78;
      p.invuln = Math.max(p.invuln, 0.12);
      p.dashCd = 0.55;
      ev.push({ type: 'sfx', cue: 'dash' });
    }
    p.x = clamp(p.x, 22, state.w - 22);
    p.y = clamp(p.y, 22, state.h - 22);
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 9) p.trail.shift();

    if (input.fireHeld || input.fire) fireShot(state, ev);
    if (input.blast) applyBlast(state, input.blast, ev);

    if (state.drillIndex > 0) {
      state.spawnCd -= dt;
      if (state.spawnCd <= 0 && state.rocks.filter((r) => r.alive).length < 48) {
        state.spawnCd = state.spawnEvery * (0.75 + state.rng() * 0.4);
        const fromLeft = state.rng() < 0.5;
        const mag = 2 + Math.floor(state.rng() * (5 + state.wave * 2));
        const y = state.h * (0.14 + state.rng() * 0.72);
        spawnRock(state, {
          value: fromLeft ? mag : -mag,
          x: fromLeft ? -36 : state.w + 36,
          y,
          vx: (fromLeft ? 1 : -1) * (160 + state.rng() * 130 + state.wave * 10),
          vy: (state.rng() - 0.5) * 36,
        });
      }
    }

    if (state.burstLeft > 0 && state.mode !== 'showcase') {
      state.burstCd -= dt;
      if (state.burstCd <= 0) {
        state.burstCd = 0.11;
        state.burstLeft -= 1;
        const fromLeft = state.burstLeft % 2 === 0;
        const mag = 3 + Math.floor(state.rng() * 7);
        const y = state.h * (0.62 + state.rng() * 0.26);
        spawnRock(state, {
          value: fromLeft ? mag : -mag,
          x: fromLeft ? -40 : state.w + 40,
          y,
          vx: (fromLeft ? 1 : -1) * (170 + state.rng() * 90),
          vy: (state.rng() - 0.5) * 24,
        });
      }
    }

    for (const rock of state.rocks) {
      if (!rock.alive) continue;
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.spin += rock.spinV * dt;
    }
    separateSameDirection(state.rocks);
    const hits = resolveOpposites(state.rocks);
    for (const hit of hits) {
      for (const lost of hit.lost) {
        const rock = state.rocks.find((r) => r.id === lost.id);
        if (rock) shatter(state, rock, ev, true);
      }
    }

    for (const shot of state.shots) {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.life -= dt;
      if (shot.life <= 0) continue;
      for (const rock of state.rocks) {
        if (!rock.alive || rock.demo) continue;
        const rr = shot.r + rock.r;
        if (hypot(shot.x, shot.y, rock.x, rock.y) <= rr) {
          shot.life = 0;
          damageRock(state, rock, damageOf(state, rock), ev);
          break;
        }
      }
    }
    state.shots = state.shots.filter((s) => s.life > 0 && s.x > -40 && s.x < state.w + 40 && s.y > -40 && s.y < state.h + 40);

    if (p.invuln <= 0 && state.mode !== 'dead') {
      for (const rock of state.rocks) {
        if (!rock.alive || rock.demo) continue;
        if (hypot(rock.x, rock.y, p.x, p.y) <= rock.r + p.r) {
          hitPlayer(state, rock, ev);
          break;
        }
      }
    }

    trackMin(state, ev);

    if (state.abilities.window) {
      const sweep = ((state.t * 150) % (state.w + 240)) - 80;
      const half = Math.max(120, state.w * 0.12);
      const target = windowMax(state.rocks, sweep, half);
      state.window = { sweep, half, targetId: target ? target.id : null };
      state.beam = target ? { x: target.x, y: target.y, id: target.id, value: target.value } : null;
      state.beamCd = (state.beamCd || 0) - dt;
      if (target && state.beamCd <= 0) {
        state.beamCd = 0.48;
        damageRock(state, target, Math.max(2, damageOf(state, target)), ev);
      }
    } else {
      state.window = null;
      state.beam = null;
    }

    state.rocks = state.rocks.filter((r) => r.alive && r.x > -180 && r.x < state.w + 180 && r.y > -160 && r.y < state.h + 160);
  }

  function decayVisuals(state, dt) {
    const p = state.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.blastCd = Math.max(0, p.blastCd - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.comboTimer = 0;
      }
    }
    state.comboPop = Math.max(0, state.comboPop - dt * 4.5);
    state.shake *= Math.exp(-3.2 * dt);
    if (state.shake < 0.15) state.shake = 0;
    state.flash = Math.max(0, state.flash - dt * 1.7);
    if (state.banner) {
      state.banner.life -= dt;
      if (state.banner.life <= 0) state.banner = null;
    }
    if (state.reveal) {
      state.reveal.life -= dt;
      if (state.reveal.life <= 0) state.reveal = null;
    }
    if (state.blastAnim) {
      state.blastAnim.life -= dt;
      if (state.blastAnim.life <= 0) state.blastAnim = null;
    }
    if (state.shock) {
      state.shock.life -= dt;
      if (state.shock.life <= 0) state.shock = null;
    }
    for (const shard of state.shards) {
      shard.life -= dt;
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
      shard.vy += 30 * dt;
    }
    for (const spark of state.sparks) {
      spark.life -= dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
    }
    for (const f of state.floaters) {
      f.life -= dt;
      f.y -= 28 * dt;
    }
    state.shards = state.shards.filter((s) => s.life > 0);
    state.sparks = state.sparks.filter((s) => s.life > 0);
    state.floaters = state.floaters.filter((f) => f.life > 0);
  }

  function watchPrompt(state) {
    const prompt = state.drill && state.drill.prompt;
    if (prompt && prompt !== state._prompt) {
      state._prompt = prompt;
      banner(state, prompt, 1.7);
    }
  }

  function resize(state, w, h) {
    if (!w || !h || (w === state.w && h === state.h)) return;
    const sx = w / state.w;
    const sy = h / state.h;
    state.w = w;
    state.h = h;
    state.player.x *= sx;
    state.player.y *= sy;
    state.player.aimX *= sx;
    state.player.aimY *= sy;
    for (const r of state.rocks) {
      r.x *= sx;
      r.y *= sy;
    }
  }

  function step(state, dt, input) {
    input = input || {};
    dt = clamp(dt, 0, 0.05);
    const ev = [];
    if (input.w || input.h) resize(state, input.w || state.w, input.h || state.h);
    state.t += dt;
    decayVisuals(state, dt);

    if (state.mode === 'dead') {
      if (input.pressed || input.restart) ev.push({ type: 'restart' });
      return ev;
    }

    if (state.mode === 'showcase') {
      state.showcaseLeft -= dt;
      if (state.showcaseLeft <= 0) state.mode = 'combat';
    }

    maybeOpenDrill(state, ev);

    if (state.mode === 'drill' && state.drill) {
      state.launcher = Math.min(1, state.launcher + dt * 2.4);
      const drill = state.drill;
      if (drill.phase === 'pause') {
        drill.lock -= dt;
        if (drill.lock <= 0) resumePaused(drill);
      } else if (input.pressed) {
        const action = pointerAction(state, input.pressed.x, input.pressed.y);
        if (action) {
          const res = applyDrillAction(drill, action);
          if (res.ok) ev.push({ type: 'drill-act', action: action.type, chain: !!res.chain });
          else if (!res.locked) {
            state.shake = Math.max(state.shake, 6);
            ev.push({ type: 'sfx', cue: 'wrong' });
            if (res.note) banner(state, res.note, 0.9);
          }
          if (res.chain) ev.push({ type: 'sfx', cue: 'chain' });
          else if (res.ok) ev.push({ type: 'sfx', cue: 'clang' });
        }
      } else if (input.push && drill.id === 'P13') {
        const res = applyDrillAction(drill, { type: 'push' });
        if (res.ok) ev.push({ type: 'sfx', cue: 'clang' });
        else if (!res.locked) ev.push({ type: 'sfx', cue: 'wrong' });
      }
      watchPrompt(state);
      if (state.drill && state.drill.complete) {
        const done = state.drill;
        state.drillIndex += 1;
        installPattern(state, done.id, done, ev);
      }
    }

    if (state.mode === 'combat' || state.mode === 'showcase') {
      if (state.mode === 'combat' && state.drillIndex > 0) state.combatSince += dt;
      simulateCombat(state, dt, input, ev);
    } else if (state.mode === 'drill') {
      state.player.trail.push({ x: state.player.x, y: state.player.y });
      if (state.player.trail.length > 9) state.player.trail.shift();
    }

    return ev;
  }

  return {
    ORDER,
    FUTURE,
    PATTERNS,
    collideAsteroids,
    maxProfit,
    maxSlidingWindow,
    applyBookings,
    differenceBlast,
    resolveOpposites,
    predictImpactChain,
    windowMax,
    damageOf,
    correctP13Target,
    createDrill,
    applyDrillAction,
    layoutOf,
    pointerAction,
    createRun,
    step,
    spawnRock,
  };
});
