/** P26 0-1 字典树 — LeetCode 421. 数组中两个数的最大异或值。 */

export function createBitTrie() {
  const nodes = [{ kids: {} }];
  return {
    nodes,
    has(id, bit) {
      return nodes[id].kids[bit] != null;
    },
    pull(id, bit) {
      return nodes[id].kids[bit];
    },
    open(id, bit) {
      if (nodes[id].kids[bit] == null) {
        nodes[id].kids[bit] = nodes.length;
        nodes.push({ kids: {} });
      }
      return nodes[id].kids[bit];
    },
    insert(value, bits) {
      let id = 0;
      for (let b = bits - 1; b >= 0; b--) id = this.open(id, (value >> b) & 1);
    },
  };
}

export function bitAt(value, bits, indexFromTop) {
  return (value >> (bits - 1 - indexFromTop)) & 1;
}

/** Prefer the opposite tooth when it exists. Returns the tooth to walk and the number stored there. */
export function oppositePath(trie, value, bits) {
  let id = 0;
  let other = 0;
  const path = [];
  for (let b = bits - 1; b >= 0; b--) {
    const bit = (value >> b) & 1;
    const want = 1 - bit;
    const take = trie.has(id, want) ? want : bit;
    path.push(take);
    other = (other << 1) | take;
    id = trie.pull(id, take);
  }
  return { path, xor: value ^ other };
}

export function maxXor(nums) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) best = Math.max(best, nums[i] ^ nums[j]);
  }
  return best;
}
