/** P28 中介并查集 — LeetCode 947. 石头系在行桩、列桩上，不两两互系。 */

import { createUF } from "./union.js";

export function stonesRemoved(stones) {
  const uf = createUF();
  for (const [row, col] of stones) uf.unite(`r${row}`, `c${col}`);
  const roots = new Set(stones.map(([row]) => uf.find(`r${row}`)));
  return stones.length - roots.size;
}

export function tieStones(stones) {
  const uf = createUF();
  const ties = stones.map(([row, col]) => {
    uf.unite(`r${row}`, `c${col}`);
    return { row, col };
  });
  const rootOf = ([row]) => uf.find(`r${row}`);
  return { ties, rootOf, removed: stones.length - new Set(stones.map(rootOf)).size };
}
