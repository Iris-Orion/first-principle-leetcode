/** P39 LRU — LeetCode 146. LRU 缓存. Front of `order` is most recently used. */

export function createLRU(capacity) {
  const order = [];
  const values = new Map();
  const touch = (key) => {
    const at = order.indexOf(key);
    if (at >= 0) order.splice(at, 1);
    order.unshift(key);
  };
  return {
    order,
    values,
    get(key) {
      if (!values.has(key)) return -1;
      touch(key);
      return values.get(key);
    },
    put(key, value) {
      if (values.has(key)) {
        values.set(key, value);
        touch(key);
        return null;
      }
      if (order.length >= capacity) {
        const old = order.pop();
        values.delete(old);
      }
      values.set(key, value);
      order.unshift(key);
      return null;
    },
  };
}

export function lruSimulate(capacity, ops) {
  const cache = createLRU(capacity);
  const results = [];
  for (const op of ops) {
    if (op[0] === "put") results.push(cache.put(op[1], op[2]));
    else results.push(cache.get(op[1]));
  }
  return { results, order: [...cache.order] };
}
