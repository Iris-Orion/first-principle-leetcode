/** P17 单调队列 — LeetCode 239. 滑动窗口最大值 */

export function maxSlidingWindow(nums, k) {
  const dq = [];
  const ans = [];
  for (let i = 0; i < nums.length; i++) {
    while (dq.length && nums[dq[dq.length - 1]] <= nums[i]) dq.pop();
    dq.push(i);
    while (dq[0] <= i - k) dq.shift();
    if (i >= k - 1) ans.push(nums[dq[0]]);
  }
  return ans;
}

/**
 * Next gesture while sweeping index i.
 * entered=false means the new value is not in the deque yet.
 */
export function nextGesture(nums, k, i, dq, entered, answers) {
  if (i >= nums.length) return "done";
  if (!entered) {
    if (dq.length && nums[dq[dq.length - 1]] <= nums[i]) return "popBack";
    return "push";
  }
  if (dq.length && dq[0] <= i - k) return "popFront";
  if (i >= k - 1 && answers.length < i - k + 2) return "read";
  return "advance";
}
