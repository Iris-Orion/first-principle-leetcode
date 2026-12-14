/** P05 前缀和 + 哈希表 — LeetCode 560. 和为 K 的子数组 */

export function subarraySum(nums, k) {
  const cnt = new Map([[0, 1]]);
  let prefix = 0;
  let count = 0;
  for (const x of nums) {
    prefix += x;
    count += cnt.get(prefix - k) || 0;
    cnt.set(prefix, (cnt.get(prefix) || 0) + 1);
  }
  return count;
}

/** One correct step of the instrument. Returns the lookup key after adding nums[i]. */
export function stepLookup(prefix, k) {
  return prefix - k;
}
