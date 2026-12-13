// Sunhook Lagoon: DOM interface. HUD, spot cards, catch log, journal,
// tackle shop, prompts and the multi purpose gauge.

import { PHASES, SPOTS, SPECIES, TACKLE, RARITY_COLORS } from './data.js';
import { todayValue } from './state.js';
import { fishCanvas } from './fishart.js';

const $ = (id) => document.getElementById(id);

export const el = {
  phaseLabel: $('phaseLabel'), phaseHint: $('phaseHint'), daySun: $('daySun'),
  coinCount: $('coinCount'), todayCount: $('todayCount'), todayValue: $('todayValue'),
  spots: $('spots'), catchLogList: $('catchLogList'), catchLogTotal: $('catchLogTotal'),
  promptTitle: $('promptTitle'), promptText: $('promptText'),
  gaugeBox: $('gaugeBox'), gaugeLabel: $('gaugeLabel'), gaugeTrack: $('gaugeTrack'),
  gaugeFill: $('gaugeFill'), gaugeNeedle: $('gaugeNeedle'), gaugeScale: $('gaugeScale'),
  actionBtn: $('actionBtn'), actionBtnLabel: $('actionBtnLabel'), actionBtnSub: $('actionBtnSub'),
  toast: $('toast'),
};

let toastTimer = null;
export function toast(message, ms = 2600) {
  el.toast.textContent = message;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add('hidden'), ms);
}

export function setPrompt(title, text, alert = false) {
  el.promptTitle.textContent = title;
  el.promptTitle.classList.toggle('alert', alert);
  el.promptText.textContent = text;
}

export function setAction(label, sub, enabled = true) {
  el.actionBtnLabel.textContent = label;
  el.actionBtnSub.textContent = sub;
  el.actionBtn.disabled = !enabled;
}

// Gauge modes: 'power' (cast needle + zones), 'tension', 'progress', 'bite'
export function setGaugeMode(mode, label, scaleLabels) {
  el.gaugeTrack.className = mode === 'power' ? '' : mode === 'bite' ? 'progress' : mode;
  el.gaugeLabel.textContent = label;
  el.gaugeScale.innerHTML = scaleLabels.map((s) => `<span>${s}</span>`).join('');
  el.gaugeBox.classList.remove('surging');
}
export function setGaugeValue(fraction) {
  const pct = Math.max(0, Math.min(1, fraction)) * 100;
  el.gaugeFill.style.width = pct + '%';
  el.gaugeNeedle.style.left = pct + '%';
}
export function setCastZones(centers, halfWidth) {
  const zones = el.gaugeTrack.querySelectorAll('.gauge-zone');
  centers.forEach((center, i) => {
    const z = zones[i];
    if (!z) return;
    z.style.left = ((center - halfWidth) * 100) + '%';
    z.style.width = (halfWidth * 2 * 100) + '%';
  });
}
export function setSurging(on) { el.gaugeBox.classList.toggle('surging', on); }

export function refreshHud(state) {
  const phase = PHASES[state.phaseIndex];
  const spot = SPOTS.find((s) => s.id === state.spot);
  el.phaseLabel.textContent = `${phase.name} at ${spot.name}`;
  el.phaseHint.textContent = phase.hint;
  el.daySun.style.left = (6 + state.phaseIndex * 22) + '%';
  el.coinCount.textContent = state.coins.toLocaleString('en-US');
  el.todayCount.textContent = `${state.today.length} fish`;
  el.todayValue.textContent = `${todayValue(state).toLocaleString('en-US')} coins today`;
  refreshLog(state);
}

function refreshLog(state) {
  if (!state.today.length) {
    el.catchLogList.innerHTML = '<div class="log-empty">Nothing yet. The lagoon is waiting for your first cast.</div>';
  } else {
    el.catchLogList.innerHTML = state.today.slice(0, 5).map((c) =>
      `<div class="log-row"><span style="color:${RARITY_COLORS[c.rarity]}">${c.name}</span>` +
      `<span>${c.kg.toFixed(1)} kg</span><span class="log-coins">+${c.coins}</span></div>`).join('');
  }
  el.catchLogTotal.innerHTML =
    `<span>Total value</span><span>${todayValue(state).toLocaleString('en-US')} coins</span>`;
}

export function renderSpots(state, canChange, onPick) {
  el.spots.innerHTML = '';
  for (const spot of SPOTS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'spot-card' + (state.spot === spot.id ? ' active' : '');
    btn.disabled = !canChange;
    btn.innerHTML = `<strong>${spot.name}</strong><span>${spot.blurb}</span>` +
      `<span class="spot-depth">Depth ${spot.depth}</span>`;
    btn.addEventListener('click', () => onPick(spot.id));
    el.spots.appendChild(btn);
  }
}

export function renderJournal(state) {
  const found = SPECIES.filter((s) => state.journal[s.id]?.count > 0).length;
  $('panelTitle').textContent = 'Field Journal';
  $('panelSub').textContent =
    `${found} of ${SPECIES.length} species discovered. ${state.totalCaught} fish caught, ` +
    `${state.totalEarned.toLocaleString('en-US')} coins earned all time. Hints tell you where each species hides.`;
  const grid = document.createElement('div');
  grid.className = 'journal-grid';
  for (const sp of SPECIES) {
    const entry = state.journal[sp.id];
    const known = entry && entry.count > 0;
    const card = document.createElement('div');
    card.className = 'species-card ' + (known ? 'found' : 'unknown');
    const slot = document.createElement('div');
    slot.className = 'fish-slot';
    slot.appendChild(fishCanvas(sp, 168, 72, !known));
    card.appendChild(slot);
    const info = document.createElement('div');
    info.innerHTML =
      `<h3>${known ? sp.name : 'Unknown species'}</h3>` +
      `<div class="sp-meta" style="color:${RARITY_COLORS[sp.rarity]}">${sp.rarity}` +
      (known ? ` · caught ${entry.count}x · best ${entry.bestKg.toFixed(1)} kg` : '') + `</div>` +
      `<div class="sp-hint">${sp.hint}</div>`;
    card.appendChild(info);
    grid.appendChild(card);
  }
  const body = $('panelBody');
  body.innerHTML = '';
  body.appendChild(grid);
}

const SHOP_TITLES = { rod: 'Rods - cast control', line: 'Line - fight safety', bait: 'Bait - bites and rarity' };

export function renderShop(state, onBuy) {
  $('panelTitle').textContent = 'Tackle Shop';
  $('panelSub').textContent =
    `You have ${state.coins.toLocaleString('en-US')} coins. Gear changes how the game plays, ` +
    `not just the numbers: wider cast zones, calmer tension, faster and rarer bites.`;
  const grid = document.createElement('div');
  grid.className = 'shop-grid';
  for (const kind of ['rod', 'line', 'bait']) {
    const col = document.createElement('div');
    col.className = 'shop-col';
    col.innerHTML = `<h3>${SHOP_TITLES[kind]}</h3>`;
    TACKLE[kind].forEach((item, tier) => {
      const owned = tier <= state.tackle[kind];
      const current = tier === state.tackle[kind];
      const next = tier === state.tackle[kind] + 1;
      const card = document.createElement('div');
      card.className = 'gear-card' + (current ? ' current' : owned ? ' owned' : '');
      card.innerHTML = `<strong>${item.name}</strong><p>${item.desc}</p>`;
      if (current) {
        card.innerHTML += '<div class="gear-state">Equipped now</div>';
      } else if (owned) {
        card.innerHTML += '<div class="gear-state">Owned</div>';
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gear-buy';
        btn.textContent = next ? `Buy for ${item.price.toLocaleString('en-US')} coins` : `Locked, buy the previous tier first`;
        btn.disabled = !next || state.coins < item.price;
        if (next && state.coins < item.price) btn.textContent = `Need ${item.price.toLocaleString('en-US')} coins`;
        btn.addEventListener('click', () => onBuy(kind, tier));
        card.appendChild(btn);
      }
      col.appendChild(card);
    });
    grid.appendChild(col);
  }
  const body = $('panelBody');
  body.innerHTML = '';
  body.appendChild(grid);
}

export function showCatchCard(catchInfo) {
  const { species, kg, coins, isNew, isRecord } = catchInfo;
  $('catchBanner').textContent =
    species.rarity === 'Legendary' ? 'Legendary catch!' :
    species.rarity === 'Epic' ? 'Epic catch!' :
    species.rarity === 'Rare' ? 'Rare catch!' : 'Caught!';
  const slot = $('catchFish');
  slot.innerHTML = '';
  slot.appendChild(fishCanvas(species, 360, 150));
  $('catchName').textContent = species.name;
  $('catchMeta').innerHTML =
    `<span class="rarity-tag" style="background:${RARITY_COLORS[species.rarity]}">${species.rarity}</span>` +
    (isNew ? '<span class="new-tag">New species for your journal</span>' :
      isRecord ? '<span class="new-tag">New personal record</span>' : '');
  $('catchStats').innerHTML =
    `<div class="catch-stat"><strong>${kg.toFixed(2)} kg</strong><span>Weight</span></div>` +
    `<div class="catch-stat coins"><strong>+${coins}</strong><span>Coins</span></div>` +
    `<div class="catch-stat"><strong>${species.coins}/kg</strong><span>Market rate</span></div>`;
  $('catchCard').classList.remove('hidden');
}
