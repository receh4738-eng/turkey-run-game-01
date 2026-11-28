// world.js — one job: the farm the turkey runs through. Owns the three
// stages (Farmyard, Barn, Kitchen), the parallax sky, hills, clouds and
// props, the ground, and the Freedom Woods gate at the end of the run.

export const GROUND_Y = 600;
export const FINISH_METRES = 1200;
export const PX_PER_METRE = 40;

export const STAGES = [
  { name: 'Farmyard', until: 400, skyTop: '#fde68a', skyBottom: '#f7b267', hill: '#a16207', ground: '#8a5a2b', grass: '#65a30d' },
  { name: 'Barn', until: 800, skyTop: '#fdba74', skyBottom: '#f59e0b', hill: '#92400e', ground: '#7c3f16', grass: '#84cc16' },
  { name: 'Kitchen', until: 1200, skyTop: '#fecaca', skyBottom: '#fca5a5', hill: '#7f1d1d', ground: '#57534e', grass: '#a8a29e' },
];

export function stageFor(distance) {
  for (let i = 0; i < STAGES.length; i++) {
    if (distance < STAGES[i].until) return i;
  }
  return STAGES.length - 1;
}

// Small deterministic hash so background props look varied but stable.
function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function drawCloud(ctx, x, y, scale) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(x, y, 22 * scale, 0, Math.PI * 2);
  ctx.arc(x + 22 * scale, y + 4 * scale, 18 * scale, 0, Math.PI * 2);
  ctx.arc(x - 22 * scale, y + 5 * scale, 16 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawTree(ctx, x, baseY, scale) {
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x - 5 * scale, baseY - 46 * scale, 10 * scale, 46 * scale);
  ctx.fillStyle = '#166534';
  ctx.beginPath();
  ctx.arc(x, baseY - 58 * scale, 26 * scale, 0, Math.PI * 2);
  ctx.arc(x - 18 * scale, baseY - 42 * scale, 18 * scale, 0, Math.PI * 2);
  ctx.arc(x + 18 * scale, baseY - 42 * scale, 18 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ea580c';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x - 14 + i * 14, baseY - 62 + ((i * 7) % 12), 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBarnProp(ctx, x, baseY) {
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(x - 55, baseY - 92, 110, 92);
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.moveTo(x - 62, baseY - 92);
  ctx.lineTo(x, baseY - 132);
  ctx.lineTo(x + 62, baseY - 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(x - 12, baseY - 46, 24, 46);
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 12, baseY - 46);
  ctx.lineTo(x + 12, baseY);
  ctx.moveTo(x + 12, baseY - 46);
  ctx.lineTo(x - 12, baseY);
  ctx.stroke();
}

function drawKitchenProp(ctx, x, baseY) {
  // A big kitchen window with a pie cooling on the sill.
  ctx.fillStyle = '#e7e5e4';
  ctx.fillRect(x - 52, baseY - 108, 104, 84);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(x - 44, baseY - 100, 88, 68);
  ctx.strokeStyle = '#78716c';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 44, baseY - 100, 88, 68);
  ctx.beginPath();
  ctx.moveTo(x, baseY - 100);
  ctx.lineTo(x, baseY - 32);
  ctx.moveTo(x - 44, baseY - 66);
  ctx.lineTo(x + 44, baseY - 66);
  ctx.stroke();
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.moveTo(x - 26, baseY - 20);
  ctx.lineTo(x + 26, baseY - 20);
  ctx.lineTo(x, baseY - 40);
  ctx.closePath();
  ctx.fill();
}

export function drawWorld(ctx, distancePx, distance, stageIndex, t) {
  const stage = STAGES[stageIndex];
  const W = 1280;

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // Sun.
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(1080, 96, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
  ctx.beginPath();
  ctx.arc(1080, 96, 62, 0, Math.PI * 2);
  ctx.fill();

  // Clouds, slow parallax.
  for (let i = 0; i < 6; i++) {
    const slot = i * 260;
    let x = (slot - distancePx * 0.12) % (W + 260);
    if (x < -130) x += W + 260;
    drawCloud(ctx, x - 130, 70 + hash(i) * 130, 0.8 + hash(i + 10) * 0.5);
  }

  // Hills, medium parallax.
  ctx.fillStyle = stage.hill;
  for (let i = 0; i < 4; i++) {
    const slot = i * 420;
    let x = (slot - distancePx * 0.3) % (W + 420);
    if (x < -210) x += W + 420;
    ctx.beginPath();
    ctx.ellipse(x - 210, GROUND_Y + 10, 260, 120, 0, Math.PI, 0);
    ctx.fill();
  }

  // Stage props, full parallax: trees, barns, kitchen windows.
  for (let i = 0; i < 8; i++) {
    const slot = i * 340;
    let x = (slot - distancePx) % (W + 340);
    if (x < -170) x += W + 340;
    x -= 170;
    const kind = hash(i * 3 + stageIndex * 7);
    if (stageIndex === 0) {
      if (kind < 0.6) drawTree(ctx, x, GROUND_Y, 0.9 + kind);
      else {
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x - 40, GROUND_Y - 26);
        ctx.lineTo(x + 40, GROUND_Y - 26);
        ctx.moveTo(x - 40, GROUND_Y - 44);
        ctx.lineTo(x + 40, GROUND_Y - 44);
        ctx.stroke();
        ctx.fillStyle = '#92400e';
        ctx.fillRect(x - 42, GROUND_Y - 52, 6, 52);
        ctx.fillRect(x + 36, GROUND_Y - 52, 6, 52);
      }
    } else if (stageIndex === 1) {
      if (kind < 0.45) drawBarnProp(ctx, x, GROUND_Y);
      else if (kind < 0.8) drawTree(ctx, x, GROUND_Y, 0.9);
      else {
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.ellipse(x, GROUND_Y - 12, 42, 26, 0, Math.PI, 0);
        ctx.fill();
      }
    } else if (kind < 0.5) {
      drawKitchenProp(ctx, x, GROUND_Y);
    } else {
      drawTree(ctx, x, GROUND_Y, 0.85);
    }
  }

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, W, 120);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, W, 14);
  // Scuffed dirt dashes scrolling with the world.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let i = 0; i < 10; i++) {
    const slot = i * 170;
    let x = (slot - distancePx) % (W + 170);
    if (x < -85) x += W + 170;
    ctx.fillRect(x - 85, GROUND_Y + 34 + (i % 3) * 26, 46, 6);
  }

  // The Freedom Woods gate, appearing as the finish approaches.
  const gateWorldX = FINISH_METRES * PX_PER_METRE;
  const gateScreenX = 280 + (gateWorldX - distancePx);
  if (gateScreenX > -240 && gateScreenX < 1500) {
    drawTree(ctx, gateScreenX - 90, GROUND_Y, 1.5);
    drawTree(ctx, gateScreenX + 90, GROUND_Y, 1.5);
    ctx.fillStyle = '#166534';
    ctx.fillRect(gateScreenX - 84, GROUND_Y - 190, 168, 26);
    ctx.fillStyle = '#fefce8';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM WOODS', gateScreenX, GROUND_Y - 172);
    void t;
  }
}
