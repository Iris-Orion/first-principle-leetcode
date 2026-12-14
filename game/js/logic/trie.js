/** P24 字典树 — LeetCode 208，以及 P25 单词拆分（139）的一小步。 */

export function createTrie() {
  const nodes = [{ kids: {}, end: false }];
  return {
    nodes,
    has(id, ch) {
      return Object.prototype.hasOwnProperty.call(nodes[id].kids, ch);
    },
    pull(id, ch) {
      return nodes[id].kids[ch];
    },
    open(id, ch) {
      if (!this.has(id, ch)) {
        nodes[id].kids[ch] = nodes.length;
        nodes.push({ kids: {}, end: false });
      }
      return nodes[id].kids[ch];
    },
    mark(id) {
      nodes[id].end = true;
    },
    insert(word) {
      let id = 0;
      for (const ch of word) id = this.open(id, ch);
      this.mark(id);
    },
    search(word) {
      let id = 0;
      for (const ch of word) {
        if (!this.has(id, ch)) return false;
        id = this.pull(id, ch);
      }
      return nodes[id].end;
    },
    startsWith(prefix) {
      let id = 0;
      for (const ch of prefix) {
        if (!this.has(id, ch)) return false;
        id = this.pull(id, ch);
      }
      return true;
    },
  };
}

export function wordBreak(text, words) {
  const ok = Array(text.length + 1).fill(false);
  ok[0] = true;
  for (let i = 0; i < text.length; i++) {
    if (!ok[i]) continue;
    for (const word of words) {
      if (text.startsWith(word, i)) ok[i + word.length] = true;
    }
  }
  return ok[text.length];
}
