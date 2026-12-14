/** Runs a station's rounds without the station importing the house. */

export function runRounds(body, api, rounds, render) {
  let index = 0;
  let cleanup = () => {};
  const go = () => {
    cleanup();
    body.replaceChildren();
    const round = rounds[index];
    const roundApi = {
      say: api.say,
      blot: api.blot,
      guided: index === 0,
      index,
      total: rounds.length,
      passRound() {
        index += 1;
        if (index >= rounds.length) api.finish();
        else {
          api.say("这笔记下来了。下一张不标手势，自己来。");
          go();
        }
      },
    };
    cleanup = render(body, round, roundApi) || (() => {});
  };
  go();
  return () => cleanup();
}
