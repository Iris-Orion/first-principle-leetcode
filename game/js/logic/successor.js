/** P29 后继并查集 — LeetCode 2382. 删除后最大子段和，按删除的逆序加回。 */

export function createSegments(n) {
  const alive = Array(n).fill(false);
  const parent = Array.from({ length: n }, (_, i) => i);
  const sum = Array(n).fill(0);
  const find = (x) => {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  };
  const unite = (a, b) => {
    a = find(a);
    b = find(b);
    if (a === b) return;
    parent[b] = a;
    sum[a] += sum[b];
  };
  return {
    alive,
    best() {
      let max = 0;
      for (let i = 0; i < n; i++) if (alive[i] && find(i) === i) max = Math.max(max, sum[i]);
      return max;
    },
    segments() {
      const out = [];
      for (let i = 0; i < n; i++) if (alive[i] && find(i) === i) out.push({ root: i, sum: sum[i] });
      return out;
    },
    neighbors(index) {
      return {
        left: index > 0 && alive[index - 1],
        right: index + 1 < n && alive[index + 1],
      };
    },
    add(index, value) {
      const sides = this.neighbors(index);
      alive[index] = true;
      parent[index] = index;
      sum[index] = value;
      if (sides.left) unite(index, index - 1);
      if (sides.right) unite(index, index + 1);
      return sides;
    },
  };
}

/** answer[i] = maximum segment sum after the i-th deletion, read before that cell is restored. */
export function maxSegmentSums(nums, removeQueries) {
  const board = createSegments(nums.length);
  const answer = Array(removeQueries.length).fill(0);
  for (let step = removeQueries.length - 1; step >= 0; step--) {
    answer[step] = board.best();
    const index = removeQueries[step];
    board.add(index, nums[index]);
  }
  return answer;
}

export function mergeChoice(left, right) {
  if (left && right) return "both";
  if (left) return "left";
  if (right) return "right";
  return "alone";
}
