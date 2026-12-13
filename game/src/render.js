// Sunhook Lagoon: scene painter. Bright daylight lagoon, wooden pier, a
// hand drawn angler, visible underwater life. Everything is canvas shapes,
// no images. Coordinates are fractions of the canvas so it scales cleanly.

import { drawFish } from './fishart.js';

export function layout(W, H) {
  return {
    horizon: H * 0.355,
    deckY: H * 0.665,
    anglerX: W * 0.20,
    pierEnd: W * 0.345,
    zones: [
      { x: W * 0.475, y: H * 0.700, rx: W * 0.075 },
      { x: W * 0.655, y: H * 0.590, rx: W * 0.068 },
      { x: W * 0.835, y: H * 0.495, rx: W * 0.060 },
    ],
  };
}

export function rodTip(W, H, bend = 0, swing = 0) {
  const L = layout(W, H);
  const handX = L.anglerX + W * 0.045, handY = L.deckY - H * 0.205;
  const len = Math.min(W, H * 1.6) * 0.34;
  const angle = -0.72 - swing * 0.9 + bend * 0.38;
  return {
    handX, handY,
    x: handX + Math.cos(angle) * len,
    y: handY + Math.sin(angle) * len + bend * H * 0.05,
    len, angle,
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawScene(ctx, W, H, view) {
  const L = layout(W, H);
  const { phase, spot, time } = view;
  const u = Math.max(0.55, Math.min(W / 1100, H / 800, 1)); // design unit, floored for portrait phones

  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, L.horizon * 1.15);
  sky.addColorStop(0, phase.sky[0]); sky.addColorStop(1, phase.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, L.horizon + 2);

  // Sun with a soft halo, travelling across the sky with the day phase.
  const sunX = W * (0.14 + phase.sun * 0.72);
  const sunY = H * (0.30 - Math.sin(phase.sun * Math.PI) * 0.20);
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150 * u + 40);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(0.25, 'rgba(255,220,130,0.45)');
  halo.addColorStop(1, 'rgba(255,220,130,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(sunX, sunY, 150 * u + 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34 * u + 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath(); ctx.arc(sunX, sunY, 27 * u + 6, 0, Math.PI * 2); ctx.fill();

  drawClouds(ctx, W, H, time, u);
  drawBirds(ctx, W, H, time, u);
  drawIslands(ctx, W, H, L, spot, u);

  // Water body
  const water = ctx.createLinearGradient(0, L.horizon, 0, H);
  water.addColorStop(0, phase.water[0]);
  water.addColorStop(0.45, phase.water[1]);
  water.addColorStop(1, '#065a78');
  ctx.fillStyle = water;
  ctx.fillRect(0, L.horizon, W, H - L.horizon);

  // Sun glitter path on the surface.
  ctx.save();
  ctx.globalAlpha = 0.20;
  ctx.fillStyle = '#fff7cf';
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    const y = L.horizon + 8 + t * H * 0.30;
    const wob = Math.sin(time * 1.6 + i * 1.7) * 14 * u;
    const w = (18 + t * 90) * u * (0.6 + 0.4 * Math.sin(i * 3.1 + time * 2));
    rr(ctx, sunX + wob - w / 2, y, w, 3.5 * u + 1, 3);
    ctx.fill();
  }
  ctx.restore();

  // Underwater light rays
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#eaffff';
  for (let i = 0; i < 5; i++) {
    const x = W * (0.38 + i * 0.15) + Math.sin(time * 0.4 + i) * 12 * u;
    ctx.beginPath();
    ctx.moveTo(x, L.horizon);
    ctx.lineTo(x + 46 * u, L.horizon);
    ctx.lineTo(x + 130 * u, H);
    ctx.lineTo(x + 30 * u, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  drawSeabed(ctx, W, H, L, spot, u, time);

  // Ambient fish swimming under the surface, clearly visible.
  for (const f of view.ambient) {
    ctx.save();
    ctx.translate(f.x * W, f.y * H + Math.sin(time * 1.4 + f.phase) * 4 * u);
    if (f.dir < 0) ctx.scale(-1, 1);
    drawFish(ctx, f.species, f.len * u + 26, { wiggle: time * 5 + f.phase, alpha: 0.92 });
    ctx.restore();
  }

  // The fish coming to inspect the bait, drawn bigger and nearer.
  if (view.approach) {
    const a = view.approach;
    ctx.save();
    ctx.translate(a.x, a.y);
    if (a.dir < 0) ctx.scale(-1, 1);
    ctx.rotate(a.tilt || 0);
    drawFish(ctx, a.species, a.len, { wiggle: time * 6 });
    ctx.restore();
  }

  // Surface wave lines
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(1.4, 2 * u);
  ctx.lineCap = 'round';
  for (let row = 0; row < 7; row++) {
    const y = L.horizon + (row + 0.7) * (H - L.horizon) / 8.2;
    for (let i = 0; i < 6; i++) {
      const x = ((i * 0.19 + row * 0.07 + time * 0.008 * (row % 2 ? 1 : -1)) % 1.15) * W;
      const w = (26 + row * 9) * u;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + w / 2, y - 4 * u, x + w, y);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Cast zone rings, shown while aiming so distance is a real choice.
  if (view.showZones) {
    const names = ['NEAR', 'MID', 'FAR'];
    L.zones.forEach((z, i) => {
      const active = view.activeZone === i;
      ctx.save();
      ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,0.55)';
      ctx.lineWidth = active ? 4 : 2.5;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -time * 22;
      ctx.beginPath();
      ctx.ellipse(z.x, z.y, z.rx, z.rx * 0.30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = active ? '#ffffff' : 'rgba(255,255,255,0.8)';
      ctx.font = `800 ${Math.max(12, 15 * u)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,60,80,0.6)'; ctx.shadowBlur = 5;
      ctx.fillText(names[i], z.x, z.y + z.rx * 0.30 + 20 * u);
      ctx.restore();
    });
  }

  drawPier(ctx, W, H, L, spot, u, time);
  drawAngler(ctx, W, H, L, view, u, time);

  // Line, bobber and hooked fish sit on top of everything.
  const tip = rodTip(W, H, view.rodBend, view.castSwing);
  if (view.lineTo) {
    const t = view.lineTo;
    const sag = view.lineSag ?? 0.16;
    const mx = (tip.x + t.x) / 2, my = Math.max(tip.y, t.y) + Math.abs(t.x - tip.x) * sag * 0.35;
    ctx.save();
    ctx.strokeStyle = view.lineColor || 'rgba(255,255,255,0.92)';
    ctx.lineWidth = Math.max(1.6, 2.4 * u);
    ctx.shadowColor = 'rgba(0,50,70,0.45)'; ctx.shadowBlur = 3;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(mx, my, t.x, t.y);
    ctx.stroke();
    ctx.restore();
  }

  if (view.bobber) {
    const b = view.bobber;
    const bobY = b.y + Math.sin(time * 2.4) * 3 * u + (b.dip || 0);
    // ripple rings
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const p = ((time * 0.55 + i / 3) % 1);
      ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - p)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(b.x, bobY + 6 * u, (14 + p * 46) * u + 6, (5 + p * 15) * u + 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // bobber: red top, white bottom, little stem
    const r = 11 * u + 4;
    ctx.save();
    ctx.translate(b.x, bobY);
    ctx.rotate(Math.sin(time * 2.4) * 0.12);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-r, -1.5, r * 2, 3);
    ctx.strokeStyle = '#8f1d2c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, -r - 12 * u); ctx.stroke();
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath(); ctx.arc(0, -r - 14 * u, 4.5 * u + 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  if (view.hooked) {
    const f = view.hooked;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle || 0);
    if (f.dir < 0) ctx.scale(-1, 1);
    drawFish(ctx, f.species, f.len, { wiggle: time * 11 });
    ctx.restore();
    // white water churn around a fighting fish near the surface
    if (f.churn) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 10; i++) {
        const a = (i / 14) * Math.PI * 2 + time * 3;
        const rad = (0.30 + 0.10 * Math.sin(time * 7 + i * 2.4)) * f.len;
        ctx.beginPath();
        ctx.ellipse(f.x + Math.cos(a) * rad, f.y + f.len * 0.16 + Math.sin(a) * rad * 0.24,
          (5 + 3.5 * Math.sin(i * 3.7 + time * 9)) * u + 2, 3.4 * u + 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Splash particles
  for (const p of view.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color || '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Bite exclamation, big and unmissable.
  if (view.biteMark) {
    const b = view.biteMark;
    const pop = 1 + Math.sin(time * 18) * 0.10;
    ctx.save();
    ctx.translate(b.x, b.y - 58 * u);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#e63946';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 27 * u + 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${44 * u + 14}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 3);
    ctx.restore();
  }
}

function drawClouds(ctx, W, H, time, u) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const clouds = [[0.16, 0.10, 1.0], [0.44, 0.06, 0.75], [0.68, 0.13, 1.15], [0.90, 0.07, 0.8]];
  for (const [cx, cy, s] of clouds) {
    const x = (((cx + time * 0.004) % 1.2) - 0.1) * W;
    const y = cy * H;
    const r = 30 * u * s + 10;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.9, r * 0.62, 0, 0, Math.PI * 2);
    ctx.ellipse(x - r * 0.9, y + r * 0.18, r * 1.1, r * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(x + r * 0.95, y + r * 0.15, r * 1.2, r * 0.52, 0, 0, Math.PI * 2);
    ctx.ellipse(x + r * 0.1, y - r * 0.42, r * 1.05, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBirds(ctx, W, H, time, u) {
  ctx.save();
  ctx.strokeStyle = 'rgba(20,70,90,0.65)';
  ctx.lineWidth = Math.max(1.6, 2.4 * u);
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const x = ((0.55 + i * 0.09 + time * 0.012) % 1.1) * W;
    const y = H * (0.13 + (i % 3) * 0.035) + Math.sin(time * 2 + i * 2) * 4;
    const w = (11 + (i % 2) * 4) * u + 5;
    const flap = Math.sin(time * 7 + i * 1.6) * 0.45;
    ctx.beginPath();
    ctx.moveTo(x - w, y + flap * w * 0.4);
    ctx.quadraticCurveTo(x - w * 0.4, y - w * 0.35, x, y);
    ctx.quadraticCurveTo(x + w * 0.4, y - w * 0.35, x + w, y + flap * w * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIslands(ctx, W, H, L, spot, u) {
  // Far island chain on the horizon.
  ctx.save();
  ctx.fillStyle = '#3f9e8f';
  ctx.beginPath();
  ctx.moveTo(W * 0.52, L.horizon);
  ctx.quadraticCurveTo(W * 0.62, L.horizon - H * 0.075, W * 0.74, L.horizon);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f8a7a';
  ctx.beginPath();
  ctx.moveTo(W * 0.78, L.horizon);
  ctx.quadraticCurveTo(W * 0.88, L.horizon - H * 0.055, W * 1.0, L.horizon);
  ctx.closePath(); ctx.fill();
  // Palm silhouettes on the far island.
  ctx.strokeStyle = '#20705f';
  ctx.lineWidth = Math.max(2, 3.4 * u);
  ctx.lineCap = 'round';
  for (const px of [0.60, 0.66, 0.87]) {
    const bx = W * px, by = L.horizon - H * 0.045;
    ctx.beginPath(); ctx.moveTo(bx, by + H * 0.045);
    ctx.quadraticCurveTo(bx + 6 * u, by, bx + 12 * u, by - H * 0.028); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = -2.6 + i * 0.62;
      ctx.beginPath();
      ctx.moveTo(bx + 12 * u, by - H * 0.028);
      ctx.quadraticCurveTo(bx + 12 * u + Math.cos(a) * 22 * u, by - H * 0.028 + Math.sin(a) * 16 * u,
        bx + 12 * u + Math.cos(a) * 34 * u, by - H * 0.028 + Math.sin(a) * 22 * u + 10 * u);
      ctx.stroke();
    }
  }
  // Left headland behind the pier.
  ctx.fillStyle = '#35a184';
  ctx.beginPath();
  ctx.moveTo(0, L.horizon);
  ctx.quadraticCurveTo(W * 0.10, L.horizon - H * 0.11, W * 0.30, L.horizon);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b8a6e';
  for (let i = 0; i < 7; i++) {
    const x = W * (0.015 + i * 0.038);
    const y = L.horizon - H * (0.035 + Math.sin(i * 1.9) * 0.02 + 0.03);
    ctx.beginPath(); ctx.arc(x, y, (20 + (i % 3) * 7) * u + 8, 0, Math.PI * 2); ctx.fill();
  }
  if (spot === 'channel') {
    // A small sailboat far out in the channel.
    const bx = W * 0.70, by = L.horizon + H * 0.012;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(bx, by - 52 * u); ctx.lineTo(bx, by); ctx.lineTo(bx + 34 * u, by);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(bx - 4 * u, by - 42 * u); ctx.lineTo(bx - 4 * u, by); ctx.lineTo(bx - 26 * u, by);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8f4b2f';
    ctx.fillRect(bx - 30 * u, by, 68 * u, 8 * u);
  }
  ctx.restore();
}

function drawSeabed(ctx, W, H, L, spot, u, time) {
  // Sandy floor with coral gardens, brighter at the pier, deeper in channel.
  const floorY = spot === 'channel' ? H * 1.02 : H * 0.965;
  ctx.save();
  const sand = ctx.createLinearGradient(0, floorY - H * 0.10, 0, H);
  sand.addColorStop(0, 'rgba(246,225,168,0)');
  sand.addColorStop(1, spot === 'channel' ? 'rgba(214,196,150,0.85)' : 'rgba(246,225,168,0.95)');
  ctx.fillStyle = sand;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, floorY - H * 0.04);
  for (let i = 0; i <= 8; i++) {
    ctx.lineTo(W * i / 8, floorY - H * 0.04 + Math.sin(i * 1.7) * H * 0.012);
  }
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();

  // Coral clusters: branching strokes and fans in warm colours.
  const corals = spot === 'channel'
    ? [[0.42, '#ff8c69'], [0.90, '#ff6b9d']]
    : [[0.40, '#ff6b9d'], [0.55, '#ff9f45'], [0.72, '#ff6b9d'], [0.88, '#ffa62b'], [0.63, '#2ec4b6']];
  for (const [cx, color] of corals) {
    const bx = W * cx, by = H * 0.985;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (let b = -2; b <= 2; b++) {
      ctx.lineWidth = (7 - Math.abs(b)) * u + 2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + b * 16 * u, by - 34 * u, bx + b * 26 * u + Math.sin(time + b) * 2, by - (52 - Math.abs(b) * 9) * u);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(bx + b * 26 * u, by - (52 - Math.abs(b) * 9) * u, 5.5 * u + 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Seaweed ribbons
  ctx.strokeStyle = 'rgba(24,140,90,0.85)';
  for (let i = 0; i < 9; i++) {
    const bx = W * (0.36 + i * 0.075);
    ctx.lineWidth = 5 * u + 2;
    ctx.beginPath();
    ctx.moveTo(bx, H * 0.99);
    ctx.bezierCurveTo(bx + Math.sin(time * 1.2 + i) * 14 * u, H * 0.94,
      bx - Math.sin(time + i * 2) * 12 * u, H * 0.90, bx + Math.sin(time * 0.9 + i) * 16 * u, H * 0.865);
    ctx.stroke();
  }
  // Starfish and shells on the sand
  ctx.fillStyle = '#ff9f45';
  for (const sx of [0.48, 0.80]) {
    const cx = W * sx, cy = H * 0.972, r = 13 * u + 5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2;
      const rad = i % 2 ? r * 0.45 : r;
      const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad * 0.6;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  }
  if (spot === 'mangrove') {
    // Mangrove roots arching into the water on the right.
    ctx.strokeStyle = '#6e4a2f';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const bx = W * (0.86 + i * 0.028);
      ctx.lineWidth = (8 - i * 0.7) * u + 3;
      ctx.beginPath();
      ctx.moveTo(bx + W * 0.05, H * 0.40);
      ctx.quadraticCurveTo(bx, H * 0.58, bx - W * 0.015, H * 0.86);
      ctx.stroke();
    }
    ctx.fillStyle = '#2b8a6e';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(W * (0.90 + i * 0.03), H * (0.36 - (i % 2) * 0.035), (34 - i * 3) * u + 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPier(ctx, W, H, L, spot, u, time) {
  ctx.save();
  // Posts going into the water, with a soft reflection shadow.
  ctx.fillStyle = 'rgba(6,70,90,0.35)';
  ctx.beginPath();
  ctx.ellipse(L.pierEnd * 0.55, L.deckY + H * 0.16, L.pierEnd * 0.62, H * 0.035, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5230';
  for (const px of [0.03, 0.13, 0.23, 0.305]) {
    ctx.fillRect(W * px, L.deckY, 15 * u + 5, H * 0.30);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(W * px, L.deckY + H * 0.10 + Math.sin(time * 2 + px * 20) * 2, 15 * u + 5, 4);
    ctx.fillStyle = '#7a5230';
  }
  // Deck planks
  const deckH = 20 * u + 7;
  for (let i = 0; i < 9; i++) {
    const x = (L.pierEnd / 9) * i;
    ctx.fillStyle = i % 2 ? '#a9713f' : '#b97f47';
    ctx.fillRect(x, L.deckY - deckH, L.pierEnd / 9 - 2, deckH);
    ctx.fillStyle = 'rgba(90,55,25,0.5)';
    ctx.fillRect(x, L.deckY - 4, L.pierEnd / 9 - 2, 3);
  }
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(0, L.deckY, L.pierEnd, 8 * u + 3);

  // Bucket with a caught fish tail sticking out, crate, coiled rope.
  const bx = W * 0.055, by = L.deckY - deckH;
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(bx - 24 * u, by - 40 * u);
  ctx.lineTo(bx + 24 * u, by - 40 * u);
  ctx.lineTo(bx + 18 * u, by);
  ctx.lineTo(bx - 18 * u, by);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx - 24 * u, by - 40 * u, 48 * u, 7 * u);
  ctx.fillStyle = '#22b8e6';
  ctx.beginPath();
  ctx.moveTo(bx + 4 * u, by - 40 * u);
  ctx.lineTo(bx + 22 * u, by - 62 * u);
  ctx.lineTo(bx + 26 * u, by - 38 * u);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#c98d54';
  ctx.fillRect(W * 0.245, by - 44 * u, 52 * u, 44 * u);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3 * u + 1;
  ctx.strokeRect(W * 0.245, by - 44 * u, 52 * u, 44 * u);
  ctx.beginPath();
  ctx.moveTo(W * 0.245, by - 44 * u); ctx.lineTo(W * 0.245 + 52 * u, by);
  ctx.moveTo(W * 0.245 + 52 * u, by - 44 * u); ctx.lineTo(W * 0.245, by);
  ctx.stroke();

  ctx.strokeStyle = '#e8d8a8'; ctx.lineWidth = 5 * u + 2;
  ctx.beginPath(); ctx.ellipse(W * 0.205, by - 4 * u, 26 * u, 8 * u, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(W * 0.205, by - 9 * u, 19 * u, 6 * u, 0, 0, Math.PI * 2); ctx.stroke();

  // Lantern post at the end of the pier (unlit by day, a landmark).
  const lx = L.pierEnd - 14 * u;
  ctx.fillStyle = '#6e4a2f';
  ctx.fillRect(lx, L.deckY - deckH - 92 * u, 8 * u + 3, 92 * u);
  ctx.fillStyle = '#ffcf3f';
  rr(ctx, lx - 9 * u, L.deckY - deckH - 122 * u, 26 * u, 32 * u, 5 * u); ctx.fill();
  ctx.strokeStyle = '#6e4a2f'; ctx.lineWidth = 3;
  rr(ctx, lx - 9 * u, L.deckY - deckH - 122 * u, 26 * u, 32 * u, 5 * u); ctx.stroke();
  ctx.fillStyle = '#6e4a2f';
  ctx.beginPath();
  ctx.moveTo(lx - 13 * u, L.deckY - deckH - 122 * u);
  ctx.lineTo(lx + 4 * u, L.deckY - deckH - 138 * u);
  ctx.lineTo(lx + 21 * u, L.deckY - deckH - 122 * u);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawAngler(ctx, W, H, L, view, u, time) {
  const x = L.anglerX;
  const feetY = L.deckY - (20 * u + 7);
  const s = u * 1.16 + 0.30; // character scale
  const bob = Math.sin(time * 1.8) * 2.2 * s;
  const lean = view.rodBend * 0.16 + (view.castSwing || 0) * -0.10;
  ctx.save();
  ctx.translate(x, feetY);
  // shadow
  ctx.fillStyle = 'rgba(60,35,10,0.30)';
  ctx.beginPath(); ctx.ellipse(6 * s, 3, 44 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();

  // Legs and sandals
  ctx.strokeStyle = '#8a5a3b'; ctx.lineCap = 'round';
  ctx.lineWidth = 13 * s;
  ctx.beginPath(); ctx.moveTo(-6 * s, -52 * s); ctx.lineTo(-13 * s, -4 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12 * s, -52 * s); ctx.lineTo(22 * s, -4 * s); ctx.stroke();
  ctx.fillStyle = '#e63946';
  rr(ctx, -26 * s, -8 * s, 26 * s, 8 * s, 4 * s); ctx.fill();
  rr(ctx, 12 * s, -8 * s, 28 * s, 8 * s, 4 * s); ctx.fill();

  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(lean);
  // Shorts
  ctx.fillStyle = '#ff8c42';
  rr(ctx, -20 * s, -84 * s, 44 * s, 38 * s, 8 * s); ctx.fill();
  ctx.fillStyle = '#e56f2a';
  ctx.fillRect(-20 * s, -56 * s, 44 * s, 6 * s);
  // Torso: teal shirt with a cream stripe
  ctx.fillStyle = '#0e9aa7';
  rr(ctx, -22 * s, -140 * s, 48 * s, 62 * s, 14 * s); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(-22 * s, -104 * s, 48 * s, 10 * s);
  // Head
  ctx.fillStyle = '#a06844';
  ctx.beginPath(); ctx.arc(4 * s, -162 * s, 24 * s, 0, Math.PI * 2); ctx.fill();
  // Smile and eye, looking toward the water
  ctx.strokeStyle = '#5e3a22'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.arc(14 * s, -154 * s, 9 * s, 0.25, 1.5); ctx.stroke();
  ctx.fillStyle = '#2b1a10';
  ctx.beginPath(); ctx.arc(16 * s, -166 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,140,120,0.55)';
  ctx.beginPath(); ctx.arc(8 * s, -152 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
  // Straw hat
  ctx.fillStyle = '#f2d38a';
  ctx.beginPath(); ctx.ellipse(2 * s, -182 * s, 40 * s, 10 * s, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2 * s, -190 * s, 23 * s, 15 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.fillRect(-21 * s, -188 * s, 46 * s, 7 * s);

  // Arms reaching to the rod grip
  const tip = rodTip(W, H, view.rodBend, view.castSwing);
  const gripX = (tip.handX - x) / 1, gripY = (tip.handY - feetY);
  ctx.strokeStyle = '#a06844'; ctx.lineWidth = 12 * s;
  ctx.beginPath();
  ctx.moveTo(16 * s, -128 * s);
  ctx.quadraticCurveTo(38 * s, -118 * s, gripX - 6 * s, gripY + 4 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10 * s, -116 * s);
  ctx.quadraticCurveTo(34 * s, -100 * s, gripX + 10 * s, gripY + 12 * s);
  ctx.stroke();
  // Sleeves
  ctx.strokeStyle = '#0e9aa7'; ctx.lineWidth = 15 * s;
  ctx.beginPath(); ctx.moveTo(16 * s, -128 * s); ctx.lineTo(28 * s, -122 * s); ctx.stroke();
  ctx.restore();

  // Rod: butt, blank curving with bend, guides, reel
  const tip2 = rodTip(W, H, view.rodBend, view.castSwing);
  const buttX = tip2.handX - x - Math.cos(tip2.angle) * 34 * s;
  const buttY = tip2.handY - feetY - Math.sin(tip2.angle) * 34 * s;
  const ctrlX = tip2.handX - x + Math.cos(tip2.angle) * tip2.len * 0.55;
  const ctrlY = tip2.handY - feetY + Math.sin(tip2.angle) * tip2.len * 0.55 - view.rodBend * 26 * s;
  ctx.strokeStyle = '#5e3a22'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(buttX, buttY); ctx.lineTo(tip2.handX - x + 14 * s, tip2.handY - feetY + 6 * s); ctx.stroke();
  ctx.strokeStyle = '#174a5e'; ctx.lineWidth = 4.5 * s;
  ctx.beginPath();
  ctx.moveTo(tip2.handX - x, tip2.handY - feetY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tip2.x - x, tip2.y - feetY);
  ctx.stroke();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.4 * s;
  for (const t of [0.35, 0.6, 0.82]) {
    const gx = (1 - t) * (1 - t) * (tip2.handX - x) + 2 * (1 - t) * t * ctrlX + t * t * (tip2.x - x);
    const gy = (1 - t) * (1 - t) * (tip2.handY - feetY) + 2 * (1 - t) * t * ctrlY + t * t * (tip2.y - feetY);
    ctx.beginPath(); ctx.arc(gx, gy + 4 * s, 3.1 * s, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel
  const reelX = tip2.handX - x + 16 * s, reelY = tip2.handY - feetY + 16 * s;
  ctx.fillStyle = '#e8eef2';
  ctx.beginPath(); ctx.arc(reelX, reelY, 11 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a8a94'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.arc(reelX, reelY, 11 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(reelX, reelY, 4.5 * s, 0, Math.PI * 2); ctx.fill();
  const crankA = view.reelAngle || 0;
  ctx.strokeStyle = '#5e6a72'; ctx.lineWidth = 3.5 * s;
  ctx.beginPath();
  ctx.moveTo(reelX, reelY);
  ctx.lineTo(reelX + Math.cos(crankA) * 15 * s, reelY + Math.sin(crankA) * 15 * s);
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(reelX + Math.cos(crankA) * 17 * s, reelY + Math.sin(crankA) * 17 * s, 4.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
