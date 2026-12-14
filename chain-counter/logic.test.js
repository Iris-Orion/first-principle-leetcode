const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./logic.js');

function stepFor(state, seconds, input) {
  const events = [];
  const frames = Math.round(seconds / (1 / 60));
  for (let i = 0; i < frames; i++) events.push(...L.step(state, 1 / 60, input || {}));
  return events;
}

function fresh() {
  return L.createRun({ w: 1280, h: 720, seed: 3 });
}

test('735 asteroid collision, including a chain and a same-direction miss', () => {
  assert.deepEqual(L.collideAsteroids([5, 10, -5]), [5, 10]);
  assert.deepEqual(L.collideAsteroids([8, -8]), []);
  assert.deepEqual(L.collideAsteroids([10, 2, -5]), [10]);
  assert.deepEqual(L.collideAsteroids([-2, -1, 1, -2]), [-2, -1, -2]);
  assert.deepEqual(L.collideAsteroids([1, -2, -2, -2]), [-2, -2, -2]);
});

test('121 keeps only the historical low while enumerating the right side', () => {
  assert.equal(L.maxProfit([7, 1, 5, 3, 6, 4]), 5);
  assert.equal(L.maxProfit([7, 6, 4, 3, 1]), 0);
});

test('239 sliding window maximum matches the study-guide example', () => {
  assert.deepEqual(L.maxSlidingWindow([1, 3, -1, -3, 5, 3, 6, 7], 3), [3, 3, 5, 5, 6, 7]);
  assert.deepEqual(L.maxSlidingWindow([1], 1), [1]);
});

test('1109 difference array marks only the start and the cell after the end', () => {
  assert.deepEqual(L.applyBookings(5, [[1, 2, 10], [2, 3, 20], [2, 5, 25]]), [10, 55, 45, 25, 25]);
  const cols = L.differenceBlast(8, 2, 5, 4);
  assert.deepEqual(cols, [0, 0, 4, 4, 4, 4, 0, 0]);
});

test('same-direction rocks do not shatter; a chain leaves the largest survivor', () => {
  const same = [
    { id: 1, value: 5, x: 0, y: 0, vx: 40, vy: 0, r: 10, alive: true },
    { id: 2, value: 4, x: 12, y: 0, vx: 30, vy: 0, r: 10, alive: true },
  ];
  assert.equal(L.resolveOpposites(same).length, 0);
  assert.equal(same.every((r) => r.alive), true);

  const rocks = [
    { id: 1, value: 10, x: 0, y: 0, vx: 80, vy: 0, r: 10, alive: true },
    { id: 2, value: 2, x: 30, y: 0, vx: 80, vy: 0, r: 10, alive: true },
    { id: 3, value: -5, x: 90, y: 0, vx: -80, vy: 0, r: 10, alive: true },
  ];
  for (let i = 0; i < 40; i++) {
    for (const r of rocks) if (r.alive) r.x += r.vx * 0.05;
    L.resolveOpposites(rocks);
  }
  assert.deepEqual(rocks.filter((r) => r.alive).map((r) => r.value), [10]);
});

test('P13 drill is played by pushing and striking, and the name stays hidden', () => {
  const drill = L.createDrill('P13');
  assert.equal(drill.prompt.includes('邻项消除'), false);
  assert.equal(drill.prompt.includes('P13'), false);

  let res = L.applyDrillAction(drill, { type: 'push' });
  assert.equal(res.ok, true);
  res = L.applyDrillAction(drill, { type: 'push' });
  assert.deepEqual(drill.stack, [5, 10]);
  res = L.applyDrillAction(drill, { type: 'push' });
  assert.equal(drill.phase, 'resolve');

  const before = drill.stack.slice();
  res = L.applyDrillAction(drill, { type: 'strike', target: 'stack' });
  assert.equal(res.ok, false);
  assert.deepEqual(drill.stack, before);
  assert.equal(drill.hint, null);
  res = L.applyDrillAction(drill, { type: 'strike', target: 'stack' });
  assert.equal(drill.hint, 'incoming');

  res = L.applyDrillAction(drill, { type: 'strike', target: 'incoming' });
  assert.equal(res.ok, true);
  assert.deepEqual(res.stack, [5, 10]);
  assert.equal(drill.phase, 'pause');

  drill.lock = 0;
  drill.phase = 'push';
  drill.round = 1;
  drill.stack = [];
  drill.queue = [8, -8];
  drill.incoming = null;
  L.applyDrillAction(drill, { type: 'push' });
  L.applyDrillAction(drill, { type: 'push' });
  assert.equal(L.correctP13Target(drill), 'both');
  res = L.applyDrillAction(drill, { type: 'strike', target: 'incoming' });
  assert.equal(res.ok, false);
  assert.match(res.note, /接缝/);
  res = L.applyDrillAction(drill, { type: 'strike', target: 'both' });
  assert.deepEqual(res.stack, []);

  drill.lock = 0;
  drill.phase = 'push';
  drill.round = 2;
  drill.stack = [];
  drill.queue = [10, 2, -5];
  drill.incoming = null;
  drill.complete = false;
  L.applyDrillAction(drill, { type: 'push' });
  L.applyDrillAction(drill, { type: 'push' });
  L.applyDrillAction(drill, { type: 'push' });
  res = L.applyDrillAction(drill, { type: 'strike', target: 'stack' });
  assert.equal(res.chain, true);
  assert.equal(drill.prompt.includes('邻项消除'), false);
  res = L.applyDrillAction(drill, { type: 'strike', target: 'incoming' });
  assert.equal(res.done, true);
  assert.deepEqual(res.stack, [10]);
  assert.equal(drill.complete, true);
});

test('P01 drill only keeps a new low, then the profit becomes the best gap', () => {
  const drill = L.createDrill('P01');
  assert.equal(drill.prompt.includes('枚举'), false);
  const keeps = ['keep', 'keep', 'sell', 'sell', 'sell', 'sell'];
  let last;
  for (const type of keeps) last = L.applyDrillAction(drill, { type });
  assert.equal(last.done, true);
  assert.equal(last.best, 5);
  assert.equal(drill.min, 1);

  const bad = L.createDrill('P01');
  L.applyDrillAction(bad, { type: 'keep' });
  L.applyDrillAction(bad, { type: 'keep' });
  const rejected = L.applyDrillAction(bad, { type: 'keep' });
  assert.equal(rejected.ok, false);
  assert.equal(bad.min, 1);
  assert.equal(bad.i, 2);
});

test('P17 drill performs the monotonic queue and records window maxima', () => {
  const drill = L.createDrill('P17');
  let guard = 0;
  while (!drill.complete && guard++ < 80) {
    if (drill.phase === 'trim-tail') L.applyDrillAction(drill, { type: 'eject-tail' });
    else if (drill.phase === 'trim-head') L.applyDrillAction(drill, { type: 'eject-head' });
    else if (drill.phase === 'enter') L.applyDrillAction(drill, { type: 'enter' });
    else if (drill.phase === 'lock') L.applyDrillAction(drill, { type: 'lock' });
    else break;
  }
  assert.equal(drill.complete, true);
  assert.deepEqual(drill.answers, [3, 3, 5, 5, 6, 7]);

  const wrong = L.createDrill('P17');
  L.applyDrillAction(wrong, { type: 'enter' });
  L.applyDrillAction(wrong, { type: 'eject-tail' });
  L.applyDrillAction(wrong, { type: 'enter' });
  const miss = L.applyDrillAction(wrong, { type: 'lock', index: 1 });
  assert.equal(miss.ok, false);
});

test('P10 drill rejects painting the middle and restores by a prefix sweep', () => {
  const drill = L.createDrill('P10');
  const mid = L.applyDrillAction(drill, { type: 'mark', cell: 2 });
  assert.equal(mid.ok, false);
  assert.match(mid.note, /中间/);
  assert.equal(drill.diff[2], 0);

  const marks = [
    [1, 3],
    [2, 4],
    [2, 6],
  ];
  for (const [start, end] of marks) {
    assert.equal(L.applyDrillAction(drill, { type: 'mark', cell: start }).ok, true);
    assert.equal(L.applyDrillAction(drill, { type: 'mark', cell: end }).ok, true);
  }
  const swept = L.applyDrillAction(drill, { type: 'sweep' });
  assert.deepEqual(swept.restored, [10, 55, 45, 25, 25]);
  assert.equal(swept.done, true);
});

test('future patterns stay out of the playable order', () => {
  assert.deepEqual(L.ORDER, ['P13', 'P01', 'P17', 'P10']);
  assert.deepEqual(L.FUTURE.map((p) => p.id), ['P21', 'P27']);
  assert.equal(L.FUTURE.every((p) => p.playable === false), true);
  assert.equal(L.createDrill('P21'), null);
});

test('opening is already a fight: collisions drop numbered shards and raise combo', () => {
  const state = fresh();
  assert.equal(state.mode, 'combat');
  assert.ok(state.rocks.filter((r) => r.alive).length >= 8);
  assert.equal(state.reveal, null);
  stepFor(state, 2);
  assert.equal(state.mode, 'combat');
  assert.ok(state.maxCombo >= 2);
  assert.ok(state.shards.some((s) => typeof s.number === 'number'));
  assert.equal(state.reveal, null);
  assert.equal(state.launcher, 0);
});

test('the stack launcher rises during the fight, then the drill starts unnamed', () => {
  const state = fresh();
  stepFor(state, 6.5);
  assert.equal(state.mode, 'combat');
  assert.ok(state.launcher > 0.3);
  stepFor(state, 1.2);
  assert.equal(state.mode, 'drill');
  assert.equal(state.drill.id, 'P13');
  assert.equal(state.reveal, null);
  assert.equal((state.banner && state.banner.text.includes('P13')) || false, false);
  assert.equal(state.abilities.preview, false);
});

test('finishing P13 clears the screen, densifies the next wave, and previews a collision chain', () => {
  const state = fresh();
  stepFor(state, 7.5);
  assert.equal(state.mode, 'drill');
  const spawnBefore = state.spawnEvery;
  let guard = 0;
  while (state.mode === 'drill' && guard++ < 40) {
    const drill = state.drill;
    if (drill.phase === 'pause') {
      L.step(state, drill.lock + 0.01, {});
      continue;
    }
    if (drill.phase === 'push') L.step(state, 1 / 60, { push: true });
    else if (drill.phase === 'resolve') {
      const target = L.correctP13Target(drill);
      const role = target === 'stack' ? 'stack-top' : target === 'incoming' ? 'incoming' : 'seam';
      const node = L.layoutOf(state).find((n) => n.role === role);
      assert.ok(node, role);
      L.step(state, 1 / 60, { pressed: { x: node.x, y: node.y } });
    } else break;
  }
  assert.equal(state.abilities.preview, true);
  assert.equal(state.reveal.id, 'P13');
  assert.equal(state.reveal.title, '邻项消除栈');
  assert.equal(state.reveal.weapon, '碰撞预判');
  assert.ok(state.spawnEvery < spawnBefore);
  assert.ok(state.burstLeft >= 10);
  assert.equal(state.wave, 2);
  assert.equal(state.mode, 'showcase');
  const demo = state.rocks.filter((r) => r.demo);
  assert.equal(demo.length, 3);
  const ghosts = L.predictImpactChain(demo, 0.05, 56);
  assert.ok(ghosts.impacts.length >= 2);
  assert.ok(ghosts.impacts[0].lost.some((r) => r.value === 2));
  assert.ok(ghosts.impacts[1].lost.some((r) => r.value === -5));
  assert.ok(ghosts.impacts[1].kept.some((r) => r.value === 10));
});

test('a stationary core is not hit by the scripted opening lanes', () => {
  const state = fresh();
  stepFor(state, 7.3);
  assert.equal(state.player.cracks, 0);
  assert.equal(state.mode, 'combat');
});

test('getting hit cracks the core and breaks the combo; four cracks end the run', () => {
  const state = fresh();
  state.rocks = [];
  state.combo = 6;
  state.comboTimer = 2;
  state.t = 1;
  state.rocks.push({
    id: 50,
    value: 3,
    x: state.player.x,
    y: state.player.y,
    vx: 0,
    vy: 0,
    r: 18,
    hp: 4,
    maxHp: 4,
    alive: true,
    spin: 0,
    spinV: 0,
    demo: false,
  });
  L.step(state, 1 / 60, {});
  assert.equal(state.player.cracks, 1);
  assert.equal(state.combo, 0);

  state.player.cracks = 3;
  state.player.invuln = 0;
  state.mode = 'combat';
  state.rocks = [{
    id: 51,
    value: 3,
    x: state.player.x,
    y: state.player.y,
    vx: 0,
    vy: 0,
    r: 18,
    hp: 4,
    maxHp: 4,
    alive: true,
    spin: 0,
    spinV: 0,
    demo: false,
  }];
  const ev = L.step(state, 1 / 60, {});
  assert.equal(state.mode, 'dead');
  assert.ok(ev.some((e) => e.type === 'dead'));
});

test('the historical low multiplies later damage, and the window locks the max inside it', () => {
  const state = fresh();
  state.abilities.minPrice = true;
  state.player.minPrice = null;
  assert.equal(L.damageOf(state, { value: 9 }), 1);
  state.player.minPrice = 1;
  assert.equal(L.damageOf(state, { value: 6 }), 5);
  assert.equal(L.damageOf(state, { value: -6 }), 5);
  assert.equal(L.damageOf(state, { value: 20 }), 6);

  const rocks = [
    { id: 1, value: 2, x: 100, y: 10, alive: true },
    { id: 2, value: 9, x: 130, y: 10, alive: true },
    { id: 3, value: -4, x: 400, y: 10, alive: true, demo: true },
    { id: 4, value: 7, x: 480, y: 10, alive: true },
  ];
  const best = L.windowMax(rocks, 120, 50);
  assert.equal(best.id, 2);
});

test('interval blast damages only the marked span and reports two marks', () => {
  const state = fresh();
  state.rocks = [];
  state.abilities.interval = true;
  state.drillIndex = 2;
  state.mode = 'combat';
  const y = 200;
  state.rocks.push(
    { id: 1, value: 4, x: 100, y, vx: 10, vy: 0, r: 16, hp: 3, maxHp: 3, alive: true, spin: 0, spinV: 0 },
    { id: 2, value: 4, x: 360, y, vx: 10, vy: 0, r: 16, hp: 30, maxHp: 30, alive: true, spin: 0, spinV: 0 },
    { id: 3, value: 4, x: 900, y, vx: 10, vy: 0, r: 16, hp: 30, maxHp: 30, alive: true, spin: 0, spinV: 0 },
    { id: 4, value: 4, x: 360, y: y + 400, vx: 10, vy: 0, r: 16, hp: 30, maxHp: 30, alive: true, spin: 0, spinV: 0 },
  );
  const ev = L.step(state, 1 / 60, { blast: { x0: 300, x1: 520, y } });
  const blast = ev.find((e) => e.type === 'interval');
  assert.ok(blast);
  assert.equal(blast.marks, 2);
  assert.equal(state.rocks.find((r) => r.id === 1).hp, 3);
  assert.ok(state.rocks.find((r) => r.id === 2).hp < 30);
  assert.equal(state.rocks.find((r) => r.id === 3).hp, 30);
  assert.equal(state.rocks.find((r) => r.id === 4).hp, 30);
});

test('a full clear of the four drills installs every weapon and then refuses another drill', () => {
  const state = fresh();
  stepFor(state, 7.5);

  function playCurrent() {
    let guard = 0;
    while (state.mode === 'drill' && guard++ < 120) {
      const drill = state.drill;
      if (drill.phase === 'pause') {
        L.step(state, 0.6, {});
        continue;
      }
      if (drill.id === 'P13' && drill.phase === 'push') L.step(state, 1 / 60, { push: true });
      else if (drill.id === 'P13' && drill.phase === 'resolve') {
        const target = L.correctP13Target(drill);
        const role = target === 'stack' ? 'stack-top' : target === 'incoming' ? 'incoming' : 'seam';
        const node = L.layoutOf(state).find((n) => n.role === role);
        L.step(state, 1 / 60, { pressed: { x: node.x, y: node.y } });
      } else if (drill.id === 'P01') {
        const price = drill.prices[drill.i];
        const type = drill.min === null || price < drill.min ? 'core' : 'price';
        const node = L.layoutOf(state).find((n) => n.role === type);
        L.step(state, 1 / 60, { pressed: { x: node.x, y: node.y } });
      } else if (drill.id === 'P17') {
        const nodes = L.layoutOf(state);
        let node = null;
        if (drill.phase === 'trim-tail') node = nodes.find((n) => n.role === 'deque' && n.isTail);
        else if (drill.phase === 'trim-head') node = nodes.find((n) => n.role === 'deque' && n.isHead);
        else if (drill.phase === 'enter') node = nodes.find((n) => n.role === 'incoming');
        else if (drill.phase === 'lock') node = nodes.find((n) => n.role === 'deque' && n.isHead);
        assert.ok(node, drill.phase);
        L.step(state, 1 / 60, { pressed: { x: node.x, y: node.y } });
      } else if (drill.id === 'P10') {
        if (drill.phase === 'sweep') {
          const node = L.layoutOf(state).find((n) => n.role === 'sweep');
          L.step(state, 1 / 60, { pressed: { x: node.x, y: node.y } });
        } else {
          const [Lft, R] = drill.bookings[drill.bi];
          const cell = drill.phase === 'start' ? Lft : R + 1;
          const node = L.layoutOf(state).find((n) => n.role === 'cell' && n.cell === cell);
          L.step(state, 1 / 60, { pressed: { x: node.x, y: node.y } });
        }
      } else break;
    }
  }

  playCurrent();
  assert.equal(state.abilities.preview, true);
  for (const id of ['P01', 'P17', 'P10']) {
    while (state.mode === 'showcase') L.step(state, 0.2, {});
    state.kills = state.killsAtInstall + 8;
    L.step(state, 1 / 60, {});
    assert.equal(state.mode, 'drill');
    assert.equal(state.drill.id, id);
    assert.equal(state.reveal === null || state.reveal.id !== id, true);
    playCurrent();
  }
  assert.equal(state.abilities.minPrice, true);
  assert.equal(state.abilities.window, true);
  assert.equal(state.abilities.interval, true);
  assert.equal(state.player.blade, 5);
  assert.equal(state.ore, true);
  assert.deepEqual(state.installed, ['P13', 'P01', 'P17', 'P10']);
  while (state.mode === 'showcase') L.step(state, 0.2, {});
  state.kills = state.killsAtInstall + 30;
  state.combatSince = 40;
  L.step(state, 1 / 60, {});
  assert.equal(state.mode, 'combat');
  assert.equal(state.drill, null);
});
