/* 《连锁反击》画面与输入。规则在 logic.js。 */
(function () {
  const L = window.ChainLogic;
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const live = document.getElementById('live');
  const FONT = '"WenQuanYi Micro Hei", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';

  let dpr = 1;
  let state = L.createRun({
    w: window.innerWidth,
    h: window.innerHeight,
    seed: (Date.now() % 100000) + 7,
  });
  let pointer = null;
  const keys = {};
  let fireHeld = false;
  let last = performance.now();
  let audioCtx = null;
  let blastDrag = null;
  let pendingClick = null;
  let pendingPush = false;
  let pendingDash = false;
  let pendingBlast = null;
  let pendingRestart = false;
  const hover = { x: 0, y: 0 };

  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }

  function ensureAudio() {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, dur, type, gain, slide) {
    if (!audioCtx) return;
    const ac = audioCtx;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur + 0.02);
  }

  function noise(dur, gain) {
    if (!audioCtx) return;
    const ac = audioCtx;
    const n = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 700;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start();
  }

  function playCue(cue, combo) {
    if (!audioCtx) return;
    if (cue === 'shatter') {
      noise(0.12, 0.32);
      tone(170 + (combo || 1) * 16, 0.08, 'square', 0.045);
    } else if (cue === 'combo') {
      tone(210 + (combo || 1) * 24, 0.07, 'square', 0.05);
    } else if (cue === 'combo-peak') {
      tone(320, 0.14, 'sawtooth', 0.06, 720);
      noise(0.18, 0.28);
    } else if (cue === 'install') {
      tone(80, 0.45, 'sawtooth', 0.07, 520);
      tone(240, 0.22, 'square', 0.04);
    } else if (cue === 'clear') {
      noise(0.32, 0.42);
      tone(90, 0.3, 'sawtooth', 0.05, 40);
    } else if (cue === 'shot') {
      tone(540, 0.045, 'square', 0.03, 160);
    } else if (cue === 'wrong') {
      tone(84, 0.12, 'square', 0.05);
    } else if (cue === 'clang') {
      tone(250, 0.08, 'square', 0.055, 110);
    } else if (cue === 'chain') {
      tone(190, 0.1, 'sawtooth', 0.06, 70);
      noise(0.1, 0.22);
    } else if (cue === 'hit') {
      noise(0.16, 0.4);
      tone(70, 0.12, 'sawtooth', 0.05);
    } else if (cue === 'dead') {
      noise(0.45, 0.48);
      tone(55, 0.4, 'sawtooth', 0.07, 28);
    } else if (cue === 'blast') {
      noise(0.24, 0.4);
      tone(140, 0.18, 'sawtooth', 0.05, 60);
    } else if (cue === 'dash') {
      tone(420, 0.06, 'square', 0.03, 110);
    } else if (cue === 'ping') {
      tone(680, 0.04, 'square', 0.02);
    }
  }

  function say(text) {
    if (live) live.textContent = text;
  }

  function react(events) {
    for (const e of events) {
      if (e.type === 'restart') {
        state = L.createRun({
          w: window.innerWidth,
          h: window.innerHeight,
          seed: (Date.now() % 100000) + 11,
        });
        say('再撞一次');
        return;
      }
      if (e.type === 'sfx') playCue(e.cue, e.combo);
      if (e.type === 'install') say(e.id + ' ' + (state.reveal ? state.reveal.title : '') + ' ' + e.weapon);
      if (e.type === 'combo' && e.combo > 0 && e.combo % 5 === 0) say(e.combo + '连');
      if (e.type === 'dead') say('核心碎了。最高连击 ' + e.maxCombo);
    }
  }

  window.addEventListener('resize', fit);
  fit();

  canvas.addEventListener('pointermove', (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    hover.x = e.clientX;
    hover.y = e.clientY;
  });
  canvas.addEventListener('pointerdown', (e) => {
    ensureAudio();
    if (e.button === 2 && state.abilities.interval && state.mode !== 'drill' && state.mode !== 'dead') {
      blastDrag = { x: e.clientX, y: e.clientY };
      return;
    }
    if (e.button !== 0) return;
    pendingClick = { x: e.clientX, y: e.clientY };
    if (state.mode !== 'drill' && state.mode !== 'dead') fireHeld = true;
  });
  window.addEventListener('pointerup', (e) => {
    fireHeld = false;
    if (!blastDrag) return;
    const x1 = e.clientX;
    const y1 = e.clientY;
    if (Math.abs(x1 - blastDrag.x) > 36) {
      pendingBlast = { x0: blastDrag.x, x1, y: (blastDrag.y + y1) / 2 };
    }
    blastDrag = null;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ') {
      e.preventDefault();
      pendingPush = true;
      if (state.mode !== 'drill' && state.mode !== 'dead') fireHeld = true;
    }
    if (e.key === 'Shift') pendingDash = true;
    if (e.key.toLowerCase() === 'r' && state.mode === 'dead') pendingRestart = true;
  });
  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
    if (e.key === ' ') fireHeld = false;
  });

  function rockColor(value) {
    return value < 0
      ? { body: '#2a4346', facet: 'rgba(168, 206, 202, 0.42)', edge: '#10181a', ink: '#f3f7f6', chev: '#d7efeb' }
      : { body: '#b55224', facet: 'rgba(255, 198, 140, 0.5)', edge: '#4a1c10', ink: '#fff6ea', chev: '#ffe1c2' };
  }

  function traceBlob(sides, radius, spin, jag) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = spin + (i / sides) * Math.PI * 2;
      const j = 0.78 + ((jag + i * 5) % 7) / 22;
      const x = Math.cos(a) * radius * j;
      const y = Math.sin(a) * radius * j * 0.92;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawBlob(x, y, radius, value, spin, jag) {
    const c = rockColor(value);
    ctx.save();
    ctx.translate(x, y);
    traceBlob(7 + (Math.abs(jag) % 3), radius, spin, Math.abs(jag));
    ctx.fillStyle = c.body;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = c.facet;
    ctx.beginPath();
    ctx.arc(-radius * 0.22, -radius * 0.28, radius * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    traceBlob(7 + (Math.abs(jag) % 3), radius, spin, Math.abs(jag));
    ctx.strokeStyle = c.edge;
    ctx.lineWidth = 2;
    ctx.stroke();
    const dir = value < 0 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(dir * radius * 0.05, -5);
    ctx.lineTo(dir * radius * 0.48, 0);
    ctx.lineTo(dir * radius * 0.05, 5);
    ctx.strokeStyle = c.chev;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.ink;
    ctx.font = '700 ' + Math.round(Math.max(13, radius * 0.7)) + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value), 0, 1);
    ctx.restore();
  }

  function drawBackground() {
    const w = state.w;
    const h = state.h;
    ctx.fillStyle = '#100c09';
    ctx.fillRect(0, 0, w, h);

    const rust = ctx.createRadialGradient(w * 0.12, h * 0.02, 10, w * 0.18, h * 0.05, h * 0.9);
    rust.addColorStop(0, 'rgba(168, 64, 24, 0.62)');
    rust.addColorStop(0.4, 'rgba(92, 32, 14, 0.28)');
    rust.addColorStop(1, 'rgba(16, 12, 9, 0)');
    ctx.fillStyle = rust;
    ctx.fillRect(0, 0, w, h);

    const slag = ctx.createRadialGradient(w * 0.92, h * 1.02, 20, w * 0.8, h, h * 0.75);
    slag.addColorStop(0, 'rgba(32, 52, 54, 0.7)');
    slag.addColorStop(1, 'rgba(16, 12, 9, 0)');
    ctx.fillStyle = slag;
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.arc(w * 1.08, h * 1.18, h * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = '#1a110d';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w * 1.08, h * 1.18, h * 0.78, Math.PI * 1.02, Math.PI * 1.48);
    ctx.strokeStyle = 'rgba(224, 138, 69, 0.45)';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 1.08, h * 1.18, h * 0.78 + 18, Math.PI * 1.08, Math.PI * 1.36);
    ctx.strokeStyle = 'rgba(244, 230, 212, 0.18)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.save();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 56; i++) {
      const speed = 28 + (i % 5) * 18;
      const x = ((i * 113 + state.t * speed) % (w + 80)) - 40;
      const y = (i * 67) % h;
      const len = 8 + (i % 6) * 4;
      ctx.strokeStyle = i % 4 === 0 ? 'rgba(224, 138, 69, 0.28)' : 'rgba(244, 230, 212, 0.14)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len, y + len * 0.28);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRocks() {
    const dim = state.mode === 'drill';
    for (const rock of state.rocks) {
      if (!rock.alive) continue;
      const neg = rock.value < 0;
      ctx.save();
      ctx.globalAlpha = dim ? 0.28 : 1;
      ctx.strokeStyle = neg ? 'rgba(170, 206, 202, 0.35)' : 'rgba(224, 138, 69, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rock.x, rock.y);
      ctx.lineTo(rock.x - rock.vx * 0.055, rock.y - rock.vy * 0.055);
      ctx.stroke();
      drawBlob(rock.x, rock.y, rock.r, rock.value, rock.spin, rock.id);
      if (rock.demo && state.abilities.preview) {
        ctx.beginPath();
        ctx.arc(rock.x, rock.y, rock.r + 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 186, 110, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  function drawShards() {
    for (const spark of state.sparks) {
      const a = Math.max(0, spark.life * 3);
      ctx.fillStyle = 'rgba(255, 176, 96, ' + Math.min(1, a) + ')';
      ctx.fillRect(spark.x, spark.y, 3, 3);
    }
    for (const shard of state.shards) {
      const a = Math.max(0, Math.min(1, shard.life));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(shard.x, shard.y);
      ctx.fillStyle = shard.number < 0 ? '#3e6468' : '#d86a32';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(13, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-13, 0);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff6ea';
      ctx.stroke();
      ctx.fillStyle = '#fff6ea';
      ctx.font = '700 16px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(shard.number), 0, 1);
      ctx.restore();
    }
    for (const f of state.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.fillStyle = '#fff1dc';
      ctx.font = '700 ' + f.size + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function drawShots() {
    for (const shot of state.shots) {
      ctx.save();
      ctx.translate(shot.x, shot.y);
      ctx.rotate(Math.atan2(shot.vy, shot.vx));
      const len = state.abilities.minPrice ? 28 : 18;
      const thick = state.abilities.minPrice ? 4 + Math.min(4, (state.player.blade || 0) * 0.4) : 3;
      ctx.fillStyle = '#fff6ea';
      ctx.fillRect(-len, -thick / 2, len + 6, thick);
      ctx.fillStyle = '#ffb15a';
      ctx.fillRect(-4, -thick / 2, 8, thick);
      ctx.restore();
    }
    if (state.beam && state.mode !== 'drill') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 220, 186, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(state.player.x, state.player.y);
      ctx.lineTo(state.beam.x, state.beam.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(state.beam.x, state.beam.y, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawWindow() {
    if (!state.window || state.mode === 'drill' || state.mode === 'dead') return;
    const win = state.window;
    const x = win.sweep - win.half;
    const y = 28;
    const w = win.half * 2;
    const h = state.h - 56;
    ctx.save();
    ctx.strokeStyle = 'rgba(214, 164, 102, 0.9)';
    ctx.lineWidth = 3;
    const m = 22;
    ctx.beginPath();
    ctx.moveTo(x, y + m); ctx.lineTo(x, y); ctx.lineTo(x + m, y);
    ctx.moveTo(x + w - m, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + m);
    ctx.moveTo(x, y + h - m); ctx.lineTo(x, y + h); ctx.lineTo(x + m, y + h);
    ctx.moveTo(x + w - m, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - m);
    ctx.stroke();
    ctx.restore();
  }

  function drawBlast() {
    const b = state.blastAnim;
    if (!b) return;
    const u = 1 - b.life / b.max;
    ctx.save();
    for (const x of [b.L, b.R]) {
      ctx.fillStyle = '#ffb15a';
      ctx.fillRect(x - 3, b.y - 78, 6, 156);
      ctx.beginPath();
      ctx.moveTo(x, b.y - 96);
      ctx.lineTo(x + 9, b.y - 70);
      ctx.lineTo(x - 9, b.y - 70);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 110, 42, ' + (0.12 + Math.min(1, u) * 0.38) + ')';
    ctx.fillRect(b.L, b.y - 64, (b.R - b.L) * Math.min(1, u * 1.35), 128);
    ctx.restore();
  }

  function drawGhosts() {
    if (!state.abilities.preview || state.mode === 'drill' || state.mode === 'dead') return;
    const alive = state.rocks.filter((r) => r.alive);
    if (alive.length < 2) return;
    const pred = L.predictImpactChain(alive, 0.05, 52);
    if (!pred.impacts.length) return;
    const demoIds = new Set(alive.filter((r) => r.demo).map((r) => r.id));
    let impacts = pred.impacts.filter((hit) => hit.t <= 2.1);
    if (demoIds.size) {
      impacts = impacts.filter((hit) => hit.lost.concat(hit.kept).some((r) => demoIds.has(r.id)));
    }
    const involved = new Set();
    for (const hit of impacts) {
      for (const lost of hit.lost) involved.add(lost.id);
      for (const kept of hit.kept) involved.add(kept.id);
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.setLineDash([8, 7]);
    for (const path of pred.paths) {
      if (!involved.has(path.id)) continue;
      const rock = alive.find((r) => r.id === path.id);
      ctx.strokeStyle = rock && rock.demo ? 'rgba(255, 196, 120, 0.95)' : 'rgba(255, 186, 110, 0.55)';
      ctx.lineWidth = rock && rock.demo ? 3 : 1.6;
      ctx.beginPath();
      const pts = path.pts.slice(0, 34);
      pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    impacts.forEach((hit, i) => {
      const ly = hit.y - 52;
      ctx.strokeStyle = 'rgba(255, 220, 170, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(hit.x, hit.y);
      ctx.lineTo(hit.x, ly + 16);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffb15a';
      ctx.beginPath();
      ctx.arc(hit.x, hit.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hit.x, ly, 13, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff6ea';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '700 15px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff6ea';
      ctx.fillText(String(i + 1), hit.x, ly);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffb15a';
      ctx.fillText('碎 ' + hit.lost.map((r) => r.value).join(''), hit.x + 18, ly);
    });
    ctx.restore();
  }

  function drawPlayer() {
    const p = state.player;
    ctx.save();
    if (state.mode === 'drill') ctx.globalAlpha = 0.45;
    for (let i = 0; i < p.trail.length; i++) {
      const t = p.trail[i];
      const a = ((i + 1) / p.trail.length) * 0.22;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 6 + i, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 186, 120, ' + a + ')';
      ctx.fill();
    }
    const heat = 0.28 + Math.min(0.6, state.combo * 0.05);
    const corona = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r * (2.1 + state.combo * 0.05));
    corona.addColorStop(0, 'rgba(255, 236, 214, ' + heat + ')');
    corona.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(p.x, p.y);
    ctx.beginPath();
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const a = -Math.PI / 2 + (i / sides) * Math.PI * 2 + state.t * 0.35;
      const cracked = i < p.cracks;
      const rad = cracked ? p.r * 0.42 : p.r;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = p.invuln > 0 && Math.sin(state.t * 40) > 0 ? '#ffd0b0' : '#fff3e4';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#e08a45';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    if (state.abilities.preview) {
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 12, state.t * 1.6, state.t * 1.6 + 1.4);
      ctx.strokeStyle = 'rgba(255, 177, 90, 0.95)';
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (state.abilities.minPrice && p.blade) {
      const ang = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      ctx.rotate(ang);
      ctx.fillStyle = '#ffb15a';
      ctx.beginPath();
      ctx.moveTo(p.r - 2, -5);
      ctx.lineTo(p.r + 10 + p.blade * 5, 0);
      ctx.lineTo(p.r - 2, 5);
      ctx.fill();
      ctx.rotate(-ang);
    }
    if (state.abilities.minPrice && p.minPrice != null) {
      ctx.fillStyle = '#3a1c10';
      ctx.font = '700 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.minPrice), 0, 14);
    }
    ctx.restore();

    if (state.abilities.interval && state.mode !== 'drill') {
      const ready = p.blastCd <= 0;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(p.x + side * 30, p.y + 24);
        ctx.fillStyle = ready ? '#ffb15a' : '#5c4636';
        ctx.fillRect(-3, -8, 6, 18);
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(7, -6);
        ctx.lineTo(-7, -6);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawRails(x, topY, gap, plates) {
    ctx.save();
    ctx.lineCap = 'round';
    const bottom = topY + gap * (plates - 1) + 28;
    ctx.strokeStyle = '#a56b45';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x - 46, topY - 46);
    ctx.lineTo(x - 46, bottom);
    ctx.moveTo(x + 46, topY - 46);
    ctx.lineTo(x + 46, bottom);
    ctx.stroke();
    ctx.strokeStyle = '#f0c7a4';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < plates; i++) {
      const y = topY + i * gap;
      ctx.fillStyle = '#3a2418';
      ctx.fillRect(x - 40, y + 22, 80, 10);
      ctx.strokeStyle = '#c4845a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 40, y + 22, 80, 10);
    }
    ctx.restore();
  }

  function pulse(on) {
    if (!on) return 0;
    return 0.45 + Math.sin(state.t * 9) * 0.35;
  }

  function hinted(node) {
    const drill = state.drill;
    if (!drill || drill.hint == null) return false;
    if (drill.id === 'P13') {
      if (drill.hint === 'stack') return node.role === 'stack-top';
      if (drill.hint === 'incoming') return node.role === 'incoming';
      if (drill.hint === 'both') return node.role === 'seam';
    }
    if (drill.id === 'P01') {
      return (drill.hint === 'core' && node.role === 'core') || (drill.hint === 'price' && node.role === 'price');
    }
    if (drill.id === 'P17') {
      if (drill.hint === 'tail') return node.isTail;
      if (drill.hint === 'head' || drill.hint === 'lock') return node.isHead;
      if (drill.hint === 'enter') return node.role === 'incoming';
    }
    if (drill.id === 'P10') return node.role === 'cell' && node.cell === drill.hint;
    return false;
  }

  function drawToken(node, spin) {
    const hot = hinted(node);
    if (hot) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r + 10 + pulse(true) * 8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 220, 180, 0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    drawBlob(node.x, node.y, node.r, node.value, spin, node.value * 3 + (node.index || 0));
  }

  function drawP13(nodes) {
    const frame = nodes.find((n) => n.role === 'frame');
    ctx.save();
    if (frame) drawRails(frame.x, frame.y, frame.gap, frame.plates);
    for (const node of nodes) {
      if (node.role === 'stack' || node.role === 'stack-top' || node.role === 'next' || node.role === 'incoming' || node.role === 'wait') {
        drawToken(node, state.t * 0.6 + node.value);
      }
    }
    const seam = nodes.find((n) => n.role === 'seam');
    if (seam) {
      ctx.save();
      ctx.translate(seam.x, seam.y);
      ctx.strokeStyle = '#fff6ea';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(-6, -4);
      ctx.lineTo(4, 2);
      ctx.lineTo(-2, 28);
      ctx.stroke();
      if (hinted(seam)) {
        ctx.beginPath();
        ctx.arc(0, 0, 20 + pulse(true) * 6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 210, 160, 0.9)';
        ctx.stroke();
      }
      ctx.restore();
    }
    const next = nodes.find((n) => n.role === 'next');
    if (next && frame) {
      ctx.strokeStyle = 'rgba(224, 138, 69, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(next.x - next.r, next.y);
      ctx.lineTo(frame.x + 46, frame.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const drill = state.drill;
    if (drill && drill.rounds) {
      for (let i = 0; i < drill.rounds.length; i++) {
        ctx.beginPath();
        ctx.arc(frame.x + 78, frame.y + i * 18, 5, 0, Math.PI * 2);
        ctx.fillStyle = i < drill.round ? '#ffb15a' : '#3a2a22';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawP01(nodes) {
    const core = nodes.find((n) => n.role === 'core');
    const price = nodes.find((n) => n.role === 'price');
    const blade = nodes.find((n) => n.role === 'blade');
    if (core) {
      ctx.save();
      ctx.translate(core.x, core.y);
      ctx.fillStyle = '#241612';
      ctx.beginPath();
      ctx.arc(0, 0, core.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#8a4a28';
      ctx.stroke();
      ctx.fillStyle = core.value == null ? '#6a5346' : '#ffb15a';
      ctx.font = '700 42px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(core.value == null ? '—' : String(core.value), 0, 4);
      if (hinted(core)) {
        ctx.beginPath();
        ctx.arc(0, 0, core.r + 8 + pulse(true) * 6, 0, Math.PI * 2);
        ctx.strokeStyle = '#fff1dc';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (blade && blade.best > 0) {
        ctx.fillStyle = '#ffb15a';
        ctx.beginPath();
        ctx.moveTo(core.r - 8, -8);
        ctx.lineTo(core.r + blade.best * 28, 0);
        ctx.lineTo(core.r - 8, 8);
        ctx.fill();
      }
      ctx.restore();
    }
    if (price) drawToken(price, state.t * 0.8);
    for (const node of nodes) if (node.role === 'wait') drawToken(node, state.t);
  }

  function drawP17(nodes) {
    const tape = nodes.filter((n) => n.role === 'tape');
    if (tape.length) {
      const left = tape[0].x - 28;
      const right = tape[tape.length - 1].x + 28;
      const hot = tape.filter((n) => n.hot);
      if (hot.length) {
        const x0 = hot[0].x - 24;
        const x1 = hot[hot.length - 1].x + 24;
        ctx.strokeStyle = 'rgba(214, 164, 102, 0.95)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x0, tape[0].y - 28, x1 - x0, 56);
      }
      ctx.strokeStyle = 'rgba(90, 70, 58, 0.8)';
      ctx.beginPath();
      ctx.moveTo(left, tape[0].y);
      ctx.lineTo(right, tape[0].y);
      ctx.stroke();
    }
    for (const node of nodes) {
      if (node.role === 'tape') {
        ctx.globalAlpha = node.hot ? 1 : 0.45;
        drawToken(node, 0.2);
        ctx.globalAlpha = 1;
      }
    }
    for (const node of nodes) {
      if (node.role === 'deque' || node.role === 'incoming') drawToken(node, state.t * 0.4 + node.value);
    }
    const drill = state.drill;
    const head = nodes.find((n) => n.role === 'deque' && n.isHead);
    if (head && drill && (drill.phase === 'lock' || drill.phase === 'trim-head')) {
      ctx.strokeStyle = '#ffb15a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(head.x, head.y - head.r - 28);
      ctx.lineTo(head.x, head.y - head.r - 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(head.x, head.y - head.r - 6);
      ctx.lineTo(head.x - 7, head.y - head.r - 16);
      ctx.lineTo(head.x + 7, head.y - head.r - 16);
      ctx.fillStyle = '#ffb15a';
      ctx.fill();
    }
  }

  function drawP10(nodes) {
    const drill = state.drill;
    if (drill && drill.bi < drill.bookings.length && drill.phase !== 'done') {
      const book = drill.bookings[drill.bi];
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 28px ' + FONT;
      ctx.fillStyle = '#ffb15a';
      ctx.fillText(book[0] + '  →  ' + book[1], state.w / 2, state.h * 0.3);
      ctx.font = '700 20px ' + FONT;
      ctx.fillStyle = '#fff3e4';
      ctx.fillText('+' + book[2], state.w / 2, state.h * 0.3 + 32);
      ctx.restore();
    }
    for (const node of nodes) {
      if (node.role !== 'cell') continue;
      if (node.sentinel) {
        ctx.save();
        ctx.translate(node.x, node.y);
        ctx.strokeStyle = '#8a7568';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, node.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#f4e6d4';
        ctx.font = '700 16px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('后', 0, 0);
        ctx.restore();
      } else {
        drawBlob(node.x, node.y, node.r * 0.85, node.cell, 0.4, node.cell);
      }
      if (node.mark) {
        ctx.fillStyle = node.mark > 0 ? '#ffb15a' : '#9fc4c0';
        ctx.font = '700 18px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText((node.mark > 0 ? '+' : '') + node.mark, node.x, node.y - node.r - 16);
      }
      if (hinted(node)) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r + 8 + pulse(true) * 6, 0, Math.PI * 2);
        ctx.strokeStyle = '#fff1dc';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    for (const node of nodes) {
      if (node.role !== 'restored') continue;
      ctx.fillStyle = '#fff6ea';
      ctx.font = '700 28px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(String(node.value), node.x, node.y);
    }
    const sweep = nodes.find((n) => n.role === 'sweep' && n.r);
    if (sweep) {
      ctx.save();
      ctx.strokeStyle = '#ffb15a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(state.w * 0.16, sweep.y);
      ctx.lineTo(state.w * 0.84, sweep.y);
      ctx.stroke();
      ctx.fillStyle = '#fff1dc';
      ctx.beginPath();
      ctx.arc(sweep.x, sweep.y, sweep.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawDrill() {
    if (state.mode !== 'drill' || !state.drill) {
      if (state.launcher > 0 && state.mode === 'combat' && state.drillIndex === 0) {
        const x = state.w * 0.36;
        const topY = state.h * 0.46;
        ctx.save();
        ctx.translate(0, (1 - state.launcher) * 260);
        drawRails(x, topY, Math.min(96, state.h * 0.13), 3);
        ctx.restore();
      }
      return;
    }
    ctx.fillStyle = 'rgba(6, 4, 3, 0.58)';
    ctx.fillRect(-40, -40, state.w + 80, state.h + 80);
    const nodes = L.layoutOf(state);
    if (state.drill.id === 'P13') drawP13(nodes);
    else if (state.drill.id === 'P01') drawP01(nodes);
    else if (state.drill.id === 'P17') drawP17(nodes);
    else if (state.drill.id === 'P10') drawP10(nodes);
  }

  function drawCombo() {
    if (!state.combo || state.mode === 'dead') return;
    const pop = 1 + state.comboPop * 0.28;
    ctx.save();
    ctx.translate(Math.max(36, state.w * 0.06), state.h * 0.22);
    ctx.scale(pop, pop);
    ctx.font = '700 96px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(20, 8, 4, 0.55)';
    ctx.fillText(String(state.combo), 4, 4);
    ctx.fillStyle = '#fff3e4';
    ctx.fillText(String(state.combo), 0, 0);
    ctx.font = '700 22px ' + FONT;
    ctx.fillStyle = '#e08a45';
    ctx.fillText('连', 4, 58);
    ctx.restore();
  }

  function drawTitle() {
    if (state.t > 4.4 || state.mode === 'drill') return;
    const fade = state.t < 2.7 ? 1 : Math.max(0, 1 - (state.t - 2.7) / 1.4);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const size = Math.min(84, state.w * 0.072);
    ctx.font = '700 ' + size + 'px ' + FONT;
    ctx.fillStyle = '#fff3e4';
    ctx.fillText('连锁反击', state.w / 2, 26);
    ctx.font = '500 18px ' + FONT;
    ctx.fillStyle = '#e08a45';
    ctx.fillText('躲开。让它们自己撞。', state.w / 2, 26 + size + 8);
    ctx.restore();
  }

  function drawBanner() {
    if (!state.banner || state.reveal) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, state.banner.life));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 30px ' + FONT;
    ctx.fillStyle = '#fff3e4';
    const y = state.mode === 'drill' ? state.h * 0.16 : state.h * 0.12;
    ctx.fillText(state.banner.text, state.w / 2, y);
    ctx.restore();
  }

  function drawReveal() {
    const rev = state.reveal;
    if (!rev) return;
    const intro = Math.min(1, (rev.max - rev.life) / 0.18);
    const outro = Math.min(1, rev.life / 0.7);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(intro, outro));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '700 16px ' + FONT;
    ctx.fillStyle = '#e08a45';
    ctx.fillText(rev.id + '   ·   ' + rev.guide, state.w / 2, 14);
    ctx.font = '700 ' + Math.min(52, state.w * 0.046) + 'px ' + FONT;
    ctx.fillStyle = '#fff3e4';
    ctx.fillText(rev.title, state.w / 2, 36);
    ctx.font = '700 26px ' + FONT;
    ctx.fillStyle = '#ffb15a';
    ctx.fillText(rev.weapon, state.w / 2, 98);
    ctx.font = '500 18px ' + FONT;
    ctx.fillStyle = '#f0c9a0';
    ctx.fillText(rev.line, state.w / 2, 136);
    ctx.restore();
  }

  function drawOre() {
    if (!state.ore || state.mode === 'drill') return;
    L.FUTURE.forEach((pat, i) => {
      const x = 46 + i * 74;
      const y = state.h - 48;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#1a1412';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5c4638';
      ctx.stroke();
      ctx.fillStyle = '#8a7568';
      ctx.font = '700 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(pat.title, 0, 30);
      const near = Math.hypot(hover.x - x, hover.y - y) < 36;
      if (near) {
        ctx.font = '500 13px ' + FONT;
        ctx.fillStyle = '#f4e6d4';
        ctx.textAlign = 'left';
        ctx.fillText(pat.line, 28, 4);
      }
      ctx.restore();
    });
  }

  function drawDead() {
    if (state.mode !== 'dead') return;
    ctx.fillStyle = 'rgba(8, 4, 3, 0.5)';
    ctx.fillRect(0, 0, state.w, state.h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3e4';
    ctx.font = '700 64px ' + FONT;
    ctx.fillText('再撞一次', state.w / 2, state.h / 2 - 24);
    ctx.font = '500 20px ' + FONT;
    ctx.fillStyle = '#e08a45';
    ctx.fillText('最高连击  ' + state.maxCombo, state.w / 2, state.h / 2 + 36);
    if (state.installed.length) {
      const names = state.installed.map((id) => L.PATTERNS[id].weapon).join('   ·   ');
      ctx.fillText(names, state.w / 2, state.h / 2 + 70);
    }
  }

  function drawHint() {
    if (state.t > 5.4 || state.mode !== 'combat' || state.launcher > 0.2) return;
    const fade = state.t < 4.2 ? 0.8 : Math.max(0, 0.8 * (1 - (state.t - 4.2) / 1.2));
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center';
    ctx.font = '500 16px ' + FONT;
    ctx.fillStyle = '#f0c9a0';
    ctx.fillText('移动躲避   ·   点击开火   ·   Shift 冲刺', state.w / 2, state.h - 28);
    ctx.restore();
  }

  function drawShock() {
    if (!state.shock) return;
    const u = 1 - state.shock.life / state.shock.max;
    const radius = 30 + u * Math.max(state.w, state.h) * 0.55;
    ctx.save();
    ctx.globalAlpha = Math.max(0, state.shock.life / state.shock.max);
    ctx.strokeStyle = '#ffb15a';
    ctx.lineWidth = 6 * (1 - u) + 2;
    ctx.beginPath();
    ctx.arc(state.w / 2, state.h / 2, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawVignette() {
    const g = ctx.createRadialGradient(state.w / 2, state.h / 2, state.h * 0.35, state.w / 2, state.h / 2, state.h * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, state.w, state.h);
  }

  function drawDrag() {
    if (!blastDrag) return;
    ctx.save();
    ctx.strokeStyle = '#ffb15a';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(blastDrag.x, hover.y);
    ctx.lineTo(hover.x, hover.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, state.w, state.h);
    ctx.save();
    if (state.shake) {
      ctx.translate(Math.sin(state.t * 73) * state.shake, Math.cos(state.t * 61) * state.shake);
    }
    drawBackground();
    drawGhosts();
    drawWindow();
    drawRocks();
    drawShards();
    drawShots();
    drawBlast();
    drawShock();
    drawPlayer();
    drawDrill();
    drawCombo();
    drawTitle();
    drawBanner();
    drawReveal();
    drawOre();
    drawHint();
    drawDrag();
    drawDead();
    if (state.flash > 0) {
      ctx.fillStyle = 'rgba(255, 236, 220, ' + state.flash * 0.28 + ')';
      ctx.fillRect(-20, -20, state.w + 40, state.h + 40);
    }
    drawVignette();
    ctx.restore();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const input = {
      w: window.innerWidth,
      h: window.innerHeight,
      pointer,
      keys,
      fireHeld: fireHeld && state.mode !== 'drill' && state.mode !== 'dead',
      pressed: pendingClick,
      push: pendingPush,
      dash: pendingDash,
      blast: pendingBlast,
      restart: pendingRestart,
    };
    pendingClick = null;
    pendingPush = false;
    pendingDash = false;
    pendingBlast = null;
    pendingRestart = false;
    const events = L.step(state, dt || 0.016, input);
    react(events);
    draw();
    requestAnimationFrame(frame);
  }

  window.__chain = {
    get state() {
      return state;
    },
    snapshot() {
      const alive = state.rocks.filter((r) => r.alive);
      const ghosts = state.abilities.preview ? L.predictImpactChain(alive, 0.05, 52) : { impacts: [] };
      return {
        mode: state.mode,
        t: state.t,
        combo: state.combo,
        maxCombo: state.maxCombo,
        launcher: state.launcher,
        abilities: state.abilities,
        reveal: state.reveal
          ? { id: state.reveal.id, title: state.reveal.title, weapon: state.reveal.weapon, life: state.reveal.life }
          : null,
        banner: state.banner ? state.banner.text : '',
        drill: state.drill
          ? { id: state.drill.id, phase: state.drill.phase, prompt: state.drill.prompt, round: state.drill.round, hint: state.drill.hint }
          : null,
        rocks: alive.map((r) => ({ x: r.x, y: r.y, value: r.value, demo: !!r.demo })),
        shards: state.shards.length,
        targets: state.mode === 'drill' ? L.layoutOf(state).filter((n) => n.r) : [],
        ghosts: ghosts.impacts
          .filter((h) => h.t <= 2.1)
          .map((h) => ({
            x: h.x,
            y: h.y,
            lost: h.lost.map((r) => r.value),
            kept: h.kept.map((r) => r.value),
          })),
        installed: state.installed.slice(),
        w: state.w,
        h: state.h,
      };
    },
  };

  requestAnimationFrame(frame);
})();
