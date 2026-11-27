// turkey.js — the player: a turkey that runs, jumps, slides and hides.
// Physics are deliberately forgiving (jump buffer + coyote time) so a
// narrow escape feels fair, not cheap.

import {
  GROUND_Y, GRAVITY, JUMP_VELOCITY, SLIDE_TIME, HIDE_TIME, INVULN_TIME,
  FEATHER_TIME, TURKEY_X,
} from './config.js';
import { clamp } from './random.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = TURKEY_X;
    this.y = GROUND_Y; // feet y
    this.vy = 0;
    this.grounded = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.hiding = false;
    this.hideTimer = 0;
    this.invulnTimer = 0;
    this.featherTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.runCycle = 0; // leg animation phase
    this.height = 92; // standing body height (feet to head)
    this.width = 78;
  }

  get slideHeight() {
    return 46;
  }

  get bodyHeight() {
    return this.sliding || this.hiding ? this.slideHeight : this.height;
  }

  get bodyTop() {
    return this.y - this.bodyHeight;
  }

  update(dt, input, nearHay, speed) {
    // Timers.
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.featherTimer > 0) this.featherTimer -= dt;
    if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

    // Slide: a short low duck, only on the ground.
    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    }
    if (this.hideTimer > 0) {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0) this.hiding = false;
    }

    if (input.jumpPressed()) this.jumpBufferTimer = 0.12;
    const wantJump = this.jumpBufferTimer > 0 && (this.grounded || this.coyoteTimer > 0);
    if (wantJump && !this.hiding) {
      this.vy = -JUMP_VELOCITY;
      this.grounded = false;
      this.sliding = false;
      this.slideTimer = 0;
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      return 'jump';
    }

    if (input.slidePressed() && this.grounded && !this.hiding) {
      this.sliding = true;
      this.slideTimer = SLIDE_TIME;
      return 'slide';
    }

    // Hide in a haystack: only when one is right beside you.
    if (input.hidePressed() && nearHay && this.grounded && !this.hiding) {
      this.hiding = true;
      this.hideTimer = HIDE_TIME;
      this.sliding = false;
      return 'hide';
    }

    // Gravity.
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      if (!this.grounded && this.vy > 500) this.landedHard = true;
      this.y = GROUND_Y;
      this.vy = 0;
      if (!this.grounded) this.coyoteTimer = 0.1;
      this.grounded = true;
    } else if (this.grounded) {
      this.coyoteTimer = 0.1;
      this.grounded = false;
    }

    this.runCycle += dt * (this.grounded ? speed / 34 : 4);
    return null;
  }

  hit() {
    if (this.invulnTimer > 0 || this.featherTimer > 0) return false;
    this.invulnTimer = INVULN_TIME;
    return true;
  }

  get invulnerable() {
    return this.invulnTimer > 0 || this.featherTimer > 0;
  }

  get sprinting() {
    return this.featherTimer > 0;
  }

  // Collision box in world (screen) coordinates.
  box() {
    const h = this.bodyHeight;
    const w = this.hiding ? this.width * 0.8 : this.width * 0.62;
    return {
      x: this.x - w / 2,
      y: this.y - h,
      w,
      h: h * (this.sliding ? 0.9 : 1),
    };
  }

  // How far along the run cycle the legs are (0..1), for the renderer.
  get legPhase() {
    return (this.runCycle % (Math.PI * 2)) / (Math.PI * 2);
  }
}
