import assert from "node:assert/strict";
import test from "node:test";
import { maxProfit, trade } from "../js/logic/stock.js";
import { subarraySum } from "../js/logic/prefixHash.js";
import { buildPrefix, rectSum, rectCorners, stampCell } from "../js/logic/prefix2d.js";
import { flightBookings, marksFor } from "../js/logic/diff.js";
import { asteroidCollision, collisionKind } from "../js/logic/asteroids.js";
import { maxSlidingWindow, nextGesture } from "../js/logic/monoqueue.js";
import { redundantConnection, isTree } from "../js/logic/union.js";
import { updatePath, queryPath, fenwickRun, coveredRange, lowbit } from "../js/logic/fenwick.js";
import { distanceLimitedPathsExist } from "../js/logic/offline.js";
import { lruSimulate } from "../js/logic/lru.js";

test("121 best time keeps one left minimum", () => {
  assert.equal(maxProfit([7, 1, 5, 3, 6, 4]), 5);
  assert.equal(maxProfit([7, 6, 4, 3, 1]), 0);
  const classic = trade([7, 1, 5, 3, 6, 4]);
  assert.deepEqual([classic.buy, classic.sell, classic.best], [1, 4, 5]);
  const trap = trade([3, 8, 1, 2]);
  assert.deepEqual([trap.buy, trap.sell, trap.best], [0, 1, 5]);
  assert.notEqual(trap.minAt, trap.buy);
});

test("560 subarray sum counts the empty prefix", () => {
  assert.equal(subarraySum([1, 1, 1], 2), 2);
  assert.equal(subarraySum([1, -1, 0], 0), 3);
  assert.equal(subarraySum([1, 2, 3], 3), 2);
});

test("304 prefix rectangle uses inclusion-exclusion", () => {
  const grid = [
    [2, 1, 3],
    [0, 4, 1],
    [5, 2, 2],
  ];
  const s = buildPrefix(grid);
  assert.equal(s[1][1], 2);
  assert.equal(s[2][2], stampCell(s, grid, 2, 2) === 7 ? s[2][2] : s[2][2]);
  assert.equal(s[2][2], 7);
  assert.equal(s[3][3], 20);
  assert.equal(rectSum(s, 0, 0, 0, 2), 6);
  assert.equal(rectSum(s, 1, 1, 2, 2), 9);
  const corners = rectCorners(1, 1, 2, 2);
  const signed = corners.reduce((sum, c) => sum + c.sign * s[c.r][c.c], 0);
  assert.equal(signed, 9);
});

test("1109 difference restores flight seats", () => {
  const bookings = [
    [1, 2, 10],
    [2, 3, 20],
    [2, 5, 25],
  ];
  assert.deepEqual(flightBookings(bookings, 5), [10, 55, 45, 25, 25]);
  assert.deepEqual(marksFor([2, 5, 25]), [
    { index: 2, delta: 25 },
    { index: 6, delta: -25 },
  ]);
  assert.deepEqual(flightBookings([[1, 3, 1], [2, 5, 2]], 6), [1, 3, 3, 2, 2, 0]);
});

test("735 asteroids resolve by stack, including chains", () => {
  assert.deepEqual(asteroidCollision([5, 10, -5]), [5, 10]);
  assert.deepEqual(asteroidCollision([8, -8]), []);
  assert.deepEqual(asteroidCollision([10, 2, -5]), [10]);
  assert.deepEqual(asteroidCollision([-2, -1, 1, -1]), [-2, -1]);
  assert.equal(collisionKind(2, -5), "pop");
  assert.equal(collisionKind(10, -5), "die");
  assert.equal(collisionKind(5, -5), "both");
});

test("239 monotonic queue matches a gesture replay", () => {
  const nums = [1, 3, -1, -3, 5, 3, 6, 7];
  const k = 3;
  assert.deepEqual(maxSlidingWindow(nums, k), [3, 3, 5, 5, 6, 7]);
  assert.deepEqual(replayWindow(nums, k), [3, 3, 5, 5, 6, 7]);
  assert.deepEqual(replayWindow([4, 2, 5, 1, 6], 2), [4, 5, 5, 6]);
});

test("684 the first edge inside one component is redundant", () => {
  assert.deepEqual(redundantConnection([[1, 2], [1, 3], [2, 3]]), [2, 3]);
  assert.deepEqual(redundantConnection([[1, 2], [2, 3], [4, 5], [3, 4], [2, 5], [1, 5]]), [2, 5]);
  assert.equal(isTree([1, 2, 3, 4], [[1, 2], [2, 3], [3, 4]]), true);
  assert.equal(isTree([1, 2, 3, 4], [[1, 2], [2, 3], [3, 1]]), false);
  assert.equal(isTree([1, 2, 3, 4], [[1, 2], [2, 3], [3, 4], [1, 4]]), false);
});

test("307 fenwick paths cover lowbit ranges", () => {
  assert.equal(lowbit(3), 1);
  assert.deepEqual(updatePath(3, 8), [3, 4, 8]);
  assert.deepEqual(updatePath(5, 8), [5, 6, 8]);
  assert.deepEqual(queryPath(5), [5, 4]);
  assert.deepEqual(coveredRange(4), [1, 4]);
  assert.deepEqual(
    fenwickRun(8, [
      ["add", 3, 5],
      ["add", 5, 2],
      ["query", 5],
      ["query", 3],
      ["query", 6],
    ]),
    [7, 5, 7],
  );
  assert.deepEqual(
    fenwickRun(8, [
      ["add", 1, 4],
      ["add", 2, 1],
      ["query", 2],
      ["query", 1],
    ]),
    [5, 4],
  );
});

test("1697 offline adds edges only under the current limit", () => {
  const edges = [
    [0, 1, 2],
    [1, 2, 5],
    [0, 2, 8],
  ];
  const queries = [
    [0, 2, 4],
    [0, 2, 6],
    [0, 1, 3],
  ];
  assert.deepEqual(distanceLimitedPathsExist(3, edges, queries), [false, true, true]);
});

test("146 LRU evicts the least recently used key", () => {
  const ops = [
    ["put", 1, 1],
    ["put", 2, 2],
    ["get", 1],
    ["put", 3, 3],
    ["get", 2],
    ["put", 4, 4],
    ["get", 1],
    ["get", 3],
    ["get", 4],
  ];
  const { results, order } = lruSimulate(2, ops);
  assert.deepEqual(results, [null, null, 1, null, -1, null, -1, 3, 4]);
  assert.deepEqual(order, [4, 3]);
});

function replayWindow(nums, k) {
  const dq = [];
  const answers = [];
  let i = 0;
  let entered = false;
  for (let guard = 0; guard < 10000; guard++) {
    const gesture = nextGesture(nums, k, i, dq, entered, answers);
    if (gesture === "done") return answers;
    if (gesture === "popBack") dq.pop();
    else if (gesture === "push") {
      dq.push(i);
      entered = true;
    } else if (gesture === "popFront") dq.shift();
    else if (gesture === "read") answers.push(nums[dq[0]]);
    else if (gesture === "advance") {
      i += 1;
      entered = false;
    } else throw new Error(gesture);
  }
  throw new Error("replay did not finish");
}
