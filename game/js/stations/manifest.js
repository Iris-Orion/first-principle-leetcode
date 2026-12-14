/**
 * Station contract
 * ----------------
 * Each file under this directory default-exports one station and must not
 * import another station, the world, or the save file. To add a level:
 *   1. Add game/js/logic/<id>.js with pure functions (no DOM).
 *   2. Add game/js/stations/<id>.js exporting the station below.
 *   3. Add one loader line to this list.
 * Shared files worth avoiding in parallel: this manifest, world/map.js
 * (only when you need a new room), css/house.css, engine/desk.js.
 *
 * Station fields:
 *   id, patternId (P01–P40 from content/patterns.js), day, need (previous
 *   station id or null), zone, x, y, title, client, pitfall, gain, line,
 *   unlocked (toast), mount(body, api) -> cleanup.
 * api: say(text), blot(text), finish().
 * Prefer engine/rounds.js so a second puzzle uses the same instrument.
 * Keep x,y at least 140px from other hotspots in the same room.
 * Rooms already exist for all 7 days; pick a free point inside the zone
 * (see game/js/world/map.js). game/test/stations.test.mjs checks the contract.
 */
export const loaders = [
  () => import("./p01-stock.js"),
  () => import("./p05-ksum.js"),
  () => import("./p09-prefix2d.js"),
  () => import("./p10-diff.js"),
  () => import("./p13-asteroids.js"),
  () => import("./p17-mono.js"),
  () => import("./p27-union.js"),
  () => import("./p31-fenwick.js"),
  () => import("./p37-offline.js"),
  () => import("./p39-lru.js"),
  () => import("./p29-successor.js"),
  () => import("./p24-trie.js"),
  () => import("./p26-xor.js"),
  () => import("./p28-posts.js"),
];
