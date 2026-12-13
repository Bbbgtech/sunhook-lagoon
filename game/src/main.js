// Sunhook Lagoon: game loop and state machine.
// Title -> idle -> charging -> flying -> waiting -> bite -> fighting -> caught.
// Cast distance, spot, day phase and bait all shape which species bites;
// the fight is about reading surges, not mashing.

import { PHASES, SPOTS, SPECIES, TACKLE, RARITY_WEIGHT, ZONE_NAMES } from './data.js';
import { loadState, saveState, freshState, tackleEffects } from './state.js';
import { drawScene, layout, rodTip } from './render.js';
import * as ui from './ui.js';
import { sfx, unlockAudio, setSoundEnabled } from './audio.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

// Small deterministic RNG so screenshot staging is stable.
let rngState = seed * 2654435761 >>> 0;
function rand() {
  rngState ^= rngState << 13; rngState ^= rngState >>> 17; rngState ^= rngState << 5;
  return ((rngState >>> 0) % 100000) / 100000;
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

let state = shot ? freshState() : loadState();
setSoundEnabled(state.sound);

const ZONE_CENTERS = [0.22, 0.52, 0.84];

const game = {
  mode: 'title',           // title | idle | charging | flying | waiting | bite | fighting | caught | message
  time: 0,
  holding: false,
  power: 0, powerDir: 1,
  zone: 1, perfect: false,
  castT: 0, castFrom: null, castTo: null,
  bobber: null,
  target: null,            // { species, kg, fight }
  waitT: 0, biteAt: 0, nibbles: [], nibbleDip: 0,
  approach: null,
  biteT: 0,
  fight: null,             // { progress, tension, surgePhase, surgeT, danger, leapT }
  rodBend: 0.05, castSwing: 0, reelAngle: 0,
  messageT: 0,
  particles: [],
  ambient: [],
  panelOpen: false, helpOpen: false,
};

function makeAmbient() {
  const pool = SPECIES.filter((s) => ['Common', 'Uncommon'].includes(s.rarity));
  game.ambient = Array.from({ length: 9 }, (_, i) => ({
    species: pick(pool),
    x: 0.37 + (i / 9) * 0.58 + rand() * 0.05,
    y: 0.58 + rand() * 0.29,
    dir: rand() > 0.5 ? 1 : -1,
    speed: 0.008 + rand() * 0.016,
    len: 34 + rand() * 46,
    phase: rand() * Math.PI * 2,
  }));
}
makeAmbient();

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

const W = () => innerWidth;
const H = () => innerHeight;
const fx = () => tackleEffects(state);
const phase = () => PHASES[state.phaseIndex];

function splash(x, y, count = 16, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.7;
    const sp = (60 + rand() * 150) * power;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      r: 1.6 + rand() * 3.4, age: 0, life: 0.45 + rand() * 0.4,
      color: rand() > 0.3 ? '#ffffff' : '#c9f4f7',
    });
  }
}

function refreshAll() {
  ui.refreshHud(state);
  ui.renderSpots(state, game.mode === 'idle', (spotId) => {
    state.spot = spotId;
    saveState(state);
    sfx.click();
    refreshAll();
    setIdlePrompt();
  });
}

function setIdlePrompt() {
  const spot = SPOTS.find((s) => s.id === state.spot);
  ui.setPrompt(`Fishing ${spot.name}`,
    `Hold to charge the cast, release in a bright zone. ${phase().hint}`);
  ui.setGaugeMode('power', 'Cast power - release in a bright zone', ['Near shallows', 'Mid reef', 'Far channel']);
  ui.setCastZones(ZONE_CENTERS, fx().sweetWidth);
  ui.setGaugeValue(0);
  ui.setAction('Hold to cast', 'or hold Space', true);
}

function advancePhase(reason) {
  state.phaseIndex = (state.phaseIndex + 1) % PHASES.length;
  state.castsThisPhase = 0;
  saveState(state);
  ui.toast(`Time moves on: ${phase().name}. ${phase().hint}`, 3400);
  refreshAll();
}

// ---------- Species selection ----------
function chooseSpecies() {
  const phaseId = phase().id;
  let total = 0;
  const weights = SPECIES.map((sp) => {
    let w = RARITY_WEIGHT[sp.rarity];
    w *= sp.spots.includes(state.spot) ? 1 : 0.10;
    w *= sp.phases.includes(phaseId) ? 1 : 0.09;
    w *= sp.zones.includes(game.zone) ? 1 : 0.16;
    if (['Rare', 'Epic', 'Legendary'].includes(sp.rarity)) w *= fx().rareBoost * (game.perfect ? 1.7 : 1);
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

function rollCatch(species) {
  const [min, max] = species.kg;
  const kg = min + (max - min) * Math.pow(rand(), 1.35);
  const fight = species.fight * (0.72 + (kg / max) * 0.55);
  return { species, kg, fight };
}

// ---------- Flow ----------
function startCharging() {
  game.mode = 'charging';
  game.power = 0; game.powerDir = 1;
  ui.setPrompt('Charging the cast...', 'Release inside a bright zone. Far water holds bigger fish.');
  ui.setAction('Release to cast', 'let go in a bright zone', true);
  refreshAll();
}

function releaseCast() {
  const power = game.power;
  game.zone = power < 0.37 ? 0 : power < 0.68 ? 1 : 2;
  game.perfect = Math.abs(power - ZONE_CENTERS[game.zone]) <= fx().sweetWidth;
  game.mode = 'flying';
  game.castT = 0;
  const L = layout(W(), H());
  game.castFrom = rodTip(W(), H(), 0.1, 0);
  game.castTo = { x: L.zones[game.zone].x + (rand() - 0.5) * 30, y: L.zones[game.zone].y };
  game.bobber = { x: game.castFrom.x, y: game.castFrom.y, dip: 0 };
  state.castsThisPhase += 1;
  sfx.cast();
  ui.setPrompt(game.perfect ? 'Perfect cast!' : `Cast to the ${ZONE_NAMES[game.zone].toLowerCase()}`,
    game.perfect ? 'Right in the sweet spot. Something good may notice.' : 'Now watch the water. Patience catches fish.');
  ui.setAction('Watch the bobber', 'wait for the red bite mark', false);
  refreshAll();
}

function landCast() {
  game.mode = 'waiting';
  game.bobber = { x: game.castTo.x, y: game.castTo.y, dip: 0 };
  splash(game.bobber.x, game.bobber.y, 18, 0.9);
  sfx.plop();
  const species = chooseSpecies();
  game.target = rollCatch(species);
  const wait = (2.4 + rand() * 2.8) * fx().waitScale;
  game.biteAt = wait;
  game.waitT = 0;
  const nibbleCount = 1 + Math.floor(rand() * 3);
  game.nibbles = Array.from({ length: nibbleCount }, (_, i) =>
    wait * (0.3 + 0.55 * (i + rand() * 0.7) / nibbleCount));
  const fromLeft = rand() > 0.45;
  game.approach = {
    species, dir: fromLeft ? 1 : -1,
    x: game.bobber.x + (fromLeft ? -340 : 340),
    y: game.bobber.y + 74,
    len: 92 + game.target.kg * 7,
    tilt: 0,
  };
  ui.setPrompt('Something is circling...', 'A shadow is checking your bait. Ignore little nibbles.');
}

function startBite() {
  game.mode = 'bite';
  game.biteT = fx().biteWindow;
  splash(game.bobber.x, game.bobber.y, 22, 1.1);
  sfx.bite();
  ui.setPrompt('BITE! Strike now!', 'Press the button or Space before it spits the hook.', true);
  ui.setGaugeMode('bite', 'Strike window', ['Strike!', '', 'Too late']);
  ui.setAction('STRIKE!', 'press now', true);
}

function startFight() {
  game.mode = 'fighting';
  sfx.hook();
  splash(game.bobber.x, game.bobber.y, 30, 1.3);
  game.fight = {
    progress: 0.16, tension: 0.30, danger: 0,
    surgeState: 'calm', surgeT: 1.6 + rand() * 1.4,
    leapT: 1.2, leapPhase: -1, time: 0,
  };
  ui.setPrompt(`Hooked! It feels ${game.target.kg > 4 ? 'heavy' : game.target.kg > 1.6 ? 'solid' : 'lively'}.`,
    'Hold to reel in. When it surges, let go and let the tension fall.');
  ui.setGaugeMode('tension', 'Line tension', ['Safe', 'Careful', 'Snap risk']);
  ui.setAction('Hold to reel', 'release during a surge', true);
}

function endFight(kind) {
  const target = game.target;
  game.bobber = null;
  game.approach = null;
  game.fight = null;
  if (kind === 'caught') {
    const coins = Math.max(3, Math.round(target.kg * target.species.coins * (game.perfect ? 1.1 : 1)));
    const entry = state.journal[target.species.id] || { count: 0, bestKg: 0 };
    const isNew = entry.count === 0;
    const isRecord = !isNew && target.kg > entry.bestKg;
    entry.count += 1;
    entry.bestKg = Math.max(entry.bestKg, target.kg);
    state.journal[target.species.id] = entry;
    state.coins += coins;
    state.totalCaught += 1;
    state.totalEarned += coins;
    state.today.unshift({ name: target.species.name, kg: target.kg, coins, rarity: target.species.rarity });
    saveState(state);
    game.mode = 'caught';
    sfx.caught(target.species.rarity);
    setTimeout(() => sfx.coin(), 420);
    ui.showCatchCard({ species: target.species, kg: target.kg, coins, isNew, isRecord });
    ui.setPrompt('Landed it!', 'Check the journal, spend coins, or cast again.');
    ui.setAction('Cast again', 'after you keep the fish', false);
    refreshAll();
    return;
  }
  game.mode = 'message';
  game.messageT = 1.7;
  if (kind === 'snap') {
    sfx.snap();
    ui.setPrompt('The line snapped!', 'That surge was too much. Release earlier, or buy stronger line.', true);
    ui.toast('Line snapped. Stronger line in the Tackle Shop forgives surges.');
  } else if (kind === 'escaped') {
    sfx.escape();
    ui.setPrompt('It shook free...', 'Reel with more commitment between surges.', true);
  } else if (kind === 'missed') {
    sfx.escape();
    ui.setPrompt('Too slow, it spat the hook.', 'Strike the moment the red mark pops. Better bait widens the window.', true);
  } else if (kind === 'scared') {
    sfx.splash();
    ui.setPrompt('You yanked too soon!', 'Nibbles are lies. Wait for the red bite mark and the dive.', true);
  }
  ui.setAction('One moment...', 'rigging a fresh bait', false);
  refreshAll();
}

function backToIdle() {
  game.mode = 'idle';
  game.target = null;
  game.bobber = null;
  game.approach = null;
  if (state.castsThisPhase >= 3) advancePhase();
  setIdlePrompt();
  refreshAll();
}

// ---------- Input ----------
function press() {
  unlockAudio();
  if (game.panelOpen || game.helpOpen) return;
  if (game.mode === 'title') return;
  game.holding = true;
  ui.el.actionBtn.classList.add('held');
  if (game.mode === 'idle') startCharging();
  else if (game.mode === 'waiting') endFight('scared');
  else if (game.mode === 'bite') startFight();
}
function release() {
  const wasHolding = game.holding;
  game.holding = false;
  ui.el.actionBtn.classList.remove('held');
  if (!wasHolding || game.panelOpen || game.helpOpen) return;
  if (game.mode === 'charging') releaseCast();
}

ui.el.actionBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
addEventListener('pointerup', release);
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault();
    if (!e.repeat) {
      if (game.mode === 'title') startGame();
      else if (game.mode === 'caught') keepFish();
      else press();
    }
  }
  if (e.code === 'KeyJ') togglePanel('journal');
  if (e.code === 'KeyS') togglePanel('shop');
  if (e.code === 'Escape') closeOverlays();
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') release();
});

function startGame() {
  unlockAudio();
  sfx.click();
  document.getElementById('titleScreen').classList.add('hidden');
  document.body.classList.remove('title-mode');
  game.mode = 'idle';
  setIdlePrompt();
  refreshAll();
}
function keepFish() {
  document.getElementById('catchCard').classList.add('hidden');
  sfx.click();
  state.castsThisPhase = Math.max(state.castsThisPhase, 3); // a catch moves the day on
  backToIdle();
}
document.getElementById('btnStart').addEventListener('click', startGame);
document.getElementById('btnKeep').addEventListener('click', keepFish);

// ---------- Panels ----------
function openPanel(tab) {
  game.panelOpen = true;
  document.getElementById('panel').classList.remove('hidden');
  document.getElementById('tabJournal').classList.toggle('active', tab === 'journal');
  document.getElementById('tabShop').classList.toggle('active', tab === 'shop');
  if (tab === 'journal') ui.renderJournal(state);
  else ui.renderShop(state, buyGear);
}
function closeOverlays() {
  game.panelOpen = false; game.helpOpen = false;
  document.getElementById('panel').classList.add('hidden');
  document.getElementById('help').classList.add('hidden');
}
function togglePanel(tab) {
  if (game.mode === 'title') return;
  if (game.panelOpen) closeOverlays();
  else { unlockAudio(); sfx.click(); openPanel(tab); }
}
function buyGear(kind, tier) {
  const item = TACKLE[kind][tier];
  if (state.coins < item.price || tier !== state.tackle[kind] + 1) { sfx.denied(); return; }
  state.coins -= item.price;
  state.tackle[kind] = tier;
  saveState(state);
  sfx.buy();
  ui.toast(`${item.name} equipped. ${item.desc}`);
  refreshAll();
  openPanel('shop');
  if (game.mode === 'idle') setIdlePrompt();
}
document.getElementById('btnJournal').addEventListener('click', () => togglePanel('journal'));
document.getElementById('btnShop').addEventListener('click', () => togglePanel('shop'));
document.getElementById('tabJournal').addEventListener('click', () => openPanel('journal'));
document.getElementById('tabShop').addEventListener('click', () => openPanel('shop'));
document.getElementById('btnClosePanel').addEventListener('click', closeOverlays);
document.getElementById('btnHelp').addEventListener('click', () => {
  game.helpOpen = true;
  document.getElementById('help').classList.remove('hidden');
});
document.getElementById('btnCloseHelp').addEventListener('click', closeOverlays);
const soundBtn = document.getElementById('btnSound');
function syncSoundBtn() {
  soundBtn.textContent = state.sound ? 'Sound on' : 'Sound off';
  soundBtn.setAttribute('aria-pressed', String(state.sound));
}
soundBtn.addEventListener('click', () => {
  state.sound = !state.sound;
  setSoundEnabled(state.sound);
  saveState(state);
  syncSoundBtn();
  if (state.sound) { unlockAudio(); sfx.click(); }
});
syncSoundBtn();

// ---------- Update ----------
function update(dt) {
  game.time += dt;
  // Ambient fish always swim, even behind panels.
  for (const f of game.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1.08) { f.x = -0.06; }
    if (f.x < -0.08) { f.x = 1.06; }
  }
  for (const p of game.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
  }
  game.particles = game.particles.filter((p) => p.age < p.life);

  if (game.panelOpen || game.helpOpen || shot) return;
  const L = layout(W(), H());

  if (game.mode === 'charging') {
    game.power += game.powerDir * dt * 0.78 * fx().needleSpeed;
    if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
    ui.setGaugeValue(game.power);
    const zone = game.power < 0.37 ? 0 : game.power < 0.68 ? 1 : 2;
    const inSweet = Math.abs(game.power - ZONE_CENTERS[zone]) <= fx().sweetWidth;
    ui.el.gaugeLabel.textContent = inSweet
      ? `In the ${ZONE_NAMES[zone]} sweet spot - release!`
      : `Cast power - heading for ${ZONE_NAMES[zone]}`;
    game.rodBend += (0.30 - game.rodBend) * dt * 8;
  } else if (game.mode === 'flying') {
    game.castT += dt / 0.72;
    const t = Math.min(1, game.castT);
    const arc = Math.sin(t * Math.PI) * H() * 0.16;
    game.bobber.x = game.castFrom.x + (game.castTo.x - game.castFrom.x) * t;
    game.bobber.y = game.castFrom.y + (game.castTo.y - game.castFrom.y) * t - arc;
    game.castSwing = Math.sin(t * Math.PI) * 0.55;
    game.rodBend += (0.12 - game.rodBend) * dt * 6;
    if (t >= 1) { game.castSwing = 0; landCast(); }
  } else if (game.mode === 'waiting') {
    game.waitT += dt;
    // Approach fish homes in on the bobber, circling closer.
    const a = game.approach;
    const closeness = Math.min(1, game.waitT / game.biteAt);
    const orbit = 150 - closeness * 105;
    const angle = game.time * 1.5;
    const tx = game.bobber.x + Math.cos(angle) * orbit * a.dir;
    const ty = game.bobber.y + 62 - closeness * 26 + Math.sin(angle * 1.3) * 12;
    a.x += (tx - a.x) * dt * 2.2;
    a.y += (ty - a.y) * dt * 2.2;
    a.dir = tx >= a.x ? 1 : -1;
    a.tilt = Math.sin(angle) * 0.12;
    // Nibbles: small dips that are not the real bite.
    game.nibbleDip = Math.max(0, game.nibbleDip - dt * 26);
    if (game.nibbles.length && game.waitT >= game.nibbles[0]) {
      game.nibbles.shift();
      game.nibbleDip = 9;
      sfx.nibble();
      splash(game.bobber.x, game.bobber.y, 5, 0.45);
      ui.setPrompt('Nibble... not yet.', 'That was a taste test. Wait for the red mark and the big dive.');
    }
    game.bobber.dip = game.nibbleDip;
    game.rodBend += (0.14 - game.rodBend) * dt * 5;
    if (game.waitT >= game.biteAt) startBite();
  } else if (game.mode === 'bite') {
    game.biteT -= dt;
    game.bobber.dip = 20 + Math.sin(game.time * 26) * 4;
    ui.setGaugeValue(game.biteT / fx().biteWindow);
    if (game.biteT <= 0) endFight('missed');
  } else if (game.mode === 'fighting') {
    updateFight(dt, L);
  } else if (game.mode === 'message') {
    game.messageT -= dt;
    game.rodBend += (0.05 - game.rodBend) * dt * 5;
    if (game.messageT <= 0) backToIdle();
  } else {
    game.rodBend += (0.06 - game.rodBend) * dt * 5;
  }
}

function updateFight(dt, L) {
  const f = game.fight;
  const t = game.target;
  f.time += dt;

  // Surge cycle: calm -> telegraph (read it) -> surge (release) -> calm.
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    if (f.surgeState === 'calm') {
      f.surgeState = 'telegraph'; f.surgeT = 0.55;
      ui.setPrompt('It is gathering itself...', 'A surge is coming. Get ready to let go.', true);
    } else if (f.surgeState === 'telegraph') {
      f.surgeState = 'surge';
      f.surgeT = (0.85 + rand() * 0.55) * (t.species.behavior === 'diver' ? 1.25 : 1);
      sfx.splash(t.kg > 3);
      ui.setPrompt('SURGE! Let go of the reel!', 'Holding now will spike the tension and snap the line.', true);
    } else {
      f.surgeState = 'calm';
      const base = t.species.behavior === 'darter' ? 1.5 : t.species.behavior === 'steady' ? 2.6 : 2.0;
      f.surgeT = base + rand() * 1.3;
      ui.setPrompt('It is tiring. Reel now!', 'Hold to gain line while the water is calm.');
    }
  }
  const surging = f.surgeState === 'surge';
  ui.setSurging(surging || f.surgeState === 'telegraph');

  if (game.holding) {
    const gain = fx().reelSpeed * dt * (surging ? 0.22 : 1) / (0.65 + t.fight * 0.45);
    f.progress += gain;
    f.tension += fx().tensionRate * dt * (surging ? 2.3 * t.fight : 0.10 + t.fight * 0.14);
    game.reelAngle += dt * 14;
    if (Math.random() < dt * 9) sfx.reelTick();
  } else {
    f.tension -= 0.62 * dt;
    f.progress -= dt * (surging ? 0.050 : 0.014) * t.fight;
  }
  f.tension = Math.max(0.04, Math.min(1, f.tension));
  f.progress = Math.max(0, Math.min(1, f.progress));

  if (f.tension >= 0.995) {
    f.danger += dt;
    if (f.danger > 0.38 * fx().surgeGrace) { endFight('snap'); return; }
  } else {
    f.danger = Math.max(0, f.danger - dt * 2);
  }
  if (f.progress <= 0.015 && f.time > 2.5) { endFight('escaped'); return; }
  if (f.progress >= 1) { endFight('caught'); return; }

  ui.setGaugeValue(f.tension);
  ui.el.gaugeLabel.textContent =
    `Line tension - fish ${Math.round(f.progress * 100)}% landed` +
    (surging ? ' - SURGE, RELEASE!' : f.surgeState === 'telegraph' ? ' - surge coming...' : '');
  game.rodBend += ((0.30 + f.tension * 0.62) - game.rodBend) * dt * 7;

  // Leapers throw themselves clear of the water now and then.
  if (t.species.behavior === 'jumper') {
    f.leapT -= dt;
    if (f.leapT <= 0 && f.leapPhase < 0) { f.leapPhase = 0; sfx.splash(true); }
    if (f.leapPhase >= 0) {
      f.leapPhase += dt / 0.85;
      if (f.leapPhase >= 1) { f.leapPhase = -1; f.leapT = 2.2 + rand() * 2.4; }
    }
  }
}

function fightFishPose(L) {
  const f = game.fight;
  const t = game.target;
  const zone = L.zones[game.zone];
  const endX = L.pierEnd + W() * 0.055;
  const endY = L.deckY - H() * 0.045;
  const e = f.progress * f.progress * (3 - 2 * f.progress);
  let x = zone.x + (endX - zone.x) * e;
  let y = zone.y + (endY - zone.y) * e;
  const swim = shot ? -16 : Math.sin(game.time * 2.6) * (26 - f.progress * 14);
  x += swim;
  y += (shot ? 0 : Math.sin(game.time * 3.4) * 7) + 16;
  let angle = shot ? -0.10 : Math.sin(game.time * 5) * 0.16 - 0.08;
  if (f.leapPhase >= 0) {
    const p = f.leapPhase;
    y -= Math.sin(p * Math.PI) * H() * 0.17;
    angle = -0.7 + p * 1.5;
    if (p < 0.08 || p > 0.92) splash(x, y + 30, 3, 0.8);
  }
  const len = (86 + t.kg * 9.5) * Math.min(1.2, W() / 1150 + 0.25);
  return {
    species: t.species, x, y, angle, len,
    dir: swim > 0 ? 1 : -1,
    churn: f.surgeState === 'surge' || f.progress > 0.55,
  };
}

function render() {
  const L = layout(W(), H());
  let lineTo = null, hooked = null, bobber = null, approach = null, biteMark = null;
  let lineSag = 0.16, lineColor = 'rgba(255,255,255,0.92)';

  if (game.mode === 'flying' || game.mode === 'waiting' || game.mode === 'bite') {
    bobber = game.bobber;
    lineTo = { x: bobber.x, y: bobber.y - 14 };
    if (game.mode === 'waiting') approach = game.approach;
    if (game.mode === 'bite') { biteMark = game.bobber; approach = game.approach; lineSag = 0.03; }
  } else if (game.mode === 'fighting') {
    hooked = fightFishPose(L);
    lineTo = { x: hooked.x + hooked.dir * hooked.len * 0.42, y: hooked.y - 4 };
    lineSag = 0.02 + (1 - game.fight.tension) * 0.10;
    lineColor = game.fight.tension > 0.82 ? '#ffb3ab' : 'rgba(255,255,255,0.95)';
  } else if (game.mode === 'charging') {
    const tip = rodTip(W(), H(), game.rodBend, 0);
    lineTo = { x: tip.x + 26, y: tip.y + 54 };
    lineSag = 0.5;
  }

  drawScene(ctx, W(), H(), {
    phase: phase(), spot: state.spot, time: game.time,
    ambient: game.ambient, particles: game.particles,
    rodBend: game.rodBend, castSwing: game.castSwing, reelAngle: game.reelAngle,
    showZones: game.mode === 'idle' || game.mode === 'charging',
    activeZone: game.mode === 'charging'
      ? (game.power < 0.37 ? 0 : game.power < 0.68 ? 1 : 2) : -1,
    bobber, approach, hooked, lineTo, lineSag, lineColor, biteMark,
  });
}

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// ---------- Screenshot staging (?shot=fight|title|catch|journal) ----------
function stageShot() {
  state.coins = 1240;
  state.tackle = { rod: 1, line: 1, bait: 1 };
  state.today = [
    { name: 'Ember Snapper', kg: 3.1, coins: 171, rarity: 'Uncommon' },
    { name: 'Parrot Wrasse', kg: 2.4, coins: 115, rarity: 'Uncommon' },
    { name: 'Coral Perch', kg: 1.6, coins: 35, rarity: 'Common' },
  ];
  state.totalCaught = 27; state.totalEarned = 3210;
  document.getElementById('titleScreen').classList.add('hidden');
  document.body.classList.remove('title-mode');

  if (shot === 'title') {
    document.body.classList.add('title-mode');
    state.phaseIndex = 1; state.spot = 'pier';
    document.getElementById('titleScreen').classList.remove('hidden');
    game.mode = 'title';
  } else if (shot === 'fight') {
    state.phaseIndex = 2; state.spot = 'channel'; game.zone = 2; game.perfect = true;
    const species = SPECIES.find((s) => s.id === 'trevally');
    game.target = { species, kg: 6.4, fight: 1.1 };
    game.mode = 'fighting';
    game.fight = { progress: 0.57, tension: 0.71, danger: 0, surgeState: 'surge', surgeT: 9, leapT: 9, leapPhase: 0.42, time: 6 };
    game.rodBend = 0.78;
    ui.setPrompt('SURGE! Let go of the reel!', 'A Turquoise Trevally is running. Holding now could snap the line.', true);
    ui.setGaugeMode('tension', 'Line tension - fish 57% landed - SURGE, RELEASE!', ['Safe', 'Careful', 'Snap risk']);
    ui.setGaugeValue(0.71);
    ui.setSurging(true);
    ui.setAction('Release the reel', 'let the tension fall', true);
    ui.el.actionBtn.classList.add('held');
  } else if (shot === 'catch') {
    state.phaseIndex = 3; state.spot = 'channel';
    game.mode = 'caught';
    const species = SPECIES.find((s) => s.id === 'golden');
    ui.showCatchCard({ species, kg: 5.42, coins: 775, isNew: true, isRecord: false });
    ui.setPrompt('Landed it!', 'Golden Hour paid off. Check the journal or cast again.');
    ui.setGaugeMode('power', 'Cast power - release in a bright zone', ['Near shallows', 'Mid reef', 'Far channel']);
    ui.setCastZones(ZONE_CENTERS, fx().sweetWidth);
    ui.setAction('Cast again', 'after you keep the fish', false);
  } else if (shot === 'journal') {
    state.phaseIndex = 1; state.spot = 'pier';
    game.mode = 'idle';
    const seen = { sprat: [9, 0.8], perch: [7, 1.7], damsel: [5, 1.0], mullet: [4, 2.4],
      parrot: [3, 3.1], snapper: [2, 3.8], eel: [2, 1.9], trevally: [1, 6.4] };
    for (const [id, [count, bestKg]] of Object.entries(seen)) state.journal[id] = { count, bestKg };
    setIdlePrompt();
    openPanel('journal');
  }
  refreshAll();
  if (shot === 'fight') { /* refreshAll resets spots only; keep fight prompt */ }
}

if (shot) stageShot();
else { document.body.classList.add('title-mode'); refreshAll(); setIdlePrompt(); }
requestAnimationFrame(loop);

// Test hooks: lets an automated check drive a full cast to catch cycle.
window.__sunhook = { game, press, release, startGame, keepFish, get state() { return state; } };
