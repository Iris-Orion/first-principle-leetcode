import assert from "node:assert/strict";
import test from "node:test";
import { patterns } from "../js/content/patterns.js";
import { loaders as featureLoaders } from "../js/features/manifest.js";
import { loaders as stationLoaders } from "../js/stations/manifest.js";
import { defaultState } from "../js/state.js";
import { fixtures, insideAny, reachableIds, walkableRects, zoneById } from "../js/world/map.js";

const stations = [];
for (const load of stationLoaders) stations.push((await load()).default);
const features = [];
for (const load of featureLoaders) features.push((await load()).default);
const known = new Set(patterns.map((pattern) => pattern.id));

test("stations honor the parallel contract", () => {
  const ids = new Set();
  for (const station of stations) {
    assert.equal(ids.has(station.id), false, station.id);
    ids.add(station.id);
    assert.equal(known.has(station.patternId), true, station.patternId);
    assert.equal(typeof station.mount, "function");
    assert.ok(station.title && station.client && station.pitfall && station.gain && station.line);
    const zone = zoneById(station.zone);
    assert.ok(zone, station.zone);
    assert.ok(station.x > zone.x + 36 && station.x < zone.x + zone.w - 36, station.id);
    assert.ok(station.y > zone.y + 36 && station.y < zone.y + zone.h - 36, station.id);
  }
  assert.equal(stations.length, 14);
});

test("hotspots do not pile onto each other", () => {
  const points = [
    ...stations.map((station) => ({ id: station.id, x: station.x, y: station.y })),
    ...fixtures.map((fixture) => ({ id: fixture.id, x: fixture.x, y: fixture.y })),
    ...features.filter((feature) => feature.place).map((feature) => ({
      id: feature.id,
      x: feature.place.x,
      y: feature.place.y,
    })),
  ];
  for (const feature of features) {
    if (!feature.place) continue;
    const zone = zoneById(feature.place.zone);
    assert.ok(feature.place.x > zone.x + 36 && feature.place.x < zone.x + zone.w - 36, feature.id);
    assert.ok(feature.place.y > zone.y + 36 && feature.place.y < zone.y + zone.h - 36, feature.id);
  }
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dist = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
      assert.ok(dist >= 130, `${points[i].id} vs ${points[j].id} = ${dist}`);
    }
  }
});

test("doors open only after the instrument that earns them", () => {
  const state = defaultState();
  assert.equal(reachableIds(state).has("day1"), true);
  assert.equal(reachableIds(state).has("day2"), false);
  assert.equal(insideAny(walkableRects(state), 530, 320), true);
  assert.equal(insideAny(walkableRects(state), 700, 300), true);
  assert.equal(insideAny(walkableRects(state), 1500, 200), false);

  state.solved["p09-prefix2d"] = { seal: "cinnabar" };
  assert.equal(reachableIds(state).has("day2"), true);
  assert.equal(reachableIds(state).has("day3"), false);

  state.solved["p13-asteroids"] = { seal: "cinnabar" };
  assert.equal(reachableIds(state).has("day3"), false);
  state.gates.lamps = true;
  assert.equal(reachableIds(state).has("day3"), true);

  state.gates.visor = true;
  assert.equal(reachableIds(state).has("day4"), true);
  state.gates.bridge = true;
  assert.equal(reachableIds(state).has("day5"), true);
  state.solved["p31-fenwick"] = { seal: "cinnabar" };
  assert.equal(reachableIds(state).has("day6"), true);
  assert.equal(reachableIds(state).has("day7"), false);
  state.gates.slips = true;
  assert.equal(reachableIds(state).has("day7"), true);
  assert.equal(reachableIds(state).has("annex"), false);
  state.gates.tape = true;
  assert.equal(reachableIds(state).has("annex"), false);
  state.gates.xor = true;
  assert.equal(reachableIds(state).has("annex"), true);
  assert.equal(reachableIds(state).has("day3"), true);
});
