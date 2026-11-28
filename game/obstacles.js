// obstacles.js — one job: everything the turkey must dodge or collect.
// Owns the fence, hay bale, rolling pumpkin, falling carving knife, the
// kitchen oven and the mud puddle, plus corn, golden feathers and pie
// slices; spawning by stage, movement, collision boxes and all their art.

const GROUND_Y = 600;

// Weighted spawn table per stage: [type, weight].
const STAGE_TABLES = [
  [ // 0 Farmyard
    ['fence', 3], ['hay', 3], ['puddle', 2], ['pumpkin', 1],
  ],
  [ // 1 Barn
    ['fence', 2], ['hay', 2], ['pumpkin', 2], ['knife', 3], ['puddle', 1],
  ],
  [ // 2 Kitchen
    ['oven', 3], ['knife', 3], ['pumpkin', 2], ['fence', 1], ['hay', 1],
  ],
];

function pickType(stage, rand) {
  const table = STAGE_TABLES[Math.min(stage, STAGE_TABLES.length - 1)];
  let total = 0;
  for (const entry of table) total += entry[1];
  let roll = rand() * total;
  for (const entry of table) {
    roll -= entry[1];
    if (roll <= 0) return entry[0];
  }
  return 'fence';
}

function obstacleSize(type) {
  switch (type) {
    case 'fence': return { w: 26, h: 72 };
    case 'hay': return { w: 74, h: 58 };
    case 'pumpkin': return { w: 56, h: 52 };
    case 'knife': return { w: 22, h: 64 };
    case 'oven': return { w: 128, h: 92 };
    case 'puddle': return { w: 96, h: 14 };
    default: return { w: 40, h: 40 };
  }
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createObstacles() {
  const obstacles = {
    list: [], // {type, x, y, w, h, vy, state, stateT, roll}
    pickups: [], // {kind, x, y, w, h, taken, bob}
    spawnIn: 500, // pixels of travel until the next spawn
  };

  obstacles.reset = function () {
    obstacles.list.length = 0;
    obstacles.pickups.length = 0;
    obstacles.spawnIn = 600;
  };

  // Place one obstacle by hand (used by the ?shot= scenes and tests).
  obstacles.addAt = function (type, x, opts) {
    const size = obstacleSize(type);
    const item = {
      type,
      x,
      y: GROUND_Y - size.h,
      w: size.w,
      h: size.h,
      vy: 0,
      state: 'rest',
      stateT: 0,
      roll: 0,
    };
    if (opts) Object.assign(item, opts);
    if (type === 'knife') {
      item.y = -80;
      item.state = 'warn';
      item.stateT = 0.55;
    }
    obstacles.list.push(item);
    return item;
  };

  // Place one pickup by hand.
  obstacles.addPickup = function (kind, x, y) {
    const item = { kind, x, y, w: 40, h: 40, taken: false, bob: Math.random() * 6 };
    obstacles.pickups.push(item);
    return item;
  };

  // dt seconds; speed px/s; distance metres; stage 0..2.
  obstacles.update = function (dt, speed, distance, stage) {
    // Spawn ahead of the right edge as the world scrolls.
    obstacles.spawnIn -= speed * dt;
    if (obstacles.spawnIn <= 0) {
      const type = pickType(stage, Math.random);
      obstacles.addAt(type, 1340);
      // A little corn arc over jumpable obstacles, sometimes.
      if ((type === 'fence' || type === 'hay' || type === 'oven') && Math.random() < 0.55) {
        for (let i = 0; i < 3; i++) {
          obstacles.addPickup('corn', 1300 + i * 44, GROUND_Y - 190 - (i === 1 ? 36 : 0));
        }
      }
      if (Math.random() < 0.16) {
        obstacles.addPickup('corn', 1360 + Math.random() * 120, GROUND_Y - 120 - Math.random() * 120);
      }
      if (stage >= 1 && Math.random() < 0.1) {
        obstacles.addPickup('feather', 1380, GROUND_Y - 220);
      }
      if (stage >= 2 && Math.random() < 0.06) {
        obstacles.addPickup('pie', 1380, GROUND_Y - 110);
      }
      const base = 430 + Math.random() * 320;
      obstacles.spawnIn = Math.max(340, base - stage * 40 - distance * 0.05);
    }

    for (const item of obstacles.list) {
      if (item.type === 'knife') {
        item.stateT -= dt;
        if (item.state === 'warn') {
          if (item.stateT <= 0) {
            item.state = 'fall';
            item.vy = 0;
          }
        } else if (item.state === 'fall') {
          item.vy += 2600 * dt;
          item.y += item.vy * dt;
          if (item.y >= GROUND_Y - item.h) {
            item.y = GROUND_Y - item.h;
            item.state = 'stuck';
            item.stateT = 1.4;
          }
        } else if (item.state === 'stuck') {
          if (item.stateT <= 0) item.state = 'gone';
        }
      } else if (item.type === 'pumpkin') {
        item.roll += (speed * dt) / 26;
      }
      if (item.type !== 'knife' || item.state !== 'warn') {
        item.x -= speed * dt;
      } else {
        // Warning knives hover above their target column while the
        // turkey runs underneath; they only fall once armed.
        item.x -= speed * dt * 0.25;
      }
    }
    for (const pickup of obstacles.pickups) {
      pickup.x -= speed * dt;
      pickup.bob += dt;
    }
    obstacles.list = obstacles.list.filter((item) => item.x > -220 && item.state !== 'gone');
    obstacles.pickups = obstacles.pickups.filter((p) => p.x > -80 && !p.taken);
  };

  // Collision with the turkey's hit box. Returns { hit, inPuddle, picked }.
  // hit is the obstacle type that hurt the turkey, or null.
  obstacles.checkHits = function (turkeyBox) {
    let hit = null;
    let inPuddle = false;
    const picked = [];
    for (const item of obstacles.list) {
      if (item.state === 'warn' || item.state === 'gone') continue;
      const box = {
        x: item.x + item.w * 0.14,
        y: item.y + item.h * 0.12,
        w: item.w * 0.72,
        h: item.h * 0.88,
      };
      if (item.type === 'puddle') {
        if (overlap(turkeyBox, { x: item.x, y: GROUND_Y - 8, w: item.w, h: 12 })) inPuddle = true;
        continue;
      }
      if (hit === null && overlap(turkeyBox, box)) hit = item.type;
    }
    for (const pickup of obstacles.pickups) {
      if (pickup.taken) continue;
      const box = { x: pickup.x, y: pickup.y, w: pickup.w, h: pickup.h };
      if (overlap(turkeyBox, box)) {
        pickup.taken = true;
        picked.push(pickup.kind);
      }
    }
    return { hit, inPuddle, picked };
  };

  obstacles.draw = function (ctx, t) {
    for (const item of obstacles.list) {
      if (item.state === 'gone') continue;
      if (item.type === 'knife' && item.state === 'warn') {
        // Telegraph: a red target ring and a glint where it will land.
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(item.x + 11, GROUND_Y - 4, 26 + Math.sin(t * 10) * 4, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(220, 38, 38, 0.9)';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', item.x + 11, GROUND_Y - 26);
        continue;
      }
      drawObstacle(ctx, item, t);
    }
    for (const pickup of obstacles.pickups) {
      if (pickup.taken) continue;
      drawPickup(ctx, pickup);
    }
  };

  return obstacles;
}

function drawObstacle(ctx, item, t) {
  const { x, y, w, h } = item;
  ctx.save();
  if (item.type === 'fence') {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(x + 2, y + 8, 7, h - 8);
    ctx.fillRect(x + w - 9, y + 8, 7, h - 8);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(x, y + 14, w, 10);
    ctx.fillRect(x, y + 38, w, 10);
  } else if (item.type === 'hay') {
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h - 16, w / 2, 26, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h - 20, w / 2 - 8, 20, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 12 + i * 16, y + h - 34);
      ctx.lineTo(x + 12 + i * 16, y + h - 12);
      ctx.stroke();
    }
  } else if (item.type === 'pumpkin') {
    ctx.translate(x + w / 2, y + h - 24);
    ctx.rotate(item.roll || 0);
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.quadraticCurveTo(6, -30, 12, -28);
    ctx.stroke();
  } else if (item.type === 'knife') {
    const tilt = item.state === 'fall' ? 0.35 : 0.12;
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(tilt);
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.moveTo(-8, -30);
    ctx.lineTo(8, -30);
    ctx.lineTo(2, 18);
    ctx.lineTo(-2, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-7, -44, 14, 16);
  } else if (item.type === 'oven') {
    // A kitchen oven, door glowing, chimney puffing.
    ctx.fillStyle = '#374151';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(x + 6, y + 6, w - 12, 12);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(x + 18, y + 28, w - 36, 34);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(x + 24, y + 34, w - 48, 22);
    ctx.fillStyle = '#111827';
    ctx.fillRect(x + w / 2 - 4, y + 68, 8, 8);
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(x + w - 30, y - 26, 16, 26);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    const puff = (Math.sin(t * 3 + x) + 1) / 2;
    ctx.beginPath();
    ctx.arc(x + w - 22, y - 34 - puff * 10, 7 + puff * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', x + w / 2, y - 8);
  } else if (item.type === 'puddle') {
    ctx.fillStyle = '#7c4a1e';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, GROUND_Y - 4, w / 2, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, GROUND_Y - 6, w / 2 - 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPickup(ctx, pickup) {
  const bobY = Math.sin(pickup.bob * 3) * 4;
  const { x, y } = pickup;
  ctx.save();
  ctx.translate(x + 20, y + 20 + bobY);
  if (pickup.kind === 'corn') {
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.ellipse(-8, 8, 8, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eab308';
    for (let row = -1; row <= 1; row++) {
      for (let col = -1; col <= 1; col++) {
        ctx.beginPath();
        ctx.arc(col * 6, row * 9, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pickup.kind === 'feather') {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 20, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(-2, -2, 4, 13, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, 18);
    ctx.lineTo(12, 26);
    ctx.stroke();
  } else if (pickup.kind === 'pie') {
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.lineTo(16, 10);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-12, 10);
    ctx.lineTo(12, 10);
    ctx.lineTo(0, -9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(8, 2);
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 10);
    ctx.stroke();
  }
  ctx.restore();
}
