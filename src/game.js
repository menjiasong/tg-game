(function() {
'use strict';

// ============================================================
// CONSTANTS
// ============================================================
const W = 960, H = 540;
const HUD_H = 44, CARD_H = 100;

const canvas = document.getElementById('gc');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
canvas.style.width = Math.min(W, window.innerWidth) + 'px';
canvas.style.height = Math.min(H, window.innerHeight) + 'px';

// ============================================================
// ASSET LOADING
// ============================================================
const spriteCache = {};   // key → Image
const frameCache = {};    // key → { animType: [{x,y,w,h}] }

async function loadJSON(url) {
  const r = await fetch(url);
  return r.json();
}

async function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed: ' + url));
    img.src = url;
  });
}

function parsePlistXML(xml) {
  const frames = {};
  const re = /<key>([^<]+\.png)<\/key>\s*<dict>\s*<key>frame<\/key>\s*<string>\{\{([^}]+)\},\{([^}]+)\}\}<\/string>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const [x, y] = m[2].split(',').map(Number);
    const [w, h] = m[3].split(',').map(Number);
    frames[m[1]] = { x, y, w, h };
  }
  return frames;
}

function groupAnims(frames) {
  const anims = {};
  for (const [name, rect] of Object.entries(frames)) {
    const parts = name.split('_');
    parts.pop();
    const type = parts.pop();
    if (!anims[type]) anims[type] = [];
    anims[type].push({ name, ...rect });
  }
  for (const k of Object.keys(anims)) anims[k].sort((a,b) => a.name.localeCompare(b.name));
  return anims;
}

async function loadUnit(unitName) {
  const key = unitName;
  if (frameCache[key]) return frameCache[key];

  // Load spritesheet
  const imgUrl = 'duelyst/units/' + unitName + '.png';
  const plistUrl = 'duelyst/units/' + unitName + '.plist';

  const [img, plistResp] = await Promise.all([
    loadImage(imgUrl),
    fetch(plistUrl).then(r => r.text()),
  ]);

  spriteCache[key] = img;
  const frames = parsePlistXML(plistResp);
  const anims = groupAnims(frames);
  frameCache[key] = anims;
  return anims;
}

// ============================================================
// SPRITE RENDERER
// ============================================================
class Sprite {
  constructor(unitName) {
    this.unitName = unitName;
    this.anims = frameCache[unitName] || null;
    this.currentAnim = 'breathing';
    this.frameIdx = 0;
    this.timer = 0;
    this.flipH = false;
    this.loaded = !!this.anims;
  }

  setAnim(name) {
    if (!this.anims) return;
    if (this.currentAnim === name) return;
    if (this.anims[name] && this.anims[name].length > 0) {
      this.currentAnim = name;
      this.frameIdx = 0;
      this.timer = 0;
    }
  }

  update(dt) {
    if (!this.anims) return;
    const frames = this.anims[this.currentAnim];
    if (!frames || frames.length === 0) return;
    this.timer += dt;
    const fps = 10;
    if (this.timer >= 1/fps) {
      this.timer -= 1/fps;
      this.frameIdx = (this.frameIdx + 1) % frames.length;
    }
  }

  currentFrame() {
    if (!this.anims) return null;
    const frames = this.anims[this.currentAnim];
    if (!frames || frames.length === 0) return null;
    return frames[this.frameIdx % frames.length];
  }

  draw(ctx, x, y, w, h) {
    const frame = this.currentFrame();
    if (!frame) return;
    const img = spriteCache[this.unitName];
    if (!img) return;

    ctx.save();
    if (this.flipH) {
      ctx.translate(x + w/2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -w/2, y, w, h);
    } else {
      ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, x, y, w, h);
    }
    ctx.restore();
  }
}

// ============================================================
// GAME STATE
// ============================================================
let config = null;
let heroes = [];   // Hero[]
let monsters = []; // Monster[]
let energy = 6;
let gold = 0;
let baseHP = 15;
let waveIdx = 0;
let waveActive = false;
let spawnQueue = [];
let spawnTimer = 0;
let gameOver = false;
let gameResult = '';
let selectedCard = null; // hero config id or null
let gameTime = 0;
let particles = [];
let totalWaves = 0;
let boardBg = null;
let boardMid = null;
let tileImg = null;
let hoverImg = null;
let spriteSize = 130;
let damageTexts = [];
let hitEffects = [];
let hitFxImg = null;
let hitFxFrames = null;
let portalImg = null;
let portalTimer = 0;

class Hero {
  constructor(cfg, col, row) {
    this.cfg = cfg;
    this.col = col;
    this.row = row;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.atkTimer = 0;
    this.attackAnim = 0;
    this.pendingDmgTarget = null;
    this.pendingDmgDealt = false;
    this.sprite = new Sprite(cfg.unit);
    this.target = null;
    this.dead = false;
  }
  get x() { return config.settings.gridX + this.col * (config.settings.cellSize + config.settings.cellGap); }
  get y() { return config.settings.gridY + this.row * (config.settings.cellSize + config.settings.cellGap); }
  get cx() { return this.x + config.settings.cellSize / 2; }
  get cy() { return config.settings.laneY[this.row]; }
}

class Monster {
  constructor(cfg, lane) {
    this.cfg = cfg;
    this.lane = lane;
    this.x = config.settings.spawnX;
    this.y = config.settings.laneY[lane];
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.speed = cfg.speed;
    this.atkTimer = 0;
    this.attackAnim = 0;
    this.pendingDmgTarget = null;
    this.pendingDmgDealt = false;
    this.sprite = new Sprite(cfg.unit);
    this.blocked = false;
    this.blocker = null;
    this.dead = false;
    this.reachedBase = false;
  }
  get cx() { return this.x; }
  get cy() { return this.y; }
}

// ============================================================
// INIT
// ============================================================
async function init() {
  config = await loadJSON('data/game-config.json');
  totalWaves = config.waves.length;
  energy = config.settings.startEnergy;
  baseHP = config.settings.baseHP;

  // Pre-load all sprites
  const allUnits = new Set();
  config.heroes.forEach(h => allUnits.add(h.unit));
  config.monsters.forEach(m => allUnits.add(m.unit));
  const loadPromises = [...allUnits].map(u => loadUnit(u));

  // Load background layers + tiles
  loadPromises.push(loadImage('duelyst/maps/battlemap3_background.png').then(img => { boardBg = img; }));
  loadPromises.push(loadImage('duelyst/maps/battlemap3_middleground.png').then(img => { boardMid = img; }));
  loadPromises.push(loadImage('duelyst/tiles/tile_board.png').then(img => { tileImg = img; }));
  loadPromises.push(loadImage('duelyst/tiles/tile_hover.png').then(img => { hoverImg = img; }));

  // Load hit spark FX
  loadPromises.push((async () => {
    const [img, plistText] = await Promise.all([
      loadImage('duelyst/fx/fx_collisionsparkred.png'),
      fetch('duelyst/fx/fx_collisionsparkred.plist').then(r => r.text()),
    ]);
    hitFxImg = img;
    hitFxFrames = parsePlistXML(plistText);
  })());

  // Load spawn portal image
  loadPromises.push(loadImage('duelyst/tiles/tile_spawn.png').then(img => { portalImg = img; }));

  await Promise.all(loadPromises);

  // Calculate sprite draw size from config
  spriteSize = Math.round(config.settings.cellSize * config.settings.spriteScale);

  // Setup input
  canvas.addEventListener('mousedown', handleClick);
  // Touch support
  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      const scaleY = H / rect.height;
      handleClickAt((touch.clientX - rect.left) * scaleX, (touch.clientY - rect.top) * scaleY);
    }
  }, { passive: false });

  startWave();
  // Delay first wave spawn by 3 seconds
  spawnTimer = -3;
  gameLoop(0);
}

// ============================================================
// INPUT
// ============================================================
function handleClick(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const scaleY = H / rect.height;
  handleClickAt((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
}

function handleClickAt(mx, my) {
  if (gameOver) { restartGame(); return; }

  // Card click (bottom area)
  if (my > H - CARD_H) {
    const cardW = 100, cardGap = 12, startX = 20;
    for (let i = 0; i < config.heroes.length; i++) {
      const cx = startX + i * (cardW + cardGap);
      if (mx >= cx && mx <= cx + cardW && my >= H - CARD_H + 10 && my <= H - 14) {
        const h = config.heroes[i];
        if (energy >= h.cost) {
          selectedCard = (selectedCard === h.id) ? null : h.id;
        }
        return;
      }
    }
  }

  // Grid click
  if (selectedCard) {
    const gx = config.settings.gridX;
    const gy = config.settings.gridY;
    const cs = config.settings.cellSize;
    const gap = config.settings.cellGap;
    for (let col = 0; col < config.settings.gridCols; col++) {
      for (let row = 0; row < config.settings.gridRows; row++) {
        const cx = gx + col * (cs + gap);
        const cy = gy + row * (cs + gap);
        if (mx >= cx && mx <= cx + cs && my >= cy && my <= cy + cs) {
          // Check if cell is empty
          if (!heroes.find(h => h.col === col && h.row === row)) {
            placeHero(selectedCard, col, row);
            return;
          }
        }
      }
    }
  }

  // Clicking elsewhere deselects
  selectedCard = null;
}

function placeHero(heroId, col, row) {
  const cfg = config.heroes.find(h => h.id === heroId);
  if (!cfg || energy < cfg.cost) return;

  energy -= cfg.cost;
  const hero = new Hero(cfg, col, row);
  hero.sprite.flipH = false;
  hero.sprite.setAnim('breathing');
  heroes.push(hero);
  selectedCard = null;
  spawnParticles(hero.cx, hero.cy, '#ffcc00', 8);
}

// ============================================================
// WAVE SYSTEM
// ============================================================
function startWave() {
  if (waveIdx >= config.waves.length) {
    gameOver = true;
    gameResult = '胜利！';
    return;
  }
  waveActive = true;
  const wave = config.waves[waveIdx];
  spawnQueue = [];
  for (const spawn of wave.spawns) {
    for (let i = 0; i < spawn.count; i++) {
      spawnQueue.push({ type: spawn.type, delay: i * spawn.interval, lane: spawn.lane });
    }
  }
  spawnQueue.sort((a, b) => a.delay - b.delay);
  spawnTimer = 0;
}

function spawnMonster(type, laneHint) {
  const cfg = config.monsters.find(m => m.type === type);
  if (!cfg) return;
  const lane = laneHint === 'any' ? Math.floor(Math.random() * config.settings.gridRows) : Math.min(laneHint, config.settings.gridRows - 1);
  const m = new Monster(cfg, lane);
  m.sprite.flipH = true;
  m.sprite.setAnim('run');
  monsters.push(m);
}

// ============================================================
// COMBAT
// ============================================================
function findTarget(hero) {
  let best = null, bestDist = Infinity;
  const halfCell = config.settings.cellSize / 2 + 10;
  for (const m of monsters) {
    if (m.dead || m.reachedBase) continue;
    const dx = m.cx - hero.cx;
    if (dx < -10) continue; // monster already passed hero
    const dy = Math.abs(m.cy - hero.cy);
    if (dy > halfCell + 10) continue; // different lane
    if (dx < bestDist && dx <= hero.cfg.range) {
      bestDist = dx;
      best = m;
    }
  }
  return best;
}

function spawnDamageText(x, y, value) {
  damageTexts.push({
    x: x + (Math.random() - 0.5) * 30,
    y: y - 10,
    value,
    life: 0.9,
    vy: -50,
  });
}

function spawnHitEffect(x, y) {
  if (!hitFxImg || !hitFxFrames) return;
  const frames = Object.entries(hitFxFrames)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(e => e[1]);
  hitEffects.push({
    x: x - 40,
    y: y - 28,
    frameIdx: 0,
    timer: 0,
    frames,
  });
}

function processCombat(dt) {
  // Release blocked monsters whose blocker died
  for (const m of monsters) {
    if (m.dead || m.reachedBase || !m.blocked) continue;
    if (!m.blocker || m.blocker.dead) {
      m.blocked = false;
      m.blocker = null;
      m.speed = m.cfg.speed;
    }
  }

  for (const hero of heroes) {
    if (hero.dead) continue;
    hero.atkTimer += dt;

    // Tick down attack animation; deal damage when animation completes
    if (hero.attackAnim > 0) {
      hero.attackAnim -= dt;
      if (!hero.pendingDmgDealt && hero.attackAnim <= 0 && hero.pendingDmgTarget && !hero.pendingDmgTarget.dead && !hero.pendingDmgTarget.reachedBase) {
        hero.pendingDmgDealt = true;
        hero.pendingDmgTarget.hp -= hero.cfg.atk;
        spawnDamageText(hero.pendingDmgTarget.cx, hero.pendingDmgTarget.cy - spriteSize * 0.4, hero.cfg.atk);
        spawnHitEffect(hero.pendingDmgTarget.cx, hero.pendingDmgTarget.cy);
        spawnParticles(hero.pendingDmgTarget.cx, hero.pendingDmgTarget.cy, '#ff4444', 3);

        // AOE for mage
        if (hero.cfg.role === 'mage') {
          for (const m of monsters) {
            if (m === hero.pendingDmgTarget || m.dead) continue;
            if (Math.abs(m.cx - hero.pendingDmgTarget.cx) < 70 && Math.abs(m.cy - hero.pendingDmgTarget.cy) < 60) {
              m.hp -= hero.cfg.atk * 0.5;
              spawnDamageText(m.cx, m.cy - spriteSize * 0.4, Math.round(hero.cfg.atk * 0.5));
            }
          }
        }

        if (hero.pendingDmgTarget.hp <= 0) {
          hero.pendingDmgTarget.dead = true;
          spawnParticles(hero.pendingDmgTarget.cx, hero.pendingDmgTarget.cy, '#ff8800', 10);
          gold += hero.pendingDmgTarget.cfg.reward;
          hero.target = null;
        }
      }
      if (hero.attackAnim <= 0) {
        hero.pendingDmgTarget = null;
        hero.pendingDmgDealt = false;
      }
    }

    // Count currently blocked monsters by this hero
    const blockedCount = monsters.filter(m => m.blocker === hero && !m.dead).length;

    // Find or validate target
    if (hero.target && (hero.target.dead || hero.target.reachedBase)) hero.target = null;
    if (!hero.target) hero.target = findTarget(hero);

    if (hero.target) {
      const dx = Math.abs(hero.target.cx - hero.cx);
      if (dx > hero.cfg.range) { hero.target = null; continue; }

      // Block check — only when monster reaches melee range
      const blockRange = config.settings.cellSize * 0.6;
      if (hero.cfg.block > 0 && blockedCount < hero.cfg.block && !hero.target.blocked) {
        const dx = hero.target.cx - hero.cx;
        if (dx > 0 && dx < blockRange) {
          hero.target.blocked = true;
          hero.target.blocker = hero;
          hero.target.speed = 0;
        }
      }

      // Start attack animation only when not already in one
      const interval = 1 / hero.cfg.atkSpeed;
      if (hero.atkTimer >= interval && hero.attackAnim <= 0) {
        hero.atkTimer -= interval;
        hero.attackAnim = 0.55;
        hero.pendingDmgTarget = hero.target;
        hero.pendingDmgDealt = false;
      }
    }
  }

  // Monster attacks blocked heroes
  for (const m of monsters) {
    if (m.dead || m.reachedBase || !m.blocked || !m.blocker) continue;
    m.atkTimer += dt;

    // Tick down attack anim; deal damage when animation completes
    if (m.attackAnim > 0) {
      m.attackAnim -= dt;
      if (!m.pendingDmgDealt && m.attackAnim <= 0 && m.pendingDmgTarget && !m.pendingDmgTarget.dead) {
        m.pendingDmgDealt = true;
        m.pendingDmgTarget.hp -= m.cfg.atk;
        spawnDamageText(m.pendingDmgTarget.cx, m.pendingDmgTarget.cy - spriteSize * 0.4, m.cfg.atk);
        spawnHitEffect(m.pendingDmgTarget.cx, m.pendingDmgTarget.cy);
        if (m.pendingDmgTarget.hp <= 0) {
          m.pendingDmgTarget.dead = true;
          m.blocked = false;
          m.blocker = null;
          m.speed = m.cfg.speed;
          spawnParticles(m.cx, m.cy, '#333333', 8);
        }
      }
      if (m.attackAnim <= 0) {
        m.pendingDmgTarget = null;
        m.pendingDmgDealt = false;
      }
    }

    const interval = 1.0;
    if (m.atkTimer >= interval && m.attackAnim <= 0) {
      m.atkTimer -= interval;
      m.attackAnim = 0.55;
      m.pendingDmgTarget = m.blocker;
      m.pendingDmgDealt = false;
    }
  }

  // Remove dead entities
  heroes = heroes.filter(h => !h.dead);
  monsters = monsters.filter(m => !m.dead && !m.reachedBase);
}

// ============================================================
// PARTICLES
// ============================================================
function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 120,
      vy: (Math.random() - 0.5) * 120 - 40,
      life: 0.4 + Math.random() * 0.3,
      color,
    });
  }
}

// ============================================================
// UPDATE
// ============================================================
function update(dt) {
  if (gameOver) return;
  gameTime += dt;

  // Energy regen
  energy = Math.min(config.settings.maxEnergy, energy + config.settings.energyPerSec * dt);

  // Spawn queue
  if (waveActive && spawnQueue.length > 0) {
    spawnTimer += dt;
    while (spawnQueue.length > 0 && spawnQueue[0].delay <= spawnTimer) {
      const s = spawnQueue.shift();
      spawnMonster(s.type, s.lane);
    }
  } else if (waveActive && spawnQueue.length === 0 && monsters.length === 0) {
    // Wave complete
    waveActive = false;
    waveIdx++;
    if (waveIdx < totalWaves) {
      // Start next wave after delay
      setTimeout(() => { if (!gameOver) startWave(); }, 2000);
    } else if (monsters.length === 0) {
      gameOver = true;
      gameResult = '胜利！';
    }
  }

  // Update monsters
  for (const m of monsters) {
    if (m.dead || m.reachedBase) continue;
    // Set animation based on state
    if (m.attackAnim > 0) {
      m.sprite.setAnim('attack');
    } else if (m.blocked) {
      m.sprite.setAnim('breathing');
    } else {
      m.sprite.setAnim('run');
    }
    m.sprite.update(dt);
    m.x -= m.speed * dt;
    if (m.x < config.settings.baseX) {
      m.reachedBase = true;
      baseHP--;
      spawnParticles(m.cx, config.settings.laneY[m.lane], '#ff0000', 15);
      if (baseHP <= 0) {
        gameOver = true;
        gameResult = '基地被摧毁...';
      }
    }
  }

  // Update heroes
  for (const hero of heroes) {
    if (hero.dead) continue;
    if (hero.attackAnim > 0) {
      hero.sprite.setAnim('attack');
    } else {
      hero.sprite.setAnim('breathing');
    }
    hero.sprite.update(dt);
  }

  // Combat
  processCombat(dt);

  // Update particles
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  particles = particles.filter(p => p.life > 0);

  // Update damage texts
  for (const t of damageTexts) {
    t.y += t.vy * dt;
    t.life -= dt;
  }
  damageTexts = damageTexts.filter(t => t.life > 0);

  // Update hit effects
  for (const ef of hitEffects) {
    ef.timer += dt;
    if (ef.timer >= 0.04) {
      ef.timer -= 0.04;
      ef.frameIdx++;
    }
  }
  hitEffects = hitEffects.filter(ef => ef.frameIdx < ef.frames.length);

  // Portal pulse
  portalTimer += dt;
}

// ============================================================
// RENDER
// ============================================================
function render() {
  ctx.clearRect(0, 0, W, H);

  const s = config.settings;
  const gap = s.cellGap;
  const ss = spriteSize;

  // Layer 1: far background (scenery)
  if (boardBg) {
    ctx.drawImage(boardBg, 0, 0, W, H);
  } else {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, W, H);
  }

  // Layer 2: board middleground (the floor)
  if (boardMid) {
    const gameH = H - HUD_H - CARD_H;
    ctx.drawImage(boardMid, 0, HUD_H, W, gameH);
  }

  // Layer 3: darken game area for contrast
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, HUD_H, W, H - HUD_H - CARD_H);

  // Draw grid floor tiles (small — under characters' feet)
  for (let col = 0; col < s.gridCols; col++) {
    for (let row = 0; row < s.gridRows; row++) {
      const tx = s.gridX + col * (s.cellSize + gap);
      const ty = s.gridY + row * (s.cellSize + gap);
      const occupied = heroes.find(h => h.col === col && h.row === row);

      // Show tiles only when a card is selected
      if (selectedCard) {
        if (tileImg) {
          ctx.globalAlpha = 0.55;
          ctx.drawImage(tileImg, tx, ty, s.cellSize, s.cellSize);
          ctx.globalAlpha = 1;
        }

        ctx.strokeStyle = 'rgba(233,69,96,0.55)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(tx + 0.5, ty + 0.5, s.cellSize - 1, s.cellSize - 1);

        if (!occupied) {
          ctx.fillStyle = 'rgba(233,69,96,0.12)';
          ctx.fillRect(tx, ty, s.cellSize, s.cellSize);
        }
      }
    }
  }

  // Spawn / base zone hints (only when placing)
  if (selectedCard) {
    const gridRight = s.gridX + s.gridCols * (s.cellSize + gap) - gap;
    ctx.fillStyle = 'rgba(100,80,255,0.25)';
    ctx.fillRect(gridRight + 4, s.gridY, 3, s.gridRows * (s.cellSize + gap) - gap);
    ctx.fillStyle = 'rgba(233,69,96,0.35)';
    ctx.fillRect(s.gridX - 6, s.gridY, 3, s.gridRows * (s.cellSize + gap) - gap);
  }

  // Spawn portals — dark vortex at each lane
  const spawnX = s.spawnX;
  const portalSz = ss * 0.9;
  const pulse = Math.sin(portalTimer * 2.5) * 0.2 + 0.6;
  for (let lane = 0; lane < s.gridRows; lane++) {
    const px = spawnX - portalSz / 2;
    const py = s.laneY[lane] - portalSz / 2;

    // Dark glow
    const grad = ctx.createRadialGradient(spawnX, s.laneY[lane], portalSz * 0.15, spawnX, s.laneY[lane], portalSz * 0.75);
    grad.addColorStop(0, 'rgba(20,0,30,0.9)');
    grad.addColorStop(0.5, 'rgba(40,10,60,0.5)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(px - portalSz * 0.3, py - portalSz * 0.3, portalSz * 1.6, portalSz * 1.6);

    // Portal ring
    ctx.beginPath();
    ctx.arc(spawnX, s.laneY[lane], portalSz * 0.35 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(120,40,180,${0.5 * pulse})`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Outer ring
    ctx.beginPath();
    ctx.arc(spawnX, s.laneY[lane], portalSz * 0.5 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(80,20,120,${0.3 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // tile_spawn.png at center
    if (portalImg) {
      ctx.globalAlpha = 0.7 * pulse;
      ctx.drawImage(portalImg, px, py, portalSz, portalSz);
      ctx.globalAlpha = 1;
    }
  }

  // Draw heroes — large sprites, feet on cell
  for (const hero of heroes) {
    if (hero.dead) continue;
    const dx = hero.cx - ss / 2;
    const dy = hero.cy - ss * 0.85;
    hero.sprite.draw(ctx, dx, dy, ss, ss);

    // HP bar above sprite
    const hpPct = hero.hp / hero.maxHp;
    const barW = ss * 0.6;
    const barX = hero.cx - barW / 2;
    const barY = dy - 8;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
    ctx.fillStyle = hpPct > 0.5 ? '#4c4' : hpPct > 0.25 ? '#cc4' : '#c44';
    ctx.fillRect(barX, barY, barW * hpPct, 3);
  }

  // Draw monsters — large sprites, feet on lane
  for (const m of monsters) {
    if (m.dead || m.reachedBase) continue;
    const dx = m.cx - ss / 2;
    const dy = m.cy - ss * 0.85;
    m.sprite.draw(ctx, dx, dy, ss, ss);

    // HP bar above sprite
    const hpPct = m.hp / m.maxHp;
    const barW = ss * 0.6;
    const barX = m.cx - barW / 2;
    const barY = dy - 8;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
    ctx.fillStyle = '#c44';
    ctx.fillRect(barX, barY, barW * hpPct, 3);
  }

  // Hit spark FX
  for (const ef of hitEffects) {
    if (ef.frameIdx >= ef.frames.length) continue;
    const f = ef.frames[ef.frameIdx];
    ctx.globalAlpha = 0.8;
    ctx.drawImage(hitFxImg, f.x, f.y, f.w, f.h, ef.x, ef.y, f.w, f.h);
  }
  ctx.globalAlpha = 1;

  // Damage texts (float up + fade)
  for (const t of damageTexts) {
    const alpha = Math.min(1, t.life / 0.4);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ff3333';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('-' + t.value, t.x, t.y);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('-' + t.value, t.x - 1, t.y - 1);
    ctx.textAlign = 'start';
  }
  ctx.globalAlpha = 1;

  // Particles
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / 0.7);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;

  // HUD (top bar)
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = '#ddd';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`⚡${energy.toFixed(1)}/${s.maxEnergy}`, 12, 28);
  ctx.fillText(`Wave ${waveIdx+1}/${totalWaves}`, 180, 28);
  ctx.fillText(`❤${baseHP}`, 360, 28);
  ctx.fillText(`💰${gold}`, 450, 28);

  // Card bar (bottom)
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(0, H - CARD_H, W, CARD_H);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, H - CARD_H);
  ctx.lineTo(W, H - CARD_H);
  ctx.stroke();

  const cardW = 100, cardGap = 12, startX = 20;
  for (let i = 0; i < config.heroes.length; i++) {
    const h = config.heroes[i];
    const cx = startX + i * (cardW + cardGap);
    const cy = H - CARD_H + 10;
    const selected = selectedCard === h.id;
    const affordable = energy >= h.cost;

    ctx.fillStyle = selected ? 'rgba(233,69,96,0.8)' : 'rgba(22,33,62,0.8)';
    ctx.fillRect(cx, cy, cardW, CARD_H - 24);
    ctx.strokeStyle = selected ? 'rgba(255,100,130,0.9)' : (affordable ? 'rgba(100,150,180,0.5)' : 'rgba(80,30,30,0.5)');
    ctx.lineWidth = selected ? 2 : 1;
    ctx.strokeRect(cx, cy, cardW, CARD_H - 24);

    ctx.fillStyle = affordable ? '#eee' : '#666';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(h.name, cx + 6, cy + 18);
    ctx.font = '10px monospace';
    ctx.fillText(h.desc, cx + 6, cy + 34);
    ctx.fillText(`ATK:${h.atk} SPD:${h.atkSpeed}`, cx + 6, cy + 48);
    ctx.fillText(`⚡${h.cost} RNG:${h.range}`, cx + 6, cy + 62);
    if (h.block > 0) ctx.fillText(`🛡阻断:${h.block}`, cx + 6, cy + 76);

    ctx.fillStyle = affordable ? '#3a3' : '#833';
    ctx.beginPath();
    ctx.arc(cx + cardW - 14, cy + 14, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(h.cost, cx + cardW - 20, cy + 19);
  }

  // Game over overlay
  if (gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = gameResult.includes('胜利') ? '#ffcc00' : '#e94560';
    ctx.font = 'bold 48px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(gameResult, W/2, H/2 - 20);
    ctx.fillStyle = '#aaa';
    ctx.font = '16px monospace';
    ctx.fillText('点击任意位置重新开始', W/2, H/2 + 24);
    ctx.textAlign = 'start';
  }

  // Wave banner
  if (!gameOver && !waveActive && waveIdx < totalWaves && monsters.length === 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, H/2 - 30, W, 60);
    ctx.fillStyle = '#ffcc00';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Wave ${waveIdx+2} 即将到来...`, W/2, H/2 + 8);
    ctx.textAlign = 'start';
  }
}

// ============================================================
// GAME LOOP
// ============================================================
let lastTime = performance.now();

function gameLoop(time) {
  let dt = (time - lastTime) / 1000;
  if (dt > 0.1) dt = 0.1; // Cap to prevent spiral
  lastTime = time;

  update(dt);
  render();
  requestAnimationFrame(gameLoop);
}

function restartGame() {
  heroes = [];
  monsters = [];
  particles = [];
  damageTexts = [];
  hitEffects = [];
  spawnQueue = [];
  energy = config.settings.startEnergy;
  gold = 0;
  baseHP = config.settings.baseHP;
  waveIdx = 0;
  waveActive = false;
  spawnTimer = 0;
  gameOver = false;
  gameResult = '';
  selectedCard = null;
  gameTime = 0;
  startWave();
}

// ============================================================
// STARTUP
// ============================================================
init().catch(err => {
  console.error('Init failed:', err);
  ctx.fillStyle = '#e94560';
  ctx.font = '20px monospace';
  ctx.fillText('加载失败: ' + err.message, 20, H/2);
});

})();
