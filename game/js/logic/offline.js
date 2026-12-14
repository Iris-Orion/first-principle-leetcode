/** P37 离线 — LeetCode 1697. 检查边长度限制的路径是否存在 */

export function distanceLimitedPathsExist(n, edgeList, queries) {
  const edges = edgeList.map(([u, v, w], i) => ({ u, v, w, i })).sort((a, b) => a.w - b.w);
  const qs = queries
    .map(([u, v, limit], i) => ({ u, v, limit, i }))
    .sort((a, b) => a.limit - b.limit);
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const unite = (a, b) => {
    a = find(a);
    b = find(b);
    if (a !== b) parent[a] = b;
  };
  const ans = Array(queries.length).fill(false);
  let ei = 0;
  for (const q of qs) {
    while (ei < edges.length && edges[ei].w < q.limit) {
      unite(edges[ei].u, edges[ei].v);
      ei++;
    }
    ans[q.i] = find(q.u) === find(q.v);
  }
  return ans;
}
