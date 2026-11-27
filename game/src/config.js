// config.js — every tuning number for Gobble Run lives here, in one place.
// The turkey runs right across three stages: Farmyard -> Barn -> Kitchen,
// outrunning the farmer to the forest gate at ESCAPE_DISTANCE metres.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600; // y of the ground line (feet stand here)
export const TURKEY_X = 250; // turkey's screen x while running
export const ESCAPE_DISTANCE = 1500; // metres to the forest gate
export const START_HEARTS = 3;

// Speed in px/s at the start, and how much faster each stage gets.
export const BASE_SPEED = 360;
export const SPEED_PER_STAGE = 90;
export const MAX_SPEED = 640;

// The farmer chases from the left. gap is px between farmer and turkey.
// He gains when you stumble, falls behind when you run clean or grab corn.
export const FARMER_START_GAP = 190;
export const FARMER_GAIN_PER_SEC = 10;
export const FARMER_CLEAN_PUSHBACK_PER_SEC = 20;
export const FARMER_HIT_GAIN = 45;
export const FARMER_CORN_PUSHBACK = 34;
export const FARMER_FEATHER_PUSHBACK = 110;
export const FARMER_HIDE_LOSS = 130; // px he loses while you hide in hay
export const FARMER_CATCH_GAP = 26; // gap <= this and you are caught

// Turkey physics (px, seconds). Floaty on purpose: a jump must clear the
// widest obstacle (a haystack) with room to spare, so escapes feel fair.
export const GRAVITY = 2200;
export const JUMP_VELOCITY = 1050;
export const SLIDE_TIME = 0.65;
export const HIDE_TIME = 1.3;
export const INVULN_TIME = 1.4; // after a hit
export const FEATHER_TIME = 2.5; // golden-feather sprint

// Scoring.
export const SCORE_PER_METRE = 1;
export const SCORE_CORN = 100;
export const SCORE_FEATHER = 500;
export const SCORE_STAGE_BONUS = 1000;

// Stages: name, distance range, palette, what spawns.
export const STAGES = [
  {
    name: 'FARMYARD',
    from: 0,
    to: 500,
    skyTop: '#f7b733',
    skyMid: '#fc9d5c',
    skyBot: '#f2d492',
    sun: '#fff3b0',
    ground: '#b97e3f',
    groundDark: '#96632e',
    grass: '#7fae4c',
    accent: '#d96c2c',
    spawnGap: [520, 780],
    kinds: ['fence', 'hay', 'pumpkin', 'corn', 'corn', 'hay'],
  },
  {
    name: 'THE BARN',
    from: 500,
    to: 1000,
    skyTop: '#5a3d6e',
    skyMid: '#c65f4e',
    skyBot: '#e8a35c',
    sun: '#ffd9a0',
    ground: '#8a5a34',
    groundDark: '#6e4525',
    grass: '#5f7d3a',
    accent: '#e07840',
    spawnGap: [470, 700],
    kinds: ['fence', 'hay', 'pumpkin', 'line', 'knife', 'corn', 'feather'],
  },
  {
    name: 'THE KITCHEN',
    from: 1000,
    to: 1500,
    skyTop: '#1d2b4d',
    skyMid: '#4a3a63',
    skyBot: '#8a5570',
    sun: '#f4e6c2',
    ground: '#6b4a5e',
    groundDark: '#54384a',
    grass: '#4c5a6e',
    accent: '#ffb347',
    spawnGap: [430, 640],
    kinds: ['oven', 'knife', 'pot', 'fence', 'pumpkin', 'corn', 'feather'],
  },
];

// Obstacle shapes: width, height, how to beat it.
export const OBSTACLES = {
  fence: { w: 26, h: 74, beat: 'jump', label: 'JUMP!' },
  hay: { w: 84, h: 78, beat: 'jump-or-hide', label: 'JUMP or HIDE (H)' },
  pumpkin: { w: 56, h: 56, beat: 'jump', label: 'JUMP!' },
  line: { w: 120, h: 120, beat: 'slide', label: 'SLIDE!' },
  pot: { w: 96, h: 120, beat: 'slide', label: 'SLIDE!' },
  oven: { w: 70, h: 46, beat: 'jump', label: 'JUMP THE FIRE!' },
  knife: { w: 64, h: 18, beat: 'slide', label: 'SLIDE!' },
};

// Pickups.
export const PICKUPS = {
  corn: { w: 34, h: 44, score: SCORE_CORN },
  feather: { w: 40, h: 52, score: SCORE_FEATHER },
};

export function stageFor(distance) {
  for (let i = STAGES.length - 1; i >= 0; i--) {
    if (distance >= STAGES[i].from) return i;
  }
  return 0;
}

export function speedFor(distance) {
  return Math.min(MAX_SPEED, BASE_SPEED + stageFor(distance) * SPEED_PER_STAGE);
}
