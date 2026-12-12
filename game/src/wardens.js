// The wardens of the Drowned Atlas: drowned harbour-keepers who still
// walk their rounds. A warden patrols between far corners of its realm;
// when Wren comes within earshot it gives chase along the true corridor
// path, and a catch costs a heart and five seconds while Wren washes
// back to the last tide gate she opened (or the landing).

import { bfsDistances, bfsPath, cellKey, closedGateKeys, openNeighbours } from './maze-forge.js';

const EARSHOT = 4; // corridor steps at which a warden hears Wren
const CATCH_RADIUS = 0.42; // in cell units

export function createWardens(maze, realm) {
  return maze.wardenPosts.map((post, index) => ({
    cell: { ...post },
    px: post.x,
    py: post.y,
    target: null,
    path: [],
    mode: 'patrol',
    speed: realm.wardenSpeed * (1 + index * 0.06),
    home: { ...post },
    patrolGoal: null,
    alertCooldown: 0,
    wobble: index * 1.7,
  }));
}

function pickPatrolGoal(state, warden, random) {
  const { maze } = state;
  const blocked = closedGateKeys(maze);
  const distances = bfsDistances(maze, warden.cell, blocked);
  const far = [...distances.entries()]
    .filter(([, dist]) => dist >= 7 && dist <= 16)
    .map(([key]) => key);
  if (!far.length) return warden.home;
  const [x, y] = far[Math.floor(random() * far.length)].split(',').map(Number);
  return { x, y };
}

function planPath(state, warden, goal) {
  const blocked = closedGateKeys(state.maze);
  blocked.delete(cellKey(warden.cell.x, warden.cell.y));
  const path = bfsPath(state.maze, warden.cell, goal, blocked);
  warden.path = path ? path.slice(1) : [];
  warden.target = warden.path.length ? warden.path[0] : null;
}

// Advance every warden by dt seconds. Pushes 'alert' when a chase
// begins and 'caught' when one reaches Wren; main.js settles the cost.
export function updateWardens(state, dt, random, events) {
  const { player } = state;
  for (const warden of state.wardens) {
    warden.wobble += dt * 6;
    warden.alertCooldown = Math.max(0, warden.alertCooldown - dt);

    if (!warden.target) {
      // Standing on a cell: decide where to walk next.
      const blocked = closedGateKeys(state.maze);
      const toPlayer = bfsPath(state.maze, warden.cell, player.cell, blocked);
      const heard = toPlayer && toPlayer.length - 1 <= EARSHOT && state.started;
      if (heard) {
        if (warden.mode !== 'chase' && warden.alertCooldown <= 0) {
          events.push('alert');
          warden.alertCooldown = 4;
        }
        warden.mode = 'chase';
        planPath(state, warden, player.cell);
      } else {
        if (warden.mode === 'chase') warden.mode = 'patrol';
        if (!warden.patrolGoal
          || (warden.cell.x === warden.patrolGoal.x && warden.cell.y === warden.patrolGoal.y)) {
          warden.patrolGoal = pickPatrolGoal(state, warden, random);
        }
        planPath(state, warden, warden.patrolGoal);
      }
      if (!warden.target) {
        const options = openNeighbours(state.maze, warden.cell.x, warden.cell.y)
          .filter((cell) => !closedGateKeys(state.maze).has(cellKey(cell.x, cell.y)));
        if (options.length) warden.target = options[Math.floor(random() * options.length)];
      }
    }

    if (warden.target) {
      const speed = warden.speed * (warden.mode === 'chase' ? 1.12 : 0.82);
      const dx = warden.target.x - warden.px;
      const dy = warden.target.y - warden.py;
      const distance = Math.hypot(dx, dy);
      const travel = speed * dt;
      if (distance <= travel) {
        warden.px = warden.target.x;
        warden.py = warden.target.y;
        warden.cell = { x: warden.target.x, y: warden.target.y };
        warden.path.shift();
        warden.target = warden.path.length ? warden.path[0] : null;
        if (warden.mode === 'chase') warden.target = null; // re-plan toward Wren each cell
      } else {
        warden.px += (dx / distance) * travel;
        warden.py += (dy / distance) * travel;
      }
    }

    const gap = Math.hypot(warden.px - player.px, warden.py - player.py);
    if (gap < CATCH_RADIUS && state.time > player.invulnUntil && state.started) {
      events.push('caught');
      warden.mode = 'patrol';
      warden.patrolGoal = null;
      warden.target = null;
      warden.path = [];
    }
  }
}

export function resetWardensToPosts(state) {
  for (const warden of state.wardens) {
    warden.cell = { ...warden.home };
    warden.px = warden.home.x;
    warden.py = warden.home.y;
    warden.target = null;
    warden.path = [];
    warden.mode = 'patrol';
    warden.patrolGoal = null;
  }
}
