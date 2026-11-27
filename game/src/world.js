// world.js — spawns obstacles and pickups for the stage you are in,
// scrolls them left, and tests collisions with the turkey.
// Knives are thrown by the farmer: a "!" warns you a beat before one flies.

import { GROUND_Y, VIEW_W, OBSTACLES, PICKUPS, STAGES, stageFor, speedFor } from './config.js';
import { pick, range } from './random.js';

export class World {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.items = []; // {kind, x, y, w, h, vy, vx, rot, passed, kind2}
    this.nextSpawnX = VIEW_W + 300;
    this.distance = 0; // metres run
    this.scroll = 0; // px scrolled, drives parallax
    this.knivesThrown = 0;
    this.pendingKnife = null; // {at, y} — a warned knife about to fly
  }

  // Distance in metres; 1 metre = 40 px of scroll.
  get stageIndex() {
    return stageFor(this.distance);
  }

  get stage() {
    return STAGES[this.stageIndex];
  }

  get speed() {
    return speedFor(this.distance);
  }

  update(dt, turkey) {
    const speed = this.speed;
    const dx = speed * dt;
    this.distance += dx / 40;
    this.scroll += dx;

    // Spawn ahead of the right edge.
    this.nextSpawnX -= dx;
    if (this.nextSpawnX <= VIEW_W + 60) {
      this.spawn();
    }

    // A warned knife flies in after its beat.
    if (this.pendingKnife) {
      this.pendingKnife.at -= dt;
      if (this.pendingKnife.at <= 0) {
        this.items.push({
          kind: 'knife',
          x: VIEW_W + 80,
          y: this.pendingKnife.y,
          w: OBSTACLES.knife.w,
          h: OBSTACLES.knife.h,
          vx: -(speed + 320),
          vy: 0,
          rot: 0,
          thrown: true,
        });
        this.pendingKnife = null;
        this.knivesThrown++;
      }
    }

    // Move everything left; knives fly faster than the scroll.
    for (const it of this.items) {
      it.x -= dx;
      if (it.kind === 'knife' && it.thrown) it.x += (it.vx + speed) * dt;
      if (it.kind === 'pumpkin') it.rot = (it.rot || 0) + dt * 6;
      if (it.kind === 'oven') it.flame = (it.flame || 0) + dt;
    }
    // Drop what scrolled off the left.
    this.items = this.items.filter((it) => it.x + it.w > -140);

    // The turkey is near a haystack when one overlaps his x on the ground.
    const nearHay = this.items.some(
      (it) => it.kind === 'hay' && Math.abs(it.x + it.w / 2 - turkey.x) < 70 && turkey.grounded,
    );
    return { nearHay };
  }

  spawn() {
    const stage = this.stage;
    const kind = pick(this.rng, stage.kinds);
    const gap = range(this.rng, stage.spawnGap[0], stage.spawnGap[1]);
    this.nextSpawnX = VIEW_W + gap;

    if (kind === 'corn' || kind === 'feather') {
      const def = PICKUPS[kind];
      const y = kind === 'feather' ? GROUND_Y - 190 : GROUND_Y - range(this.rng, 60, 170);
      this.items.push({ kind, x: VIEW_W + 40, y, w: def.w, h: def.h, bob: this.rng() * 6 });
      return;
    }

    if (kind === 'knife' && !this.pendingKnife) {
      // Warn first: the farmer winds up, then the knife flies at head height.
      this.pendingKnife = { at: 0.7, y: GROUND_Y - 78 };
      return;
    }

    const def = OBSTACLES[kind];
    this.items.push({
      kind,
      x: VIEW_W + 40,
      y: GROUND_Y - def.h,
      w: def.w,
      h: def.h,
      rot: 0,
      flame: 0,
      passed: false,
    });
  }

  // Test the turkey's box against obstacles and pickups.
  // Slide-under hazards (clothesline, hanging pot) only occupy their
  // upper part: a sliding turkey ducks beneath them.
  // Returns {hit, picked} — hit is the obstacle kind or null.
  collide(turkey) {
    const tb = turkey.box();
    let hit = null;
    let picked = null;
    for (const it of this.items) {
      const hb =
        it.kind === 'line' || it.kind === 'pot'
          ? { x: it.x, y: it.y, w: it.w, h: 68 }
          : { x: it.x, y: it.y, w: it.w, h: it.h };
      const overlap =
        tb.x < hb.x + hb.w && tb.x + tb.w > hb.x && tb.y < hb.y + hb.h && tb.y + tb.h > hb.y;
      if (!overlap) continue;
      if (it.kind === 'corn' || it.kind === 'feather') {
        picked = it.kind;
        it.taken = true;
      } else if (!turkey.invulnerable && !turkey.hiding) {
        // A hiding turkey inside a haystack is not hit by it.
        if (it.kind === 'hay' && turkey.hiding) continue;
        hit = it.kind;
        it.taken = true;
      }
    }
    this.items = this.items.filter((it) => !it.taken);
    return { hit, picked };
  }

  // The next obstacle ahead, for the "JUMP! / SLIDE!" warning.
  nextObstacleAhead(turkeyX) {
    let best = null;
    for (const it of this.items) {
      if (it.kind === 'corn' || it.kind === 'feather') continue;
      if (it.x + it.w < turkeyX) continue;
      if (!best || it.x < best.x) best = it;
    }
    return best;
  }
}
