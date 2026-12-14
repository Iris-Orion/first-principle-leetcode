/** P09 二维前缀和 — LeetCode 304. 二维区域和检索 - 矩阵不可变 */

export function buildPrefix(grid) {
  const n = grid.length;
  const m = grid[0].length;
  const s = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      s[i + 1][j + 1] = s[i + 1][j] + s[i][j + 1] - s[i][j] + grid[i][j];
    }
  }
  return s;
}

export function stampCell(s, grid, i, j) {
  return s[i][j - 1] + s[i - 1][j] - s[i - 1][j - 1] + grid[i - 1][j - 1];
}

export function rectSum(s, r1, c1, r2, c2) {
  return s[r2 + 1][c2 + 1] - s[r1][c2 + 1] - s[r2 + 1][c1] + s[r1][c1];
}

export function rectCorners(r1, c1, r2, c2) {
  return [
    { r: r2 + 1, c: c2 + 1, sign: 1, name: "右下" },
    { r: r1, c: c2 + 1, sign: -1, name: "上沿" },
    { r: r2 + 1, c: c1, sign: -1, name: "左沿" },
    { r: r1, c: c1, sign: 1, name: "左上" },
  ];
}
