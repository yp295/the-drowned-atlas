// The six sunken realms of the Drowned Atlas. Each realm is a maze with
// its own palette, size, wardens, tide gates and hazards, and a beacon
// Wren must reach and relight. Realms unlock in order; par times are
// derived from the true solution length when the maze is forged.

export const REALMS = [
  {
    id: 'brinewood',
    name: 'Brinewood Shallows',
    epithet: 'where the kelp roads begin',
    story: 'The tide took the forest road first. Its beacon still smells of pine.',
    cols: 17, rows: 13, seed: 1103,
    wardens: 1, wardenSpeed: 2.1, gates: 1, thorns: 0, stars: 14,
    lantern: 3.4,
    theme: {
      deep: '#0b3542', floor: '#1a6b5e', floorAlt: '#1f7a68', path: '#2a9d7f',
      wall: '#27a374', wallTop: '#5fd6a5', wallEdge: '#0f4a3e',
      glow: '#ffd76a', accent: '#ff9d5c', water: '#12677f',
      parchment: '#f2dfae', ink: '#274b43',
    },
  },
  {
    id: 'emberdeep',
    name: 'Emberdeep',
    epithet: 'the foundry under the waves',
    story: 'Smiths drowned here still hammering. Mind the bramble of cooling slag.',
    cols: 19, rows: 13, seed: 2207,
    wardens: 2, wardenSpeed: 2.35, gates: 1, thorns: 7, stars: 16,
    lantern: 3.3,
    theme: {
      deep: '#33141c', floor: '#7a3423', floorAlt: '#8a3d28', path: '#a8552f',
      wall: '#c05a33', wallTop: '#f2a65a', wallEdge: '#4a2015',
      glow: '#ffc857', accent: '#ff6b4a', water: '#8a3d28',
      parchment: '#f4ddb0', ink: '#5b2c1e',
    },
  },
  {
    id: 'frostveil',
    name: 'Frostveil',
    epithet: 'a cathedral of held breath',
    story: 'The cold kept every corridor exactly as the choir left it.',
    cols: 21, rows: 15, seed: 3313,
    wardens: 2, wardenSpeed: 2.55, gates: 1, thorns: 5, stars: 18,
    lantern: 3.2,
    theme: {
      deep: '#16294d', floor: '#33598c', floorAlt: '#3d68a3', path: '#4f83c2',
      wall: '#6fa3d8', wallTop: '#cdeaff', wallEdge: '#1e3a5f',
      glow: '#ffe9a3', accent: '#7fe3ff', water: '#26507f',
      parchment: '#eef0d8', ink: '#2c4a6e',
    },
  },
  {
    id: 'gilded',
    name: 'Gilded Hollow',
    epithet: 'the vault that flooded upward',
    story: 'Two tide gates guard the old treasury. The wardens here were paid in gold.',
    cols: 23, rows: 15, seed: 4421,
    wardens: 3, wardenSpeed: 2.7, gates: 2, thorns: 8, stars: 20,
    lantern: 3.1,
    theme: {
      deep: '#2c1c52', floor: '#563b8a', floorAlt: '#64469e', path: '#7d5ab8',
      wall: '#9370cc', wallTop: '#e8c96a', wallEdge: '#38245e',
      glow: '#ffd76a', accent: '#ff8fd0', water: '#4a3080',
      parchment: '#f6e3b4', ink: '#46306e',
    },
  },
  {
    id: 'starfall',
    name: 'Starfall Observatory',
    epithet: 'where the sky came down',
    story: 'Astronomers charted the flood instead of fleeing it. Their dark is total.',
    cols: 25, rows: 17, seed: 5531,
    wardens: 3, wardenSpeed: 2.9, gates: 2, thorns: 9, stars: 22,
    lantern: 2.8,
    theme: {
      deep: '#101736', floor: '#27336e', floorAlt: '#2f3f85', path: '#3d54a8',
      wall: '#5570c4', wallTop: '#b8d4ff', wallEdge: '#182254',
      glow: '#fff3b0', accent: '#b49aff', water: '#223064',
      parchment: '#ece7c8', ink: '#2c3866',
    },
  },
  {
    id: 'throne',
    name: 'The Drowned Throne',
    epithet: 'the last light of the old coast',
    story: 'Relight this beacon and every road on the atlas joins up again.',
    cols: 27, rows: 17, seed: 6649,
    wardens: 4, wardenSpeed: 3.05, gates: 2, thorns: 11, stars: 24,
    lantern: 3.0,
    theme: {
      deep: '#2a142e', floor: '#57264f', floorAlt: '#68305e', path: '#85407a',
      wall: '#a3549c', wallTop: '#ff8fab', wallEdge: '#3a1c3e',
      glow: '#ffd76a', accent: '#4fe3c1', water: '#57264f',
      parchment: '#f2dfae', ink: '#4c2548',
    },
  },
];

export function realmByIndex(index) {
  return REALMS[Math.max(0, Math.min(REALMS.length - 1, index))];
}

export function formatClock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function formatClockTenths(seconds) {
  const tenths = Math.floor((seconds % 1) * 10);
  return `${formatClock(seconds)}.${tenths}`;
}
