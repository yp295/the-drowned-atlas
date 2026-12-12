// Maze forging for the Drowned Atlas: a seeded recursive-backtracker
// carves each realm, then the forge places the beacon, brass keys and
// tide gates (a key always reachable before its gate), ink stars, the
// compass rose, bramble thorns, lantern oil and warden posts. Every
// placement is checked against BFS distances so a realm is always
// solvable and the solution is worth walking.

export const NORTH = 1;
export const EAST = 2;
export const SOUTH = 4;
export const WEST = 8;

export const DIRS = [
  { bit: NORTH, dx: 0, dy: -1, opposite: SOUTH, name: 'north' },
  { bit: EAST, dx: 1, dy: 0, opposite: WEST, name: 'east' },
  { bit: SOUTH, dx: 0, dy: 1, opposite: NORTH, name: 'south' },
  { bit: WEST, dx: -1, dy: 0, opposite: EAST, name: 'west' },
];

export function seededRandom(seed) {
  let state = (seed * 2654435761) >>> 0 || 1;
  return function nextRandom() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

export function cellKey(x, y) { return `${x},${y}`; }
export function parseKey(key) { const [x, y] = key.split(',').map(Number); return { x, y }; }

function carveMaze(cols, rows, random) {
  const walls = new Uint8Array(cols * rows).fill(NORTH | EAST | SOUTH | WEST);
  const seen = new Uint8Array(cols * rows);
  const stack = [{ x: 0, y: rows - 1 }];
  seen[(rows - 1) * cols] = 1;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = DIRS.filter((dir) => {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx];
    });
    if (!options.length) { stack.pop(); continue; }
    const dir = options[Math.floor(random() * options.length)];
    const nx = current.x + dir.dx;
    const ny = current.y + dir.dy;
    walls[current.y * cols + current.x] &= ~dir.bit;
    walls[ny * cols + nx] &= ~dir.opposite;
    seen[ny * cols + nx] = 1;
    stack.push({ x: nx, y: ny });
  }
  return walls;
}

// Knock a few extra walls down so later realms have loops to outrun a
// warden through. Gated realms keep a perfect maze on the solution
// spine, so a tide gate can never be walked around.
function openLoops(maze, count, random, protectedCells) {
  let opened = 0;
  let guard = 0;
  while (opened < count && guard < count * 40) {
    guard += 1;
    const x = 1 + Math.floor(random() * (maze.cols - 2));
    const y = 1 + Math.floor(random() * (maze.rows - 2));
    if (protectedCells.has(cellKey(x, y))) continue;
    const dir = DIRS[Math.floor(random() * DIRS.length)];
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (protectedCells.has(cellKey(nx, ny))) continue;
    if (!(maze.walls[y * maze.cols + x] & dir.bit)) continue;
    maze.walls[y * maze.cols + x] &= ~dir.bit;
    maze.walls[ny * maze.cols + nx] &= ~dir.opposite;
    opened += 1;
  }
}

export function openNeighbours(maze, x, y) {
  const result = [];
  const wall = maze.walls[y * maze.cols + x];
  for (const dir of DIRS) {
    if (wall & dir.bit) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
    result.push({ x: nx, y: ny, dir });
  }
  return result;
}

// Breadth-first distances over open corridors. `blocked` is a Set of
// cell keys that may not be entered (closed tide gates, for instance).
export function bfsDistances(maze, from, blocked = null) {
  const dist = new Map();
  const queue = [from];
  dist.set(cellKey(from.x, from.y), 0);
  for (let head = 0; head < queue.length; head += 1) {
    const cell = queue[head];
    const d = dist.get(cellKey(cell.x, cell.y));
    for (const next of openNeighbours(maze, cell.x, cell.y)) {
      const key = cellKey(next.x, next.y);
      if (dist.has(key)) continue;
      if (blocked && blocked.has(key)) continue;
      dist.set(key, d + 1);
      queue.push(next);
    }
  }
  return dist;
}

export function bfsPath(maze, from, to, blocked = null) {
  if (from.x === to.x && from.y === to.y) return [from];
  const cameFrom = new Map();
  const queue = [from];
  cameFrom.set(cellKey(from.x, from.y), null);
  for (let head = 0; head < queue.length; head += 1) {
    const cell = queue[head];
    for (const next of openNeighbours(maze, cell.x, cell.y)) {
      const key = cellKey(next.x, next.y);
      if (cameFrom.has(key)) continue;
      if (blocked && blocked.has(key) && !(next.x === to.x && next.y === to.y)) continue;
      cameFrom.set(key, cell);
      if (next.x === to.x && next.y === to.y) {
        const path = [next];
        let cursor = cell;
        while (cursor) { path.push(cursor); cursor = cameFrom.get(cellKey(cursor.x, cursor.y)); }
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return null;
}

function deadEnds(maze) {
  const ends = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (openNeighbours(maze, x, y).length === 1) ends.push({ x, y });
    }
  }
  return ends;
}

function shuffled(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Forge one realm. The beacon sits at the far end of the longest walk
// from the landing; each tide gate stands on the solution spine and its
// brass key hides in a branch reachable before that gate.
export function forgeRealm(realm) {
  const random = seededRandom(realm.seed);
  const maze = {
    cols: realm.cols,
    rows: realm.rows,
    walls: carveMaze(realm.cols, realm.rows, random),
    start: { x: 0, y: realm.rows - 1 },
    beacon: null,
    gates: [],
    keys: [],
    stars: new Set(),
    rose: null,
    thorns: new Set(),
    oilFlasks: new Set(),
    wardenPosts: [],
    solutionSteps: 0,
    parSeconds: 60,
  };

  const fromStart = bfsDistances(maze, maze.start);
  let farthest = maze.start;
  let farthestDist = -1;
  for (const [key, dist] of fromStart) {
    if (dist > farthestDist) { farthestDist = dist; farthest = parseKey(key); }
  }
  maze.beacon = farthest;
  const spine = bfsPath(maze, maze.start, maze.beacon);
  maze.solutionSteps = spine.length - 1;
  maze.parSeconds = Math.round(maze.solutionSteps * 0.34 + realm.gates * 12 + 10);

  const taken = new Set([cellKey(maze.start.x, maze.start.y), cellKey(maze.beacon.x, maze.beacon.y)]);
  const spineKeys = new Set(spine.map((cell) => cellKey(cell.x, cell.y)));

  // Tide gates on the spine, keys in branches before each gate.
  const gateFractions = realm.gates === 2 ? [0.38, 0.72] : [0.55];
  for (const fraction of gateFractions) {
    const index = Math.max(3, Math.min(spine.length - 4, Math.floor(spine.length * fraction)));
    const gateCell = spine[index];
    if (taken.has(cellKey(gateCell.x, gateCell.y))) continue;
    maze.gates.push({ x: gateCell.x, y: gateCell.y, open: false });
    taken.add(cellKey(gateCell.x, gateCell.y));

    const closedGates = new Set(maze.gates.map((gate) => cellKey(gate.x, gate.y)));
    const reachable = bfsDistances(maze, maze.start, closedGates);
    const branches = shuffled(deadEnds(maze), random).filter((cell) => {
      const key = cellKey(cell.x, cell.y);
      return reachable.has(key) && !taken.has(key) && (reachable.get(key) || 0) >= 5;
    });
    const keyCell = branches[0] || spine[Math.max(1, index - 6)];
    maze.keys.push({ x: keyCell.x, y: keyCell.y, taken: false });
    taken.add(cellKey(keyCell.x, keyCell.y));
  }

  // Loops away from the spine so chases have escape routes — but a
  // loop must never let Wren slip around a tide gate, so verify the
  // beacon stays unreachable while gates are closed and retry with
  // fewer loops if one does.
  const wallsBeforeLoops = Uint8Array.from(maze.walls);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    maze.walls.set(wallsBeforeLoops);
    openLoops(maze, Math.max(2, Math.floor(realm.cols * 0.9) - attempt * 2), random, spineKeys);
    const sealed = bfsDistances(maze, maze.start, closedGateKeys(maze));
    if (!sealed.has(cellKey(maze.beacon.x, maze.beacon.y))) break;
    if (attempt === 7) maze.walls.set(wallsBeforeLoops);
  }

  const ends = shuffled(deadEnds(maze), random);
  for (const cell of ends) {
    if (maze.rose) break;
    const key = cellKey(cell.x, cell.y);
    if (taken.has(key)) continue;
    if ((fromStart.get(key) || 0) < maze.solutionSteps * 0.45) continue;
    maze.rose = { x: cell.x, y: cell.y, taken: false };
    taken.add(key);
  }

  const allCells = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) allCells.push({ x, y });
  }
  const scattered = shuffled(allCells, random);

  for (const cell of scattered) {
    if (maze.stars.size >= realm.stars) break;
    const key = cellKey(cell.x, cell.y);
    if (taken.has(key) || (fromStart.get(key) || 0) < 3) continue;
    maze.stars.add(key);
    taken.add(key);
  }
  for (const cell of scattered) {
    if (maze.thorns.size >= realm.thorns) break;
    const key = cellKey(cell.x, cell.y);
    if (taken.has(key) || spineKeys.has(key)) continue;
    if ((fromStart.get(key) || 0) < 6) continue;
    maze.thorns.add(key);
    taken.add(key);
  }
  for (const cell of scattered) {
    if (maze.oilFlasks.size >= 3) break;
    const key = cellKey(cell.x, cell.y);
    if (taken.has(key) || (fromStart.get(key) || 0) < 8) continue;
    maze.oilFlasks.add(key);
    taken.add(key);
  }

  // Warden posts: far from the landing, spread apart, off the beacon.
  const postCandidates = shuffled(allCells, random)
    .filter((cell) => (fromStart.get(cellKey(cell.x, cell.y)) || 0) > maze.solutionSteps * 0.35)
    .filter((cell) => !taken.has(cellKey(cell.x, cell.y)));
  for (const cell of postCandidates) {
    if (maze.wardenPosts.length >= realm.wardens) break;
    if (maze.wardenPosts.some((post) => Math.abs(post.x - cell.x) + Math.abs(post.y - cell.y) < 6)) continue;
    maze.wardenPosts.push({ x: cell.x, y: cell.y });
  }
  while (maze.wardenPosts.length < realm.wardens) {
    maze.wardenPosts.push({ x: maze.beacon.x, y: Math.max(0, maze.beacon.y - 2) });
  }

  return maze;
}

export function closedGateKeys(maze) {
  return new Set(maze.gates.filter((gate) => !gate.open).map((gate) => cellKey(gate.x, gate.y)));
}

export function gateAt(maze, x, y) {
  return maze.gates.find((gate) => gate.x === x && gate.y === y) || null;
}
