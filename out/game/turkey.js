// turkey.js — one job: Gus the turkey, the player. Owns the turkey's
// physics (run, jump with a small double-jump, duck), its hit box, and
// all of its canvas art: body, tail fan, head, beak, wattle and legs.

export const TURKEY_WIDTH = 64;
export const TURKEY_HEIGHT = 56;

export function createTurkey() {
  const turkey = {
    x: 280,
    y: 0, // top of the turkey; set by reset() to stand on the ground
    w: TURKEY_WIDTH,
    h: TURKEY_HEIGHT,
    vy: 0,
    grounded: true,
    jumps: 0,
    runPhase: 0,
    ducking: false,
    invuln: 0, // seconds of post-hit blinking; 0 means hittable
    stun: 0, // seconds the turkey cannot steer after a hard hit
  };

  turkey.reset = function (groundY) {
    turkey.x = 280;
    turkey.y = groundY - turkey.h;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.jumps = 0;
    turkey.runPhase = 0;
    turkey.ducking = false;
    turkey.invuln = 0;
    turkey.stun = 0;
  };

  // dt in seconds. Returns nothing; reads input for steering.
  turkey.update = function (dt, input, groundY, scrollSpeed) {
    turkey.runPhase += dt * (scrollSpeed / 28);
    if (turkey.invuln > 0) turkey.invuln -= dt;
    if (turkey.stun > 0) turkey.stun -= dt;

    const canSteer = turkey.stun <= 0;
    turkey.ducking = canSteer && turkey.grounded && input.down('ArrowDown', 's', 'S');

    // Left / right shuffle inside the play lane.
    if (canSteer) {
      if (input.down('ArrowLeft', 'a', 'A')) turkey.x -= 260 * dt;
      if (input.down('ArrowRight', 'd', 'D')) turkey.x += 260 * dt;
      turkey.x = Math.max(140, Math.min(1020, turkey.x));
    }

    // Jump (and one mid-air double-jump) on a fresh press.
    if (canSteer && input.wasPressed(' ', 'ArrowUp', 'w', 'W')) {
      turkey.tryJump();
    }

    // Gravity and landing.
    if (!turkey.grounded) {
      turkey.vy += 2100 * dt;
      turkey.y += turkey.vy * dt;
      const floor = groundY - turkey.h;
      if (turkey.y >= floor) {
        turkey.y = floor;
        turkey.vy = 0;
        turkey.grounded = true;
        turkey.jumps = 0;
      }
    }
  };

  // Try to jump (or double-jump mid-air). Returns true if a jump happened.
  // Mouse clicks call this directly; keyboard goes through update().
  turkey.tryJump = function () {
    if (turkey.stun > 0) return false;
    if (turkey.grounded) {
      turkey.vy = -760;
      turkey.grounded = false;
      turkey.jumps = 1;
      return true;
    }
    if (turkey.jumps < 2) {
      turkey.vy = -660;
      turkey.jumps = 2;
      return true;
    }
    return false;
  };

  // Tight hit box: a little smaller than the art so near-misses feel fair.
  turkey.hitBox = function () {
    const squash = turkey.ducking ? 14 : 0;
    return {
      x: turkey.x + 10,
      y: turkey.y + 8 + squash,
      w: turkey.w - 20,
      h: turkey.h - 12 - squash,
    };
  };

  // Draw at current position. t is total seconds, for the run-cycle wobble.
  // scale lets the title screen draw the same turkey bigger.
  turkey.draw = function (ctx, t, scale) {
    const s = scale || 1;
    if (turkey.invuln > 0 && Math.floor(t * 12) % 2 === 0 && s === 1) return; // blink
    ctx.save();
    ctx.translate(turkey.x + turkey.w / 2, turkey.y + turkey.h);
    ctx.scale(s, s);
    const legSwing = turkey.grounded ? Math.sin(turkey.runPhase) * 10 : 6;
    const bob = turkey.grounded ? Math.abs(Math.sin(turkey.runPhase)) * -3 : 0;

    // Tail fan, behind the body.
    ctx.fillStyle = '#6d3f16';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate((i * 0.42) - 0.15);
      ctx.beginPath();
      ctx.ellipse(-26, -46 + bob, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8642a';
      ctx.beginPath();
      ctx.ellipse(-26, -52 + bob, 5, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6d3f16';
      ctx.restore();
    }

    // Legs.
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -14 + bob);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -14 + bob);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();

    // Body.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -28 + bob, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath();
    ctx.ellipse(4, -20 + bob, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing, flapping a little with the run.
    const flap = turkey.grounded ? Math.sin(turkey.runPhase) * 0.25 : -0.7;
    ctx.save();
    ctx.translate(-4, -32 + bob);
    ctx.rotate(flap);
    ctx.fillStyle = '#5e3a15';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.arc(26, -58 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(36, -60 + bob);
    ctx.lineTo(50, -55 + bob);
    ctx.lineTo(36, -50 + bob);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(38, -46 + bob, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(29, -62 + bob, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(30, -63 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  return turkey;
}
