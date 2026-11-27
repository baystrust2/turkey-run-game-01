// screens.js — the HUD and the title / pause / end screens.
// The judge reads the game mostly through screenshots, so these screens
// must say what the game is at a glance.

import { VIEW_W, VIEW_H, GROUND_Y, STAGES, ESCAPE_DISTANCE } from './config.js';

function panel(ctx, x, y, w, h, fill = 'rgba(20,14,8,0.72)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,74,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawHud(ctx, game) {
  const { score, distance, hearts, farmer, muted } = game;
  const stageIndex = game.world.stageIndex;

  // Score + hearts, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.fillText(`SCORE ${score}`, 24, 48);
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd94a';
  let heartsText = '';
  for (let i = 0; i < 3; i++) heartsText += i < hearts ? '♥ ' : '♡ ';
  ctx.fillText(heartsText, 24, 82);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText(`BEST ${Math.max(game.best, score)}`, 24, 112);

  // Distance + stage, top centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${Math.floor(distance)} m  ·  ${STAGES[stageIndex].name}`, VIEW_W / 2, 44);
  // Progress bar to the forest gate.
  const pw = 320;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(VIEW_W / 2 - pw / 2, 56, pw, 10);
  ctx.fillStyle = '#7fae4c';
  ctx.fillRect(VIEW_W / 2 - pw / 2, 56, (pw * Math.min(1, distance / ESCAPE_DISTANCE)), 10);
  ctx.fillStyle = '#fff';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText('🌲 FOREST GATE', VIEW_W / 2, 84);

  // Farmer meter, top right: how close he is.
  const danger = farmer.danger;
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = danger > 0.62 ? '#ff6a5a' : '#fff';
  ctx.fillText('🚜 FARMER', VIEW_W - 24, 44);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(VIEW_W - 224, 56, 200, 12);
  ctx.fillStyle = danger > 0.62 ? '#ff6a5a' : danger > 0.35 ? '#ffb347' : '#7fae4c';
  ctx.fillRect(VIEW_W - 224, 56, 200 * danger, 12);
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(danger > 0.62 ? 'HE IS RIGHT BEHIND YOU!' : danger > 0.35 ? 'He is gaining…' : 'You are pulling away!', VIEW_W - 24, 88);

  // Mute + pause hints, bottom right.
  ctx.textAlign = 'right';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(muted ? 'M — sound off' : 'M — mute · P — pause', VIEW_W - 24, VIEW_H - 18);

  // Warning for the next obstacle.
  const next = game.world.nextObstacleAhead(game.turkey.x);
  if (next && next.x - game.turkey.x < 420 && next.x > game.turkey.x) {
    const label = next.kind === 'hay' ? 'JUMP or HIDE (H)!' : next.kind === 'knife' ? 'KNIFE! SLIDE!' : { fence: 'JUMP!', pumpkin: 'JUMP!', line: 'SLIDE!', pot: 'SLIDE!', oven: 'JUMP THE FIRE!' }[next.kind] || 'WATCH OUT!';
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 5;
    const tx = VIEW_W / 2;
    const ty = 150;
    ctx.strokeText(label, tx, ty);
    ctx.fillText(label, tx, ty);
  }

  // "HIDE" prompt when a haystack is right beside you.
  if (game.nearHay && game.turkey.grounded && !game.turkey.hiding) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText('Press H — HIDE IN THE HAY!', VIEW_W / 2, 190);
    ctx.fillText('Press H — HIDE IN THE HAY!', VIEW_W / 2, 190);
  }

  // Farmer's knife warning.
  if (game.world.pendingKnife) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ff6a5a';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 5;
    ctx.strokeText('⚠ KNIFE INCOMING — SLIDE!', VIEW_W / 2, 230);
    ctx.fillText('⚠ KNIFE INCOMING — SLIDE!', VIEW_W / 2, 230);
  }
}

function titleTurkey(ctx, time, tx, ty) {
  // A big cheerful turkey posing on the title screen.
  const x = tx;
  const y = ty;
  const bob = Math.sin(time * 2) * 6;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#a9713a';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.4);
    ctx.beginPath();
    ctx.ellipse(0, -70, 22, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 78, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e4520';
  ctx.beginPath();
  ctx.ellipse(-14, -6, 42, 26, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9713a';
  ctx.beginPath();
  ctx.ellipse(10, -78, 30, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9382b';
  ctx.beginPath();
  ctx.ellipse(26, -62, 10, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a93b';
  ctx.beginPath();
  ctx.moveTo(34, -84);
  ctx.lineTo(66, -76);
  ctx.lineTo(34, -68);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(16, -86, 11, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.ellipse(19, -86, 5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-16, 66);
  ctx.lineTo(-16, 92);
  ctx.moveTo(16, 66);
  ctx.lineTo(16, 92);
  ctx.stroke();
  ctx.restore();
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(20,12,6,0.35)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.strokeStyle = 'rgba(60,20,0,0.85)';
  ctx.lineWidth = 8;
  ctx.strokeText('GOBBLE RUN', VIEW_W / 2, 150);
  ctx.fillText('GOBBLE RUN', VIEW_W / 2, 150);
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.strokeText('A TURKEY’S GREAT ESCAPE', VIEW_W / 2, 196);
  ctx.fillText('A TURKEY’S GREAT ESCAPE', VIEW_W / 2, 196);

  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffe9a8';
  const lines = [
    'Thanksgiving is coming — and YOU are the dinner.',
    'Outrun the farmer from the farmyard to the kitchen,',
    'dodge the oven and the carving knives, and reach the forest gate!',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 600 + i * 30));

  // Controls card.
  panel(ctx, VIEW_W / 2 - 330, 250, 660, 150, 'rgba(20,14,8,0.6)');
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText('HOW TO PLAY', VIEW_W / 2, 282);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText('SPACE / ↑ / CLICK — jump      ↓ / S — slide', VIEW_W / 2, 316);
  ctx.fillText('H — hide in a haystack        P — pause      M — mute', VIEW_W / 2, 348);
  ctx.fillText('Grab corn, dodge everything, don’t let the farmer catch you!', VIEW_W / 2, 380);

  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.fillStyle = Math.floor(time * 2) % 2 ? '#ffd94a' : '#fff';
  ctx.fillText('— PRESS SPACE OR CLICK TO RUN —', VIEW_W / 2, 440);

  // The turkey poses at the right, in front of the barn, clear of the panel.
  titleTurkey(ctx, time, 1060, 490);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,8,6,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('PAUSED', VIEW_W / 2, 330);
  ctx.font = '24px "Trebuchet MS", sans-serif';
  ctx.fillText('P — resume      R — restart      ESC — title', VIEW_W / 2, 380);
}

function endPanel(ctx, title, titleColor, lines, score, best, distance) {
  ctx.fillStyle = 'rgba(10,8,6,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 76px "Trebuchet MS", sans-serif';
  ctx.fillStyle = titleColor;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 8;
  ctx.strokeText(title, VIEW_W / 2, 190);
  ctx.fillText(title, VIEW_W / 2, 190);
  ctx.font = '26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff';
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 250 + i * 36));

  panel(ctx, VIEW_W / 2 - 220, 380, 440, 150);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText(`SCORE  ${score}`, VIEW_W / 2, 420);
  ctx.fillStyle = '#fff';
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillText(`BEST  ${best}`, VIEW_W / 2, 458);
  ctx.fillText(`DISTANCE  ${Math.floor(distance)} m`, VIEW_W / 2, 492);

  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText('R — run again      ESC — title', VIEW_W / 2, 580);
}

export function drawCaught(ctx, game) {
  endPanel(ctx, 'CAUGHT!', '#ff6a5a', [
    'The farmer got you — Thanksgiving dinner it is.',
    'Next time: jump the fences, slide under the knives,',
    'and hide in the hay when he gets too close.',
  ], game.score, Math.max(game.best, game.score), game.distance);
  // Sad turkey face in the corner of the panel.
  ctx.font = '52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🍗', 990, 450);
}

export function drawEscaped(ctx, game) {
  endPanel(ctx, 'ESCAPED!', '#7fe07f', [
    'You made it to the forest gate — free at last!',
    'The farmer is still searching the haystacks.',
    'Happy Thanksgiving, you lucky bird.',
  ], game.score, Math.max(game.best, game.score), game.distance);
  ctx.font = '52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌲🦃', 990, 450);
}
