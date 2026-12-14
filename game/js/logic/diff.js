/** P10 一维差分 — LeetCode 1109. 航班预订统计 */

export function flightBookings(bookings, n) {
  const d = Array(n + 2).fill(0);
  for (const [l, r, v] of bookings) {
    d[l] += v;
    d[r + 1] -= v;
  }
  const seats = [];
  let cur = 0;
  for (let i = 1; i <= n; i++) {
    cur += d[i];
    seats.push(cur);
  }
  return seats;
}

export function marksFor(booking) {
  const [l, r, v] = booking;
  return [
    { index: l, delta: v },
    { index: r + 1, delta: -v },
  ];
}
