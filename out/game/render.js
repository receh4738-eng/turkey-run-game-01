// render.js — one job: everything drawn on top of the world: the HUD
// (score, distance, lives, stage, farmer meter), the title screen, the
// caught / escaped end screens, the pause card, and the buttons they use.

import { FINISH_METRES } from './world.js';

export function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export function drawButton(ctx, rect, label, accent) {
  ctx.save();
  ctx.fillStyle = accent ? '#dc2626' : '#166534';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 3;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(69, 26, 3, 0.82)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.restore();
}

function heart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = filled ? '#ef4444' : 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -5);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 7);
  ctx.fill();
  ctx.restore();
}

export function drawHUD(ctx, hud) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(69, 26, 3, 0.72)';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SCORE ' + hud.score, 20, 33);
  ctx.fillText(hud.distance + ' m', 330, 33);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(hud.stageName, 520, 33);

  // Distance progress bar to the woods.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  roundRect(ctx, 640, 22, 240, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#65a30d';
  const frac = Math.min(1, hud.distance / FINISH_METRES);
  if (frac > 0) {
    roundRect(ctx, 640, 22, 240 * frac, 18, 9);
    ctx.fill();
  }
  ctx.fillStyle = '#fef3c7';
  ctx.font = '16px sans-serif';
  ctx.fillText('WOODS', 890, 33);

  // Lives.
  for (let i = 0; i < 3; i++) heart(ctx, 1080 + i * 30, 30, i < hud.lives);

  // Farmer meter: how close Bram is.
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('FARMER', 1252, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(1152, 24, 100, 10);
  const danger = 1 - hud.farmerGap / 210;
  ctx.fillStyle = danger > 0.66 ? '#dc2626' : danger > 0.33 ? '#f59e0b' : '#65a30d';
  ctx.fillRect(1152, 24, 100 * Math.max(0, Math.min(1, danger)), 10);
  ctx.restore();

  // Stage banner flash.
  if (hud.banner) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, hud.bannerAlpha));
    ctx.fillStyle = '#451a03';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hud.banner, 640, 150);
    ctx.restore();
  }
}

export function drawTitle(ctx, t, best, startRect) {
  ctx.save();
  // Warm dusk wash so the title pops over the farmyard.
  ctx.fillStyle = 'rgba(69, 26, 3, 0.35)';
  ctx.fillRect(0, 0, 1280, 720);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 84px sans-serif';
  ctx.shadowColor = '#7c2d12';
  ctx.shadowBlur = 18;
  ctx.fillText('GOBBLE', 640, 150);
  ctx.fillText('GETAWAY', 640, 238);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('One turkey. One farmer. Thanksgiving is coming.', 640, 292);

  panel(ctx, 340, 330, 600, 148);
  ctx.fillStyle = '#fef3c7';
  ctx.font = '20px sans-serif';
  ctx.fillText('Run from the farm to the Freedom Woods — 1200 m.', 640, 362);
  ctx.fillText('Jump fences, hay and ovens. Dodge the carving knives.', 640, 394);
  ctx.fillText('Grab corn for points. Do not let Farmer Bram catch you.', 640, 426);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('MOVE  ← →   •   JUMP  SPACE / ↑   •   DUCK  ↓   •   PAUSE  P', 640, 458);

  drawButton(ctx, startRect, 'START THE ESCAPE', true);
  if (Math.floor(t * 2) % 2 === 0) {
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('or press SPACE', 640, 592);
  }
  if (best > 0) {
    ctx.fillStyle = '#fde68a';
    ctx.font = '18px sans-serif';
    ctx.fillText('Best escape so far: ' + best + ' m', 640, 626);
  }
  ctx.restore();
}

export function drawEnd(ctx, result, stats, restartRect) {
  ctx.save();
  ctx.fillStyle = 'rgba(69, 26, 3, 0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 130, 700, 420);
  ctx.textAlign = 'center';
  if (result === 'escaped') {
    ctx.fillStyle = '#bef264';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('ESCAPED!', 640, 216);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '24px sans-serif';
    ctx.fillText('Gus made it to the Freedom Woods.', 640, 262);
    ctx.fillText('No turkey dinner this Thanksgiving!', 640, 296);
  } else {
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('CAUGHT!', 640, 216);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '24px sans-serif';
    ctx.fillText('Farmer Bram got his turkey after all.', 640, 262);
    ctx.fillText('The oven was already warm…', 640, 296);
  }
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('SCORE  ' + stats.score + '      DISTANCE  ' + stats.distance + ' m', 640, 356);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('Corn eaten: ' + stats.corn + '      Best distance: ' + stats.best + ' m', 640, 396);
  drawButton(ctx, restartRect, 'RUN AGAIN', result !== 'escaped');
  ctx.fillStyle = '#fde68a';
  ctx.font = '18px sans-serif';
  ctx.fillText('or press SPACE', 640, 516);
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(69, 26, 3, 0.5)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 440, 250, 400, 150);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', 640, 310);
  ctx.font = '20px sans-serif';
  ctx.fillText('Press P to keep running', 640, 352);
  ctx.restore();
}
