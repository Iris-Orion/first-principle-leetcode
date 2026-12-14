/** P27 并查集 — LeetCode 684. 冗余连接 */

export function createUF() {
  const parent = new Map();
  const ensure = (x) => {
    if (!parent.has(x)) parent.set(x, x);
  };
  const find = (x) => {
    ensure(x);
    let root = x;
    while (parent.get(root) !== root) root = parent.get(root);
    let cur = x;
    while (cur !== root) {
      const next = parent.get(cur);
      parent.set(cur, root);
      cur = next;
    }
    return root;
  };
  const same = (a, b) => find(a) === find(b);
  const unite = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return false;
    parent.set(ra, rb);
    return true;
  };
  return { find, same, unite };
}

export function redundantConnection(edges) {
  const uf = createUF();
  for (const [a, b] of edges) {
    if (uf.same(a, b)) return [a, b];
    uf.unite(a, b);
  }
  return null;
}

export function isTree(nodes, edges) {
  if (edges.length !== nodes.length - 1) return false;
  const uf = createUF();
  for (const [a, b] of edges) {
    if (!uf.unite(a, b)) return false;
  }
  const root = uf.find(nodes[0]);
  return nodes.every((n) => uf.find(n) === root);
}
