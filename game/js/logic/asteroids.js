/** P13 邻项消除栈 — LeetCode 735. 小行星碰撞 */

export function asteroidCollision(asteroids) {
  const stack = [];
  for (const x of asteroids) {
    let alive = true;
    while (alive && stack.length && stack[stack.length - 1] > 0 && x < 0) {
      const top = stack[stack.length - 1];
      if (top < -x) stack.pop();
      else if (top === -x) {
        stack.pop();
        alive = false;
      } else alive = false;
    }
    if (alive) stack.push(x);
  }
  return stack;
}

/** While a right-moving top meets a left-moving current: 'pop' | 'both' | 'die'. */
export function collisionKind(top, incoming) {
  if (top < -incoming) return "pop";
  if (top === -incoming) return "both";
  return "die";
}

export function collides(top, incoming) {
  return top > 0 && incoming < 0;
}
