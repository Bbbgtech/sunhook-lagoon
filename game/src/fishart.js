// Sunhook Lagoon: procedural fish drawing. One painter for the lagoon, the
// catch card and the journal, so a species looks the same everywhere.
// Drawn facing right, centred on (0,0), `len` is nose to tail in pixels.

function bodyPath(ctx, len, h) {
  const nose = len * 0.5, tailBase = -len * 0.34;
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  ctx.bezierCurveTo(len * 0.28, -h * 0.62, -len * 0.05, -h * 0.58, tailBase, -h * 0.16);
  ctx.lineTo(tailBase, h * 0.16);
  ctx.bezierCurveTo(-len * 0.05, h * 0.58, len * 0.28, h * 0.62, nose, 0);
  ctx.closePath();
}

export function drawFish(ctx, species, len, opts = {}) {
  const { silhouette = false, wiggle = 0, alpha = 1 } = opts;
  const h = len * 0.42 / Math.sqrt(species.shape);
  const body = silhouette ? '#39525e' : species.body;
  const belly = silhouette ? '#39525e' : species.belly;
  const fin = silhouette ? '#2c4049' : species.fin;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.rotate(Math.sin(wiggle) * 0.05);

  // Tail fin, forked, wagging with the swim cycle.
  const wag = Math.sin(wiggle * 2.2) * len * 0.05;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.30, 0);
  ctx.quadraticCurveTo(-len * 0.52, -h * 0.62 + wag, -len * 0.56, -h * 0.66 + wag);
  ctx.quadraticCurveTo(-len * 0.44, wag * 0.4, -len * 0.56, h * 0.66 + wag);
  ctx.quadraticCurveTo(-len * 0.52, h * 0.62 + wag, -len * 0.30, 0);
  ctx.closePath(); ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -h * 0.44);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.92, -len * 0.22, -h * 0.40);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.52, len * 0.16, -h * 0.44);
  ctx.closePath(); ctx.fill();

  // Body with a pale belly gradient.
  bodyPath(ctx, len, h);
  const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad; ctx.fill();

  // Pattern, clipped to the body.
  if (!silhouette) {
    ctx.save();
    bodyPath(ctx, len, h); ctx.clip();
    ctx.fillStyle = fin;
    if (species.pattern === 'stripes') {
      ctx.globalAlpha = alpha * 0.55;
      for (let i = 0; i < 4; i++) {
        const x = len * (0.22 - i * 0.16);
        ctx.beginPath();
        ctx.ellipse(x, 0, len * 0.035, h * 0.62, 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'spots') {
      ctx.globalAlpha = alpha * 0.5;
      const spots = [[0.18,-0.2],[0.02,0.12],[-0.14,-0.24],[-0.2,0.2],[0.3,0.14],[-0.02,-0.34],[0.12,0.32]];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(len * sx, h * sy, len * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'band') {
      ctx.globalAlpha = alpha * 0.75;
      ctx.beginPath();
      ctx.ellipse(len * 0.05, 0, len * 0.07, h * 0.66, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gill curve.
    ctx.globalAlpha = alpha * 0.35;
    ctx.strokeStyle = fin; ctx.lineWidth = Math.max(1.5, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.30, 0, h * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.restore();
  }

  // Pectoral fin.
  ctx.fillStyle = fin;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, h * 0.10);
  ctx.quadraticCurveTo(len * 0.02, h * 0.52, -len * 0.06, h * 0.48);
  ctx.quadraticCurveTo(len * 0.04, h * 0.16, len * 0.16, h * 0.10);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = alpha;

  // Eye and mouth.
  if (!silhouette) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, len * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#12303c';
    ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.14, len * 0.026, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.385, -h * 0.17, len * 0.010, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(18,48,60,0.55)';
    ctx.lineWidth = Math.max(1.5, len * 0.010);
    ctx.beginPath();
    ctx.arc(len * 0.47, h * 0.06, len * 0.035, 0.4, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

// Small helper: paint a species into a fresh canvas element (journal, cards).
export function fishCanvas(species, w = 220, h = 110, silhouette = false) {
  const c = document.createElement('canvas');
  c.width = w * 2; c.height = h * 2;
  c.style.width = w + 'px'; c.style.height = h + 'px';
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(w / 2, h / 2);
  drawFish(ctx, species, Math.min(w * 0.82, h * 1.9), { silhouette, wiggle: 0.6 });
  return c;
}
