// main.js — one job: run Gobble Getaway. Owns the game loop, the state
// machine (title / playing / paused / caught / escaped), scoring, lives,
// stage banners, the best-distance record, and the ?shot= scenes plus the
// window.__gobble hook the screenshot runs drive the game with.

import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import { createObstacles } from './obstacles.js';
import {
  drawWorld,
  stageFor,
  STAGES,
  GROUND_Y,
  FINISH_METRES,
  PX_PER_METRE,
} from './world.js';
import {
  drawHUD,
  drawTitle,
  drawEnd,
  drawPause,
  pointInRect,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const TITLE_START_RECT = { x: 520, y: 500, w: 240, h: 56 };
const RESTART_RECT = { x: 520, y: 430, w: 240, h: 56 };

const input = createInput(canvas);
const audio = createAudio();
const turkey = createTurkey();
const farmer = createFarmer();
const obstacles = createObstacles();

const game = {
  state: 'title', // title | playing | paused | caught | escaped
  frozen: false, // staged ?shot= scenes wait for first input before moving
  distance: 0, // metres run
  distancePx: 0, // pixels scrolled
  bonus: 0, // pickup points on top of distance points
  corn: 0,
  lives: 3,
  stage: 0,
  banner: '',
  bannerT: 0,
  slowed: false, // turkey is wading through a puddle
  best: 0,
  time: 0,
};

function loadBest() {
  try {
    return Number(window.localStorage.getItem('gobble-best') || 0) || 0;
  } catch (error) {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem('gobble-best', String(game.best));
  } catch (error) {
    // Offline play without storage is fine; the record just does not persist.
  }
}

function speedFor(distance) {
  return Math.min(520, 260 + distance * 0.22);
}

function showBanner(text) {
  game.banner = text;
  game.bannerT = 2.2;
}

function resetRun() {
  turkey.reset(GROUND_Y);
  farmer.reset();
  obstacles.reset();
  game.distance = 0;
  game.distancePx = 0;
  game.bonus = 0;
  game.corn = 0;
  game.lives = 3;
  game.stage = 0;
  game.slowed = false;
  game.frozen = false;
  game.state = 'playing';
  showBanner('THE FARMYARD!');
}

function startRun() {
  audio.unlock();
  audio.gobble();
  resetRun();
}

function endRun(result) {
  game.state = result;
  if (game.distance > game.best) {
    game.best = Math.floor(game.distance);
    saveBest();
  }
  if (result === 'caught') {
    farmer.grabbing = true;
    audio.caught();
  } else {
    audio.escaped();
  }
}

function hurtTurkey(type) {
  if (turkey.invuln > 0) return;
  game.lives -= 1;
  turkey.invuln = 1.4;
  turkey.stun = 0.45;
  farmer.lunge(55);
  audio.hit();
  if (game.lives <= 0) endRun('caught');
}

function collectPickup(kind) {
  if (kind === 'corn') {
    game.bonus += 50;
    game.corn += 1;
    audio.pickup();
  } else if (kind === 'feather') {
    game.bonus += 150;
    farmer.gap = Math.min(farmer.maxGap, farmer.gap + 30);
    audio.feather();
  } else if (kind === 'pie') {
    game.bonus += 100;
    game.lives = Math.min(3, game.lives + 1);
    audio.pie();
  }
}

function updatePlaying(dt) {
  const baseSpeed = speedFor(game.distance);
  const speed = game.slowed ? baseSpeed * 0.55 : baseSpeed;

  turkey.update(dt, input, GROUND_Y, speed);
  farmer.update(dt, game.slowed, speed);

  game.distancePx += speed * dt;
  game.distance = game.distancePx / PX_PER_METRE;

  const stage = stageFor(game.distance);
  if (stage !== game.stage) {
    game.stage = stage;
    showBanner('THE ' + STAGES[stage].name.toUpperCase() + '!');
  }

  obstacles.update(dt, speed, game.distance, game.stage);

  const hits = obstacles.checkHits(turkey.hitBox());
  if (hits.inPuddle && !game.slowed) audio.stumble();
  game.slowed = hits.inPuddle;
  for (const kind of hits.picked) collectPickup(kind);
  if (hits.hit) hurtTurkey(hits.hit);

  if (game.state !== 'playing') return; // hurtTurkey may have ended the run
  if (farmer.gap <= 0) {
    endRun('caught');
    return;
  }
  if (game.distance >= FINISH_METRES) endRun('escaped');
}

function draw() {
  const stage = stageFor(game.distance);
  drawWorld(ctx, game.distancePx, game.distance, stage, game.time);
  obstacles.draw(ctx, game.time);
  const farmerX = Math.max(-10, farmer.x(turkey.x));
  farmer.draw(ctx, farmerX, GROUND_Y, game.time);
  turkey.draw(ctx, game.time, 1);

  if (game.state === 'playing' || game.state === 'paused') {
    drawHUD(ctx, {
      score: Math.floor(game.distance) + game.bonus,
      distance: Math.floor(game.distance),
      lives: game.lives,
      stageName: STAGES[stage].name,
      farmerGap: farmer.gap,
      banner: game.bannerT > 0 ? game.banner : '',
      bannerAlpha: game.bannerT > 1.2 ? 1 : Math.max(0, game.bannerT / 1.2),
    });
  }
  if (game.state === 'title') {
    drawTitle(ctx, game.time, game.best, TITLE_START_RECT);
  } else if (game.state === 'paused') {
    drawPause(ctx);
  } else if (game.state === 'caught' || game.state === 'escaped') {
    drawEnd(
      ctx,
      game.state,
      {
        score: Math.floor(game.distance) + game.bonus,
        distance: Math.floor(game.distance),
        corn: game.corn,
        best: game.best,
      },
      RESTART_RECT,
    );
  }
}

function handleInput() {
  const clicks = input.takeClicks();
  if (clicks.length > 0 || input.wasPressed(' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'p', 'P', 'Escape', 'r', 'R')) {
    audio.unlock();
  }

  if (game.state === 'title') {
    const onButton = clicks.some((c) => pointInRect(c.x, c.y, TITLE_START_RECT));
    if (onButton || clicks.length > 0 || input.wasPressed(' ', 'Enter')) startRun();
    return;
  }

  if (game.state === 'playing') {
    if (game.frozen) {
      if (clicks.length > 0 || input.wasPressed(' ')) game.frozen = false;
      return;
    }
    if (input.wasPressed('p', 'P', 'Escape')) {
      game.state = 'paused';
      return;
    }
    for (const click of clicks) {
      void click;
      if (turkey.tryJump()) audio.jump();
    }
    return;
  }

  if (game.state === 'paused') {
    if (input.wasPressed('p', 'P', 'Escape', ' ') || clicks.length > 0) game.state = 'playing';
    return;
  }

  if (game.state === 'caught' || game.state === 'escaped') {
    const onButton = clicks.some((c) => pointInRect(c.x, c.y, RESTART_RECT));
    if (onButton || input.wasPressed(' ', 'r', 'R', 'Enter')) startRun();
  }
}

// Staged scenes for screenshots: ?shot=title | play | danger | end | end-caught
// Each one sets up a real game state through the same code the player runs.
function applyScene(name) {
  if (name === 'play') {
    resetRun();
    game.distance = 320;
    game.distancePx = 320 * PX_PER_METRE;
    game.bonus = 930;
    game.stage = 0;
    obstacles.addAt('fence', 700);
    obstacles.addPickup('corn', 660, GROUND_Y - 190);
    obstacles.addPickup('corn', 704, GROUND_Y - 226);
    obstacles.addPickup('corn', 748, GROUND_Y - 190);
    obstacles.addAt('hay', 990);
    game.frozen = true;
  } else if (name === 'danger') {
    resetRun();
    game.distance = 860;
    game.distancePx = 860 * PX_PER_METRE;
    game.bonus = 2140;
    game.stage = 2;
    game.lives = 1;
    farmer.gap = 70;
    showBanner('THE KITCHEN!');
    obstacles.addAt('oven', 720);
    const knife = obstacles.addAt('knife', turkey.x + 40);
    knife.stateT = 5; // hold the warning so the frame stays readable
    obstacles.addPickup('corn', 560, GROUND_Y - 120);
    game.frozen = true;
  } else if (name === 'end') {
    game.state = 'escaped';
    game.distance = FINISH_METRES;
    game.distancePx = FINISH_METRES * PX_PER_METRE;
    game.bonus = 11640;
    game.corn = 41;
    game.best = FINISH_METRES;
    turkey.reset(GROUND_Y);
  } else if (name === 'end-caught') {
    game.state = 'caught';
    game.distance = 512;
    game.distancePx = 512 * PX_PER_METRE;
    game.bonus = 5908;
    game.corn = 18;
    game.best = FINISH_METRES;
    farmer.grabbing = true;
    turkey.reset(GROUND_Y);
  }
  // 'title' (or anything else) leaves the plain title screen.
}

let last = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0);
  last = now;
  game.time += dt;
  if (game.bannerT > 0) game.bannerT -= dt;

  handleInput();
  if (game.state === 'playing' && !game.frozen) updatePlaying(dt);
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Boot.
game.best = loadBest();
turkey.reset(GROUND_Y);
const params = new URLSearchParams(window.location.search);
applyScene(params.get('shot') || 'title');
// The title screen shows the farm idling behind it.
if (game.state === 'title') game.distancePx = 0;
window.__gobble = {
  game,
  start: startRun,
  scene: applyScene,
  state: () => game.state,
  version: 'gobble-getaway-1.0',
};
requestAnimationFrame(frame);
