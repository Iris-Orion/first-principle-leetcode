/** P01 枚举右，维护左 — LeetCode 121. 买卖股票的最佳时机 */

export function trade(prices) {
  let min = Infinity;
  let minAt = -1;
  let best = 0;
  let buy = -1;
  let sell = -1;
  for (let i = 0; i < prices.length; i++) {
    const p = prices[i];
    if (min !== Infinity && p - min > best) {
      best = p - min;
      buy = minAt;
      sell = i;
    }
    if (p < min) {
      min = p;
      minAt = i;
    }
  }
  return { best, buy, sell, minAt };
}

export function maxProfit(prices) {
  return trade(prices).best;
}
