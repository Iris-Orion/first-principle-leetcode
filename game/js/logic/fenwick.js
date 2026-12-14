/** P31 树状数组 — LeetCode 307. 区域和检索 - 数组可修改 */

export function lowbit(x) {
  return x & -x;
}

export function updatePath(index, n) {
  const path = [];
  let i = index;
  while (i <= n) {
    path.push(i);
    i += lowbit(i);
  }
  return path;
}

export function queryPath(index) {
  const path = [];
  let i = index;
  while (i > 0) {
    path.push(i);
    i -= lowbit(i);
  }
  return path;
}

export function coveredRange(index) {
  const lb = lowbit(index);
  return [index - lb + 1, index];
}

/** ops: ['add', i, delta] | ['query', i] → query results */
export function fenwickRun(n, ops) {
  const bit = Array(n + 1).fill(0);
  const out = [];
  for (const op of ops) {
    if (op[0] === "add") {
      let i = op[1];
      const delta = op[2];
      while (i <= n) {
        bit[i] += delta;
        i += i & -i;
      }
    } else {
      let i = op[1];
      let sum = 0;
      while (i > 0) {
        sum += bit[i];
        i -= i & -i;
      }
      out.push(sum);
    }
  }
  return out;
}
