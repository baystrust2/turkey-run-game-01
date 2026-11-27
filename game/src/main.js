// main.js — Gobble Run: the loop, the states, the scoring, and the
// deterministic ?shot= scenes used for the entry screenshots.

import { VIEW_W, VIEW_H, GROUND_Y, ESCAPE_DISTANCE, START_HEARTS, SCORE_PER_METRE, SCORE_STAGE_BONUS, FARMER_HIT_GAIN, FARMER_CORN_PUSHBACK, FARMER_FEATHER_PUSHBACK, OBSTACLES } from './config.js';
import { mulberry32, clamp } from './random.js';
import { Input, shotFromUrl } from './input.js';
import { AudioEngine } from './audio.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { Particles, drawBackdrop, drawTurkey, drawFarmer, drawItem } from './render.js';
import { drawHud, drawTitle, drawPaused, drawCaught, drawEscaped } from './screens.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = new Input();
const audio = new AudioEngine();
const particles = new Particles();

const query = new URLSearchParams(window.location.search);
const seed = Number.parseInt(query.get('seed') || String(Math.floor(Math.random() * 1e9)), 10) || 7;
const shot = shotFromUrl();

class Game {
  constructor() {
    this.phase = 'title'; // title | play | paused | caught | escaped
    this.rng = mulberry32(seed);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World(this.rng);
    this.score = 0;
    this.bonusScore = 0;
    this.distance = 0;
    this.hearts = START_HEARTS;
    this.best = Number.parseInt(window.localStorage.getItem('gobble-run-best') || '0', 10) || 0;
    this.time = 0;
    this.cleanStreak = 0; // seconds since the last stumble
    this.nearHay = false;
    this.stageShown = 0;
    this.toast = null; // {text, timer}
    this.muted = false;
    this.shotFrozen = false;
    this.shake = 0;
  }

  get distanceNow() {
    return this.world.distance;
  }

  reset() {
    this.rng = mulberry32(seed + Math.floor(this.time * 1000) % 1000);
    this.turkey.reset();
    this.farmer.reset();
    this.world = new World(this.rng);
    this.score = 0;
    this.bonusScore = 0;
    this.distance = 0;
    this.hearts = START_HEARTS;
    this.cleanStreak = 0;
    this.nearHay = false;
    this.stageShown = 0;
    this.toast = null;
    this.phase = 'play';
  }

  start() {
    audio.unlock();
    audio.startMusic();
    this.reset();
  }

  showToast(text, seconds = 2.2) {
    this.toast = { text, timer: seconds };
  }

  update(dt) {
    this.time += dt;
    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) this.toast = null;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);

    if (this.phase === 'title') {
      // Gentle idle scroll behind the title.
      this.world.scroll += 40 * dt;
      return;
    }
    if (this.phase !== 'play') return;

    const turkey = this.turkey;
    const acted = turkey.update(dt, input, this.nearHay, this.world.speed);
    if (acted === 'jump') audio.jump();
    if (acted === 'slide') audio.slide();
    if (acted === 'hide') {
      this.farmer.startSearching(1.2);
      audio.gobble();
    }

    const { nearHay } = this.world.update(dt, turkey);
    this.nearHay = nearHay;
    this.distance = this.world.distance;
    this.score = Math.floor(this.distance) * SCORE_PER_METRE + this.bonusScore;

    // Stage changes: bonus + toast.
    const stageIndex = this.world.stageIndex;
    if (stageIndex > this.stageShown) {
      this.stageShown = stageIndex;
      this.bonusScore += SCORE_STAGE_BONUS;
      this.showToast(stageIndex === 1 ? 'THE BARN — it gets faster in here!' : 'THE KITCHEN — mind the ovens!');
      audio.fanfare();
    }

    // Collisions.
    const { hit, picked } = this.world.collide(turkey);
    if (picked === 'corn') {
      this.bonusScore += 100;
      this.farmer.pushBack(FARMER_CORN_PUSHBACK);
      particles.stars(turkey.x, turkey.y - 60, 8);
      audio.gobble();
    }
    if (picked === 'feather') {
      this.bonusScore += 500;
      turkey.featherTimer = 2.5;
      this.farmer.pushBack(FARMER_FEATHER_PUSHBACK);
      particles.stars(turkey.x, turkey.y - 60, 16);
      audio.fanfare();
    }
    if (hit) {
      const real = turkey.hit();
      if (real) {
        this.lastHit = { kind: hit, dist: Math.floor(this.distance), t: +this.time.toFixed(2) };
        this.hearts -= 1;
        this.cleanStreak = 0;
        this.farmer.stumbleGain(FARMER_HIT_GAIN);
        particles.feathers(turkey.x, turkey.y - 50, 14);
        this.shake = 1;
        audio.thud();
        if (this.hearts <= 0) {
          this.endCaught('The farmer grabbed you by the tail feathers.');
          return;
        }
      }
    } else {
      this.cleanStreak += dt;
    }

    // The farmer chases.
    this.farmer.update(dt, this.cleanStreak, turkey.hiding);
    if (this.farmer.caught) {
      this.endCaught('He was right behind you all along.');
      return;
    }

    // Dust while running on the ground.
    if (turkey.grounded && !turkey.hiding && Math.random() < dt * 14) {
      particles.puff(turkey.x - 30, GROUND_Y - 4, 1, 'rgba(200,170,120,0.7)');
    }

    // Escape!
    if (this.distance >= ESCAPE_DISTANCE) {
      this.phase = 'escaped';
      this.best = Math.max(this.best, this.score);
      window.localStorage.setItem('gobble-run-best', String(this.best));
      audio.fanfare();
      particles.stars(turkey.x, turkey.y - 80, 24);
    }

    particles.update(dt);
  }

  endCaught(reason) {
    this.phase = 'caught';
    this.caughtReason = reason;
    this.best = Math.max(this.best, this.score);
    window.localStorage.setItem('gobble-run-best', String(this.best));
    audio.caughtSting();
    audio.stopMusic();
    particles.feathers(this.turkey.x, this.turkey.y - 50, 20);
  }

  render() {
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 10 * this.shake, (Math.random() - 0.5) * 8 * this.shake);
    }
    drawBackdrop(ctx, this.world.stageIndex, this.world.scroll, this.time);
    // Forest gate at the end of the kitchen.
    if (this.distance > ESCAPE_DISTANCE - 120) {
      const gateX = VIEW_W - (ESCAPE_DISTANCE - this.distance) * 40 * 0.9;
      ctx.fillStyle = '#2e5a2e';
      ctx.fillRect(gateX - 10, GROUND_Y - 260, 130, 260);
      ctx.fillStyle = '#7fae4c';
      ctx.beginPath();
      ctx.arc(gateX + 55, GROUND_Y - 260, 70, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌲 FOREST 🌲', gateX + 55, GROUND_Y - 130);
    }

    // Items behind the turkey first (haystacks), then the rest.
    for (const it of this.world.items) {
      if (it.kind === 'hay') drawItem(ctx, it, this.time);
    }
    drawFarmer(ctx, this.farmer, this.time);
    if (this.phase !== 'title') drawTurkey(ctx, this.turkey, this.farmer.danger, this.time);
    for (const it of this.world.items) {
      if (it.kind !== 'hay') drawItem(ctx, it, this.time);
    }
    // Knife warning marker.
    if (this.world.pendingKnife) {
      ctx.fillStyle = '#ff6a5a';
      ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('!', VIEW_W - 30, 220);
    }
    particles.draw(ctx);
    ctx.restore();

    if (this.phase === 'play' || this.phase === 'paused') drawHud(ctx, this);
    if (this.toast && this.phase === 'play') {
      ctx.textAlign = 'center';
      ctx.font = 'bold 32px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd94a';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 5;
      ctx.strokeText(this.toast.text, VIEW_W / 2, 300);
      ctx.fillText(this.toast.text, VIEW_W / 2, 300);
    }
    if (this.phase === 'title') drawTitle(ctx, this.time);
    if (this.phase === 'paused') drawPaused(ctx);
    if (this.phase === 'caught') drawCaught(ctx, this);
    if (this.phase === 'escaped') drawEscaped(ctx, this);
  }

  snapshot() {
    const next = this.world.nextObstacleAhead(this.turkey.x);
    return {
      phase: this.phase,
      score: this.score,
      distance: Math.floor(this.distance),
      hearts: this.hearts,
      farmerGap: Math.round(this.farmer.gap),
      stage: this.world.stageIndex,
      speed: Math.round(this.world.speed),
      muted: this.muted,
      items: this.world.items.length,
      next: next ? { kind: next.kind, dist: Math.round(next.x - this.turkey.x) } : null,
      knifeWarned: !!this.world.pendingKnife,
      hiding: this.turkey.hiding,
      grounded: this.turkey.grounded,
      lastHit: this.lastHit || null,
    };
  }
}

const game = new Game();

// ---- deterministic staged scenes for screenshots (?shot=...) ----
function stageShot(which) {
  const rng = mulberry32(seed);
  game.rng = rng;
  if (which === 'title') {
    game.phase = 'title';
  } else if (which === 'play' || which === 'kitchen') {
    game.phase = 'play';
    game.world = new World(rng);
    game.world.distance = which === 'kitchen' ? 1150 : 180;
    game.distance = game.world.distance;
    game.world.scroll = game.world.distance * 40;
    game.turkey.reset();
    if (which === 'kitchen') {
      // Running on the ground toward the oven: the "JUMP THE FIRE!"
      // warning reads, and the turkey is not floating mid-air.
      game.turkey.y = GROUND_Y;
      game.turkey.vy = 0;
      game.turkey.grounded = true;
    } else {
      // Mid-jump over the fence.
      game.turkey.y = GROUND_Y - 130;
      game.turkey.vy = -300;
      game.turkey.grounded = false;
    }
    game.score = which === 'kitchen' ? 2140 : 480;
    game.bonusScore = which === 'kitchen' ? 990 : 300;
    game.hearts = 3;
    game.farmer.gap = which === 'kitchen' ? 120 : 150;
    game.world.items = [];
    const mk = (kind, x, y) => {
      const def = OBSTACLES[kind] || { w: 40, h: 40 };
      return { kind, x, y: y ?? GROUND_Y - def.h, w: def.w, h: def.h, rot: 0, flame: 1.2 };
    };
    if (which === 'play') {
      game.world.items.push(mk('fence', 560));
      game.world.items.push(mk('hay', 830));
      game.world.items.push({ kind: 'corn', x: 640, y: GROUND_Y - 120, w: 34, h: 44, bob: 0 });
      game.world.items.push({ kind: 'corn', x: 700, y: GROUND_Y - 160, w: 34, h: 44, bob: 2 });
      game.world.items.push(mk('pumpkin', 1010));
    } else {
      game.world.items.push(mk('oven', 420));
      game.world.items.push(mk('knife', 760, GROUND_Y - 78));
      game.world.items.push(mk('pot', 1000));
      game.world.items.push({ kind: 'feather', x: 600, y: GROUND_Y - 190, w: 40, h: 52, bob: 1 });
      game.world.items.push(mk('fence', 1150));
    }
    // No pending-knife warning in staged shots: the knife item is visible
    // already, and two warnings at once read as clutter.
    game.world.pendingKnife = null;
  } else if (which === 'caught') {
    game.phase = 'caught';
    game.score = 1240;
    game.bonusScore = 600;
    game.distance = 640;
    game.world.distance = 640;
    game.hearts = 0;
    game.farmer.gap = 20;
    game.best = 1240;
  } else if (which === 'escaped') {
    game.phase = 'escaped';
    game.score = 3850;
    game.bonusScore = 2350;
    game.distance = 1500;
    game.world.distance = 1500;
    game.hearts = 2;
    game.best = 3850;
  }
  game.shotFrozen = true;
  game.time = 3.2; // fixed light, fixed clouds
}

if (shot) {
  stageShot(shot.shot);
  game.render();
} else {
  // ---- the loop ----
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    // Global keys.
    if (input.wasPressed('KeyM')) {
      game.muted = audio.toggleMute();
    }
    if (game.phase === 'title' && (input.jumpPressed() || input.wasPressed('Enter'))) {
      game.start();
    } else if (game.phase === 'title') {
      game.update(dt); // idle scroll + drifting clouds behind the title
    } else if (game.phase === 'play') {
      if (input.wasPressed('KeyP')) game.phase = 'paused';
      if (input.wasPressed('KeyR')) game.start();
      if (input.wasPressed('Escape')) game.phase = 'title';
      game.update(dt);
    } else if (game.phase === 'paused') {
      if (input.wasPressed('KeyP')) game.phase = 'play';
      if (input.wasPressed('KeyR')) game.start();
      if (input.wasPressed('Escape')) game.phase = 'title';
      game.time += dt;
    } else if (game.phase === 'caught' || game.phase === 'escaped') {
      game.time += dt;
      particles.update(dt);
      if (input.wasPressed('KeyR') || input.jumpPressed()) game.start();
      if (input.wasPressed('Escape')) {
        game.phase = 'title';
        game.world = new World(mulberry32(seed));
      }
    }
    game.render();
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Test + screenshot drivers read this.
window.__gobbleRun = {
  snapshot: () => game.snapshot(),
  start: () => game.start(),
  game,
};

document.getElementById('status').textContent =
  'Gobble Run: a turkey escapes Thanksgiving dinner. Space to jump, S to slide, H to hide in hay.';
