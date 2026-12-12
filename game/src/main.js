// The Drowned Atlas — main loop and rules. Wren the cartographer walks
// six sunken realms, inking the parchment map as she goes, spending ink
// stars on the golden thread, opening tide gates with brass keys,
// dodging the wardens, and relighting each realm's beacon against the
// clock. Keyboard (WASD/arrows, Shift sprint, H thread, P pause,
// R restart, M mute) and mouse (click a corridor to walk there, click
// the panel buttons) both play.

import { REALMS, realmByIndex } from './realms.js';
import { bfsPath, cellKey, closedGateKeys, forgeRealm, gateAt, openNeighbours } from './maze-forge.js';
import { buyGoldenThread, currentObjective, revealAroundWren, scoreRun } from './ink-map.js';
import { createWardens, resetWardensToPosts, updateWardens } from './wardens.js';
import { SoundBells } from './sound-bells.js';
import { VIEW, cameraFor, drawGame } from './render-realm.js';
import { runShotScene } from './shots.js';

const canvas = document.getElementById('atlas');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const bells = new SoundBells();
const PROGRESS_KEY = 'drowned-atlas-progress-v1';

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null');
    if (saved && typeof saved.unlocked === 'number' && saved.best) return saved;
  } catch { /* a fresh atlas */ }
  return { unlocked: 0, best: {} };
}

function saveProgress() {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(state.progress)); } catch { /* private mode */ }
}

const state = {
  screen: 'atlas',
  realmIndex: 0,
  realm: REALMS[0],
  maze: null,
  player: null,
  wardens: [],
  explored: new Set(),
  mapPercent: 0,
  time: 0,
  steps: 0,
  started: false,
  now: 0,
  thread: null,
  objectiveLabel: '',
  message: null,
  bannerUntil: 0,
  penaltyFlash: 0,
  shake: 0,
  particles: [],
  floaters: [],
  buttons: [],
  hoverButton: null,
  result: null,
  endedAt: 0,
  checkpoint: null,
  progress: loadProgress(),
  heldDirs: [],
  clickPath: [],
  lockedMessageAt: -9,
};

function freshPlayer(maze) {
  return {
    cell: { ...maze.start },
    px: maze.start.x,
    py: maze.start.y,
    target: null,
    moving: false,
    facing: 'east',
    hearts: 3,
    keysHeld: 0,
    stars: 0,
    rose: false,
    oil: 1,
    invulnUntil: -1,
    sprinting: false,
  };
}

export function startRealm(index) {
  state.realmIndex = Math.max(0, Math.min(REALMS.length - 1, index));
  state.realm = realmByIndex(state.realmIndex);
  state.maze = forgeRealm(state.realm);
  state.player = freshPlayer(state.maze);
  state.wardens = createWardens(state.maze, state.realm);
  state.explored = new Set();
  state.time = 0;
  state.steps = 0;
  state.started = false;
  state.thread = null;
  state.message = null;
  state.result = null;
  state.particles = [];
  state.floaters = [];
  state.clickPath = [];
  state.heldDirs = [];
  state.checkpoint = { ...state.maze.start };
  state.screen = 'play';
  state.bannerUntil = state.now + 3.4;
  revealAroundWren(state);
  refreshObjective();
  announce(`${state.realm.name}. ${state.realm.story} ${state.objectiveLabel}.`);
}

function refreshObjective() {
  state.objectiveLabel = currentObjective(state).label;
}

function announce(message) {
  statusLine.textContent = message;
}

function toast(text, seconds = 2.6) {
  state.message = { text, until: state.now + seconds };
}

function burst(x, y, color, count = 14, speed = 1.6) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = (0.4 + Math.random()) * speed;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 0.7,
      life: 0.7 + Math.random() * 0.6,
      maxLife: 1.3,
      size: 2 + Math.random() * 3.4,
      color,
    });
  }
}

function floater(x, y, text, color = '#ffd76a') {
  state.floaters.push({ x, y, text, color, life: 1.4 });
}

const DIR_VECTORS = {
  north: { dx: 0, dy: -1 },
  south: { dx: 0, dy: 1 },
  west: { dx: -1, dy: 0 },
  east: { dx: 1, dy: 0 },
};

// Try to step Wren one corridor in a direction. Returns true when she
// sets off; a closed tide gate opens if she carries a brass key.
function tryStep(directionName) {
  const { maze, player } = state;
  const vector = DIR_VECTORS[directionName];
  player.facing = directionName;
  const next = { x: player.cell.x + vector.dx, y: player.cell.y + vector.dy };
  const open = openNeighbours(maze, player.cell.x, player.cell.y)
    .some((cell) => cell.x === next.x && cell.y === next.y);
  if (!open) return false;
  const gate = gateAt(maze, next.x, next.y);
  if (gate && !gate.open) {
    if (player.keysHeld > 0) {
      player.keysHeld -= 1;
      gate.open = true;
      state.checkpoint = { ...next };
      bells.tideGateOpens();
      toast('The tide gate groans open');
      burst(next.x, next.y, '#ffcf5c', 22, 2);
      refreshObjective();
    } else {
      if (state.now - state.lockedMessageAt > 1.6) {
        state.lockedMessageAt = state.now;
        bells.gateLocked();
        toast('A tide gate — it wants a brass key');
      }
      return false;
    }
  }
  player.target = next;
  player.moving = true;
  state.started = true;
  return true;
}

function onEnterCell(cell) {
  const { maze, player } = state;
  const key = cellKey(cell.x, cell.y);
  state.steps += 1;
  revealAroundWren(state);
  bells.step(player.sprinting);

  if (maze.stars.has(key)) {
    maze.stars.delete(key);
    player.stars += 1;
    bells.inkStar(player.stars);
    floater(cell.x, cell.y, '+1 ink star');
    burst(cell.x, cell.y, '#ffd76a', 10, 1.2);
  }
  const keyItem = maze.keys.find((item) => !item.taken && item.x === cell.x && item.y === cell.y);
  if (keyItem) {
    keyItem.taken = true;
    player.keysHeld += 1;
    bells.brassKey();
    toast('Brass key in hand');
    floater(cell.x, cell.y, 'BRASS KEY', '#ffcf5c');
    burst(cell.x, cell.y, '#ffcf5c', 18, 1.8);
    refreshObjective();
  }
  if (maze.rose && !maze.rose.taken && maze.rose.x === cell.x && maze.rose.y === cell.y) {
    maze.rose.taken = true;
    player.rose = true;
    bells.compassRose();
    toast('The compass rose! +500');
    floater(cell.x, cell.y, '+500', '#ff9d5c');
    burst(cell.x, cell.y, '#ff9d5c', 26, 2.2);
  }
  if (maze.oilFlasks.has(key)) {
    maze.oilFlasks.delete(key);
    player.oil = Math.min(1, player.oil + 0.55);
    bells.oilFlask();
    floater(cell.x, cell.y, 'lantern oil', '#2ec4b6');
  }
  if (maze.thorns.has(key)) {
    maze.thorns.delete(key);
    state.time += 3;
    state.penaltyFlash = state.now + 1.1;
    state.shake = Math.max(state.shake, 0.45);
    bells.thornSting();
    floater(cell.x, cell.y, '+3s bramble', '#ff8fa3');
    burst(cell.x, cell.y, '#c94f6d', 12, 1.4);
  }
  if (cell.x === maze.beacon.x && cell.y === maze.beacon.y) {
    relightBeacon();
  }
}

function relightBeacon() {
  const { score, stars } = scoreRun(state);
  const realmId = state.realm.id;
  const previous = state.progress.best[realmId];
  const newBest = !previous || state.time < previous.time;
  if (newBest || (previous && stars > previous.stars)) {
    state.progress.best[realmId] = {
      time: newBest ? state.time : previous.time,
      steps: newBest ? state.steps : previous.steps,
      stars: Math.max(stars, previous?.stars || 0),
      score: Math.max(score, previous?.score || 0),
    };
  }
  state.progress.unlocked = Math.max(state.progress.unlocked, Math.min(REALMS.length - 1, state.realmIndex + 1));
  saveProgress();
  state.result = { score, stars, newBest };
  state.endedAt = state.now;
  state.screen = state.realmIndex === REALMS.length - 1 ? 'campaign' : 'win';
  bells.beaconRelit();
  burst(state.maze.beacon.x, state.maze.beacon.y, '#ffd76a', 70, 3.2);
  burst(state.maze.beacon.x, state.maze.beacon.y, state.realm.theme.accent, 40, 2.4);
  announce(`${state.realm.name} relit in ${state.time.toFixed(1)} seconds, ${state.steps} steps, ${stars} atlas stars.`);
}

function wardenCatchesWren() {
  const { player } = state;
  player.hearts -= 1;
  state.time += 5;
  state.penaltyFlash = state.now + 1.2;
  state.shake = 1;
  bells.wardenCatches();
  burst(player.px, player.py, '#ff5040', 24, 2);
  if (player.hearts <= 0) {
    state.screen = 'fail';
    state.endedAt = state.now;
    bells.runFailed();
    announce(`Washed out of ${state.realm.name}.`);
    return;
  }
  toast(`Caught! A heart and 5 seconds to the tide (${player.hearts} left)`, 3);
  player.cell = { ...state.checkpoint };
  player.px = state.checkpoint.x;
  player.py = state.checkpoint.y;
  player.target = null;
  player.moving = false;
  player.invulnUntil = state.time + 2.5;
  state.clickPath = [];
  resetWardensToPosts(state);
  revealAroundWren(state);
}

function updatePlayer(dt) {
  const { player } = state;
  player.sprinting = state.sprintHeld && player.oil > 0.01 && Boolean(player.target);
  if (player.sprinting) player.oil = Math.max(0, player.oil - dt * 0.05);

  if (!player.target) {
    if (state.clickPath.length) {
      const next = state.clickPath[0];
      const dx = next.x - player.cell.x;
      const dy = next.y - player.cell.y;
      const direction = dx === 1 ? 'east' : dx === -1 ? 'west' : dy === 1 ? 'south' : 'north';
      if (tryStep(direction)) state.clickPath.shift();
      else state.clickPath = [];
    } else {
      for (let i = state.heldDirs.length - 1; i >= 0; i -= 1) {
        if (tryStep(state.heldDirs[i])) break;
      }
    }
  }

  if (player.target) {
    const speed = player.sprinting ? 8.4 : 5.4;
    const dx = player.target.x - player.px;
    const dy = player.target.y - player.py;
    const distance = Math.hypot(dx, dy);
    const travel = speed * dt;
    if (distance <= travel) {
      player.px = player.target.x;
      player.py = player.target.y;
      player.cell = { ...player.target };
      player.target = null;
      player.moving = false;
      onEnterCell(player.cell);
    } else {
      player.px += (dx / distance) * travel;
      player.py += (dy / distance) * travel;
      player.moving = true;
    }
  }
}

function update(dt) {
  state.now += dt;
  state.shake = Math.max(0, state.shake - dt * 2.4);
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += dt * 1.1;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  for (const floaterItem of state.floaters) floaterItem.life -= dt;
  state.floaters = state.floaters.filter((floaterItem) => floaterItem.life > 0);

  if (state.screen !== 'play') return;
  if (state.started) state.time += dt;
  updatePlayer(dt);
  if (state.screen !== 'play') return; // beacon relit mid-step
  const events = [];
  updateWardens(state, dt, Math.random, events);
  for (const event of events) {
    if (event === 'alert') {
      bells.wardenAlert();
      toast('A warden has heard you!', 1.8);
    } else if (event === 'caught') {
      wardenCatchesWren();
      if (state.screen !== 'play') return;
    }
  }
}

function buyThread() {
  if (state.screen !== 'play') return;
  const outcome = buyGoldenThread(state);
  if (outcome === 'ok') {
    bells.goldenThread();
    toast('Follow the golden thread');
  } else if (outcome === 'poor') {
    bells.gateLocked();
    toast(`The thread costs 3 ink stars — you hold ${state.player.stars}`);
  } else {
    toast('You are already at the objective');
  }
}

function handleButton(id) {
  bells.wake();
  bells.uiClick();
  if (id.startsWith('realm-')) startRealm(Number(id.slice(6)));
  else if (id === 'thread') buyThread();
  else if (id === 'pause' && state.screen === 'play') state.screen = 'pause';
  else if (id === 'resume' && state.screen === 'pause') state.screen = 'play';
  else if (id === 'restart') startRealm(state.realmIndex);
  else if (id === 'atlas') state.screen = 'atlas';
  else if (id === 'next') startRealm(state.realmIndex + 1);
}

const KEY_DIRS = {
  ArrowUp: 'north', KeyW: 'north',
  ArrowDown: 'south', KeyS: 'south',
  ArrowLeft: 'west', KeyA: 'west',
  ArrowRight: 'east', KeyD: 'east',
};

window.addEventListener('keydown', (event) => {
  bells.wake();
  if (KEY_DIRS[event.code]) {
    event.preventDefault();
    const direction = KEY_DIRS[event.code];
    if (!state.heldDirs.includes(direction)) state.heldDirs.push(direction);
    state.clickPath = [];
    return;
  }
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
    state.sprintHeld = true;
    return;
  }
  if (event.repeat) return;
  if (event.code === 'KeyH') buyThread();
  else if (event.code === 'KeyM') toast(bells.toggleMute() ? 'Sound off' : 'Sound on', 1.4);
  else if (event.code === 'KeyR' && state.screen !== 'atlas') startRealm(state.realmIndex);
  else if (event.code === 'KeyP') {
    if (state.screen === 'play') state.screen = 'pause';
    else if (state.screen === 'pause') state.screen = 'play';
  } else if (event.code === 'Escape') {
    if (state.screen === 'play') state.screen = 'pause';
    else state.screen = 'atlas';
  } else if (event.code === 'Enter' || event.code === 'Space') {
    event.preventDefault();
    if (state.screen === 'win') startRealm(state.realmIndex + 1);
    else if (state.screen === 'campaign' || state.screen === 'fail') state.screen = 'atlas';
    else if (state.screen === 'atlas') startRealm(Math.min(state.progress.unlocked, REALMS.length - 1));
  } else if (/^Digit[1-6]$/.test(event.code) && state.screen === 'atlas') {
    const index = Number(event.code.slice(5)) - 1;
    if (index <= state.progress.unlocked) startRealm(index);
  }
});

window.addEventListener('keyup', (event) => {
  if (KEY_DIRS[event.code]) {
    state.heldDirs = state.heldDirs.filter((dir) => dir !== KEY_DIRS[event.code]);
  }
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') state.sprintHeld = false;
});

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
  const offsetX = (rect.width - VIEW.width * scale) / 2;
  const offsetY = (rect.height - VIEW.height * scale) / 2;
  return {
    x: (event.clientX - rect.left - offsetX) / scale,
    y: (event.clientY - rect.top - offsetY) / scale,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const point = toLogical(event);
  const hit = state.buttons.find((button) =>
    point.x >= button.x && point.x <= button.x + button.w
    && point.y >= button.y && point.y <= button.y + button.h);
  state.hoverButton = hit ? hit.id : null;
  canvas.style.cursor = hit ? 'pointer' : 'default';
});

canvas.addEventListener('click', (event) => {
  bells.wake();
  const point = toLogical(event);
  const hit = state.buttons.find((button) =>
    point.x >= button.x && point.x <= button.x + button.w
    && point.y >= button.y && point.y <= button.y + button.h);
  if (hit) {
    handleButton(hit.id);
    return;
  }
  if (state.screen !== 'play' || point.x >= VIEW.worldWidth) return;
  // Click a corridor on the inked map and Wren walks the true path.
  const cam = cameraFor(state);
  const cellX = Math.floor(cam.camX + point.x / VIEW.cell);
  const cellY = Math.floor(cam.camY + point.y / VIEW.cell);
  if (cellX < 0 || cellY < 0 || cellX >= state.maze.cols || cellY >= state.maze.rows) return;
  if (!state.explored.has(cellKey(cellX, cellY))) {
    toast('That page of the atlas is still blank');
    return;
  }
  const blocked = closedGateKeys(state.maze);
  blocked.delete(cellKey(cellX, cellY));
  const path = bfsPath(state.maze, state.player.cell, { x: cellX, y: cellY }, blocked);
  if (path && path.length > 1) {
    state.clickPath = path.slice(1);
    bells.uiClick();
  }
});

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
}
window.addEventListener('resize', resize);
resize();

let lastFrame = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastFrame) / 1000);
  lastFrame = nowMs;
  if (!state.shotFrozen) update(dt);
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07131c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - VIEW.width * scale) / 2,
    (canvas.height - VIEW.height * scale) / 2);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

// Boot: a realm behind the atlas so the first frame is already a world,
// then the atlas screen. ?shot=cover|atlas|deep|win plays a real
// autopiloted run for screenshots (see shots.js).
startRealm(0);
state.screen = 'atlas';
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  runShotScene(shotName, { state, startRealm, update, buyThread });
}
requestAnimationFrame(frame);

// A small handle for play-testing in the console and headless checks.
window.DrownedAtlas = { state, startRealm, update, buyThread, handleButton };
