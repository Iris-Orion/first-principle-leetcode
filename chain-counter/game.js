import * as THREE from './vendor/three.module.js';

const L = window.ChainLogic;
const canvas = document.getElementById('c');
const hud = {
  title: document.getElementById('title'),
  combo: document.getElementById('combo'),
  comboNum: document.querySelector('#combo b'),
  banner: document.getElementById('banner'),
  reveal: document.getElementById('reveal'),
  hint: document.getElementById('hint'),
  ore: document.getElementById('ore'),
  dead: document.getElementById('dead'),
  flash: document.getElementById('flash'),
};
const live = document.getElementById('live');

let state = L.createRun({
  w: window.innerWidth || 1280,
  h: window.innerHeight || 720,
  seed: (Date.now() % 100000) + 7,
});

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.setClearColor(0x120a08);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x140c09);
scene.fog = new THREE.FogExp2(0x1a100c, 0.00085);

const camera = new THREE.PerspectiveCamera(46, 1, 1, 8000);
const playPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const hitPoint = new THREE.Vector3();

const keyLight = new THREE.DirectionalLight(0xffc49a, 2.2);
keyLight.position.set(-320, 480, 560);
const rimLight = new THREE.DirectionalLight(0x9fd0c8, 1.1);
rimLight.position.set(480, -180, 240);
const hemi = new THREE.HemisphereLight(0xffe0c4, 0x1c2428, 0.7);
const playerLight = new THREE.PointLight(0xffd2a4, 8, 420, 1.4);
scene.add(keyLight, rimLight, hemi, playerLight);

const copper = new THREE.MeshStandardMaterial({
  color: 0xd86a32,
  metalness: 0.28,
  roughness: 0.42,
  emissive: 0x8a3014,
  emissiveIntensity: 0.55,
});
const slate = new THREE.MeshStandardMaterial({
  color: 0x3d6a70,
  metalness: 0.22,
  roughness: 0.4,
  emissive: 0x14383c,
  emissiveIntensity: 0.5,
});
const iron = new THREE.MeshStandardMaterial({
  color: 0xa56b45,
  metalness: 0.45,
  roughness: 0.38,
  emissive: 0x3a2014,
  emissiveIntensity: 0.35,
});
const hot = new THREE.MeshStandardMaterial({
  color: 0xfff6ea,
  emissive: 0xffb15a,
  emissiveIntensity: 1.1,
  metalness: 0.2,
  roughness: 0.28,
});
const ghostMat = new THREE.MeshBasicMaterial({ color: 0xffc27a });
const shockMat = new THREE.MeshBasicMaterial({
  color: 0xffb15a,
  transparent: true,
  opacity: 0.85,
  side: THREE.DoubleSide,
});

function jaggedGeo(seed) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const wobble = 0.78 + ((seed * 17 + i * 9) % 11) / 32;
    pos.setXYZ(i, pos.getX(i) * wobble, pos.getY(i) * wobble * 0.9, pos.getZ(i) * wobble);
  }
  geo.computeVertexNormals();
  return geo;
}

const rockGeos = [0, 1, 2, 3, 4, 5].map((n) => jaggedGeo(n + 3));
const chevGeo = new THREE.ConeGeometry(0.22, 0.55, 4);
const labelCache = new Map();

function makeLabel(value) {
  const key = String(value);
  if (!labelCache.has(key)) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(18, 8, 6, 0.86)';
    g.beginPath();
    g.arc(128, 128, 104, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = typeof value === 'number' && value < 0 ? '#9fd0c8' : '#ffb15a';
    g.stroke();
    g.fillStyle = '#fff8ee';
    g.font = '700 ' + (key.length > 3 ? 72 : 112) + 'px "WenQuanYi Micro Hei", "Noto Sans CJK SC", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(key, 128, 136);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    labelCache.set(key, sprite);
  }
  const sprite = labelCache.get(key).clone();
  sprite.userData.ignore = true;
  return sprite;
}

function wx(x) {
  return x - state.w / 2;
}
function wy(y) {
  return state.h / 2 - y;
}

const world = new THREE.Group();
scene.add(world);
const rockGroup = new THREE.Group();
const shotGroup = new THREE.Group();
const shardGroup = new THREE.Group();
const sparkPoints = new THREE.Points(
  new THREE.BufferGeometry(),
  new THREE.PointsMaterial({ color: 0xffb464, size: 5, sizeAttenuation: true, transparent: true, opacity: 0.9 })
);
const ghostGroup = new THREE.Group();
const drillGroup = new THREE.Group();
const fxGroup = new THREE.Group();
world.add(rockGroup, shotGroup, shardGroup, sparkPoints, ghostGroup, drillGroup, fxGroup);

const sparkPositions = new Float32Array(240 * 3);
sparkPoints.geometry.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));

const planet = new THREE.Mesh(
  new THREE.SphereGeometry(460, 40, 28),
  new THREE.MeshStandardMaterial({ color: 0x3a1c12, roughness: 0.86, metalness: 0.12, emissive: 0x2a1008, emissiveIntensity: 0.25 })
);
const ring = new THREE.Mesh(
  new THREE.TorusGeometry(640, 14, 12, 90),
  new THREE.MeshStandardMaterial({ color: 0xe08a45, emissive: 0x8a3a14, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.35 })
);
scene.add(planet, ring);

const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(500 * 3);
for (let i = 0; i < 500; i++) {
  starPos[i * 3] = (Math.random() - 0.5) * 2800;
  starPos[i * 3 + 1] = (Math.random() - 0.5) * 1600;
  starPos[i * 3 + 2] = -200 - Math.random() * 900;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xf0c9a0, size: 2.2, sizeAttenuation: true })));

const veil = new THREE.Mesh(
  new THREE.PlaneGeometry(6000, 6000),
  new THREE.MeshBasicMaterial({ color: 0x070403, transparent: true, opacity: 0.58, depthWrite: false })
);
veil.position.z = 16;
veil.visible = false;
scene.add(veil);

const playerMat = hot.clone();
playerMat.emissive = new THREE.Color(0xffe1b8);
playerMat.emissiveIntensity = 1.6;
const playerMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), playerMat);
const playerCrust = new THREE.Mesh(
  rockGeos[0],
  new THREE.MeshStandardMaterial({
    color: 0xe08a45,
    emissive: 0xffb15a,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.42,
    roughness: 0.35,
    depthWrite: false,
  })
);
playerCrust.scale.setScalar(1.9);
playerMesh.add(playerCrust);
const playerRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.45, 0.06, 8, 28),
  new THREE.MeshBasicMaterial({ color: 0xffb15a })
);
playerRing.rotation.x = Math.PI / 2.4;
playerMesh.add(playerRing);
const blade = new THREE.Mesh(
  new THREE.ConeGeometry(0.18, 1, 5),
  new THREE.MeshStandardMaterial({ color: 0xffb15a, emissive: 0xff8a2a, emissiveIntensity: 0.8, roughness: 0.3 })
);
blade.position.x = 1.3;
blade.rotation.z = -Math.PI / 2;
playerMesh.add(blade);
const pins = [-0.7, 0.7].map((side) => {
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 5), iron);
  pin.position.set(side, -0.85, 0.2);
  playerMesh.add(pin);
  return pin;
});
scene.add(playerMesh);
playerLight.position.z = 40;

const trails = [];
for (let i = 0; i < 8; i++) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffb15a, transparent: true, opacity: 0.2 })
  );
  scene.add(mesh);
  trails.push(mesh);
}

const shock = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 64), shockMat);
shock.visible = false;
scene.add(shock);

const rockViews = new Map();
const shotViews = [];
const shardViews = [];

let audioCtx = null;
let pointer = null;
const keys = {};
let fireHeld = false;
let blastDrag = null;
let pendingClick = null;
let pendingPush = false;
let pendingDash = false;
let pendingBlast = null;
let pendingRestart = false;
const hover = { x: 0, y: 0 };
let last = performance.now();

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
  const filter = ac.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 700;
  const g = ac.createGain();
  g.gain.value = gain;
  src.buffer = buf;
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
  } else if (cue === 'combo') tone(210 + (combo || 1) * 24, 0.07, 'square', 0.05);
  else if (cue === 'combo-peak') {
    tone(320, 0.14, 'sawtooth', 0.06, 720);
    noise(0.18, 0.28);
  } else if (cue === 'install') {
    tone(80, 0.45, 'sawtooth', 0.07, 520);
    tone(240, 0.22, 'square', 0.04);
  } else if (cue === 'clear') {
    noise(0.32, 0.42);
    tone(90, 0.3, 'sawtooth', 0.05, 40);
  } else if (cue === 'shot') tone(540, 0.045, 'square', 0.03, 160);
  else if (cue === 'wrong') tone(84, 0.12, 'square', 0.05);
  else if (cue === 'clang') tone(250, 0.08, 'square', 0.055, 110);
  else if (cue === 'chain') {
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
  } else if (cue === 'dash') tone(420, 0.06, 'square', 0.03, 110);
  else if (cue === 'ping') tone(680, 0.04, 'square', 0.02);
}

function say(text) {
  if (live) live.textContent = text;
}

function react(events) {
  for (const e of events) {
    if (e.type === 'restart') {
      state = L.createRun({
        w: window.innerWidth || 1280,
        h: window.innerHeight || 720,
        seed: (Date.now() % 100000) + 11,
      });
      for (const view of rockViews.values()) rockGroup.remove(view);
      rockViews.clear();
      say('再撞一次');
      return;
    }
    if (e.type === 'sfx') playCue(e.cue, e.combo);
    if (e.type === 'install') say(e.id + ' ' + (state.reveal ? state.reveal.title : '') + ' ' + e.weapon);
    if (e.type === 'combo' && e.combo > 0 && e.combo % 5 === 0) say(e.combo + '连');
    if (e.type === 'dead') say('核心碎了。最高连击 ' + e.maxCombo);
  }
}

function ndcFromEvent(e) {
  pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
}

function planePoint(e) {
  ndcFromEvent(e);
  raycaster.setFromCamera(pointerNdc, camera);
  const ok = raycaster.ray.intersectPlane(playPlane, hitPoint);
  if (!ok) return null;
  return { x: hitPoint.x + state.w / 2, y: state.h / 2 - hitPoint.y };
}

function drillHit(e) {
  ndcFromEvent(e);
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(drillGroup.children, true);
  for (const hit of hits) {
    let obj = hit.object;
    while (obj && obj.userData.lx == null) obj = obj.parent;
    if (obj && obj.userData.lx != null) return { x: obj.userData.lx, y: obj.userData.ly };
  }
  return null;
}

canvas.addEventListener('pointermove', (e) => {
  hover.x = e.clientX;
  hover.y = e.clientY;
  const p = planePoint(e);
  if (p) pointer = p;
});
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = planePoint(e);
  if (e.button === 2 && state.abilities.interval && state.mode !== 'drill' && state.mode !== 'dead' && p) {
    blastDrag = p;
    return;
  }
  if (e.button !== 0) return;
  if (state.mode === 'drill') pendingClick = drillHit(e);
  else pendingClick = p;
  if (state.mode !== 'drill' && state.mode !== 'dead') fireHeld = true;
});
window.addEventListener('pointerup', (e) => {
  fireHeld = false;
  if (!blastDrag) return;
  const p = planePoint(e);
  if (p && Math.abs(p.x - blastDrag.x) > 36) {
    pendingBlast = { x0: blastDrag.x, x1: p.x, y: (blastDrag.y + p.y) / 2 };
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
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
});

function fitCamera() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.aspect = aspect;
  camera.fov = 46;
  camera.updateProjectionMatrix();
  const vFov = (camera.fov * Math.PI) / 180;
  const halfH = state.h / 2 + 70;
  const halfW = state.w / 2 + 70;
  const distH = halfH / Math.tan(vFov / 2);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const distW = halfW / Math.tan(hFov / 2);
  const dist = Math.max(distH, distW);
  const shake = state.shake || 0;
  camera.position.set(Math.sin(state.t * 73) * shake, dist * 0.22 + Math.cos(state.t * 61) * shake, dist);
  camera.lookAt(0, 0, 0);
  planet.position.set(wx(state.w * 0.95), wy(state.h * 1.15), -380);
  ring.position.copy(planet.position);
  ring.rotation.set(1.15, 0.35, 0.5);
}

function rockMaterial(value) {
  return value < 0 ? slate : copper;
}

function createRockView(rock) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(rockGeos[rock.id % rockGeos.length], rockMaterial(rock.value));
  body.scale.setScalar(rock.r);
  group.add(body);
  const label = makeLabel(rock.value);
  label.scale.set(rock.r * 1.45, rock.r * 1.45, 1);
  label.position.z = rock.r + 3;
  group.add(label);
  const chev = new THREE.Mesh(chevGeo, rockMaterial(rock.value));
  chev.scale.setScalar(rock.r);
  chev.rotation.z = rock.value < 0 ? Math.PI / 2 : -Math.PI / 2;
  chev.position.x = (rock.value < 0 ? -1 : 1) * rock.r * 0.15;
  chev.position.z = rock.r * 0.35;
  group.add(chev);
  if (rock.demo) {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(rock.r + 8, 1.4, 6, 24), ghostMat);
    halo.userData.ignore = true;
    group.add(halo);
  }
  group.userData.id = rock.id;
  return group;
}

function syncRocks() {
  const seen = new Set();
  for (const rock of state.rocks) {
    if (!rock.alive) continue;
    seen.add(rock.id);
    let view = rockViews.get(rock.id);
    if (!view) {
      view = createRockView(rock);
      rockViews.set(rock.id, view);
      rockGroup.add(view);
    }
    view.position.set(wx(rock.x), wy(rock.y), rock.demo ? 8 : 0);
    view.rotation.z = rock.spin;
    view.rotation.x = rock.spin * 0.45;
    const dim = state.mode === 'drill' ? 0.35 : 1;
    view.scale.setScalar(dim);
  }
  for (const [id, view] of rockViews) {
    if (!seen.has(id)) {
      rockGroup.remove(view);
      rockViews.delete(id);
    }
  }
}

function syncShots() {
  while (shotViews.length < state.shots.length) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(22, 4, 4), hot);
    shotGroup.add(mesh);
    shotViews.push(mesh);
  }
  shotViews.forEach((mesh, i) => {
    const shot = state.shots[i];
    if (!shot) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    mesh.position.set(wx(shot.x), wy(shot.y), 6);
    mesh.rotation.z = Math.atan2(-shot.vy, shot.vx);
    const len = state.abilities.minPrice ? 34 : 22;
    mesh.scale.set(len / 22, 1, 1);
  });
}

function syncShards() {
  while (shardViews.length < state.shards.length) {
    const group = new THREE.Group();
    const chip = new THREE.Mesh(new THREE.OctahedronGeometry(7, 0), copper);
    group.add(chip);
    shardGroup.add(group);
    shardViews.push(group);
  }
  shardViews.forEach((group, i) => {
    const shard = state.shards[i];
    if (!shard) {
      group.visible = false;
      return;
    }
    group.visible = true;
    group.position.set(wx(shard.x), wy(shard.y), 10);
    group.rotation.z = shard.life * 2;
    let label = group.userData.label;
    if (!label || group.userData.value !== shard.number) {
      if (label) group.remove(label);
      label = makeLabel(shard.number);
      label.scale.set(22, 22, 1);
      group.add(label);
      group.userData.label = label;
      group.userData.value = shard.number;
      group.children[0].material = shard.number < 0 ? slate : copper;
    }
  });
}

function syncSparks() {
  const n = Math.min(state.sparks.length, 240);
  for (let i = 0; i < n; i++) {
    const s = state.sparks[i];
    sparkPositions[i * 3] = wx(s.x);
    sparkPositions[i * 3 + 1] = wy(s.y);
    sparkPositions[i * 3 + 2] = 12;
  }
  sparkPoints.geometry.setDrawRange(0, n);
  sparkPoints.geometry.attributes.position.needsUpdate = true;
}

function clearGroup(group) {
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse((obj) => {
      if (obj.userData.disposeGeo && obj.geometry) obj.geometry.dispose();
    });
  }
}

function syncGhosts() {
  clearGroup(ghostGroup);
  if (!state.abilities.preview || state.mode === 'drill' || state.mode === 'dead') return;
  const alive = state.rocks.filter((r) => r.alive);
  if (alive.length < 2) return;
  const pred = L.predictImpactChain(alive, 0.05, 52);
  const demoIds = new Set(alive.filter((r) => r.demo).map((r) => r.id));
  let impacts = pred.impacts.filter((hit) => hit.t <= 2.1);
  if (demoIds.size) impacts = impacts.filter((hit) => hit.lost.concat(hit.kept).some((r) => demoIds.has(r.id)));
  const involved = new Set();
  for (const hit of impacts) {
    for (const lost of hit.lost) involved.add(lost.id);
    for (const kept of hit.kept) involved.add(kept.id);
  }
  for (const path of pred.paths) {
    if (!involved.has(path.id)) continue;
    const pts = path.pts.slice(0, 34).map((pt) => new THREE.Vector3(wx(pt.x), wy(pt.y), 14));
    if (pts.length < 2) continue;
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 1.7, 5, false), ghostMat);
    tube.userData.disposeGeo = true;
    ghostGroup.add(tube);
  }
  impacts.forEach((hit, i) => {
    const marker = new THREE.Mesh(new THREE.TorusGeometry(16, 1.6, 6, 20), ghostMat);
    marker.position.set(wx(hit.x), wy(hit.y), 28);
    ghostGroup.add(marker);
    const tag = makeLabel(i + 1);
    tag.position.set(wx(hit.x), wy(hit.y) + 36, 30);
    tag.scale.set(28, 28, 1);
    ghostGroup.add(tag);
    const lost = makeLabel('碎' + hit.lost.map((r) => r.value).join(''));
    lost.position.set(wx(hit.x) + 42, wy(hit.y) + 36, 30);
    lost.scale.set(36, 36, 1);
    ghostGroup.add(lost);
  });
}

function hinted(node) {
  const drill = state.drill;
  if (!drill || drill.hint == null || !node) return false;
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

function addToken(node, z) {
  const group = new THREE.Group();
  group.position.set(wx(node.x), wy(node.y), z);
  group.userData.lx = node.x;
  group.userData.ly = node.y;
  const pulse = hinted(node) ? 1 + Math.sin(state.t * 9) * 0.08 : 1;
  if (node.role === 'core') {
    const core = new THREE.Mesh(new THREE.SphereGeometry(node.r, 24, 16), iron);
    core.scale.setScalar(pulse);
    group.add(core);
    const label = makeLabel(node.value == null ? '—' : node.value);
    label.scale.set(48, 48, 1);
    label.position.z = 20;
    group.add(label);
    if (node.value == null) label.material = label.material.clone();
  } else if (node.role === 'seam') {
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(6, 54, 6), hot);
    bolt.rotation.z = 0.4;
    group.add(bolt);
  } else if (node.role === 'sweep') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(state.w * 0.62, 6, 6), hot);
    group.add(bar);
  } else if (node.role === 'cell') {
    if (node.sentinel) {
      const post = new THREE.Mesh(new THREE.TorusGeometry(node.r * 0.72, 3, 8, 18), iron);
      group.add(post);
      const label = makeLabel('后');
      label.scale.set(28, 28, 1);
      label.position.z = 8;
      group.add(label);
    } else {
      const body = new THREE.Mesh(rockGeos[node.cell % rockGeos.length], copper);
      body.scale.setScalar(node.r * 0.85 * pulse);
      group.add(body);
      const label = makeLabel(node.cell);
      label.scale.set(node.r * 1.15, node.r * 1.15, 1);
      label.position.z = node.r + 4;
      group.add(label);
    }
  } else if (node.value != null) {
    const body = new THREE.Mesh(rockGeos[Math.abs(node.value) % rockGeos.length], rockMaterial(node.value));
    body.scale.setScalar(node.r * pulse);
    group.add(body);
    const label = makeLabel(node.value);
    label.scale.set(node.r * 1.25, node.r * 1.25, 1);
    label.position.z = node.r + 6;
    group.add(label);
  } else if (node.sentinel) {
    const post = new THREE.Mesh(new THREE.TorusGeometry(node.r * 0.7, 3, 6, 16), iron);
    group.add(post);
  }
  if (node.role === 'cell' && node.mark) {
    const mark = makeLabel((node.mark > 0 ? '+' : '') + node.mark);
    mark.position.y = node.r + 18;
    mark.scale.set(28, 28, 1);
    group.add(mark);
  }
  drillGroup.add(group);
  return group;
}

function syncDrill() {
  clearGroup(drillGroup);
  veil.visible = state.mode === 'drill';
  const showFrame = (state.launcher > 0 && state.mode === 'combat' && state.drillIndex === 0) || (state.mode === 'drill' && state.drill && state.drill.id === 'P13');
  if (showFrame) {
    const x = state.w * 0.36;
    const topY = state.h * 0.46;
    const gap = Math.min(96, state.h * 0.13);
    const rise = (1 - Math.min(1, state.launcher)) * -260;
    const group = new THREE.Group();
    group.position.y = rise;
    const height = gap * 3 + 80;
    for (const side of [-46, 46]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(10, height, 10), iron);
      bar.position.set(wx(x + side), wy(topY) - height / 2 + 40, 22);
      group.add(bar);
    }
    for (let i = 0; i < 3; i++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(100, 8, 14), iron);
      shelf.position.set(wx(x), wy(topY + i * gap + 30), 22);
      group.add(shelf);
    }
    drillGroup.add(group);
  }
  if (state.mode !== 'drill' || !state.drill) return;
  const nodes = L.layoutOf(state);
  for (const node of nodes) {
    if (!node.r && node.role !== 'sweep') continue;
    if (node.role === 'frame' || node.role === 'wait' || node.role === 'blade' || node.role === 'restored') {
      if (node.role === 'restored') {
        const label = makeLabel(node.value);
        label.position.set(wx(node.x), wy(node.y), 40);
        label.scale.set(34, 34, 1);
        drillGroup.add(label);
      }
      continue;
    }
    addToken(node, 36);
  }
  if (state.drill.id === 'P17') {
    const tape = nodes.filter((n) => n.role === 'tape' && n.hot);
    if (tape.length) {
      const x0 = wx(tape[0].x - 24);
      const x1 = wx(tape[tape.length - 1].x + 24);
      const y = wy(tape[0].y);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(Math.max(20, x1 - x0), 56, 4), iron);
      frame.position.set((x0 + x1) / 2, y, 28);
      drillGroup.add(frame);
    }
  }
  if (state.drill.id === 'P10' && state.drill.bi < state.drill.bookings.length && state.drill.phase !== 'done') {
    const book = state.drill.bookings[state.drill.bi];
    const tag = makeLabel(book[0] + '→' + book[1]);
    tag.position.set(0, wy(state.h * 0.3), 40);
    tag.scale.set(70, 70, 1);
    drillGroup.add(tag);
  }
}

function syncPlayer() {
  const p = state.player;
  playerMesh.position.set(wx(p.x), wy(p.y), 4);
  playerMesh.scale.setScalar(p.r * (1 - p.cracks * 0.06));
  playerMesh.rotation.z = state.t * 0.6;
  playerMesh.rotation.y = state.t * 0.35;
  const heat = 0.7 + Math.min(1.4, state.combo * 0.08);
  playerMat.emissiveIntensity = state.mode === 'drill' ? 0.4 : heat;
  playerLight.position.set(playerMesh.position.x, playerMesh.position.y, 36);
  playerLight.intensity = state.mode === 'drill' ? 2 : 6 + Math.min(10, state.combo);
  playerRing.visible = !!state.abilities.preview;
  if (state.abilities.preview) playerRing.rotation.z = state.t * 1.4;
  blade.visible = !!(state.abilities.minPrice && p.blade);
  if (blade.visible) {
    const len = 0.8 + p.blade * 0.35;
    blade.scale.set(1, len, 1);
    blade.position.x = 0.9 + len * 0.35;
    const ang = Math.atan2(wy(p.aimY) - wy(p.y), wx(p.aimX) - wx(p.x));
    blade.rotation.z = ang - Math.PI / 2;
  }
  pins.forEach((pin, i) => {
    pin.visible = !!state.abilities.interval;
    pin.material = state.player.blastCd <= 0 ? hot : iron;
    pin.position.x = (i === 0 ? -1 : 1) * 0.85;
  });
  if (state.mode === 'drill') playerMesh.position.z = -8;
  p.trail.forEach((t, i) => {
    const mesh = trails[i];
    if (!mesh) return;
    mesh.position.set(wx(t.x), wy(t.y), 2);
    mesh.scale.setScalar(6 + i);
    mesh.material.opacity = ((i + 1) / p.trail.length) * 0.28;
    mesh.visible = state.mode !== 'drill';
  });
}

function syncFx() {
  clearGroup(fxGroup);
  if (state.window && state.mode !== 'drill' && state.mode !== 'dead') {
    const win = state.window;
    const x = wx(win.sweep);
    const half = win.half;
    const top = wy(36);
    const bot = wy(state.h - 36);
    const yMid = (top + bot) / 2;
    const h = Math.abs(top - bot);
    const plane = new THREE.PlaneGeometry(half * 2, h);
    const edges = new THREE.EdgesGeometry(plane);
    plane.dispose();
    const frame = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xd6a466 }));
    frame.position.set(x, yMid, 20);
    frame.userData.disposeGeo = true;
    fxGroup.add(frame);
    if (state.beam) {
      const pts = [playerMesh.position.clone(), new THREE.Vector3(wx(state.beam.x), wy(state.beam.y), 8)];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, ghostMat);
      line.userData.disposeGeo = true;
      fxGroup.add(line);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(24, 1.5, 6, 18), ghostMat);
      ring.position.copy(pts[1]);
      fxGroup.add(ring);
    }
  }
  if (state.blastAnim) {
    const b = state.blastAnim;
    const u = 1 - b.life / b.max;
    const x0 = wx(b.L);
    const x1 = wx(b.R);
    const y = wy(b.y);
    for (const x of [x0, x1]) {
      const stake = new THREE.Mesh(new THREE.ConeGeometry(8, 36, 6), hot);
      stake.position.set(x, y, 18);
      fxGroup.add(stake);
    }
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(4, (x1 - x0) * Math.min(1, u * 1.35)), 90, 8),
      new THREE.MeshBasicMaterial({ color: 0xff6e2a, transparent: true, opacity: 0.28 })
    );
    slab.position.set(x0 + (x1 - x0) * 0.5 * Math.min(1, u * 1.35), y, 12);
    slab.userData.disposeGeo = true;
    fxGroup.add(slab);
  }
  if (state.shock) {
    const u = 1 - state.shock.life / state.shock.max;
    shock.visible = true;
    shock.scale.setScalar(36 + u * 240);
    shock.position.set(0, 0, 24);
    shockMat.opacity = Math.max(0, state.shock.life / state.shock.max) * 0.45;
  } else shock.visible = false;

  if (state.ore && state.mode !== 'drill') {
    L.FUTURE.forEach((pat, i) => {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(16, 16, 12), iron);
      orb.position.set(wx(46 + i * 74), wy(state.h - 48), 20);
      fxGroup.add(orb);
      const label = makeLabel(pat.title);
      label.position.set(orb.position.x, orb.position.y - 28, 22);
      label.scale.set(36, 18, 1);
      fxGroup.add(label);
    });
  }
}

function syncHud() {
  const titleOn = state.t <= 4.4 && state.mode !== 'drill';
  hud.title.style.display = titleOn ? 'block' : 'none';
  if (titleOn) {
    const fade = state.t < 2.7 ? 1 : Math.max(0, 1 - (state.t - 2.7) / 1.4);
    hud.title.style.opacity = String(fade);
  }
  const showCombo = state.combo > 0 && state.mode !== 'dead';
  hud.combo.style.display = showCombo ? 'block' : 'none';
  if (showCombo) {
    hud.comboNum.textContent = String(state.combo);
    const pop = 1 + state.comboPop * 0.18;
    hud.combo.style.transform = 'scale(' + pop + ')';
  }
  if (state.banner && !state.reveal) {
    hud.banner.style.display = 'block';
    hud.banner.style.opacity = String(Math.max(0, Math.min(1, state.banner.life)));
    hud.banner.textContent = state.banner.text;
  } else hud.banner.style.display = 'none';
  if (state.reveal) {
    const rev = state.reveal;
    const intro = Math.min(1, (rev.max - rev.life) / 0.18);
    const outro = Math.min(1, rev.life / 0.7);
    hud.reveal.style.display = 'block';
    hud.reveal.style.opacity = String(Math.max(0, Math.min(intro, outro)));
    hud.reveal.innerHTML = '<div class="id">' + rev.id + ' · ' + rev.guide + '</div><h2>' + rev.title + '</h2><div class="weapon">' + rev.weapon + '</div><div class="line">' + rev.line + '</div>';
  } else hud.reveal.style.display = 'none';
  const hintOn = state.t <= 5.4 && state.mode === 'combat' && state.launcher <= 0.2;
  hud.hint.style.display = hintOn ? 'block' : 'none';
  if (hintOn) {
    const fade = state.t < 4.2 ? 0.85 : Math.max(0, 0.85 * (1 - (state.t - 4.2) / 1.2));
    hud.hint.style.opacity = String(fade);
  }
  if (state.mode === 'dead') {
    const names = state.installed.map((id) => L.PATTERNS[id].weapon).join(' · ');
    hud.dead.className = 'show';
    hud.dead.innerHTML = '<h2>再撞一次</h2><p>最高连击 ' + state.maxCombo + '</p>' + (names ? '<p>' + names + '</p>' : '');
  } else hud.dead.className = '';
  hud.flash.style.opacity = String(Math.max(0, state.flash * 0.28));
  if (state.ore && hover.x < 180 && hover.y > window.innerHeight - 90) {
    const i = hover.x < 90 ? 0 : 1;
    const pat = L.FUTURE[i];
    hud.ore.textContent = pat ? pat.title + ' · ' + pat.line : '';
  } else hud.ore.textContent = '';
}

function project(lx, ly, z) {
  const v = new THREE.Vector3(wx(lx), wy(ly), z || 0);
  v.project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * window.innerWidth,
    y: (-v.y * 0.5 + 0.5) * window.innerHeight,
  };
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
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
  const events = L.step(state, dt, input);
  react(events);
  fitCamera();
  syncRocks();
  syncShots();
  syncShards();
  syncSparks();
  syncGhosts();
  syncDrill();
  syncPlayer();
  syncFx();
  syncHud();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

window.__chain = {
  get state() {
    return state;
  },
  snapshot() {
    const alive = state.rocks.filter((r) => r.alive);
    const ghosts = state.abilities.preview ? L.predictImpactChain(alive, 0.05, 52) : { impacts: [] };
    const targets = state.mode === 'drill'
      ? L.layoutOf(state).filter((n) => n.r).map((n) => {
        const screen = project(n.x, n.y, 36);
        return { ...n, sx: screen.x, sy: screen.y };
      })
      : [];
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
      targets,
      ghosts: ghosts.impacts.filter((h) => h.t <= 2.1).map((h) => ({
        x: h.x,
        y: h.y,
        lost: h.lost.map((r) => r.value),
        kept: h.kept.map((r) => r.value),
      })),
      installed: state.installed.slice(),
      w: state.w,
      h: state.h,
      webgl: true,
    };
  },
};

requestAnimationFrame(frame);
