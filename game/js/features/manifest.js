/**
 * Feature contract: default-export { id, ready?, done?, place?, open?, draw? }.
 * A feature may import a station's mount function. It must not edit map.js.
 * Add one loader line here. Gates that change game.state.gates live in their
 * own file so they can be built in parallel with stations.
 */
export const loaders = [
  () => import("./scenery.js"),
  () => import("./chalk.js"),
  () => import("./visor.js"),
  () => import("./bridge.js"),
  () => import("./slips.js"),
  () => import("./tape.js"),
  () => import("./xorlock.js"),
  () => import("./index.js"),
  () => import("./rack.js"),
];
