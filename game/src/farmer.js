// farmer.js — the farmer chases from the left edge of the screen.
// He is a pressure meter, not a timer: stumble and he gains, run clean
// and he falls behind. When his gap closes, the turkey is caught.

import { FARMER_START_GAP, FARMER_GAIN_PER_SEC, FARMER_CLEAN_PUSHBACK_PER_SEC, FARMER_CATCH_GAP } from './config.js';
import { clamp } from './random.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = FARMER_START_GAP; // px behind the turkey
    this.runCycle = 0;
    this.searching = false; // he stops and looks around when you hide
    this.searchTimer = 0;
    this.yellTimer = 0; // "HEY!" bubble after a stumble
  }

  get x() {
    return 250 - this.gap - 70;
  }

  update(dt, cleanStreak, hiding) {
    if (this.searchTimer > 0) {
      this.searchTimer -= dt;
      this.searching = true;
      if (this.searchTimer <= 0) this.searching = false;
      return;
    }
    if (hiding) {
      // He loses your trail while you are in the hay.
      this.gap += 130 * dt;
    } else if (cleanStreak > 3) {
      this.gap += FARMER_CLEAN_PUSHBACK_PER_SEC * dt;
    } else {
      this.gap -= FARMER_GAIN_PER_SEC * dt;
    }
    this.gap = clamp(this.gap, 0, 320);
    this.runCycle += dt * 9;
    if (this.yellTimer > 0) this.yellTimer -= dt;
  }

  stumbleGain(amount) {
    this.gap = Math.max(0, this.gap - amount);
    this.yellTimer = 1.1;
  }

  pushBack(amount) {
    this.gap = Math.min(320, this.gap + amount);
  }

  startSearching(seconds) {
    this.searchTimer = seconds;
    this.searching = true;
  }

  get caught() {
    return this.gap <= FARMER_CATCH_GAP;
  }

  get danger() {
    // 0 (far away, safe) .. 1 (about to grab you)
    return 1 - this.gap / 320;
  }
}
