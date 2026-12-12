// Rendering the Drowned Atlas: a lantern-lit canvas world beside the
// parchment ink map. The world viewport follows Wren; the panel keeps
// the run's timer, counted steps, hearts, keys, ink stars, lantern oil
// and the map that fills as she walks. Also draws the atlas (realm
// select), pause, beacon-relit and washed-out screens, and registers
// every clickable button for main.js.

import { EAST, NORTH, SOUTH, WEST, cellKey } from './maze-forge.js';
import { lanternRadius, threadIsLit, THREAD_COST } from './ink-map.js';
import { REALMS, formatClock, formatClockTenths } from './realms.js';

export const VIEW = { width: 1280, height: 720, worldWidth: 856, panelX: 856, cell: 54 };

function hashCell(x, y, seed) {
  let h = (x * 73856093) ^ (y * 19349663) ^ (seed * 83492791);
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, { size = 16, color = '#fff', font = 'Georgia, serif', weight = 'normal', align = 'left' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function cameraFor(state) {
  const { maze, player } = state;
  const viewCols = VIEW.worldWidth / VIEW.cell;
  const viewRows = VIEW.height / VIEW.cell;
  const camX = Math.max(-0.6, Math.min(maze.cols - viewCols + 0.6, player.px + 0.5 - viewCols / 2));
  const camY = Math.max(-0.6, Math.min(maze.rows - viewRows + 0.6, player.py + 0.5 - viewRows / 2));
  return { camX, camY };
}

function cellToScreen(state, cam, x, y) {
  return {
    sx: (x - cam.camX) * VIEW.cell,
    sy: (y - cam.camY) * VIEW.cell,
  };
}

function drawSparkle(ctx, cx, cy, r, color, spin) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(spin);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const radius = i % 2 === 0 ? r : r * 0.38;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBrassKey(ctx, cx, cy, scale, bob) {
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#ffcf5c';
  ctx.fillStyle = '#ffcf5c';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-8, 0, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillRect(-2, -2, 20, 4);
  ctx.fillRect(11, 2, 4, 8);
  ctx.fillRect(17, 2, 4, 6);
  ctx.restore();
}

function drawHeart(ctx, cx, cy, r, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = filled ? '#ff5c7a' : 'rgba(90,60,60,0.45)';
  ctx.beginPath();
  ctx.moveTo(0, r * 0.85);
  ctx.bezierCurveTo(-r * 1.25, -r * 0.1, -r * 0.7, -r * 1.05, 0, -r * 0.42);
  ctx.bezierCurveTo(r * 0.7, -r * 1.05, r * 1.25, -r * 0.1, 0, r * 0.85);
  ctx.fill();
  ctx.restore();
}

function drawWren(ctx, cx, cy, state, scale = 1) {
  const t = state.now;
  const bob = state.player.moving ? Math.abs(Math.sin(t * 11)) * 3 : Math.sin(t * 2.2) * 1.2;
  const flip = state.player.facing === 'west' ? -1 : 1;
  const blink = state.time < state.player.invulnUntil && Math.floor(t * 12) % 2 === 0;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(flip * scale, scale);
  if (blink) ctx.globalAlpha = 0.45;
  // cloak
  ctx.fillStyle = '#147d8a';
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.quadraticCurveTo(17, -16, 15, 16);
  ctx.quadraticCurveTo(7, 21, 0, 18);
  ctx.quadraticCurveTo(-8, 21, -15, 16);
  ctx.quadraticCurveTo(-17, -16, 0, -24);
  ctx.fill();
  ctx.fillStyle = '#0e5f6b';
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.quadraticCurveTo(17, -16, 15, 16);
  ctx.quadraticCurveTo(8, 19, 4, 17);
  ctx.quadraticCurveTo(8, -8, 0, -24);
  ctx.fill();
  // hood and face
  ctx.fillStyle = '#1b9aaa';
  ctx.beginPath(); ctx.arc(1, -19, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath(); ctx.arc(3.5, -17.5, 8.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(6.5, -18.5, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1.5, -18.5, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b5654d';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(4, -14.5, 3, 0.15 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  // coral scarf
  ctx.fillStyle = '#ff7a59';
  rounded(ctx, -8, -10, 19, 6, 3); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-7, -5); ctx.lineTo(-15, 7 + Math.sin(t * 5) * 2); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
  // satchel with rolled charts
  ctx.fillStyle = '#8a5a33';
  rounded(ctx, -16, 2, 11, 12, 3); ctx.fill();
  ctx.fillStyle = '#f2dfae';
  ctx.fillRect(-14.5, -4, 3.4, 9);
  ctx.fillRect(-10.5, -6, 3.4, 11);
  // lantern arm
  ctx.strokeStyle = '#0e5f6b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(19, 4); ctx.stroke();
  const sway = Math.sin(t * 3.4) * 2;
  ctx.save();
  ctx.translate(21 + sway * 0.4, 10 + Math.abs(sway) * 0.4);
  ctx.fillStyle = '#3d2c1e';
  rounded(ctx, -6, -8, 12, 16, 3); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  rounded(ctx, -4, -5.5, 8, 11, 2); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(0, 0, 2.8 + Math.sin(t * 9) * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
  // soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 19 * scale, 15 * scale, 5 * scale, 0, 0, Math.PI * 2); ctx.fill();
}

function drawWarden(ctx, cx, cy, warden, theme, now) {
  const bob = Math.sin(warden.wobble) * 2.4;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 22, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  // long keeper coat
  ctx.fillStyle = '#232733';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(16, -18, 14, 20);
  ctx.quadraticCurveTo(0, 25, -14, 20);
  ctx.quadraticCurveTo(-16, -18, 0, -26);
  ctx.fill();
  ctx.fillStyle = '#313849';
  ctx.fillRect(-2, -14, 4, 34);
  // pale mask
  ctx.fillStyle = '#e8e4d8';
  ctx.beginPath(); ctx.ellipse(0, -20, 9.5, 12, 0, 0, Math.PI * 2); ctx.fill();
  const chasing = warden.mode === 'chase';
  ctx.fillStyle = chasing ? '#ff4040' : '#ffd76a';
  ctx.beginPath(); ctx.arc(-3.6, -21, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3.6, -21, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a5348';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-3.5, -13); ctx.lineTo(3.5, -13); ctx.stroke();
  // harbour-master hat
  ctx.fillStyle = '#171b24';
  ctx.beginPath(); ctx.ellipse(0, -30, 15, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  rounded(ctx, -8.5, -42, 17, 13, 3); ctx.fill();
  ctx.fillStyle = theme.accent;
  ctx.fillRect(-8.5, -33, 17, 3.4);
  // red storm lantern
  const sway = Math.sin(now * 2.6 + warden.wobble) * 2;
  ctx.save();
  ctx.translate(18 + sway * 0.3, 8);
  ctx.fillStyle = '#2c2118';
  rounded(ctx, -5.5, -7, 11, 15, 3); ctx.fill();
  ctx.fillStyle = chasing ? '#ff5040' : '#ff9d5c';
  rounded(ctx, -3.5, -4.5, 7, 10, 2); ctx.fill();
  ctx.restore();
  if (chasing) {
    text(ctx, '!', 0, -56, { size: 30, color: '#ff5040', weight: 'bold', align: 'center', font: 'Arial, sans-serif' });
  }
  ctx.restore();
}

function drawBeacon(ctx, cx, cy, state, theme) {
  const t = state.now;
  const lit = state.screen === 'win' || state.screen === 'campaign';
  // light pillar: the way out, marked from anywhere in the realm
  const beam = ctx.createLinearGradient(cx, cy - 340, cx, cy);
  beam.addColorStop(0, 'rgba(255,215,106,0)');
  beam.addColorStop(1, lit ? 'rgba(255,215,106,0.5)' : 'rgba(255,215,106,0.22)');
  ctx.fillStyle = beam;
  const wobble = Math.sin(t * 1.6) * 6;
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy - 26);
  ctx.lineTo(cx + wobble - 30, cy - 340);
  ctx.lineTo(cx + wobble + 30, cy - 340);
  ctx.lineTo(cx + 9, cy - 26);
  ctx.closePath();
  ctx.fill();
  // rotating sweep when lit
  if (lit) {
    for (let i = 0; i < 2; i += 1) {
      const angle = t * 0.9 + i * Math.PI;
      const grad = ctx.createLinearGradient(cx, cy - 30, cx + Math.cos(angle) * 420, cy - 30 + Math.sin(angle) * 160);
      grad.addColorStop(0, 'rgba(255,236,170,0.55)');
      grad.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 30);
      ctx.lineTo(cx + Math.cos(angle - 0.16) * 430, cy - 30 + Math.sin(angle - 0.16) * 170);
      ctx.lineTo(cx + Math.cos(angle + 0.16) * 430, cy - 30 + Math.sin(angle + 0.16) * 170);
      ctx.closePath();
      ctx.fill();
    }
  }
  // tower
  ctx.fillStyle = '#4a3b2c';
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy + 22); ctx.lineTo(cx - 10, cy - 22); ctx.lineTo(cx + 10, cy - 22); ctx.lineTo(cx + 15, cy + 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = theme.accent;
  ctx.fillRect(cx - 12.5, cy - 6, 25, 6);
  ctx.fillRect(cx - 14, cy + 9, 28, 6);
  ctx.fillStyle = '#2c2118';
  rounded(ctx, cx - 11, cy - 40, 22, 19, 4); ctx.fill();
  const flame = 6.5 + Math.sin(t * 7) * 1.4 + (lit ? 3.5 : 0);
  const glowGrad = ctx.createRadialGradient(cx, cy - 30, 2, cx, cy - 30, lit ? 120 : 64);
  glowGrad.addColorStop(0, 'rgba(255,226,140,0.85)');
  glowGrad.addColorStop(1, 'rgba(255,226,140,0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath(); ctx.arc(cx, cy - 30, lit ? 120 : 64, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath(); ctx.arc(cx, cy - 30, flame, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8dd';
  ctx.beginPath(); ctx.arc(cx, cy - 30, flame * 0.5, 0, Math.PI * 2); ctx.fill();
  // exit ring on the floor
  ctx.strokeStyle = `rgba(255,215,106,${0.55 + Math.sin(t * 3) * 0.25})`;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 24, 9, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawGate(ctx, cx, cy, gate, theme) {
  const cell = VIEW.cell;
  ctx.save();
  ctx.translate(cx, cy);
  if (gate.open) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    rounded(ctx, -cell / 2 + 3, -cell / 2 + 3, cell - 6, cell - 6, 8); ctx.fill();
    ctx.fillStyle = theme.wallTop;
    ctx.fillRect(-cell / 2 + 2, -cell / 2 + 2, 7, cell - 4);
    ctx.fillRect(cell / 2 - 9, -cell / 2 + 2, 7, cell - 4);
  } else {
    ctx.fillStyle = '#3a2c20';
    rounded(ctx, -cell / 2 + 2, -cell / 2 + 2, cell - 4, cell - 4, 7); ctx.fill();
    ctx.fillStyle = '#54402c';
    for (let i = -2; i <= 2; i += 1) ctx.fillRect(i * 10 - 3, -cell / 2 + 5, 6, cell - 10);
    ctx.fillStyle = '#6e5638';
    ctx.fillRect(-cell / 2 + 4, -13, cell - 8, 6);
    ctx.fillRect(-cell / 2 + 4, 8, cell - 8, 6);
    // brass lock
    ctx.fillStyle = '#ffcf5c';
    rounded(ctx, -8, -4, 16, 15, 3); ctx.fill();
    ctx.strokeStyle = '#ffcf5c';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(0, -5, 6, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#5a4310';
    ctx.beginPath(); ctx.arc(0, 2.5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-1.4, 3.5, 2.8, 5);
  }
  ctx.restore();
}

function drawWorld(ctx, state) {
  const { maze, realm } = state;
  const theme = realm.theme;
  const cell = VIEW.cell;
  const cam = cameraFor(state);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VIEW.worldWidth, VIEW.height); ctx.clip();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 14);
  }
  ctx.fillStyle = theme.deep;
  ctx.fillRect(-20, -20, VIEW.worldWidth + 40, VIEW.height + 40);

  const x0 = Math.max(0, Math.floor(cam.camX) - 1);
  const x1 = Math.min(maze.cols - 1, Math.ceil(cam.camX + VIEW.worldWidth / cell) + 1);
  const y0 = Math.max(0, Math.floor(cam.camY) - 1);
  const y1 = Math.min(maze.rows - 1, Math.ceil(cam.camY + VIEW.height / cell) + 1);

  // floors and fog
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const { sx, sy } = cellToScreen(state, cam, x, y);
      const explored = state.explored.has(cellKey(x, y));
      if (!explored) {
        ctx.fillStyle = theme.water;
        ctx.fillRect(sx, sy, cell, cell);
        const h = hashCell(x, y, realm.seed);
        ctx.strokeStyle = 'rgba(190,230,240,0.30)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const wy = sy + 12 + h * 30 + Math.sin(state.now * 1.3 + x * 1.7 + y) * 2;
        ctx.moveTo(sx + 8, wy);
        ctx.quadraticCurveTo(sx + cell / 2, wy - 5, sx + cell - 8, wy);
        ctx.stroke();
        continue;
      }
      ctx.fillStyle = (x + y) % 2 === 0 ? theme.floor : theme.floorAlt;
      ctx.fillRect(sx, sy, cell, cell);
      ctx.fillStyle = theme.path;
      ctx.globalAlpha = 0.35;
      rounded(ctx, sx + 7, sy + 7, cell - 14, cell - 14, 9); ctx.fill();
      ctx.globalAlpha = 1;
      // realm decoration: kelp, slag, ice shards, coins, star dust
      const h = hashCell(x, y, realm.seed + 7);
      if (h > 0.72) {
        ctx.strokeStyle = theme.accent;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2.4;
        const dx = sx + 10 + h * 30;
        const dy = sy + cell - 9;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.quadraticCurveTo(dx - 4, dy - 11, dx + Math.sin(state.now * 2 + x) * 3, dy - 19);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(dx + 7, dy);
        ctx.quadraticCurveTo(dx + 11, dy - 8, dx + 8, dy - 14);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (h < 0.16) {
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.beginPath(); ctx.arc(sx + 12 + h * 160, sy + 12 + h * 90, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // golden thread under everything that walks
  if (threadIsLit(state)) {
    ctx.save();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -state.now * 46;
    ctx.shadowColor = '#ffb703';
    ctx.shadowBlur = 9;
    ctx.beginPath();
    state.thread.path.forEach((step, i) => {
      const { sx, sy } = cellToScreen(state, cam, step.x, step.y);
      if (i === 0) ctx.moveTo(sx + cell / 2, sy + cell / 2);
      else ctx.lineTo(sx + cell / 2, sy + cell / 2);
    });
    ctx.stroke();
    ctx.restore();
  }

  // pickups and hazards on explored cells
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const key = cellKey(x, y);
      if (!state.explored.has(key)) continue;
      const { sx, sy } = cellToScreen(state, cam, x, y);
      const cx = sx + cell / 2;
      const cy = sy + cell / 2;
      if (maze.stars.has(key)) {
        drawSparkle(ctx, cx, cy + Math.sin(state.now * 3 + x * 2 + y) * 3, 11, '#ffd76a', state.now * 1.4 + x);
        drawSparkle(ctx, cx, cy + Math.sin(state.now * 3 + x * 2 + y) * 3, 5.5, '#fff3c4', -state.now);
      }
      if (maze.thorns.has(key)) {
        ctx.strokeStyle = '#1d2b1a';
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        for (let i = 0; i < 5; i += 1) {
          const h = hashCell(x * 3 + i, y * 5, realm.seed);
          const bx = sx + 10 + h * (cell - 20);
          ctx.beginPath();
          ctx.moveTo(bx, sy + cell - 8);
          ctx.quadraticCurveTo(bx + (h - 0.5) * 16, sy + cell / 2, bx + (h - 0.5) * 24, sy + 12 + h * 12);
          ctx.stroke();
        }
        ctx.fillStyle = '#c94f6d';
        ctx.beginPath(); ctx.arc(cx - 8, cy - 4, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 10, cy + 7, 3, 0, Math.PI * 2); ctx.fill();
      }
      if (maze.oilFlasks.has(key)) {
        ctx.save();
        ctx.translate(cx, cy + Math.sin(state.now * 2.6 + x) * 2.5);
        ctx.fillStyle = '#2ec4b6';
        rounded(ctx, -7, -8, 14, 20, 5); ctx.fill();
        ctx.fillStyle = '#177e74';
        ctx.fillRect(-3.4, -14, 6.8, 7);
        ctx.fillStyle = '#d8fff8';
        ctx.beginPath(); ctx.arc(0, 2, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }
  for (const keyItem of maze.keys) {
    if (keyItem.taken || !state.explored.has(cellKey(keyItem.x, keyItem.y))) continue;
    const { sx, sy } = cellToScreen(state, cam, keyItem.x, keyItem.y);
    const glow = ctx.createRadialGradient(sx + cell / 2, sy + cell / 2, 2, sx + cell / 2, sy + cell / 2, 34);
    glow.addColorStop(0, 'rgba(255,207,92,0.5)');
    glow.addColorStop(1, 'rgba(255,207,92,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx + cell / 2, sy + cell / 2, 34, 0, Math.PI * 2); ctx.fill();
    drawBrassKey(ctx, sx + cell / 2, sy + cell / 2, 1.25, Math.sin(state.now * 3) * 3);
  }
  if (maze.rose && !maze.rose.taken && state.explored.has(cellKey(maze.rose.x, maze.rose.y))) {
    const { sx, sy } = cellToScreen(state, cam, maze.rose.x, maze.rose.y);
    const cx = sx + cell / 2;
    const cy = sy + cell / 2;
    ctx.strokeStyle = '#ffcf5c';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.stroke();
    drawSparkle(ctx, cx, cy, 15, '#ff9d5c', state.now * 0.7);
    drawSparkle(ctx, cx, cy, 8, '#ffe9a3', -state.now * 0.7);
  }
  for (const gate of maze.gates) {
    if (!state.explored.has(cellKey(gate.x, gate.y))) continue;
    const { sx, sy } = cellToScreen(state, cam, gate.x, gate.y);
    drawGate(ctx, sx + cell / 2, sy + cell / 2, gate, theme);
  }

  // beacon (its pillar shows even through fog: the way out is marked)
  {
    const { sx, sy } = cellToScreen(state, cam, maze.beacon.x, maze.beacon.y);
    if (sx > -160 && sx < VIEW.worldWidth + 160 && sy > -380 && sy < VIEW.height + 80) {
      drawBeacon(ctx, sx + cell / 2, sy + cell / 2, state, theme);
    } else {
      // off-screen beacon compass at the viewport edge
      const bx = Math.max(34, Math.min(VIEW.worldWidth - 34, sx + cell / 2));
      const by = Math.max(44, Math.min(VIEW.height - 34, sy + cell / 2));
      ctx.fillStyle = 'rgba(10,20,28,0.72)';
      ctx.beginPath(); ctx.arc(bx, by, 21, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(bx, by, 21, 0, Math.PI * 2); ctx.stroke();
      drawSparkle(ctx, bx, by, 11, '#ffd76a', state.now);
      text(ctx, 'BEACON', bx, by + 32, { size: 11, color: '#ffd76a', weight: 'bold', align: 'center', font: 'Arial, sans-serif' });
    }
  }

  // walls: chunky blocks with a lit top edge, drawn over floor seams
  const wallHalf = 8;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      if (!state.explored.has(cellKey(x, y))) continue;
      const { sx, sy } = cellToScreen(state, cam, x, y);
      const wall = maze.walls[y * maze.cols + x];
      ctx.fillStyle = theme.wall;
      if (wall & NORTH) ctx.fillRect(sx - wallHalf, sy - wallHalf, cell + wallHalf * 2, wallHalf * 2);
      if (wall & SOUTH) ctx.fillRect(sx - wallHalf, sy + cell - wallHalf, cell + wallHalf * 2, wallHalf * 2);
      if (wall & WEST) ctx.fillRect(sx - wallHalf, sy - wallHalf, wallHalf * 2, cell + wallHalf * 2);
      if (wall & EAST) ctx.fillRect(sx + cell - wallHalf, sy - wallHalf, wallHalf * 2, cell + wallHalf * 2);
    }
  }
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      if (!state.explored.has(cellKey(x, y))) continue;
      const { sx, sy } = cellToScreen(state, cam, x, y);
      const wall = maze.walls[y * maze.cols + x];
      ctx.fillStyle = theme.wallTop;
      if (wall & NORTH) ctx.fillRect(sx - wallHalf, sy - wallHalf, cell + wallHalf * 2, 5);
      if (wall & SOUTH) ctx.fillRect(sx - wallHalf, sy + cell - wallHalf, cell + wallHalf * 2, 5);
      if (wall & WEST) ctx.fillRect(sx - wallHalf, sy - wallHalf, 5, cell + wallHalf * 2);
      if (wall & EAST) ctx.fillRect(sx + cell - wallHalf, sy - wallHalf, 5, cell + wallHalf * 2);
      ctx.fillStyle = theme.wallEdge;
      if (wall & NORTH) ctx.fillRect(sx - wallHalf, sy + wallHalf - 3, cell + wallHalf * 2, 3);
      if (wall & SOUTH) ctx.fillRect(sx - wallHalf, sy + cell + wallHalf - 3, cell + wallHalf * 2, 3);
    }
  }

  // wardens then Wren
  for (const warden of state.wardens) {
    if (!state.explored.has(cellKey(Math.round(warden.px), Math.round(warden.py)))) continue;
    const { sx, sy } = cellToScreen(state, cam, warden.px, warden.py);
    drawWarden(ctx, sx + cell / 2, sy + cell / 2, warden, theme, state.now);
  }
  {
    const { sx, sy } = cellToScreen(state, cam, state.player.px, state.player.py);
    drawWren(ctx, sx + cell / 2, sy + cell / 2, state, 1.06);
  }

  // lantern darkness: explored corridors stay faintly readable
  {
    const { sx, sy } = cellToScreen(state, cam, state.player.px, state.player.py);
    const cx = sx + cell / 2;
    const cy = sy + cell / 2;
    const radius = lanternRadius(state) * cell * 1.15;
    const dark = ctx.createRadialGradient(cx, cy, radius * 0.42, cx, cy, radius * 1.5);
    dark.addColorStop(0, 'rgba(3,10,16,0)');
    dark.addColorStop(0.62, 'rgba(3,10,16,0.08)');
    dark.addColorStop(1, 'rgba(3,10,16,0.34)');
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, VIEW.worldWidth, VIEW.height);
    const warm = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 0.9);
    warm.addColorStop(0, 'rgba(255,205,110,0.20)');
    warm.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, VIEW.worldWidth, VIEW.height);
  }

  // particles and floating score text
  for (const particle of state.particles) {
    const { sx, sy } = cellToScreen(state, cam, particle.x, particle.y);
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(sx + cell / 2, sy + cell / 2, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const floater of state.floaters) {
    const { sx, sy } = cellToScreen(state, cam, floater.x, floater.y);
    ctx.globalAlpha = Math.max(0, Math.min(1, floater.life));
    text(ctx, floater.text, sx + cell / 2, sy + 6 - (1.4 - floater.life) * 26, {
      size: 21, color: floater.color, weight: 'bold', align: 'center', font: 'Arial, sans-serif',
    });
  }
  ctx.globalAlpha = 1;

  // realm banner + toast
  if (state.bannerUntil > state.now && state.screen === 'play') {
    const alpha = Math.min(1, (state.bannerUntil - state.now) / 0.6);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(6,18,26,0.66)';
    rounded(ctx, VIEW.worldWidth / 2 - 300, 26, 600, 86, 16); ctx.fill();
    ctx.strokeStyle = theme.glow;
    ctx.lineWidth = 2;
    rounded(ctx, VIEW.worldWidth / 2 - 300, 26, 600, 86, 16); ctx.stroke();
    text(ctx, realm.name.toUpperCase(), VIEW.worldWidth / 2, 58, {
      size: 34, color: '#ffe9a3', weight: 'bold', align: 'center',
    });
    text(ctx, realm.epithet, VIEW.worldWidth / 2, 90, {
      size: 17, color: '#cfe8dd', align: 'center',
    });
    ctx.globalAlpha = 1;
  }
  if (state.message && state.message.until > state.now) {
    ctx.font = 'bold 19px Arial, sans-serif';
    const width = ctx.measureText(state.message.text).width + 44;
    ctx.fillStyle = 'rgba(6,18,26,0.82)';
    rounded(ctx, VIEW.worldWidth / 2 - width / 2, VIEW.height - 64, width, 42, 21); ctx.fill();
    ctx.strokeStyle = theme.glow;
    ctx.lineWidth = 1.8;
    rounded(ctx, VIEW.worldWidth / 2 - width / 2, VIEW.height - 64, width, 42, 21); ctx.stroke();
    text(ctx, state.message.text, VIEW.worldWidth / 2, VIEW.height - 42, {
      size: 19, color: '#fff3c4', weight: 'bold', align: 'center', font: 'Arial, sans-serif',
    });
  }
  ctx.restore();
}

function drawInkMap(ctx, state, x, y, w, h) {
  const { maze, realm } = state;
  const theme = realm.theme;
  ctx.fillStyle = '#e8d29a';
  rounded(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#a8843c';
  ctx.lineWidth = 2.4;
  rounded(ctx, x, y, w, h, 12); ctx.stroke();
  const pad = 14;
  const labelStrip = 30;
  const scale = Math.min((w - pad * 2) / maze.cols, (h - pad - labelStrip) / maze.rows);
  const ox = x + (w - scale * maze.cols) / 2;
  const oy = y + labelStrip + (h - labelStrip - pad - scale * maze.rows) / 2;
  // uninked parchment: faint dotted sea
  ctx.fillStyle = 'rgba(120,90,40,0.28)';
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      if (state.explored.has(cellKey(cx, cy))) continue;
      ctx.beginPath();
      ctx.arc(ox + (cx + 0.5) * scale, oy + (cy + 0.5) * scale, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // inked corridors
  for (const key of state.explored) {
    const [cx, cy] = key.split(',').map(Number);
    ctx.fillStyle = '#f7ecc4';
    ctx.fillRect(ox + cx * scale, oy + cy * scale, scale, scale);
  }
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = Math.max(1.6, scale * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const key of state.explored) {
    const [cx, cy] = key.split(',').map(Number);
    const wall = maze.walls[cy * maze.cols + cx];
    const px = ox + cx * scale;
    const py = oy + cy * scale;
    if (wall & NORTH) { ctx.moveTo(px, py); ctx.lineTo(px + scale, py); }
    if (wall & SOUTH) { ctx.moveTo(px, py + scale); ctx.lineTo(px + scale, py + scale); }
    if (wall & WEST) { ctx.moveTo(px, py); ctx.lineTo(px, py + scale); }
    if (wall & EAST) { ctx.moveTo(px + scale, py); ctx.lineTo(px + scale, py + scale); }
  }
  ctx.stroke();
  // golden thread on the map too
  if (threadIsLit(state)) {
    ctx.strokeStyle = '#d99413';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -state.now * 30;
    ctx.beginPath();
    state.thread.path.forEach((step, i) => {
      const px = ox + (step.x + 0.5) * scale;
      const py = oy + (step.y + 0.5) * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // gates, keys, wardens where inked
  for (const gate of maze.gates) {
    if (gate.open || !state.explored.has(cellKey(gate.x, gate.y))) continue;
    ctx.fillStyle = '#8a5a1e';
    ctx.fillRect(ox + gate.x * scale + 1.5, oy + gate.y * scale + 1.5, scale - 3, scale - 3);
  }
  for (const keyItem of maze.keys) {
    if (keyItem.taken || !state.explored.has(cellKey(keyItem.x, keyItem.y))) continue;
    drawBrassKey(ctx, ox + (keyItem.x + 0.5) * scale, oy + (keyItem.y + 0.5) * scale, 0.62, 0);
  }
  for (const warden of state.wardens) {
    const wx = Math.round(warden.px);
    const wy = Math.round(warden.py);
    if (!state.explored.has(cellKey(wx, wy))) continue;
    ctx.fillStyle = warden.mode === 'chase' ? '#e03131' : '#3a3f4a';
    ctx.beginPath();
    ctx.arc(ox + (warden.px + 0.5) * scale, oy + (warden.py + 0.5) * scale, scale * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ox + (warden.px + 0.42) * scale, oy + (warden.py + 0.46) * scale, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ox + (warden.px + 0.58) * scale, oy + (warden.py + 0.46) * scale, 1.7, 0, Math.PI * 2); ctx.fill();
  }
  // the beacon: always marked, pulsing gold star
  const bx = ox + (maze.beacon.x + 0.5) * scale;
  const by = oy + (maze.beacon.y + 0.5) * scale;
  ctx.strokeStyle = '#d99413';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(bx, by, scale * (0.52 + Math.sin(state.now * 3.4) * 0.1), 0, Math.PI * 2);
  ctx.stroke();
  drawSparkle(ctx, bx, by, scale * 0.46, '#e8a812', state.now * 0.9);
  // Wren
  const px = ox + (state.player.px + 0.5) * scale;
  const py = oy + (state.player.py + 0.5) * scale;
  ctx.fillStyle = '#ff7a59';
  ctx.beginPath(); ctx.arc(px, py, scale * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff8e6';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px, py, scale * 0.34, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'MAP INKED', x + 16, y + 20, {
    size: 13, color: '#7a5c22', weight: 'bold', font: 'Arial, sans-serif',
  });
  text(ctx, `${state.mapPercent}%`, x + w - 16, y + 20, {
    size: 17, color: '#7a5c22', weight: 'bold', align: 'right', font: 'Arial, sans-serif',
  });
}

function panelButton(ctx, state, id, x, y, w, h, label, sub, enabled = true) {
  const hover = state.hoverButton === id;
  ctx.fillStyle = !enabled ? 'rgba(90,70,40,0.35)' : hover ? '#8a5a1e' : '#6e4a22';
  rounded(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#d9b45c';
  ctx.lineWidth = 1.8;
  rounded(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, label, x + w / 2, y + (sub ? h / 2 - 10 : h / 2), {
    size: 17, color: enabled ? '#fff3c4' : '#cbb98d', weight: 'bold', align: 'center', font: 'Arial, sans-serif',
  });
  if (sub) {
    text(ctx, sub, x + w / 2, y + h / 2 + 13, {
      size: 12.5, color: '#e8d29a', align: 'center', font: 'Arial, sans-serif',
    });
  }
  if (enabled) state.buttons.push({ id, x, y, w, h });
}

function drawPanel(ctx, state) {
  const { realm, maze, player } = state;
  const theme = realm.theme;
  const x = VIEW.panelX;
  const w = VIEW.width - VIEW.panelX;
  const grad = ctx.createLinearGradient(x, 0, VIEW.width, VIEW.height);
  grad.addColorStop(0, '#f6e3b4');
  grad.addColorStop(1, '#e3c98d');
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, w, VIEW.height);
  ctx.fillStyle = '#a8843c';
  ctx.fillRect(x, 0, 5, VIEW.height);
  // parchment speckle
  for (let i = 0; i < 60; i += 1) {
    const hx = hashCell(i, 3, realm.seed);
    const hy = hashCell(9, i, realm.seed);
    ctx.fillStyle = 'rgba(140,105,50,0.16)';
    ctx.beginPath(); ctx.arc(x + hx * w, hy * VIEW.height, 1.8, 0, Math.PI * 2); ctx.fill();
  }

  text(ctx, 'THE DROWNED ATLAS', x + w / 2, 30, {
    size: 21, color: '#5a4310', weight: 'bold', align: 'center',
  });
  text(ctx, `${state.realmIndex + 1} of ${REALMS.length} · ${realm.name}`, x + w / 2, 58, {
    size: 18.5, color: theme.ink, weight: 'bold', align: 'center',
  });
  text(ctx, state.objectiveLabel, x + w / 2, 84, {
    size: 16, color: '#8a5a1e', align: 'center',
  });

  // timed and counted run, big enough to read at a glance
  ctx.fillStyle = 'rgba(255,248,220,0.75)';
  rounded(ctx, x + 18, 100, w - 36, 84, 12); ctx.fill();
  ctx.strokeStyle = '#b08d3e';
  ctx.lineWidth = 2;
  rounded(ctx, x + 18, 100, w - 36, 84, 12); ctx.stroke();
  text(ctx, 'TIME', x + 44, 122, { size: 13, color: '#8a6a2a', weight: 'bold', font: 'Arial, sans-serif' });
  text(ctx, formatClockTenths(state.time), x + 44, 154, {
    size: 40, color: state.time > maze.parSeconds ? '#b03a2e' : '#3d2c10',
    weight: 'bold', font: '"Courier New", monospace',
  });
  text(ctx, `par ${formatClock(maze.parSeconds)}`, x + 196, 122, {
    size: 14, color: '#8a6a2a', font: 'Arial, sans-serif',
  });
  text(ctx, 'STEPS', x + w - 118, 122, { size: 13, color: '#8a6a2a', weight: 'bold', font: 'Arial, sans-serif' });
  text(ctx, String(state.steps), x + w - 118, 154, {
    size: 40, color: '#3d2c10', weight: 'bold', font: '"Courier New", monospace',
  });
  if (state.penaltyFlash > state.now) {
    text(ctx, '+5s', x + 244, 154, { size: 24, color: '#e03131', weight: 'bold', font: 'Arial, sans-serif' });
  }

  // hearts, keys, ink stars
  for (let i = 0; i < 3; i += 1) drawHeart(ctx, x + 46 + i * 38, 212, 13, i < player.hearts);
  drawBrassKey(ctx, x + 188, 212, 1.05, 0);
  text(ctx, `× ${player.keysHeld}`, x + 212, 213, {
    size: 21, color: '#5a4310', weight: 'bold', font: 'Arial, sans-serif',
  });
  drawSparkle(ctx, x + 292, 212, 13, '#e8a812', state.now * 1.2);
  text(ctx, `× ${player.stars}`, x + 312, 213, {
    size: 21, color: '#5a4310', weight: 'bold', font: 'Arial, sans-serif',
  });
  if (player.rose) {
    drawSparkle(ctx, x + w - 34, 212, 12, '#ff7a59', -state.now);
  }

  // lantern oil: sprint burns it, darkness follows
  text(ctx, 'LANTERN OIL', x + 24, 244, { size: 12.5, color: '#8a6a2a', weight: 'bold', font: 'Arial, sans-serif' });
  ctx.fillStyle = 'rgba(90,67,16,0.25)';
  rounded(ctx, x + 118, 236, w - 142, 15, 7); ctx.fill();
  ctx.fillStyle = player.oil > 0.3 ? '#2ec4b6' : '#e03131';
  if (player.oil > 0.01) {
    rounded(ctx, x + 118, 236, Math.max(12, (w - 142) * player.oil), 15, 7); ctx.fill();
  }

  drawInkMap(ctx, state, x + 18, 264, w - 36, 292);

  panelButton(ctx, state, 'thread', x + 18, 568, 188, 52,
    'Golden thread', `H · ${THREAD_COST} ink stars`, player.stars >= THREAD_COST);
  panelButton(ctx, state, 'pause', x + 218, 568, 84, 52, 'Pause', 'P');
  panelButton(ctx, state, 'restart', x + 314, 568, 92, 52, 'Restart', 'R');
  text(ctx, 'WASD / arrows or click a corridor · Shift sprint', x + w / 2, 644, {
    size: 14.5, color: '#6e5638', align: 'center', font: 'Arial, sans-serif',
  });
  text(ctx, 'M sound · Esc atlas · wrong turns cost hearts', x + w / 2, 668, {
    size: 14.5, color: '#6e5638', align: 'center', font: 'Arial, sans-serif',
  });
  const best = state.progress.best[realm.id];
  text(ctx, best ? `Best ${formatClockTenths(best.time)} · ${best.steps} steps` : 'No best time yet — set one', x + w / 2, 696, {
    size: 15, color: '#8a5a1e', weight: 'bold', align: 'center', font: 'Arial, sans-serif',
  });
}

function drawAtlasScreen(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#0a2e3d');
  grad.addColorStop(0.55, '#0e3d3a');
  grad.addColorStop(1, '#06222b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // drowned stars and drifting motes
  for (let i = 0; i < 130; i += 1) {
    const hx = hashCell(i, 11, 42);
    const hy = hashCell(23, i, 42);
    ctx.globalAlpha = 0.25 + hx * 0.6;
    ctx.fillStyle = '#cfe8dd';
    ctx.beginPath();
    ctx.arc(hx * VIEW.width, hy * VIEW.height, 1.4 + hx * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // beacon beams behind the title
  for (const bx of [150, 1130]) {
    const beam = ctx.createLinearGradient(bx, 0, bx, 300);
    beam.addColorStop(0, 'rgba(255,215,106,0)');
    beam.addColorStop(1, 'rgba(255,215,106,0.28)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx - 8, 300); ctx.lineTo(bx - 46, 0); ctx.lineTo(bx + 46, 0); ctx.lineTo(bx + 8, 300);
    ctx.closePath(); ctx.fill();
  }
  text(ctx, 'THE DROWNED ATLAS', VIEW.width / 2, 74, {
    size: 58, color: '#ffe9a3', weight: 'bold', align: 'center',
  });
  text(ctx, 'Wren the cartographer relights the beacons of six sunken realms', VIEW.width / 2, 118, {
    size: 20, color: '#cfe8dd', align: 'center',
  });
  const totalStars = REALMS.reduce((sum, realm) => sum + (state.progress.best[realm.id]?.stars || 0), 0);
  text(ctx, `Atlas stars ${totalStars} / ${REALMS.length * 3}   ·   click a realm or press 1-6`, VIEW.width / 2, 150, {
    size: 17, color: '#ffd76a', weight: 'bold', align: 'center', font: 'Arial, sans-serif',
  });

  const cardW = 372;
  const cardH = 196;
  const gap = 26;
  const startX = (VIEW.width - cardW * 3 - gap * 2) / 2;
  REALMS.forEach((realm, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const cx = startX + col * (cardW + gap);
    const cy = 182 + row * (cardH + 24);
    const unlocked = index <= state.progress.unlocked;
    const best = state.progress.best[realm.id];
    const hover = state.hoverButton === `realm-${index}`;
    ctx.save();
    if (!unlocked) ctx.globalAlpha = 0.55;
    const cardGrad = ctx.createLinearGradient(cx, cy, cx, cy + cardH);
    cardGrad.addColorStop(0, realm.theme.floorAlt);
    cardGrad.addColorStop(1, realm.theme.deep);
    ctx.fillStyle = cardGrad;
    rounded(ctx, cx, cy, cardW, cardH, 18); ctx.fill();
    ctx.strokeStyle = hover && unlocked ? '#ffd76a' : realm.theme.wallTop;
    ctx.lineWidth = hover && unlocked ? 4 : 2.4;
    rounded(ctx, cx, cy, cardW, cardH, 18); ctx.stroke();
    // mini maze motif
    ctx.strokeStyle = realm.theme.wall;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const mx = cx + 26;
    const my = cy + 92;
    ctx.beginPath();
    ctx.moveTo(mx, my + 64); ctx.lineTo(mx, my); ctx.lineTo(mx + 58, my); ctx.lineTo(mx + 58, my + 40);
    ctx.lineTo(mx + 104, my + 40); ctx.lineTo(mx + 104, my + 84);
    ctx.moveTo(mx + 30, my + 64); ctx.lineTo(mx + 78, my + 64);
    ctx.stroke();
    drawSparkle(ctx, mx + 104, my + 84, 11, '#ffd76a', state.now + index);
    text(ctx, `${index + 1}. ${realm.name}`, cx + 24, cy + 34, {
      size: 25, color: '#fff3c4', weight: 'bold',
    });
    text(ctx, realm.epithet, cx + 24, cy + 64, { size: 16, color: '#cfe8dd' });
    text(ctx, `${realm.cols}×${realm.rows} · ${realm.wardens} warden${realm.wardens > 1 ? 's' : ''} · ${realm.gates} tide gate${realm.gates > 1 ? 's' : ''}`, cx + 150, cy + 106, {
      size: 15.5, color: '#e8f4ee', font: 'Arial, sans-serif',
    });
    if (best) {
      for (let s = 0; s < 3; s += 1) {
        drawSparkle(ctx, cx + 162 + s * 30, cy + 140, 12, s < best.stars ? '#ffd76a' : 'rgba(255,255,255,0.22)', 0.4);
      }
      text(ctx, `Best ${formatClockTenths(best.time)} · ${best.steps} steps`, cx + 150, cy + 172, {
        size: 15.5, color: '#ffd76a', weight: 'bold', font: 'Arial, sans-serif',
      });
    } else if (unlocked) {
      text(ctx, 'Beacon dark — relight it', cx + 150, cy + 146, {
        size: 16.5, color: '#ffd76a', weight: 'bold', font: 'Arial, sans-serif',
      });
    } else {
      text(ctx, 'Locked — relight the realm before', cx + 150, cy + 146, {
        size: 15, color: '#9db8ad', font: 'Arial, sans-serif',
      });
    }
    ctx.restore();
    if (unlocked) state.buttons.push({ id: `realm-${index}`, x: cx, y: cy, w: cardW, h: cardH });
  });

  // Wren presenting the atlas
  const savedPlayer = state.player;
  state.player = { ...savedPlayer, moving: false, facing: 'east', invulnUntil: 0 };
  drawWren(ctx, 108, 636, state, 1.5);
  state.player = savedPlayer;
  text(ctx, 'WASD / arrows / click to walk · Shift sprint (burns lantern oil) · H golden thread · P pause · R restart', VIEW.width / 2, 664, {
    size: 16.5, color: '#cfe8dd', align: 'center', font: 'Arial, sans-serif',
  });
  text(ctx, 'Ink stars buy the thread. Wardens cost hearts and seconds. The map fills as you walk.', VIEW.width / 2, 692, {
    size: 16.5, color: '#8fb8a8', align: 'center', font: 'Arial, sans-serif',
  });
}

function overlayPanel(ctx, state, title, subtitle, lines, buttons) {
  ctx.fillStyle = 'rgba(4,14,20,0.55)';
  ctx.fillRect(0, 0, VIEW.worldWidth, VIEW.height);
  const w = 560;
  const h = 380;
  const x = VIEW.worldWidth / 2 - w / 2;
  const y = VIEW.height / 2 - h / 2;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#f8e8bc');
  grad.addColorStop(1, '#e8cf96');
  ctx.fillStyle = grad;
  rounded(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#a8843c';
  ctx.lineWidth = 3;
  rounded(ctx, x, y, w, h, 22); ctx.stroke();
  text(ctx, title, VIEW.worldWidth / 2, y + 58, {
    size: title.length > 24 ? 31 : 40, color: '#5a4310', weight: 'bold', align: 'center',
  });
  text(ctx, subtitle, VIEW.worldWidth / 2, y + 100, {
    size: 18, color: '#8a5a1e', align: 'center',
  });
  lines.forEach((line, i) => {
    text(ctx, line, VIEW.worldWidth / 2, y + 148 + i * 34, {
      size: 20, color: '#3d2c10', weight: 'bold', align: 'center', font: 'Arial, sans-serif',
    });
  });
  const bw = 158;
  const totalW = bw * buttons.length + 16 * (buttons.length - 1);
  buttons.forEach((button, i) => {
    panelButton(ctx, state, button.id, VIEW.worldWidth / 2 - totalW / 2 + i * (bw + 16), y + h - 76, bw, 54, button.label, button.sub);
  });
  return { x, y, w, h };
}

function drawEndScreens(ctx, state) {
  if (state.screen === 'pause') {
    overlayPanel(ctx, state, 'PAUSED', `${state.realm.name} waits under the water`, [
      `Time ${formatClockTenths(state.time)} · ${state.steps} steps`,
      `Map inked ${state.mapPercent}% · ${state.player.stars} ink stars`,
    ], [
      { id: 'resume', label: 'Resume', sub: 'P' },
      { id: 'restart', label: 'Restart', sub: 'R' },
      { id: 'atlas', label: 'Atlas', sub: 'Esc' },
    ]);
  } else if (state.screen === 'win' || state.screen === 'campaign') {
    const result = state.result || { score: 0, stars: 1 };
    const box = overlayPanel(ctx, state,
      state.screen === 'campaign' ? 'THE ATLAS IS WHOLE' : `${state.realm.name.toUpperCase()} RELIT`,
      state.screen === 'campaign'
        ? 'Every road on the old coast joins up again.'
        : 'The beacon burns. The road home is on the map.',
      [
        `Time ${formatClockTenths(state.time)}  (par ${formatClock(state.maze.parSeconds)})`,
        `${state.steps} steps · map inked ${state.mapPercent}%`,
        `Score ${result.score}${result.newBest ? ' · NEW BEST' : ''}`,
      ], state.screen === 'campaign'
        ? [{ id: 'atlas', label: 'Atlas', sub: 'Enter' }, { id: 'restart', label: 'Replay', sub: 'R' }]
        : [
          { id: 'next', label: 'Next realm', sub: 'Enter' },
          { id: 'restart', label: 'Replay', sub: 'R' },
          { id: 'atlas', label: 'Atlas', sub: 'Esc' },
        ]);
    for (let s = 0; s < 3; s += 1) {
      const pop = 1 + Math.max(0, Math.sin(Math.min(Math.PI, (state.now - state.endedAt) * 2.2 - s * 0.35))) * 0.35;
      drawSparkle(ctx, VIEW.worldWidth / 2 + (s - 1) * 64, box.y + 268, 24 * pop,
        s < result.stars ? '#e8a812' : 'rgba(120,90,40,0.3)', state.now * 0.8 + s);
    }
  } else if (state.screen === 'fail') {
    overlayPanel(ctx, state, 'WASHED OUT', 'The wardens keep this page of the atlas… for now', [
      `Survived ${formatClockTenths(state.time)} · ${state.steps} steps`,
      `Map inked ${state.mapPercent}% before the tide took you`,
    ], [
      { id: 'restart', label: 'Try again', sub: 'R' },
      { id: 'atlas', label: 'Atlas', sub: 'Esc' },
    ]);
  }
}

export function drawGame(ctx, state) {
  state.buttons = [];
  if (state.screen === 'atlas') {
    drawAtlasScreen(ctx, state);
    return;
  }
  drawWorld(ctx, state);
  drawPanel(ctx, state);
  drawEndScreens(ctx, state);
}
