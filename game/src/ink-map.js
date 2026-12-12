// The ink map: the heart of the Drowned Atlas. Wren's lantern reveals
// corridors by true walking distance (light does not leak through
// walls), and every revealed corridor is inked onto the parchment map
// forever. Lantern oil feeds the light: sprinting burns oil, a dim
// lantern inks less map, and oil flasks refill it. Ink stars buy the
// golden thread, a brief true path to the next objective.

import { bfsDistances, bfsPath, cellKey, closedGateKeys } from './maze-forge.js';

export const THREAD_COST = 3;
export const THREAD_SECONDS = 5;

export function lanternRadius(state) {
  const oil = state.player.oil;
  const base = state.realm.lantern;
  if (oil > 0.35) return base;
  if (oil > 0.12) return base * 0.78;
  return base * 0.55;
}

// Ink every corridor within lantern reach of Wren's cell. Returns how
// many new cells were inked (the map visibly filling as she goes).
export function revealAroundWren(state) {
  const radius = Math.round(lanternRadius(state));
  const distances = bfsDistances(state.maze, state.player.cell);
  let newlyInked = 0;
  for (const [key, dist] of distances) {
    if (dist > radius) continue;
    if (!state.explored.has(key)) {
      state.explored.add(key);
      newlyInked += 1;
    }
  }
  state.mapPercent = Math.round((state.explored.size / (state.maze.cols * state.maze.rows)) * 100);
  return newlyInked;
}

// What Wren should seek next: a brass key while a tide gate bars the
// way and her hands are empty, otherwise the beacon itself.
export function currentObjective(state) {
  const { maze, player } = state;
  const closed = maze.gates.filter((gate) => !gate.open);
  if (closed.length && player.keysHeld === 0) {
    const untaken = maze.keys.filter((key) => !key.taken);
    if (untaken.length) {
      const distances = bfsDistances(maze, player.cell, closedGateKeys(maze));
      untaken.sort((a, b) =>
        (distances.get(cellKey(a.x, a.y)) ?? 999) - (distances.get(cellKey(b.x, b.y)) ?? 999));
      return { kind: 'key', cell: untaken[0], label: 'Find a brass key' };
    }
  }
  if (closed.length && player.keysHeld > 0) {
    return { kind: 'gate', cell: closed[0], label: 'Open the tide gate' };
  }
  return { kind: 'beacon', cell: maze.beacon, label: 'Relight the beacon' };
}

// The golden thread: a true corridor path to the objective, bought
// with ink stars and shown for a few seconds on world and map alike.
export function buyGoldenThread(state) {
  if (state.player.stars < THREAD_COST) return 'poor';
  const objective = currentObjective(state);
  const blocked = closedGateKeys(state.maze);
  if (objective.kind === 'gate') blocked.delete(cellKey(objective.cell.x, objective.cell.y));
  const path = bfsPath(state.maze, state.player.cell, objective.cell, blocked);
  if (!path || path.length < 2) return 'none';
  state.player.stars -= THREAD_COST;
  state.thread = { path, until: state.time + THREAD_SECONDS, kind: objective.kind };
  return 'ok';
}

export function threadIsLit(state) {
  return Boolean(state.thread && state.time < state.thread.until);
}

// Score a finished run and award 1-3 atlas stars: speed against par,
// ink stars gathered, the compass rose, and hearts kept.
export function scoreRun(state) {
  const { maze, player } = state;
  const timeBonus = Math.max(0, Math.round((maze.parSeconds - state.time) * 12));
  const score = player.stars * 100
    + (player.rose ? 500 : 0)
    + player.hearts * 150
    + timeBonus
    + Math.max(0, maze.solutionSteps * 2 - state.steps);
  let stars = 1;
  if (state.time <= maze.parSeconds * 1.25) stars = 2;
  if (state.time <= maze.parSeconds && player.hearts >= 2) stars = 3;
  return { score, stars, timeBonus };
}
