import { clipReadout } from "../features/scenery.js";
import {
  WORLD,
  blockage,
  doors,
  fixtures,
  insideAny,
  nextGoal,
  reachableIds,
  stationAvailability,
  walkableRects,
  zones,
} from "./map.js";

const FONT = '"Palatino Linotype", Palatino, "Songti SC", "STSong", "WenQuanYi Micro Hei", "PingFang SC", "Microsoft YaHei", serif';

export function startWorld(canvas, game) {
  const ctx = canvas.getContext("2d");
  const sim = { x: game.state.x, y: game.state.y, facing: 1 };
  game.sim = sim;
  if (!insideAny(walkableRects(game.state), sim.x, sim.y)) {
    sim.x = 230;
    sim.y = 380;
  }
  const keys = new Set();
  let dest = null;
  let destAction = null;
  let stuck = 0;
  let camX = 0;
  let camY = 0;
  const dust = Array.from({ length: 28 }, (_, index) => ({
    x: (index * 97) % WORLD.w,
    y: (index * 53) % WORLD.h,
    v: 6 + (index % 5),
  }));

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.dataset.dpr = String(dpr);
  };
  resize();
  window.addEventListener("resize", resize);

  const view = () => ({
    w: window.innerWidth,
    h: window.innerHeight,
    dpr: Number(canvas.dataset.dpr || 1),
  });

  const hotspots = () => {
    const seen = reachableIds(game.state);
    const list = [];
    for (const station of game.stations) {
      const status = stationAvailability(station, game.state, seen);
      list.push({
        x: station.x,
        y: station.y,
        label: station.title,
        status,
        action() {
          if (status === "locked") {
            const prev = game.stations.find((item) => item.id === station.need);
            game.toast(prev ? `先做完「${prev.title}」。` : "这架还没点灯。");
            return;
          }
          if (status === "far") {
            game.toast(blockage(station.zone, game.state));
            return;
          }
          game.openStation(station);
        },
      });
    }
    for (const fixture of fixtures) {
      if (!seen.has(fixture.zone)) continue;
      list.push({
        x: fixture.x,
        y: fixture.y,
        label: fixture.label,
        status: "ready",
        action: () => game.openFixture(fixture),
      });
    }
    for (const feature of game.features) {
      if (!feature.place || !feature.ready?.(game.state)) continue;
      if (!seen.has(feature.place.zone)) continue;
      const done = feature.done?.(game.state);
      list.push({
        x: feature.place.x,
        y: feature.place.y,
        label: feature.place.label,
        status: done ? "solved" : "ready",
        action: () => feature.open(game),
      });
    }
    return list;
  };

  const nearest = () => {
    let best = null;
    let bestDist = 78;
    for (const spot of hotspots()) {
      const dist = Math.hypot(spot.x - sim.x, spot.y - sim.y);
      if (dist < bestDist) {
        best = spot;
        bestDist = dist;
      }
    }
    return best;
  };

  const tryMove = (mx, my) => {
    const rects = walkableRects(game.state);
    if (insideAny(rects, sim.x + mx, sim.y)) sim.x += mx;
    if (insideAny(rects, sim.x, sim.y + my)) sim.y += my;
  };

  const loop = (now) => {
    const step = Math.min(32, now - (loop.last || now));
    loop.last = now;
    const dt = step / 1000;
    let dx = 0;
    let dy = 0;
    if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
    if (keys.has("arrowright") || keys.has("d")) dx += 1;
    if (keys.has("arrowup") || keys.has("w")) dy -= 1;
    if (keys.has("arrowdown") || keys.has("s")) dy += 1;
    const beforeX = sim.x;
    const beforeY = sim.y;
    if (dx || dy) {
      dest = null;
      destAction = null;
      const len = Math.hypot(dx, dy);
      tryMove((dx / len) * 230 * dt, (dy / len) * 230 * dt);
      if (dx) sim.facing = dx > 0 ? 1 : -1;
    } else if (dest) {
      const vx = dest.x - sim.x;
      const vy = dest.y - sim.y;
      const dist = Math.hypot(vx, vy);
      if (dist < 6) {
        const action = destAction;
        dest = null;
        destAction = null;
        if (action) action();
      } else {
        const hop = Math.min(230 * dt, dist);
        tryMove((vx / dist) * hop, (vy / dist) * hop);
        if (vx) sim.facing = vx > 0 ? 1 : -1;
        if (Math.hypot(sim.x - beforeX, sim.y - beforeY) < 0.4) stuck += dt;
        else stuck = 0;
        if (stuck > 0.45) {
          dest = null;
          destAction = null;
          stuck = 0;
        }
      }
    }
    const { w, h, dpr } = view();
    camX = clampCam(sim.x - w / 2, w, WORLD.w);
    camY = clampCam(sim.y - h / 2, h, WORLD.h);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawNight(ctx, w, h, now);
    ctx.translate(-Math.round(camX), -Math.round(camY));
    for (const mote of dust) {
      mote.x += mote.v * dt;
      if (mote.x > WORLD.w) mote.x = 0;
      ctx.fillStyle = "rgba(255,244,220,0.35)";
      ctx.fillRect(mote.x, mote.y, 2, 2);
    }
    for (const zone of zones) drawZone(ctx, zone);
    for (const door of doors) drawDoor(ctx, door, door.open(game.state));
    for (const feature of game.features) feature.draw?.(ctx, game, FONT);
    const spots = hotspots();
    for (const station of game.stations) {
      const status = stationAvailability(station, game.state, reachableIds(game.state));
      drawDesk(ctx, station, status);
    }
    for (const fixture of fixtures) drawFixture(ctx, fixture);
    for (const spot of spots) {
      if (!game.stations.some((station) => station.x === spot.x && station.y === spot.y)) {
        if (!fixtures.some((fixture) => fixture.x === spot.x && fixture.y === spot.y)) drawMark(ctx, spot);
      }
    }
    drawPlayer(ctx, sim);
    const here = nearest();
    const prompt = document.getElementById("prompt");
    const goal = document.getElementById("goal");
    const clip = document.getElementById("clip");
    if (prompt) prompt.textContent = here ? `E · ${here.label}` : "点地走动，靠近台子再坐下";
    if (goal) goal.textContent = nextGoal(game.stations, game.state);
    if (clip) clip.textContent = clipReadout(game.state, sim.x);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (document.getElementById("overlay").classList.contains("open")) return;
    keys.add(key);
    if (event.key.toLowerCase() === "e") {
      const here = nearest();
      if (here) here.action();
    }
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

  canvas.addEventListener("click", (event) => {
    if (document.getElementById("overlay").classList.contains("open")) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left + camX;
    const y = event.clientY - rect.top + camY;
    const spot = hotspots().find((item) => Math.hypot(item.x - x, item.y - y) < 46);
    if (spot) {
      if (Math.hypot(spot.x - sim.x, spot.y - sim.y) < 78) spot.action();
      else {
        dest = { x: spot.x, y: spot.y - 36 };
        destAction = spot.action;
      }
      return;
    }
    if (!insideAny(walkableRects(game.state), x, y)) {
      game.toast("那边还走不过去。");
      return;
    }
    dest = { x, y };
    destAction = null;
  });

  const hold = (key, down) => {
    if (down) keys.add(key);
    else keys.delete(key);
  };
  document.querySelectorAll("[data-key]").forEach((button) => {
    const key = button.dataset.key;
    const press = (event) => {
      event.preventDefault();
      hold(key, true);
    };
    const release = () => hold(key, false);
    button.addEventListener("pointerdown", press);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointerleave", release);
  });
  document.getElementById("act")?.addEventListener("click", () => {
    const here = nearest();
    if (here) here.action();
    else game.toast("附近没有可坐的台子。");
  });

  setInterval(() => {
    game.state.x = sim.x;
    game.state.y = sim.y;
    game.save();
  }, 2000);

  if (!game.state.seenIntro) game.openLetter();
}

function clampCam(value, view, world) {
  if (view >= world) return (world - view) / 2;
  return Math.max(0, Math.min(world - view, value));
}

function drawNight(ctx, w, h, now) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#141924");
  sky.addColorStop(1, "#243246");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f3e6c4";
  ctx.beginPath();
  ctx.arc(w - 90, 70, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(0, h - 30, w, 8 + Math.sin(now / 700) * 2);
}

function drawZone(ctx, zone) {
  ctx.fillStyle = zone.floor;
  ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(zone.x, zone.y, zone.w, zone.h);
  ctx.clip();
  ctx.strokeStyle = "rgba(90,70,40,0.09)";
  ctx.lineWidth = 1;
  for (let y = zone.y + 18; y < zone.y + zone.h; y += 22) {
    ctx.beginPath();
    ctx.moveTo(zone.x, y);
    ctx.lineTo(zone.x + zone.w, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "#2a2118";
  ctx.lineWidth = 4;
  ctx.strokeRect(zone.x + 2, zone.y + 2, zone.w - 4, zone.h - 4);
  ctx.fillStyle = "rgba(42,33,24,0.72)";
  ctx.font = `600 22px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText(zone.ink, zone.x + 22, zone.y + zone.h - 36);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = "rgba(42,33,24,0.55)";
  ctx.fillText(zone.name, zone.x + 22, zone.y + zone.h - 16);
}

function drawDoor(ctx, door, open) {
  ctx.fillStyle = open ? "#e7dcc8" : "#4a3428";
  ctx.fillRect(door.x, door.y, door.w, door.h);
  if (!open) {
    ctx.strokeStyle = "#e6d3b0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (door.w > door.h) {
      ctx.moveTo(door.x + 8, door.y + door.h / 2);
      ctx.lineTo(door.x + door.w - 8, door.y + door.h / 2);
    } else {
      ctx.moveTo(door.x + door.w / 2, door.y + 8);
      ctx.lineTo(door.x + door.w / 2, door.y + door.h - 8);
    }
    ctx.stroke();
    ctx.fillStyle = "#f4ead8";
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("未开", door.x + door.w / 2, door.y + door.h / 2 + 4);
  }
}

function drawDesk(ctx, station, status) {
  const x = station.x - 52;
  const y = station.y - 26;
  ctx.fillStyle = status === "ready" ? "#d7b27a" : "#cbb89a";
  ctx.fillRect(x, y, 104, 58);
  ctx.strokeStyle = "#3a2a1c";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 104, 58);
  ctx.beginPath();
  ctx.fillStyle = status === "ready" ? "#f2c56a" : status === "solved" ? "#b4502a" : "#6e665c";
  ctx.arc(station.x, y - 2, 7, 0, Math.PI * 2);
  ctx.fill();
  if (status === "ready") {
    ctx.fillStyle = "rgba(242, 197, 106, 0.25)";
    ctx.beginPath();
    ctx.arc(station.x, y - 2, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#241c16";
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(station.title, station.x, station.y + 6);
  if (status === "solved") {
    ctx.fillStyle = "#b4502a";
    ctx.fillRect(station.x + 30, y + 8, 14, 14);
  }
}

function drawFixture(ctx, fixture) {
  ctx.fillStyle = "#efe6d4";
  ctx.fillRect(fixture.x - 28, fixture.y - 16, 56, 36);
  ctx.strokeStyle = "#5c4634";
  ctx.strokeRect(fixture.x - 28, fixture.y - 16, 56, 36);
  ctx.fillStyle = "#241c16";
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(fixture.label, fixture.x, fixture.y + 6);
}

function drawMark(ctx, spot) {
  ctx.strokeStyle = spot.status === "solved" ? "#b4502a" : "#1f5f7a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(spot.x, spot.y, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#241c16";
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(spot.label, spot.x, spot.y + 32);
}

function drawPlayer(ctx, sim) {
  ctx.save();
  ctx.translate(sim.x, sim.y);
  ctx.fillStyle = "rgba(30,24,18,0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 12, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3e342b";
  ctx.beginPath();
  ctx.ellipse(0, 2, 10, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f0d2b4";
  ctx.beginPath();
  ctx.arc(0, -10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b4502a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(6 + sim.facing * 12, -8);
  ctx.stroke();
  ctx.restore();
}
