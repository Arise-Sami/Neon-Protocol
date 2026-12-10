const canvas = document.querySelector('#game');
const gameShell = document.querySelector('.game-shell');
const ctx = canvas.getContext('2d');
const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const TAU = Math.PI * 2;

const $ = (selector) => document.querySelector(selector);
const distanceEl = $('#distance');
const zoneEl = $('#zone-name');
const coresEl = $('#cores');
const scoreEl = $('#score');
const comboEl = $('#combo');
const healthBar = $('#health-bar');
const dashChip = $('#dash-chip');
const tutorialTip = $('#tutorial-tip');
const fullscreenButton = $('#fullscreen-button');
const pauseButton = $('#pause-button');
const resumeButton = $('#resume-button');
const mapSelect = $('#map-select');
const startOverlay = $('#start-overlay');
const pauseOverlay = $('#pause-overlay');
const optionsOverlay = $('#options-overlay');
const gameoverOverlay = $('#gameover-overlay');
const finalDistance = $('#final-distance');
const gameoverCopy = $('#gameover-copy');
const sfxToggle = $('#sfx-toggle');
const musicToggle = $('#music-toggle');
const motionToggle = $('#motion-toggle');
const sfxVolumeEl = $('#sfx-volume');
const musicVolumeEl = $('#music-volume');
const skinSelect = $('#skin-select');
const difficultySelect = $('#difficulty-select');
const resolutionSelect = $('#resolution-select');
const fpsSelect = $('#fps-select');
const vsyncToggle = $('#vsync-toggle');
const finalScore = $('#final-score');

const keys = new Set();
const justPressed = new Set();
const gamepadDown = new Set();
let gamepadAxis = 0;
const defaultControls = { left: 'a', right: 'd', jump: 'Space', dash: 'Shift', attack: 'j' };
let controls = { ...defaultControls };
try {
  controls = { ...defaultControls, ...JSON.parse(localStorage.getItem('neon-protocol-controls') || '{}') };
} catch (error) {
  console.warn('Could not load key bindings:', error);
}
let remappingAction;
let state = 'menu';
let optionsReturnState = 'menu';
let lastTime = 0;
let lastRenderTime = 0;
let runTime = 0;
let cameraX = 0;
let cameraY = 0;
let shake = 0;
let audioContext;
let musicTimer;
let musicStep = 0;
let tutorialMode = false;
let tutorialStep = -1;
let score = 0;
let combo = 0;
let comboTimer = 0;
let bestDistance = Number(localStorage.getItem('neon-protocol-best') || 0);
let bestScore = Number(localStorage.getItem('neon-protocol-best-score') || 0);
let profile = { runs: 0, totalCores: 0, unlockedSkins: ['void'] };
try {
  profile = { ...profile, ...JSON.parse(localStorage.getItem('neon-protocol-profile') || '{}') };
} catch (error) {
  console.warn('Could not load saved profile:', error);
}
const settings = {
  sfx: localStorage.getItem('neon-protocol-sfx') !== 'off',
  music: localStorage.getItem('neon-protocol-music') !== 'off',
  reducedMotion: localStorage.getItem('neon-protocol-motion') === 'reduced',
  sfxVolume: Number(localStorage.getItem('neon-protocol-sfx-volume') || 90) / 100,
  musicVolume: Number(localStorage.getItem('neon-protocol-music-volume') || 88) / 100,
  difficulty: ['relaxed', 'standard', 'hard', 'expert'].includes(localStorage.getItem('neon-protocol-difficulty'))
    ? localStorage.getItem('neon-protocol-difficulty') : 'standard',
  resolution: localStorage.getItem('neon-protocol-resolution') || '1280x720',
  fpsLimit: Number(localStorage.getItem('neon-protocol-fps') || 60),
  vsync: localStorage.getItem('neon-protocol-vsync') !== 'off',
  skin: ['void', 'chrono', 'imposter', 'cubie', 'wraith', 'bot', 'nova', 'ember'].includes(localStorage.getItem('neon-protocol-skin'))
    ? localStorage.getItem('neon-protocol-skin')
    : (localStorage.getItem('neon-protocol-skin') === 'ghost' ? 'wraith' : 'void'),
  map: localStorage.getItem('neon-protocol-map') || 'auto',
};

const MAPS = [
  { id: 'skyline', name: 'SKYLINE', motif: 'skyline', top: '#080b1c', mid: '#111535', bottom: '#070914', cityA: '#111834', cityB: '#182044', pipe: '#9a7bff', accent: '#6ef7ff', hazard: '#ff5fb7', music: { bass: [110, 110, 146.83, 130.81, 98, 98, 130.81, 123.47], lead: [440, 523.25, 659.25, 523.25, 392, 493.88, 587.33, 493.88] } },
  { id: 'reactor', name: 'REACTOR', motif: 'reactor', top: '#160b1f', mid: '#321430', bottom: '#120713', cityA: '#2a1238', cityB: '#441846', pipe: '#ff5fb7', accent: '#ffac66', hazard: '#c8ff66', music: { bass: [82.41, 98, 123.47, 110, 82.41, 92.5, 138.59, 110], lead: [329.63, 392, 493.88, 392, 293.66, 349.23, 440, 349.23] } },
  { id: 'market', name: 'NIGHT MARKET', motif: 'market', top: '#06151a', mid: '#0b3034', bottom: '#061014', cityA: '#0c2a32', cityB: '#12444c', pipe: '#6ef7ff', accent: '#c8ff66', hazard: '#ffac66', music: { bass: [123.47, 146.83, 164.81, 146.83, 110, 130.81, 146.83, 130.81], lead: [493.88, 587.33, 659.25, 783.99, 440, 523.25, 587.33, 698.46] } },
  { id: 'orbital', name: 'ORBITAL RING', motif: 'orbital', top: '#100b22', mid: '#20204b', bottom: '#090916', cityA: '#1b1b45', cityB: '#333070', pipe: '#c8ff66', accent: '#9a7bff', hazard: '#6ef7ff', music: { bass: [73.42, 87.31, 110, 98, 73.42, 82.41, 123.47, 98], lead: [587.33, 698.46, 880, 698.46, 523.25, 659.25, 783.99, 659.25] } },
  { id: 'void', name: 'VOID CORE', motif: 'void', top: '#05050b', mid: '#171225', bottom: '#030306', cityA: '#121020', cityB: '#27183a', pipe: '#ffac66', accent: '#ff5fb7', hazard: '#9a7bff', music: { bass: [55, 65.41, 82.41, 73.42, 55, 61.74, 92.5, 73.42], lead: [261.63, 329.63, 392, 329.63, 220, 293.66, 349.23, 293.66] } },
];

const SKINS = {
  void: { name: 'Void', shape: 'lightning', body: '#11121e', visor: '#05050b', accent: '#9a7bff', glow: '#ff5fb7' },
  chrono: { name: 'Chrono', shape: 'ufo', body: '#b8e9ff', visor: '#10263e', accent: '#c8ff66', glow: '#6ef7ff' },
  imposter: { name: 'Imposter', shape: 'imposter', body: '#ef455f', visor: '#d7fbff', accent: '#ff7890', glow: '#ff5fb7' },
  cubie: { name: 'Cubie', shape: 'cube', body: '#e7f4ff', visor: '#15294b', accent: '#ffac66', glow: '#6ef7ff' },
  wraith: { name: 'Wraith', shape: 'ghost', body: '#f4f6ff', visor: '#1a1c30', accent: '#ffffff', glow: '#c8ff66' },
  bot: { name: 'Bot', shape: 'droid', body: '#c7d3dc', visor: '#172330', accent: '#6ef7ff', glow: '#ffac66' },
  nova: { name: 'Nova', shape: 'spike', body: '#f6e8ff', visor: '#25123f', accent: '#c8ff66', glow: '#9a7bff' },
  ember: { name: 'Ember', shape: 'beast', body: '#ffe0ba', visor: '#3b1722', accent: '#ffac66', glow: '#ff5fb7' },
};

const player = {};
let platforms = [];
let hazards = [];
let enemies = [];
let cores = [];
let repairStars = [];
let powerups = [];
let particles = [];
let afterimages = [];
let stars = [];
let nextPlatformX = 0;
let lastPlatformY = 500;
let difficulty = 1;
let distance = 0;
let coreCount = 0;
let segmentNumber = 0;
let seed = 0;

const colors = {
  cyan: '#6ef7ff',
  pink: '#ff5fb7',
  lime: '#c8ff66',
  violet: '#9a7bff',
  white: '#f7f8ff',
  orange: '#ffac66',
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (a, b, amount) => a + (b - a) * amount;
const rand = (min, max) => min + Math.random() * (max - min);
const chance = (value) => Math.random() < value;
const rectsOverlap = (a, b, padding = 0) => (
  a.x < b.x + b.w + padding &&
  a.x + a.w > b.x - padding &&
  a.y < b.y + b.h + padding &&
  a.y + a.h > b.y - padding
);
const currentMap = () => settings.map === 'auto'
  ? MAPS[Math.floor(distance / 1000) % MAPS.length]
  : (MAPS.find((map) => map.id === settings.map) || MAPS[0]);
const currentSkin = () => SKINS[settings.skin] || SKINS.void;
const difficultyProfile = () => ({
  relaxed: { start: .86, growth: 7600, cap: 1.2, speed: 1.02 },
  standard: { start: .94, growth: 6200, cap: 1.5, speed: 1.12 },
  hard: { start: 1, growth: 5600, cap: 1.7, speed: 1.2 },
  expert: { start: 1.06, growth: 5200, cap: 1.9, speed: 1.3 },
}[settings.difficulty] || { start: .94, growth: 6200, cap: 1.5, speed: 1.12 });

function saveProfile() {
  localStorage.setItem('neon-protocol-profile', JSON.stringify(profile));
  localStorage.setItem('neon-protocol-best', String(bestDistance));
  localStorage.setItem('neon-protocol-best-score', String(bestScore));
}

function applyDisplaySettings() {
  const [width, height] = settings.resolution.split('x').map(Number);
  const renderScale = width / WIDTH;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
}

function bindingLabel(value) {
  return value === 'Space' ? 'SPACE' : value === 'Shift' ? 'SHIFT' : value.length > 1 ? value.toUpperCase() : value.toUpperCase();
}

function syncBindingButtons() {
  document.querySelectorAll('.bind-button').forEach((button) => {
    button.textContent = remappingAction === button.dataset.action ? 'PRESS KEY' : bindingLabel(controls[button.dataset.action]);
    button.classList.toggle('listening', remappingAction === button.dataset.action);
  });
}

function actionDown(action) {
  const primary = controls[action];
  const fallbacks = {
    left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp', 'w'], dash: ['x'], attack: ['z'],
  }[action] || [];
  const gamepadMove = action === 'left' ? gamepadAxis < -.25 : action === 'right' ? gamepadAxis > .25 : false;
  return gamepadMove || keys.has(primary) || fallbacks.some((key) => keys.has(key));
}

function actionPressed(action) {
  const primary = controls[action];
  const fallbacks = {
    left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp', 'w'], dash: ['x'], attack: ['z'],
  }[action] || [];
  return justPressed.has(primary) || fallbacks.some((key) => justPressed.has(key));
}

function ensureAudio() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === 'suspended') audioContext.resume();
}

function tone(frequency, duration, type = 'sine', volume = .05, when = 0, force = false) {
  if ((!settings.sfx && !force) || !audioContext) return;
  const mix = force ? settings.musicVolume : settings.sfxVolume;
  if (mix <= 0) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const start = audioContext.currentTime + when;
  const peak = Math.max(.0001, volume * mix);
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + .01);
  gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + .02);
}

function playSfx(name) {
  if (!settings.sfx) return;
  ensureAudio();
  const sounds = {
    jump: () => { tone(420, .08, 'triangle', .09); tone(680, .12, 'sine', .06, .035); },
    dash: () => { tone(110, .16, 'sawtooth', .09); tone(220, .1, 'triangle', .07, .05); },
    attack: () => tone(760, .07, 'square', .07),
    hit: () => { tone(180, .13, 'sawtooth', .09); tone(520, .12, 'triangle', .07, .04); },
    core: () => { tone(660, .08, 'sine', .08); tone(990, .15, 'sine', .07, .07); },
    repair: () => { tone(520, .08, 'triangle', .09); tone(780, .12, 'sine', .08, .06); tone(1040, .16, 'sine', .06, .12); },
    powerup: () => { tone(360, .08, 'square', .08); tone(720, .1, 'triangle', .08, .06); tone(1080, .16, 'sine', .06, .12); },
    damage: () => { tone(100, .2, 'sawtooth', .11); tone(70, .18, 'square', .08, .06); },
    land: () => tone(90, .06, 'triangle', .05),
  };
  sounds[name]?.();
}

function startMusic() {
  if (!settings.music || musicTimer) return;
  ensureAudio();
  musicStep = 0;
  musicTimer = window.setInterval(() => {
    if (!settings.music || state === 'menu' || state === 'gameover') return;
    const profile = currentMap().music;
    const step = musicStep % 16;
    const bass = profile.bass[Math.floor(step / 2) % profile.bass.length];
    const melody = profile.lead[Math.floor(step / 2) % profile.lead.length];
    if (step % 4 === 0) tone(62 + (musicStep % 3) * 5, .18, 'sine', .25, 0, true);
    if (step % 4 === 2) tone(145, .11, 'triangle', .16, 0, true);
    tone(2400, .035, 'square', .055, 0, true);
    tone(bass, .18, 'sawtooth', .13, .01, true);
    if (step % 2 === 0) tone(melody, .13, 'triangle', .08, .02, true);
    if (step === 7 || step === 15) tone(melody * 1.5, .08, 'square', .045, .02, true);
    musicStep += 1;
  }, 125);
}

function stopMusic() {
  if (musicTimer) window.clearInterval(musicTimer);
  musicTimer = undefined;
}

function syncSettings() {
  sfxToggle.checked = settings.sfx;
  musicToggle.checked = settings.music;
  motionToggle.checked = settings.reducedMotion;
  sfxVolumeEl.value = Math.round(settings.sfxVolume * 100);
  musicVolumeEl.value = Math.round(settings.musicVolume * 100);
  difficultySelect.value = settings.difficulty;
  resolutionSelect.value = settings.resolution;
  fpsSelect.value = String(settings.fpsLimit);
  vsyncToggle.checked = settings.vsync;
  skinSelect.value = settings.skin;
  mapSelect.value = settings.map;
  syncBindingButtons();
  applyDisplaySettings();
  localStorage.setItem('neon-protocol-sfx', settings.sfx ? 'on' : 'off');
  localStorage.setItem('neon-protocol-music', settings.music ? 'on' : 'off');
  localStorage.setItem('neon-protocol-motion', settings.reducedMotion ? 'reduced' : 'full');
  localStorage.setItem('neon-protocol-sfx-volume', Math.round(settings.sfxVolume * 100));
  localStorage.setItem('neon-protocol-music-volume', Math.round(settings.musicVolume * 100));
  localStorage.setItem('neon-protocol-difficulty', settings.difficulty);
  localStorage.setItem('neon-protocol-resolution', settings.resolution);
  localStorage.setItem('neon-protocol-fps', String(settings.fpsLimit));
  localStorage.setItem('neon-protocol-vsync', settings.vsync ? 'on' : 'off');
  localStorage.setItem('neon-protocol-controls', JSON.stringify(controls));
  localStorage.setItem('neon-protocol-skin', settings.skin);
  localStorage.setItem('neon-protocol-map', settings.map);
  if (settings.music && audioContext) startMusic();
  else if (!settings.music) stopMusic();
}

function resetRun() {
  seed += 1;
  runTime = 0;
  cameraX = 0;
  cameraY = 0;
  shake = 0;
  distance = 0;
  coreCount = 0;
  score = 0;
  combo = 0;
  comboTimer = 0;
  tutorialStep = -1;
  difficulty = 1;
  particles = [];
  afterimages = [];
  platforms = [];
  hazards = [];
  enemies = [];
  cores = [];
  repairStars = [];
  powerups = [];
  segmentNumber = 0;
  stars = Array.from({ length: 130 }, () => ({
    x: Math.random() * 3600,
    y: Math.random() * 410,
    size: rand(.4, 1.8),
    alpha: rand(.2, .8),
    speed: rand(.05, .22),
  }));

  Object.assign(player, {
    x: 190, y: 360, w: 30, h: 54,
    vx: 180, vy: 0,
    grounded: false,
    coyote: 0,
    jumps: 2,
    dashCooldown: 0,
    dashTimer: 0,
    attackTimer: 0,
     invuln: 0,
     health: 100,
     shield: false,
     cores: 0,
    squash: 1,
    stretch: 1,
    facing: 1,
  });

  const openingMap = currentMap();
  platforms.push({ x: -240, y: 560, w: 1120, h: 42, mapId: openingMap.id, accent: openingMap.accent, seed: 1 });
  platforms.push({ x: 950, y: 535, w: 245, h: 42, mapId: openingMap.id, accent: openingMap.accent, seed: 2 });
  nextPlatformX = 1195;
  lastPlatformY = 535;
  generateAhead(3200);
}

function generateAhead(untilX) {
  while (nextPlatformX < untilX) {
    segmentNumber += 1;
    const restSegment = segmentNumber % 5 === 0;
    const gap = rand(28, 54 + Math.min(16, difficulty * 4));
    const width = rand(220, Math.max(270, 370 - difficulty * 10));
    const heightDelta = segmentNumber % 4 === 0 ? rand(-24, 24) : rand(-54, 54);
    const y = clamp(lastPlatformY + heightDelta, 410, 565);
    const map = settings.map === 'auto'
      ? MAPS[Math.floor((nextPlatformX + gap) / 10000) % MAPS.length]
      : currentMap();
    const platform = {
      x: nextPlatformX + gap,
      y,
      w: width,
      h: rand(34, 46),
      mapId: map.id,
      accent: map.accent,
      seed: Math.random() * 1000,
    };
    platforms.push(platform);
    const progressMeters = Math.max(0, (platform.x - 150) / 10);
    const obstacleWindowOpen = progressMeters > 320 && !restSegment;
    const hazardChance = clamp(.1 + difficulty * .045, .1, .22);

    if (obstacleWindowOpen && chance(hazardChance)) {
      const hazardKind = chance(.38) ? 'laser' : chance(.46) ? 'spike' : chance(.55) ? 'saw' : 'gate';
      const hazardX = platform.x + rand(48, Math.max(54, platform.w - 82));
      const isGate = hazardKind === 'gate';
      hazards.push({
        x: hazardX,
        y: isGate ? platform.y - rand(76, 108) : platform.y - 20,
        w: isGate ? 22 : 62,
        h: isGate ? 86 : 20,
        kind: hazardKind,
        phase: Math.random() * TAU,
        speed: rand(1.5, 3.2),
      });
      if (platform.w > 315 && chance(.16 + difficulty * .02)) {
        hazards.push({
          x: Math.min(platform.x + platform.w - 74, hazardX + rand(96, 132)),
          y: platform.y - 20,
          w: 54,
          h: 20,
          kind: 'laser',
          phase: Math.random() * TAU,
          speed: rand(1.8, 3.4),
        });
      }
    }
    if (obstacleWindowOpen && chance(clamp(.08 + difficulty * .018, .08, .18))) {
      const enemyX = platform.x + rand(42, Math.max(48, platform.w - 60));
      const enemyKind = chance(.4) ? 'drone' : chance(.5) ? 'crawler' : chance(.55) ? 'orb' : 'turret';
      const enemyHeight = enemyKind === 'crawler' ? 22 : enemyKind === 'turret' ? 34 : 28;
      enemies.push({ x: enemyX, y: platform.y - 104, w: 42, h: enemyHeight, baseY: platform.y - 104, phase: Math.random() * TAU, speed: rand(1.2, 2.6), kind: enemyKind, dead: false });
    }
    if (chance(.76)) {
      cores.push({ x: platform.x + rand(30, Math.max(40, platform.w - 30)), y: platform.y - rand(76, 138), r: 9, phase: Math.random() * TAU, collected: false });
    }
    if (chance(restSegment ? .9 : .48)) {
      repairStars.push({
        x: platform.x + rand(42, Math.max(48, platform.w - 42)),
        y: platform.y - rand(52, 104),
        r: 11,
        phase: Math.random() * TAU,
        collected: false,
      });
    }
    if (chance(restSegment ? .35 : .14)) {
      powerups.push({
        x: platform.x + rand(44, Math.max(50, platform.w - 44)),
        y: platform.y - rand(86, 128),
        r: 12,
        kind: chance(.55) ? 'shield' : 'dash',
        phase: Math.random() * TAU,
        collected: false,
      });
    }
    nextPlatformX = platform.x + platform.w;
    lastPlatformY = platform.y;
  }
}

function startRun(training = false) {
  ensureAudio();
  tutorialMode = training;
  resetRun();
  state = 'running';
  startOverlay.classList.remove('overlay-visible');
  pauseOverlay.classList.remove('overlay-visible');
  optionsOverlay.classList.remove('overlay-visible');
  gameoverOverlay.classList.remove('overlay-visible');
  pauseButton.textContent = 'PAUSE';
  startMusic();
}

function endRun(reason = 'The security grid caught your signal.') {
  if (state !== 'running') return;
  state = 'gameover';
  stopMusic();
  const roundedDistance = Math.floor(distance);
  const roundedScore = Math.floor(score);
  bestDistance = Math.max(bestDistance, roundedDistance);
  bestScore = Math.max(bestScore, roundedScore);
  profile.runs += 1;
  profile.totalCores += coreCount;
  saveProfile();
  finalDistance.textContent = `${String(roundedDistance).padStart(4, '0')}m`;
  finalScore.textContent = `${String(roundedScore).padStart(6, '0')} points`;
  gameoverCopy.textContent = `${reason} Best distance: ${String(bestDistance).padStart(4, '0')}m. Best score: ${String(bestScore).padStart(6, '0')}.`;
  gameoverOverlay.classList.add('overlay-visible');
  burst(player.x, player.y, colors.pink, 38, 300);
}

function togglePause() {
  if (state === 'running') {
    state = 'paused';
    pauseButton.textContent = 'RESUME';
    pauseOverlay.classList.add('overlay-visible');
  } else if (state === 'paused') {
    state = 'running';
    pauseButton.textContent = 'PAUSE';
    pauseOverlay.classList.remove('overlay-visible');
  }
}

function openOptions(returnState = state) {
  optionsReturnState = returnState;
  optionsOverlay.classList.add('overlay-visible');
  startOverlay.classList.remove('overlay-visible');
  pauseOverlay.classList.remove('overlay-visible');
  syncSettings();
}

function closeOptions() {
  optionsOverlay.classList.remove('overlay-visible');
  if (optionsReturnState === 'menu') startOverlay.classList.add('overlay-visible');
  if (optionsReturnState === 'paused') pauseOverlay.classList.add('overlay-visible');
}

function tryJump() {
  if (player.coyote > 0 || (player.jumps > 0 && !player.grounded)) {
    const wasGrounded = player.grounded || player.coyote > 0;
    player.vy = wasGrounded ? -650 : -590;
    player.grounded = false;
    player.coyote = 0;
    player.jumps = wasGrounded ? 1 : 0;
    player.stretch = 1.18;
    burst(player.x + player.w / 2, player.y + player.h, colors.cyan, 10, 100);
    playSfx('jump');
  } else if (player.grounded) {
    player.vy = -650;
    player.grounded = false;
    player.jumps = 1;
  }
}

function tryDash() {
  if (player.dashCooldown > 0 || player.dashTimer > 0) return;
  player.dashTimer = .2;
  player.dashCooldown = 1.15;
  player.invuln = Math.max(player.invuln, .3);
  player.vx = 690 * player.facing;
  player.vy = 0;
  player.stretch = 1.45;
  burst(player.x, player.y + player.h / 2, colors.pink, 16, 180);
  playSfx('dash');
}

function tryAttack() {
  player.attackTimer = .18;
  playSfx('attack');
  const slash = {
    x: player.facing > 0 ? player.x + player.w - 2 : player.x - 50,
    y: player.y + 5,
    w: 52,
    h: 43,
  };
  let hit = false;
  for (const enemy of enemies) {
    if (!enemy.dead && rectsOverlap(slash, enemy, 3)) {
      enemy.dead = true;
      hit = true;
      award(150);
      burst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, colors.lime, 24, 220);
      playSfx('hit');
    }
  }
  if (hit && !settings.reducedMotion) shake = Math.max(shake, 7);
}

function damage(amount, reason) {
  if (player.invuln > 0 || state !== 'running') return;
  if (player.shield) {
    player.shield = false;
    player.invuln = .65;
    burst(player.x + player.w / 2, player.y + player.h / 2, colors.cyan, 30, 230);
    playSfx('powerup');
    return;
  }
  player.health -= amount;
  player.invuln = .9;
  player.vy = -330;
  player.vx = -190;
  shake = settings.reducedMotion ? 0 : 14;
  playSfx('damage');
  burst(player.x + player.w / 2, player.y + player.h / 2, colors.pink, 20, 190);
  if (player.health <= 0) endRun(reason);
}

function award(points) {
  combo = Math.min(99, combo + 1);
  comboTimer = 2.6;
  score += Math.round(points * (1 + Math.max(0, combo - 1) * .15));
}

function update(dt) {
  runTime += dt;
  const profileSettings = difficultyProfile();
  difficulty = profileSettings.start + Math.min(profileSettings.cap, distance / profileSettings.growth);
  const worldSpeed = (190 + Math.min(100, distance * .022)) * profileSettings.speed;
  score += worldSpeed * dt * .035;
  comboTimer = Math.max(0, comboTimer - dt);
  if (comboTimer === 0) combo = 0;
  const axis = (actionDown('right') ? 1 : 0) - (actionDown('left') ? 1 : 0);
  const targetSpeed = worldSpeed + axis * 245;

  if (actionPressed('jump')) tryJump();
  if (actionPressed('dash')) tryDash();
  if (actionPressed('attack')) tryAttack();

  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.attackTimer = Math.max(0, player.attackTimer - dt);
  player.invuln = Math.max(0, player.invuln - dt);
  player.coyote = Math.max(0, player.coyote - dt);
  player.dashTimer = Math.max(0, player.dashTimer - dt);

  if (player.dashTimer > 0) {
    player.vx = 690 * player.facing;
    player.vy = 0;
    if (!settings.reducedMotion && Math.random() < .8) afterimages.push({ x: player.x, y: player.y, life: .25, maxLife: .25 });
  } else {
    player.vx = lerp(player.vx, targetSpeed, 1 - Math.pow(.0007, dt));
    player.vy += 1680 * dt;
  }

  if (axis !== 0) player.facing = axis;
  const oldY = player.y;
  const oldBottom = player.y + player.h;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.grounded = false;

  for (const platform of platforms) {
    if (player.x + player.w <= platform.x || player.x >= platform.x + platform.w) continue;
    const newBottom = player.y + player.h;
    if (player.vy >= 0 && oldBottom <= platform.y && newBottom >= platform.y) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.grounded = true;
      player.jumps = 2;
      player.coyote = .1;
      player.squash = 1.14;
      if (oldY + player.h < platform.y - 24) {
        burst(player.x + player.w / 2, platform.y, colors.cyan, 12, 130);
        if (!settings.reducedMotion) shake = Math.min(10, shake + 3);
        playSfx('land');
      }
    } else if (player.vy < 0 && player.y <= platform.y + platform.h && oldY >= platform.y + platform.h) {
      player.y = platform.y + platform.h;
      player.vy = 40;
    }
  }

  for (const hazard of hazards) {
    hazard.phase += dt * hazard.speed;
    const hitbox = { x: hazard.x, y: hazard.y - 10, w: hazard.w, h: hazard.h + 20 };
    if (Math.sin(hazard.phase) > -.55 && rectsOverlap(player, hitbox, 2)) damage(20, 'A pulse laser severed the run.');
  }

  for (const enemy of enemies) {
    if (enemy.dead) continue;
    enemy.phase += dt * enemy.speed;
    enemy.y = enemy.baseY + Math.sin(enemy.phase) * 15;
    if (rectsOverlap(player, enemy, 2)) {
      if (player.attackTimer > 0) enemy.dead = true;
      else damage(22, 'A rogue drone locked onto your signal.');
    }
  }

  for (const core of cores) {
    if (core.collected) continue;
    core.phase += dt * 3;
    if (rectsOverlap(player, { x: core.x - core.r, y: core.y - core.r, w: core.r * 2, h: core.r * 2 }, 8)) {
      core.collected = true;
      coreCount += 1;
      player.cores = coreCount;
      award(100);
      burst(core.x, core.y, colors.lime, 18, 160);
      playSfx('core');
    }
  }

  for (const repairStar of repairStars) {
    if (repairStar.collected) continue;
    repairStar.phase += dt * 3.6;
    if (rectsOverlap(player, { x: repairStar.x - repairStar.r, y: repairStar.y - repairStar.r, w: repairStar.r * 2, h: repairStar.r * 2 }, 10)) {
      repairStar.collected = true;
      player.health = Math.min(100, player.health + 24);
      award(75);
      burst(repairStar.x, repairStar.y, colors.cyan, 24, 190);
      playSfx('repair');
    }
  }

  for (const powerup of powerups) {
    if (powerup.collected) continue;
    powerup.phase += dt * 3;
    if (rectsOverlap(player, { x: powerup.x - powerup.r, y: powerup.y - powerup.r, w: powerup.r * 2, h: powerup.r * 2 }, 10)) {
      powerup.collected = true;
      if (powerup.kind === 'shield') player.shield = true;
      else player.dashCooldown = 0;
      award(125);
      burst(powerup.x, powerup.y, powerup.kind === 'shield' ? colors.cyan : colors.pink, 28, 220);
      playSfx('powerup');
    }
  }

  if (player.y > HEIGHT + 140) endRun('You fell beyond the safe line.');

  distance = Math.max(0, (player.x - 150) / 10);
  generateAhead(cameraX + WIDTH + 1800);
  cleanupWorld();
  updateParticles(dt);

  const targetCameraX = player.x - 285;
  cameraX = lerp(cameraX, targetCameraX, 1 - Math.pow(.0005, dt));
  cameraY = lerp(cameraY, clamp((player.y - 340) * .18, -28, 45), 1 - Math.pow(.002, dt));
  shake = Math.max(0, shake - dt * 24);
  player.squash = lerp(player.squash, 1, 1 - Math.pow(.005, dt));
  player.stretch = lerp(player.stretch, 1, 1 - Math.pow(.005, dt));
  updateHud();
  updateTutorialTip();
}

function updateTutorialTip() {
  if (!tutorialMode || state !== 'running') {
    tutorialTip.classList.remove('visible');
    return;
  }
  const lessons = [
    [0, 'TRAINING 01 // MOVE WITH A / D OR THE LEFT STICK'],
    [120, 'TRAINING 02 // JUMP WITH SPACE OR GAMEPAD A'],
    [330, 'TRAINING 03 // DOUBLE-JUMP TO CORRECT YOUR LANDING'],
    [560, 'TRAINING 04 // DASH THROUGH DANGER WITH SHIFT OR GAMEPAD B'],
    [820, 'TRAINING 05 // STRIKE DRONES WITH J OR GAMEPAD X'],
    [1080, 'TRAINING 06 // COLLECT CORES AND REPAIR STARS'],
  ];
  let nextStep = -1;
  for (let i = 0; i < lessons.length; i += 1) if (distance >= lessons[i][0]) nextStep = i;
  if (nextStep !== tutorialStep) {
    tutorialStep = nextStep;
    if (tutorialStep >= 0) {
      tutorialTip.textContent = lessons[tutorialStep][1];
      tutorialTip.classList.add('visible');
    }
  }
  if (distance > 1320) tutorialTip.classList.remove('visible');
}

function cleanupWorld() {
  const cutoff = cameraX - 500;
  platforms = platforms.filter((item) => item.x + item.w > cutoff);
  hazards = hazards.filter((item) => item.x + item.w > cutoff);
  enemies = enemies.filter((item) => !item.dead && item.x + item.w > cutoff);
  cores = cores.filter((item) => !item.collected && item.x + item.r > cutoff);
  repairStars = repairStars.filter((item) => !item.collected && item.x + item.r > cutoff);
  powerups = powerups.filter((item) => !item.collected && item.x + item.r > cutoff);
  afterimages = afterimages.filter((item) => (item.life -= .016) > 0);
}

function burst(x, y, color, count = 12, force = 100) {
  if (settings.reducedMotion) count = Math.ceil(count * .45);
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * TAU;
    const speed = rand(force * .3, force);
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: rand(.25, .65),
      maxLife: .65,
      size: rand(2, 5),
      color,
      gravity: rand(20, 240),
    });
  }
}

function updateParticles(dt) {
  particles = particles.filter((particle) => {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += particle.gravity * dt;
    particle.vx *= .985;
    return particle.life > 0;
  });
}

function updateHud() {
  distanceEl.textContent = `${String(Math.floor(distance)).padStart(4, '0')}m`;
  zoneEl.textContent = currentMap().name;
  scoreEl.textContent = String(Math.floor(score)).padStart(6, '0');
  comboEl.textContent = `x${Math.max(1, combo)}`;
  comboEl.style.color = combo > 1 ? 'var(--lime)' : '';
  coresEl.textContent = String(coreCount).padStart(2, '0');
  healthBar.style.width = `${clamp(player.health, 0, 100)}%`;
  dashChip.textContent = player.dashCooldown <= 0 ? 'DASH READY' : `DASH ${player.dashCooldown.toFixed(1)}s`;
  dashChip.classList.toggle('cooldown', player.dashCooldown > 0);
}

function worldToScreen(x, y) {
  return { x: x - cameraX, y: y - cameraY };
}

function draw() {
  const offsetX = shake > 0 ? rand(-shake, shake) : 0;
  const offsetY = shake > 0 ? rand(-shake, shake) : 0;
  ctx.save();
  ctx.translate(offsetX, offsetY);
  drawBackground();
  drawWorld();
  drawPlayer();
  drawParticles();
  ctx.restore();
}

function drawBackground() {
  const map = currentMap();
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, map.top);
  gradient.addColorStop(.52, map.mid);
  gradient.addColorStop(1, map.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.globalAlpha = .35;
  for (const star of stars) {
    const x = ((star.x - cameraX * star.speed) % (WIDTH + 100) + WIDTH + 100) % (WIDTH + 100) - 50;
    ctx.fillStyle = colors.white;
    ctx.globalAlpha = star.alpha * (.65 + Math.sin(runTime * 1.8 + star.x) * .35);
    ctx.fillRect(x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  drawCityLayer(.08, 450, map.cityA, 90, 170);
  drawCityLayer(.16, 510, map.cityB, 45, 120);
  drawPipes(.28, 388, map.pipe);
  drawMapMotif(map);
  drawDynamicSignals(map);

  const horizon = 520 - cameraY;
  ctx.save();
  ctx.globalAlpha = .14;
  ctx.strokeStyle = colors.cyan;
  ctx.lineWidth = 1;
  for (let i = -1; i < 14; i += 1) {
    const x = ((i * 120 - cameraX * .4) % 120) - 120;
    ctx.beginPath();
    ctx.moveTo(x, horizon);
    ctx.lineTo(x + 230, HEIGHT);
    ctx.stroke();
  }
  for (let y = horizon; y < HEIGHT; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCityLayer(speed, baseY, color, minWidth, maxHeight) {
  const start = Math.floor((cameraX * speed - 200) / 90) * 90;
  ctx.fillStyle = color;
  for (let x = start; x < cameraX * speed + WIDTH + 200; x += rand(minWidth, minWidth + 70)) {
    const width = rand(minWidth, minWidth + 80);
    const height = rand(40, maxHeight);
    const screenX = x - cameraX * speed;
    ctx.fillRect(screenX, baseY - height - cameraY * speed, width, height);
    ctx.fillStyle = Math.random() > .5 ? 'rgba(110,247,255,.13)' : 'rgba(255,95,183,.1)';
    for (let wy = baseY - height + 16; wy < baseY - 10; wy += 22) {
      if (chance(.5)) ctx.fillRect(screenX + 12, wy - cameraY * speed, 4, 2);
      if (chance(.35)) ctx.fillRect(screenX + width - 18, wy - cameraY * speed, 4, 2);
    }
    ctx.fillStyle = color;
  }
}

function drawPipes(speed, baseY, pipeColor) {
  ctx.save();
  ctx.translate(-cameraX * speed, -cameraY * speed);
  ctx.globalAlpha = .22;
  ctx.strokeStyle = pipeColor;
  ctx.lineWidth = 9;
  for (let x = -200; x < cameraX * speed + WIDTH + 300; x += 260) {
    ctx.beginPath();
    ctx.moveTo(x, baseY + 50);
    ctx.lineTo(x + 100, baseY + 50);
    ctx.lineTo(x + 130, baseY - 60);
    ctx.lineTo(x + 245, baseY - 60);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDynamicSignals(map) {
  ctx.save();
  ctx.globalAlpha = .16;
  ctx.strokeStyle = map.accent;
  ctx.fillStyle = map.hazard;
  for (let i = 0; i < 8; i += 1) {
    const x = ((i * 220 + runTime * (38 + i * 7) - cameraX * .08) % (WIDTH + 260) + WIDTH + 260) % (WIDTH + 260) - 130;
    const y = 105 + (i % 4) * 62 + Math.sin(runTime * 1.4 + i) * 10;
    ctx.fillRect(x, y, 34 + Math.sin(runTime * 2 + i) * 18, 2);
    ctx.beginPath();
    ctx.arc(x + 42, y + 1, 3 + Math.max(0, Math.sin(runTime * 3 + i)) * 3, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = .1;
  ctx.lineWidth = 2;
  const scanY = ((runTime * 46) % (HEIGHT + 100)) - 50;
  ctx.beginPath();
  ctx.moveTo(0, scanY);
  ctx.lineTo(WIDTH, scanY + 35);
  ctx.stroke();
  ctx.restore();
}

function drawMapMotif(map) {
  const pulse = .45 + Math.sin(runTime * 4.2) * .1;
  ctx.save();
  ctx.globalAlpha = .18 + pulse * .08;
  ctx.strokeStyle = map.accent;
  ctx.fillStyle = map.accent;
  ctx.lineWidth = 2;
  if (map.motif === 'skyline') {
    const x = 890 - ((cameraX * .12) % 760);
    ctx.beginPath();
    ctx.arc(x, 195 - cameraY * .1, 100, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 145, 195 - cameraY * .1);
    ctx.lineTo(x + 145, 195 - cameraY * .1);
    ctx.stroke();
  } else if (map.motif === 'reactor') {
    const x = 980 - ((cameraX * .16) % 900);
    ctx.beginPath();
    ctx.arc(x, 245 - cameraY * .15, 150, 0, TAU);
    ctx.arc(x, 245 - cameraY * .15, 105, 0, TAU);
    ctx.arc(x, 245 - cameraY * .15, 58, 0, TAU);
    ctx.stroke();
  } else if (map.motif === 'market') {
    for (let x = -80 - ((cameraX * .2) % 260); x < WIDTH + 260; x += 260) {
      ctx.strokeRect(x, 160 - cameraY * .1, 170, 72);
      ctx.fillRect(x + 18, 178 - cameraY * .1, 76, 5);
      ctx.fillRect(x + 18, 193 - cameraY * .1, 112, 3);
    }
  } else if (map.motif === 'orbital') {
    const x = 720 - ((cameraX * .08) % 940);
    ctx.beginPath();
    ctx.ellipse(x, 240 - cameraY * .12, 250, 70, -.18, 0, TAU);
    ctx.ellipse(x, 240 - cameraY * .12, 190, 48, -.18, 0, TAU);
    ctx.stroke();
  } else {
    for (let i = 0; i < 7; i += 1) {
      const angle = runTime * .12 + i * TAU / 7;
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2, 250 - cameraY * .1);
      ctx.lineTo(WIDTH / 2 + Math.cos(angle) * 620, 250 - cameraY * .1 + Math.sin(angle) * 280);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(WIDTH / 2, 250 - cameraY * .1, 64 + Math.sin(runTime * 2) * 9, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawWorld() {
  for (const platform of platforms) {
    const point = worldToScreen(platform.x, platform.y);
    if (point.x > WIDTH + 80 || point.x + platform.w < -80) continue;
    const glow = platform.accent || currentMap().accent;
    ctx.save();
    ctx.shadowBlur = 16;
    ctx.shadowColor = glow;
    ctx.fillStyle = 'rgba(14, 24, 50, .95)';
    ctx.fillRect(point.x, point.y, platform.w, platform.h);
    ctx.shadowBlur = 0;
    ctx.fillStyle = glow;
    ctx.fillRect(point.x, point.y, platform.w, 3);
    ctx.globalAlpha = .2;
    ctx.fillStyle = glow;
    for (let x = point.x + 12; x < point.x + platform.w - 4; x += 32) ctx.fillRect(x, point.y + 14, 17, 2);
    ctx.restore();
  }

  for (const hazard of hazards) {
    const point = worldToScreen(hazard.x, hazard.y);
    const hazardColor = currentMap().hazard;
    const pulse = .45 + Math.max(0, Math.sin(hazard.phase)) * .55;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.shadowBlur = 22;
    ctx.shadowColor = hazardColor;
    ctx.fillStyle = hazardColor;
    if (hazard.kind === 'spike') {
      ctx.beginPath();
      for (let x = 0; x < hazard.w; x += 16) {
        ctx.moveTo(point.x + x, point.y + 5);
        ctx.lineTo(point.x + x + 8, point.y - 18);
        ctx.lineTo(point.x + x + 16, point.y + 5);
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = .28;
      ctx.fillRect(point.x, point.y + 6, hazard.w, 3);
    } else if (hazard.kind === 'saw') {
      ctx.save();
      ctx.translate(point.x + hazard.w / 2, point.y - 4);
      ctx.rotate(hazard.phase);
      ctx.beginPath();
      for (let i = 0; i < 12; i += 1) {
        const radius = i % 2 ? 15 : 23;
        const angle = i * TAU / 12;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (hazard.kind === 'gate') {
      ctx.fillRect(point.x, point.y, hazard.w, hazard.h);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = .45;
      ctx.fillRect(point.x - 7, point.y + 10, hazard.w + 14, 3);
      ctx.fillRect(point.x - 7, point.y + hazard.h - 13, hazard.w + 14, 3);
    } else {
      ctx.fillRect(point.x, point.y, hazard.w, 3);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = .5;
      ctx.fillRect(point.x + 5, point.y + 7, hazard.w - 10, 2);
    }
    ctx.restore();
  }

  for (const enemy of enemies) {
    const point = worldToScreen(enemy.x, enemy.y);
    ctx.save();
    ctx.translate(point.x + enemy.w / 2, point.y + enemy.h / 2);
    const enemyColor = enemy.kind === 'turret' ? colors.pink : enemy.kind === 'orb' ? colors.violet : colors.orange;
    ctx.shadowBlur = 16;
    ctx.shadowColor = enemyColor;
    ctx.fillStyle = '#261e37';
    ctx.strokeStyle = enemyColor;
    ctx.lineWidth = 2;
    if (enemy.kind === 'crawler') {
      ctx.fillRect(-20, -8, 40, 16);
      ctx.strokeRect(-20, -8, 40, 16);
      ctx.fillStyle = enemyColor;
      ctx.fillRect(-15, 8, 6, 8); ctx.fillRect(9, 8, 6, 8);
    } else if (enemy.kind === 'turret') {
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.rotate(Math.sin(runTime * 2 + enemy.phase) * .4);
      ctx.fillStyle = enemyColor; ctx.fillRect(0, -3, 24, 6);
    } else if (enemy.kind === 'orb') {
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = enemyColor; ctx.beginPath(); ctx.arc(0, 0, 5 + Math.sin(runTime * 5) * 2, 0, TAU); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-20, 0); ctx.lineTo(-12, -12); ctx.lineTo(14, -12); ctx.lineTo(20, 0);
      ctx.lineTo(12, 12); ctx.lineTo(-14, 12); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = enemyColor; ctx.fillRect(-9, -2, 18, 4);
    }
    ctx.restore();
  }

  for (const core of cores) {
    const point = worldToScreen(core.x, core.y + Math.sin(core.phase) * 7);
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(core.phase * .35);
    ctx.shadowBlur = 24;
    ctx.shadowColor = colors.lime;
    ctx.fillStyle = colors.lime;
    ctx.beginPath();
    ctx.moveTo(0, -core.r);
    ctx.lineTo(core.r * .72, 0);
    ctx.lineTo(0, core.r);
    ctx.lineTo(-core.r * .72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const repairStar of repairStars) {
    const point = worldToScreen(repairStar.x, repairStar.y + Math.sin(repairStar.phase) * 6);
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(repairStar.phase * .25);
    ctx.shadowBlur = 26;
    ctx.shadowColor = colors.cyan;
    ctx.fillStyle = colors.cyan;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 ? repairStar.r * .42 : repairStar.r;
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors.white;
    ctx.fillRect(-2, -repairStar.r * .55, 4, repairStar.r * 1.1);
    ctx.fillRect(-repairStar.r * .55, -2, repairStar.r * 1.1, 4);
    ctx.restore();
  }

  for (const powerup of powerups) {
    const point = worldToScreen(powerup.x, powerup.y + Math.sin(powerup.phase) * 7);
    const powerColor = powerup.kind === 'shield' ? colors.cyan : colors.pink;
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(powerup.phase * .2);
    ctx.shadowBlur = 28;
    ctx.shadowColor = powerColor;
    ctx.strokeStyle = powerColor;
    ctx.fillStyle = 'rgba(8, 15, 34, .92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (powerup.kind === 'shield') {
      ctx.moveTo(0, -powerup.r); ctx.lineTo(powerup.r, -powerup.r * .35); ctx.lineTo(powerup.r * .72, powerup.r * .75);
      ctx.lineTo(0, powerup.r); ctx.lineTo(-powerup.r * .72, powerup.r * .75); ctx.lineTo(-powerup.r, -powerup.r * .35); ctx.closePath();
    } else {
      ctx.arc(0, 0, powerup.r * .72, 0, TAU);
      ctx.moveTo(0, -powerup.r); ctx.lineTo(0, powerup.r);
      ctx.moveTo(-powerup.r, 0); ctx.lineTo(powerup.r, 0);
    }
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = powerColor;
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(powerup.kind === 'shield' ? 'S' : 'D', 0, 1);
    ctx.restore();
  }
}

function drawBotShape(skin) {
  ctx.beginPath();
  if (skin.shape === 'lightning') {
    ctx.moveTo(-14, 24); ctx.lineTo(-5, 5); ctx.lineTo(-15, 5); ctx.lineTo(4, -28);
    ctx.lineTo(1, -7); ctx.lineTo(14, -7); ctx.lineTo(-5, 26); ctx.closePath();
  } else if (skin.shape === 'ufo') {
    ctx.ellipse(0, 8, 25, 12, 0, 0, TAU);
    ctx.moveTo(-12, 4); ctx.quadraticCurveTo(0, -22, 12, 4); ctx.closePath();
  } else if (skin.shape === 'imposter') {
    ctx.moveTo(-15, 24); ctx.lineTo(-16, -7); ctx.quadraticCurveTo(-14, -25, 1, -25);
    ctx.lineTo(12, -20); ctx.lineTo(17, -7); ctx.lineTo(14, 24); ctx.closePath();
  } else if (skin.shape === 'cube') {
    ctx.moveTo(-21, -16); ctx.lineTo(2, -27); ctx.lineTo(21, -15); ctx.lineTo(19, 18);
    ctx.lineTo(-3, 27); ctx.lineTo(-21, 15); ctx.closePath();
  } else if (skin.shape === 'ghost') {
    ctx.moveTo(-20, 22); ctx.lineTo(-21, -4); ctx.quadraticCurveTo(-20, -25, 0, -25);
    ctx.quadraticCurveTo(20, -25, 21, -4); ctx.lineTo(21, 20); ctx.lineTo(12, 13);
    ctx.lineTo(4, 23); ctx.lineTo(-4, 13); ctx.lineTo(-12, 23); ctx.closePath();
  } else if (skin.shape === 'droid') {
    ctx.moveTo(-18, 22); ctx.lineTo(-20, -4); ctx.quadraticCurveTo(-18, -25, 0, -29);
    ctx.quadraticCurveTo(18, -25, 20, -4); ctx.lineTo(18, 22); ctx.closePath();
  } else if (skin.shape === 'spike') {
    ctx.moveTo(-14, 23); ctx.lineTo(-17, -4); ctx.lineTo(-7, -12); ctx.lineTo(0, -29);
    ctx.lineTo(7, -12); ctx.lineTo(17, -4); ctx.lineTo(14, 23); ctx.closePath();
  } else if (skin.shape === 'beast') {
    ctx.moveTo(-16, 22); ctx.lineTo(-18, -8); ctx.lineTo(-10, -18); ctx.lineTo(-15, -29);
    ctx.lineTo(-3, -23); ctx.lineTo(3, -23); ctx.lineTo(15, -29); ctx.lineTo(10, -18);
    ctx.lineTo(18, -8); ctx.lineTo(16, 22); ctx.closePath();
  } else {
    ctx.roundRect(-14, -24, 28, 48, 8);
  }
  ctx.fill();
}

function drawBotDetails(skin) {
  ctx.fillStyle = skin.visor;
  if (skin.shape === 'lightning') {
    ctx.fillRect(-7, -5, 14, 6);
    ctx.fillStyle = skin.accent;
    ctx.fillRect(-3, -4, 6, 2);
    ctx.strokeStyle = skin.glow;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-17, 17); ctx.lineTo(-9, 12); ctx.lineTo(-13, 7); ctx.stroke();
  } else if (skin.shape === 'ufo') {
    ctx.beginPath(); ctx.ellipse(0, -6, 10, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = skin.accent;
    ctx.fillRect(-15, 6, 30, 4);
    ctx.fillStyle = skin.glow;
    ctx.fillRect(-11, 14, 5, 5); ctx.fillRect(-2, 16, 5, 5); ctx.fillRect(7, 14, 5, 5);
  } else if (skin.shape === 'imposter') {
    ctx.fillRect(-9, -11, 18, 10);
    ctx.fillStyle = skin.accent;
    ctx.fillRect(-7, -8, 14, 3);
    ctx.fillStyle = skin.glow;
    ctx.fillRect(-13, 18, 26, 5);
  } else if (skin.shape === 'cube') {
    ctx.fillRect(-10, -8, 20, 11);
    ctx.fillStyle = skin.accent;
    ctx.fillRect(-7, -5, 14, 3);
    ctx.strokeStyle = skin.glow;
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, 8, 28, 10);
  } else if (skin.shape === 'ghost') {
    ctx.beginPath(); ctx.arc(-8, -5, 4, 0, TAU); ctx.arc(8, -5, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = skin.glow;
    ctx.fillRect(-13, 10, 26, 3);
  } else if (skin.shape === 'droid') {
    ctx.fillRect(-12, -11, 24, 10);
    ctx.fillStyle = skin.accent;
    ctx.fillRect(-8, -8, 16, 3);
    ctx.strokeStyle = skin.glow;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(0, -36); ctx.stroke();
    ctx.fillStyle = skin.glow;
    ctx.beginPath(); ctx.arc(0, -38, 3, 0, TAU); ctx.fill();
    ctx.fillRect(-15, 15, 8, 5); ctx.fillRect(7, 15, 8, 5);
  } else if (skin.shape === 'spike') {
    ctx.fillRect(-10, -11, 20, 10);
    ctx.fillStyle = skin.accent;
    ctx.fillRect(-7, -8, 14, 3);
    ctx.fillStyle = skin.glow;
    ctx.fillRect(-13, 18, 26, 5);
  } else if (skin.shape === 'beast') {
    ctx.fillRect(-11, -11, 22, 9);
    ctx.fillStyle = skin.accent;
    ctx.fillRect(-8, -8, 16, 3);
    ctx.fillStyle = skin.glow;
    ctx.fillRect(-15, 17, 30, 5);
  } else {
    ctx.fillRect(-10, -11, 20, 10);
    ctx.fillStyle = skin.accent;
    ctx.fillRect(-7, -8, 14, 3);
    ctx.fillStyle = skin.glow;
    ctx.fillRect(-13, 18, 26, 5);
  }
}

function drawPlayer() {
  const skin = currentSkin();
  for (const ghost of afterimages) {
    const point = worldToScreen(ghost.x, ghost.y);
    ctx.save();
    ctx.globalAlpha = ghost.life / ghost.maxLife * .32;
    ctx.fillStyle = colors.pink;
    ctx.shadowBlur = 18;
    ctx.shadowColor = colors.pink;
    ctx.fillRect(point.x, point.y, player.w, player.h);
    ctx.restore();
  }

  const point = worldToScreen(player.x + player.w / 2, player.y + player.h / 2);
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.scale(player.facing, 1);
  ctx.scale(player.stretch, player.squash);
  if (player.invuln > 0 && Math.floor(runTime * 18) % 2 === 0) ctx.globalAlpha = .45;
  ctx.shadowBlur = 28;
  ctx.shadowColor = skin.glow;
  ctx.fillStyle = skin.body;
  drawBotShape(skin);
  ctx.shadowBlur = 0;
  drawBotDetails(skin);

  if (player.shield) {
    ctx.strokeStyle = colors.cyan;
    ctx.shadowBlur = 18;
    ctx.shadowColor = colors.cyan;
    ctx.globalAlpha = .72 + Math.sin(runTime * 5) * .18;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(runTime * 3) * 2, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (player.attackTimer > 0) {
    const slashProgress = 1 - player.attackTimer / .18;
    ctx.save();
    ctx.rotate(-.9 + slashProgress * 1.8);
    ctx.strokeStyle = colors.lime;
    ctx.shadowBlur = 22;
    ctx.shadowColor = colors.lime;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(22, 0, 37, -1.1, .6);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawParticles() {
  for (const particle of particles) {
    const point = worldToScreen(particle.x, particle.y);
    ctx.save();
    ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.shadowBlur = 12;
    ctx.shadowColor = particle.color;
    ctx.fillRect(point.x, point.y, particle.size, particle.size);
    ctx.restore();
  }
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) {
    console.warn('Fullscreen unavailable:', error);
  }
}

function updateFullscreenButton() {
  fullscreenButton.textContent = document.fullscreenElement ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
}

document.addEventListener('fullscreenchange', updateFullscreenButton);

function pollGamepad() {
  const pad = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (!pad) {
    gamepadAxis = 0;
    gamepadDown.clear();
    return;
  }
  const pressed = (index) => Boolean(pad.buttons?.[index]?.pressed);
  const axisValue = pad.axes?.[0] || 0;
  gamepadAxis = pressed(14) ? -1 : pressed(15) ? 1 : Math.abs(axisValue) > .2 ? axisValue : 0;
  const nextDown = new Set();
  const actionButtons = [['jump', 0], ['dash', 1], ['attack', 2]];
  for (const [action, index] of actionButtons) {
    if (pressed(index)) {
      nextDown.add(action);
      if (!gamepadDown.has(action)) justPressed.add(controls[action]);
    }
  }
  if (pressed(9) && !gamepadDown.has('pause')) togglePause();
  if (pressed(9)) nextDown.add('pause');
  gamepadDown.clear();
  nextDown.forEach((value) => gamepadDown.add(value));
}

const normalizeKey = (value) => value === ' ' ? 'Space' : (value.length === 1 ? value.toLowerCase() : value);

function frame(timestamp) {
  pollGamepad();
  const elapsed = timestamp - lastTime || 16;
  lastTime = timestamp;
  const frameInterval = settings.fpsLimit > 0 ? 1000 / settings.fpsLimit : (settings.vsync ? 0 : 1000 / 144);
  if (frameInterval > 0 && timestamp - lastRenderTime < frameInterval) {
    requestAnimationFrame(frame);
    return;
  }
  lastRenderTime = timestamp;
  const dt = Math.min(.034, elapsed / 1000 || .016);
  if (state === 'running') update(dt);
  draw();
  justPressed.clear();
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
  const key = normalizeKey(event.key);
  if (remappingAction) {
    event.preventDefault();
    if (key === 'Escape') remappingAction = undefined;
    else {
      controls[remappingAction] = key;
      localStorage.setItem('neon-protocol-controls', JSON.stringify(controls));
      remappingAction = undefined;
    }
    syncBindingButtons();
    return;
  }
  if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Shift'].includes(event.key)) event.preventDefault();
  if (!keys.has(key)) justPressed.add(key);
  keys.add(key);
  if (key === 'p') togglePause();
  if (key === 'f') toggleFullscreen();
  if (key === 'Escape' && optionsOverlay.classList.contains('overlay-visible')) closeOptions();
  if (key === 'Enter' && state === 'menu') startRun();
  if (key === 'r' && state === 'gameover') startRun();
});
window.addEventListener('keyup', (event) => {
  const key = normalizeKey(event.key);
  keys.delete(key);
});

$('#start-button').addEventListener('click', () => startRun(false));
$('#tutorial-button').addEventListener('click', () => startRun(true));
$('#restart-button').addEventListener('click', () => startRun(false));
pauseButton.addEventListener('click', togglePause);
resumeButton.addEventListener('click', togglePause);
$('#menu-options-button').addEventListener('click', () => openOptions('menu'));
$('#pause-options-button').addEventListener('click', () => openOptions('paused'));
$('#close-options-button').addEventListener('click', closeOptions);

sfxToggle.addEventListener('change', () => {
  settings.sfx = sfxToggle.checked;
  if (settings.sfx) ensureAudio();
  syncSettings();
});
musicToggle.addEventListener('change', () => {
  settings.music = musicToggle.checked;
  if (settings.music) ensureAudio();
  syncSettings();
});
motionToggle.addEventListener('change', () => {
  settings.reducedMotion = motionToggle.checked;
  syncSettings();
});
difficultySelect.addEventListener('change', () => {
  settings.difficulty = difficultySelect.value;
  syncSettings();
});
resolutionSelect.addEventListener('change', () => {
  settings.resolution = resolutionSelect.value;
  syncSettings();
});
fpsSelect.addEventListener('change', () => {
  settings.fpsLimit = Number(fpsSelect.value);
  syncSettings();
});
vsyncToggle.addEventListener('change', () => {
  settings.vsync = vsyncToggle.checked;
  syncSettings();
});
document.querySelectorAll('.bind-button').forEach((button) => {
  button.addEventListener('click', () => {
    remappingAction = button.dataset.action;
    syncBindingButtons();
  });
});
sfxVolumeEl.addEventListener('input', () => {
  settings.sfxVolume = Number(sfxVolumeEl.value) / 100;
  syncSettings();
});
musicVolumeEl.addEventListener('input', () => {
  settings.musicVolume = Number(musicVolumeEl.value) / 100;
  syncSettings();
});
skinSelect.addEventListener('change', () => {
  settings.skin = skinSelect.value;
  syncSettings();
});
mapSelect.addEventListener('change', () => {
  settings.map = mapSelect.value;
  syncSettings();
  updateHud();
});
fullscreenButton.addEventListener('click', toggleFullscreen);

resetRun();
syncSettings();
updateHud();
requestAnimationFrame(frame);
