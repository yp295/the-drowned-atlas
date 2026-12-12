// Screenshot scenes (?shot=cover|atlas|deep|win). Each scene plays the
// real game forward with an autopilot that walks true corridor paths —
// fetching the brass key, opening the tide gate, gathering ink stars,
// buying the golden thread, dodging wardens — so every frame is a
// genuine moment of a run, never a staged mock-up.

import { bfsPath, cellKey, closedGateKeys } from './maze-forge.js';
import { currentObjective } from './ink-map.js';

const TICK = 1 / 60;

function directionBetween(from, to) {
  if (to.x > from.x) return 'east';
  if (to.x < from.x) return 'west';
  if (to.y > from.y) return 'south';
  return 'north';
}

// Corridors a warden is about to step into are treated as blocked, so
// the autopilot routes around trouble the way a careful player would.
function dangerCells(state) {
  const danger = new Set();
  for (const warden of state.wardens) {
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        danger.add(cellKey(Math.round(warden.px) + dx, Math.round(warden.py) + dy));
      }
    }
  }
  danger.delete(cellKey(state.player.cell.x, state.player.cell.y));
  return danger;
}

function steerToward(api, target) {
  const { state } = api;
  const blocked = closedGateKeys(state.maze);
  for (const key of dangerCells(state)) blocked.add(key);
  blocked.delete(cellKey(target.x, target.y));
  blocked.delete(cellKey(state.player.cell.x, state.player.cell.y));
  let path = bfsPath(state.maze, state.player.cell, target, blocked);
  if (!path || path.length < 2) {
    const plain = closedGateKeys(state.maze);
    plain.delete(cellKey(target.x, target.y));
    path = bfsPath(state.maze, state.player.cell, target, plain);
  }
  if (path && path.length > 1) {
    state.heldDirs = [directionBetween(state.player.cell, path[1])];
  } else {
    state.heldDirs = [];
  }
}

// Walk until stopWhen(state) is true or the simulated budget runs out.
// targetOf(state) names the cell to head for right now.
function walkUntil(api, targetOf, stopWhen, maxSeconds) {
  const { state, update } = api;
  let elapsed = 0;
  while (elapsed < maxSeconds && state.screen === 'play' && !stopWhen(state)) {
    steerToward(api, targetOf(state));
    update(TICK);
    elapsed += TICK;
  }
  state.heldDirs = [];
  return elapsed;
}

function nearestStarCell(state) {
  let best = null;
  let bestPath = Infinity;
  for (const key of state.maze.stars) {
    const [x, y] = key.split(',').map(Number);
    const path = bfsPath(state.maze, state.player.cell, { x, y }, closedGateKeys(state.maze));
    if (path && path.length < bestPath) {
      bestPath = path.length;
      best = { x, y };
    }
  }
  return best;
}

function objectiveCell(state) {
  return currentObjective(state).cell;
}

function wardenInSight(state) {
  return state.wardens.some((warden) => {
    const gap = Math.hypot(warden.px - state.player.px, warden.py - state.player.py);
    return gap < 6.5 && state.explored.has(cellKey(Math.round(warden.px), Math.round(warden.py)));
  });
}

function settle(api, seconds) {
  for (let t = 0; t < seconds; t += TICK) api.update(TICK);
}

export function runShotScene(name, api) {
  const { state, startRealm } = api;
  if (name === 'atlas') {
    state.screen = 'atlas';
    settle(api, 0.6);
  } else if (name === 'cover') {
    // Brinewood, deep into a run: map well over half inked, stars
    // gathered, a warden somewhere in the lantern light.
    startRealm(0);
    state.bannerUntil = 0;
    walkUntil(api,
      (s) => (s.steps % 3 === 0 && nearestStarCell(s)) || objectiveCell(s),
      (s) => s.steps >= 88 && wardenInSight(s),
      90);
    walkUntil(api, objectiveCell, (s) => s.steps >= 100, 30);
    // freeze mid-stride, lantern swinging
    state.heldDirs = [state.player.facing];
    settle(api, 0.09);
    state.heldDirs = [];
    state.message = null;
  } else if (name === 'deep') {
    // Starfall Observatory in the dark, golden thread lit.
    startRealm(4);
    state.bannerUntil = 0;
    walkUntil(api,
      (s) => nearestStarCell(s) || objectiveCell(s),
      (s) => s.player.stars >= 6 && s.steps >= 46,
      90);
    api.buyThread();
    walkUntil(api, objectiveCell, (s) => s.steps >= 58, 20);
    state.heldDirs = [state.player.facing];
    settle(api, 0.08);
    state.heldDirs = [];
  } else if (name === 'win') {
    // A full honest run of Emberdeep: key, gate, beacon.
    for (let attempt = 0; attempt < 4 && state.screen !== 'win'; attempt += 1) {
      startRealm(1);
      state.bannerUntil = 0;
      walkUntil(api,
        (s) => (s.steps % 4 === 0 && nearestStarCell(s)) || objectiveCell(s),
        () => false,
        240);
    }
    settle(api, 1.1);
  }
  state.shotFrozen = true;
}
