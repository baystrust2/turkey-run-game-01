// render.js — every picture in the game, drawn in canvas vectors.
// Autumn palette, three stage backdrops, and a turkey with a very
// expressive face. No image files: the art is code.

import { VIEW_W, VIEW_H, GROUND_Y, STAGES } from './config.js';
import { clamp, lerp } from './random.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export class Particles {
  constructor() {
    this.list = [];
  }

  puff(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      this.list.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 8,
        vx: -40 - Math.random() * 60,
        vy: -20 - Math.random() * 40,
        ttl: 0.5 + Math.random() * 0.4,
        life: 0,
        size: 3 + Math.random() * 5,
        color,
        shape: 'dot',
      });
    }
  }

  feathers(x, y, n) {
    const colors = ['#8a5a2b', '#a9713a', '#d9a05b', '#fff'];
    for (let i = 0; i < n; i++) {
      this.list.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 260,
        vy: -80 - Math.random() * 160,
        ttl: 0.8 + Math.random() * 0.6,
        life: 0,
        size: 4 + Math.random() * 6,
        color: colors[i % colors.length],
        shape: 'feather',
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 8,
      });
    }
  }

  stars(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.list.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 120,
        vy: -60 - Math.random() * 120,
        ttl: 0.6,
        life: 0,
        size: 3 + Math.random() * 4,
        color: '#ffd94a',
        shape: 'star',
      });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      if (p.rot !== undefined) p.rot += p.vr * dt;
    }
    this.list = this.list.filter((p) => p.life < p.ttl);
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = 1 - p.life / p.ttl;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.shape === 'feather') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.shape === 'star') {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      } else {
        ellipse(ctx, p.x, p.y, p.size, p.size * 0.7);
      }
    }
    ctx.globalAlpha = 1;
  }
}

// ---- backdrop ----

function drawSky(ctx, stage, scroll, time) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(0.55, stage.skyMid);
  g.addColorStop(1, stage.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  // Sun or moon, top right.
  ctx.fillStyle = stage.sun;
  ellipse(ctx, 1080, 110, 52, 52);
  ctx.globalAlpha = 0.35;
  ellipse(ctx, 1080, 110, 68, 68);
  ctx.globalAlpha = 1;

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 340 - scroll * 0.08 + time * 6) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + i * 36;
    ellipse(ctx, cx, cy, 62, 18);
    ellipse(ctx, cx + 38, cy + 6, 44, 14);
    ellipse(ctx, cx - 40, cy + 8, 40, 13);
  }
}

function drawHills(ctx, stage, scroll) {
  // Two parallax ridges.
  ctx.fillStyle = stage.grass;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const y = GROUND_Y - 70 - Math.sin((x + scroll * 0.25) * 0.006) * 42 - Math.sin((x + scroll * 0.25) * 0.013) * 18;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const y = GROUND_Y - 26 - Math.sin((x + scroll * 0.5) * 0.009) * 22;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawStageProps(ctx, stageIndex, stage, scroll) {
  if (stageIndex === 0) {
    // Farmyard: red barn silhouette + trees + fence posts rolling by.
    ctx.fillStyle = '#a83c2e';
    ctx.fillRect(880 - ((scroll * 0.3) % 1600), 400, 190, 200);
    ctx.fillStyle = '#7e2a20';
    ctx.beginPath();
    ctx.moveTo(860 - ((scroll * 0.3) % 1600), 400);
    ctx.lineTo(975 - ((scroll * 0.3) % 1600), 330);
    ctx.lineTo(1090 - ((scroll * 0.3) % 1600), 400);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2d492';
    ctx.fillRect(955 - ((scroll * 0.3) % 1600), 470, 40, 60);
    // Trees.
    for (let i = 0; i < 3; i++) {
      const tx = ((i * 520 - scroll * 0.6) % 1500 + 1500) % 1500 - 100;
      ctx.fillStyle = '#6e4a22';
      ctx.fillRect(tx - 6, 480, 12, 120);
      ctx.fillStyle = '#c96a2e';
      ellipse(ctx, tx, 450, 62, 52);
      ellipse(ctx, tx - 40, 470, 40, 34);
      ellipse(ctx, tx + 42, 468, 42, 36);
    }
  } else if (stageIndex === 1) {
    // Barn interior: wooden beams and hanging lanterns.
    ctx.fillStyle = 'rgba(60,32,18,0.55)';
    ctx.fillRect(0, 0, VIEW_W, 46);
    ctx.fillStyle = '#4a2c16';
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 260 - scroll * 0.4) % 1500 + 1500) % 1500 - 100;
      ctx.fillRect(bx, 46, 26, GROUND_Y - 46);
    }
    // Lanterns glow.
    for (let i = 0; i < 4; i++) {
      const lx = ((i * 380 - scroll * 0.2 + 200) % 1500 + 1500) % 1500 - 100;
      ctx.fillStyle = '#ffcf6e';
      ellipse(ctx, lx, 90, 16, 20);
      ctx.globalAlpha = 0.25;
      ellipse(ctx, lx, 90, 46, 52);
      ctx.globalAlpha = 1;
    }
  } else {
    // Kitchen props are drawn by drawKitchen (indoor backdrop).
  }
}

function drawGround(ctx, stage, scroll) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.groundDark;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  // Dirt speckles scrolling with the world.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 40; i++) {
    const sx = ((i * 97 - scroll) % 1400 + 1400) % 1400 - 60;
    const sy = GROUND_Y + 22 + ((i * 53) % 86);
    ctx.fillRect(sx, sy, 14, 4);
  }
  // Grass tufts at the ground line.
  ctx.strokeStyle = stage.grass;
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const sx = ((i * 173 - scroll * 1.4) % 1400 + 1400) % 1400 - 60;
    ctx.beginPath();
    ctx.moveTo(sx, GROUND_Y);
    ctx.lineTo(sx - 5, GROUND_Y - 12);
    ctx.moveTo(sx + 6, GROUND_Y);
    ctx.lineTo(sx + 10, GROUND_Y - 14);
    ctx.stroke();
  }
}

function drawKitchen(ctx, stage, scroll, time) {
  // Indoors: no sky, no clouds, no hills — a tiled wall, a moonlit
  // window, hanging pans, and a chequered floor.
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, '#232c47');
  g.addColorStop(1, '#4a3a63');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  // Wall tiles.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 60; y < GROUND_Y; y += 64) ctx.fillRect(0, y, VIEW_W, 2);
  for (let x = 0; x < VIEW_W; x += 64) ctx.fillRect(x, 0, 2, GROUND_Y);
  // Window with the moon, low on the wall so it clears the HUD.
  ctx.fillStyle = '#2c3e63';
  rr(ctx, 1020, 290, 190, 150, 10);
  ctx.fill();
  ctx.fillStyle = '#f4e6c2';
  ellipse(ctx, 1100, 340, 26, 26);
  ctx.strokeStyle = '#d9c9a8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(1115, 290);
  ctx.lineTo(1115, 440);
  ctx.moveTo(1020, 365);
  ctx.lineTo(1210, 365);
  ctx.stroke();
  // Hanging pans.
  for (let i = 0; i < 3; i++) {
    const px = 180 + i * 150;
    ctx.strokeStyle = '#3a2a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, 70);
    ctx.stroke();
    ctx.fillStyle = '#555';
    ellipse(ctx, px, 96, 34, 26);
    ctx.fillStyle = '#777';
    ellipse(ctx, px, 90, 26, 18);
  }
  // Chequered floor.
  for (let x = 0; x < VIEW_W; x += 80) {
    for (let y = GROUND_Y; y < VIEW_H; y += 60) {
      ctx.fillStyle = (x / 80 + y / 60) % 2 === 0 ? '#5d4256' : '#4a3345';
      ctx.fillRect(x, y, 80, 60);
    }
  }
  ctx.fillStyle = '#3a2836';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 8);
}

export function drawBackdrop(ctx, stageIndex, scroll, time) {
  if (stageIndex === 2) {
    drawKitchen(ctx, STAGES[stageIndex], scroll, time);
    return;
  }
  const stage = STAGES[stageIndex];
  drawSky(ctx, stage, scroll, time);
  drawStageProps(ctx, stageIndex, stage, scroll);
  drawHills(ctx, stage, scroll);
  drawGround(ctx, stage, scroll);
}

// ---- the turkey ----

export function drawTurkey(ctx, turkey, farmerDanger, time) {
  const x = turkey.x;
  const y = turkey.y;
  const panic = farmerDanger > 0.62;
  const blink = Math.sin(turkey.runCycle * 2) * 0.5 + 0.5;

  ctx.save();
  // Flicker while invulnerable.
  if (turkey.invulnTimer > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.translate(x, y);

  if (turkey.hiding) {
    // Just a tail feather and an eye peeking out of the hay.
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, -6, -34, 16, 22);
    ctx.fillStyle = '#fff';
    ellipse(ctx, 6, -52, 7, 7);
    ctx.fillStyle = '#222';
    ellipse(ctx, 7, -52, 3, 3);
    ctx.restore();
    return;
  }

  const sliding = turkey.sliding;
  const airborne = !turkey.grounded;
  const legSwing = Math.sin(turkey.runCycle) * (turkey.grounded ? 14 : 4);

  // Tail fan (behind the body).
  ctx.fillStyle = '#a9713a';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-26, -46);
    ctx.rotate(i * 0.42 - 0.2);
    ctx.beginPath();
    ctx.ellipse(0, -26, 11, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#d9a05b' : '#a9713a';
    ctx.beginPath();
    ctx.ellipse(0, -30, 6, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9713a';
    ctx.restore();
  }

  // Legs.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legY = sliding ? -8 : 0;
  ctx.beginPath();
  ctx.moveTo(-6, -14);
  ctx.lineTo(-6 + legSwing, legY);
  ctx.moveTo(8, -14);
  ctx.lineTo(8 - legSwing, legY);
  ctx.stroke();

  // Body.
  ctx.fillStyle = '#8a5a2b';
  if (sliding) {
    ellipse(ctx, 4, -24, 46, 22);
  } else {
    ellipse(ctx, 0, -46, 34, 40);
  }
  // Wing.
  ctx.fillStyle = '#6e4520';
  ctx.save();
  ctx.translate(-2, -48);
  ctx.rotate(airborne ? -0.9 : Math.sin(turkey.runCycle) * 0.25);
  ellipse(ctx, -6, 0, 20, 12);
  ctx.restore();

  // Neck + head.
  const headX = sliding ? 44 : 26;
  const headY = sliding ? -38 : -92;
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(14, -66);
  ctx.lineTo(headX - 4, headY + 8);
  ctx.stroke();
  ctx.fillStyle = '#a9713a';
  ellipse(ctx, headX, headY, 15, 14);
  // Wattle.
  ctx.fillStyle = '#d9382b';
  ellipse(ctx, headX + 12, headY + 8, 5, 8);
  // Beak.
  ctx.fillStyle = '#f2a93b';
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 2);
  ctx.lineTo(headX + 28, headY + 3);
  ctx.lineTo(headX + 10, headY + 8);
  ctx.closePath();
  ctx.fill();
  // Eye: wide and panicked when the farmer is close.
  ctx.fillStyle = '#fff';
  ellipse(ctx, headX + 4, headY - 4, panic ? 7 : 5, panic ? 7 : 5);
  ctx.fillStyle = '#222';
  ellipse(ctx, headX + 6, headY - 4, 2.6, 2.6);

  // Golden-feather glow.
  if (turkey.sprinting) {
    ctx.globalAlpha = 0.5 + Math.sin(time * 12) * 0.2;
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -46, 52, 52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ---- the farmer ----

export function drawFarmer(ctx, farmer, time) {
  const x = farmer.x;
  const y = GROUND_Y;
  if (x < -160) return; // off-screen left
  ctx.save();
  ctx.translate(x, y);
  const swing = Math.sin(farmer.runCycle) * 12;

  // Legs (blue overalls).
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -58);
  ctx.lineTo(-8 + swing, 0);
  ctx.moveTo(8, -58);
  ctx.lineTo(8 - swing, 0);
  ctx.stroke();

  // Body: plaid shirt + overalls.
  ctx.fillStyle = '#b83a2e';
  rr(ctx, -26, -118, 52, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-22, -88, 44, 34);
  ctx.fillStyle = '#f2d492';
  ctx.fillRect(-22, -88, 44, 5);

  // Arms: one pumping, one holding the pitchfork.
  ctx.strokeStyle = '#b83a2e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-20, -108);
  ctx.lineTo(-34, -84 + swing * 0.5);
  ctx.stroke();
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(24, -40);
  ctx.lineTo(40, -150);
  ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, -150);
  ctx.lineTo(30, -172);
  ctx.moveTo(40, -150);
  ctx.lineTo(40, -174);
  ctx.moveTo(40, -150);
  ctx.lineTo(50, -172);
  ctx.stroke();

  // Head + straw hat + angry brows.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 0, -134, 17, 17);
  ctx.fillStyle = '#e8c85a';
  ellipse(ctx, 0, -148, 26, 7);
  ctx.fillRect(-8, -168, 16, 14);
  ctx.fillStyle = '#222';
  ctx.fillRect(-12, -144, 8, 4);
  ctx.fillRect(4, -144, 8, 4);
  // Moustache.
  ctx.fillStyle = '#5a3a1a';
  ellipse(ctx, -4, -124, 7, 3);
  ellipse(ctx, 5, -124, 7, 3);

  ctx.restore();

  // Speech bubble.
  if (farmer.yellTimer > 0) {
    bubble(ctx, x + 30, y - 210, 'HEY! COME BACK HERE!');
  } else if (farmer.searching) {
    bubble(ctx, x + 30, y - 210, 'WHERE DID IT GO?!');
  }
}

function bubble(ctx, x, y, text) {
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(text).width + 24;
  ctx.fillStyle = '#fff';
  rr(ctx, x, y, w, 36, 12);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.fillText(text, x + 12, y + 25);
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 36);
  ctx.lineTo(x + 8, y + 52);
  ctx.lineTo(x + 34, y + 36);
  ctx.closePath();
  ctx.fill();
}

// ---- obstacles & pickups ----

export function drawItem(ctx, it, time) {
  switch (it.kind) {
    case 'fence': {
      ctx.fillStyle = '#7a4a22';
      ctx.fillRect(it.x, it.y + 8, 6, it.h - 8);
      ctx.fillRect(it.x + it.w - 6, it.y + 8, 6, it.h - 8);
      ctx.fillStyle = '#9c6a35';
      ctx.fillRect(it.x - 4, it.y + 12, it.w + 8, 9);
      ctx.fillRect(it.x - 4, it.y + 38, it.w + 8, 9);
      break;
    }
    case 'hay': {
      ctx.fillStyle = '#d9a83c';
      ellipse(ctx, it.x + it.w / 2, it.y + it.h / 2 + 8, it.w / 2, it.h / 2 - 4);
      ctx.strokeStyle = '#b8892a';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(it.x + it.w / 2 + i * 14, it.y + 10);
        ctx.quadraticCurveTo(it.x + it.w / 2 + i * 16, it.y + it.h / 2, it.x + it.w / 2 + i * 12, it.y + it.h - 8);
        ctx.stroke();
      }
      break;
    }
    case 'pumpkin': {
      ctx.save();
      ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
      ctx.rotate(it.rot || 0);
      ctx.fillStyle = '#e07820';
      ellipse(ctx, 0, 0, 28, 26);
      ctx.strokeStyle = '#b85a12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#4a7a2e';
      ctx.fillRect(-3, -34, 6, 12);
      ctx.restore();
      break;
    }
    case 'line': {
      // Clothesline high up: slide under the hanging sheets.
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(it.x - 10, it.y);
      ctx.lineTo(it.x + it.w + 10, it.y);
      ctx.stroke();
      ctx.fillStyle = '#f2f2f2';
      ctx.fillRect(it.x + 8, it.y, 34, 70);
      ctx.fillStyle = '#e86a6a';
      ctx.fillRect(it.x + 52, it.y, 34, 62);
      ctx.fillStyle = '#7aa8e8';
      ctx.fillRect(it.x + 88, it.y, 26, 56);
      break;
    }
    case 'pot': {
      // Pot hanging from a chain: slide under it.
      ctx.strokeStyle = '#3a2a3a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(it.x + it.w / 2, it.y - 60);
      ctx.lineTo(it.x + it.w / 2, it.y + 16);
      ctx.stroke();
      ctx.fillStyle = '#4a4a4a';
      ellipse(ctx, it.x + it.w / 2, it.y + 42, 48, 24);
      ctx.fillStyle = '#666';
      ellipse(ctx, it.x + it.w / 2, it.y + 34, 40, 15);
      break;
    }
    case 'oven': {
      // Floor vent with a fire that puffs in bursts.
      const flame = 0.5 + 0.5 * Math.sin((it.flame || 0) * 6);
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(it.x, it.y + 18, it.w, 28);
      ctx.fillStyle = '#222';
      for (let i = 0; i < 4; i++) ctx.fillRect(it.x + 8 + i * 22, it.y + 24, 12, 16);
      if (flame > 0.25) {
        // A pointed flame licking up from the vent.
        ctx.fillStyle = `rgba(255, ${120 + Math.floor(flame * 100)}, 20, ${0.75 + flame * 0.25})`;
        ctx.beginPath();
        ctx.moveTo(it.x + 6, it.y + 20);
        ctx.quadraticCurveTo(it.x + it.w * 0.3, it.y - 26 * flame, it.x + it.w / 2, it.y - 44 * flame);
        ctx.quadraticCurveTo(it.x + it.w * 0.7, it.y - 26 * flame, it.x + it.w - 6, it.y + 20);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'knife': {
      ctx.save();
      ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
      ctx.rotate((it.rot || 0) + (it.thrown ? time * 14 : 0));
      ctx.fillStyle = '#d8dde2';
      ctx.beginPath();
      ctx.moveTo(-30, -5);
      ctx.lineTo(18, -5);
      ctx.lineTo(32, 0);
      ctx.lineTo(18, 5);
      ctx.lineTo(-30, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4a2e18';
      ctx.fillRect(-32, -6, 14, 12);
      ctx.restore();
      break;
    }
    case 'corn': {
      const bob = Math.sin(time * 4 + (it.bob || 0)) * 4;
      ctx.fillStyle = '#f2c230';
      ellipse(ctx, it.x + it.w / 2, it.y + it.h / 2 + bob, 12, 20);
      ctx.strokeStyle = '#d9a00a';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(it.x + it.w / 2 + i * 6, it.y + 4 + bob);
        ctx.lineTo(it.x + it.w / 2 + i * 6, it.y + it.h - 4 + bob);
        ctx.stroke();
      }
      ctx.fillStyle = '#5f9e3a';
      ctx.beginPath();
      ctx.moveTo(it.x + 4, it.y + it.h - 6 + bob);
      ctx.lineTo(it.x + it.w - 4, it.y + it.h - 6 + bob);
      ctx.lineTo(it.x + it.w / 2, it.y + it.h + 12 + bob);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'feather': {
      const bob = Math.sin(time * 4 + (it.bob || 0)) * 5;
      ctx.save();
      ctx.globalAlpha = 0.7 + Math.sin(time * 6) * 0.3;
      ctx.strokeStyle = '#ffd94a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(it.x + it.w / 2, it.y + it.h / 2 + bob, 30, 34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.ellipse(it.x + it.w / 2, it.y + it.h / 2 + bob, 10, 22, 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      break;
  }
}
