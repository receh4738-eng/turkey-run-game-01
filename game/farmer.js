// farmer.js — one job: Farmer Bram, the chaser. Owns the gap between the
// farmer and the turkey (it shrinks on every mistake, recovers on clean
// running) and all of the farmer's canvas art: straw hat, red shirt,
// blue overalls, pumping arms and the butterfly net he grabs with.

export function createFarmer() {
  const farmer = {
    gap: 240, // pixels behind the turkey; 0 means caught
    maxGap: 210,
    runPhase: 0,
    grabbing: false, // true on the caught screen, arms up with the net
  };

  farmer.reset = function () {
    farmer.gap = 240;
    farmer.runPhase = 0;
    farmer.grabbing = false;
  };

  // dt in seconds. stumbling is true while the turkey is slowed (puddle);
  // on clean running the gap slowly recovers.
  farmer.update = function (dt, stumbling, scrollSpeed) {
    farmer.runPhase += dt * (scrollSpeed / 24);
    if (stumbling) {
      farmer.gap = Math.max(0, farmer.gap - 26 * dt);
    } else {
      farmer.gap = Math.min(farmer.maxGap, farmer.gap + 5 * dt);
    }
  };

  // A hard hit lets the farmer lunge closer at once.
  farmer.lunge = function (pixels) {
    farmer.gap = Math.max(0, farmer.gap - pixels);
  };

  farmer.x = function (turkeyX) {
    return turkeyX - farmer.gap - 56;
  };

  // Draw at the given screen position; t is total seconds.
  farmer.draw = function (ctx, x, groundY, t) {
    const legSwing = Math.sin(farmer.runPhase) * 12;
    const bob = Math.abs(Math.sin(farmer.runPhase)) * -3;
    ctx.save();
    ctx.translate(x + 28, groundY);
    // "!" when he is close enough to smell the turkey.
    if (farmer.gap < 130 && !farmer.grabbing) {
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 28, -128 + Math.sin(t * 6) * 4);
    }

    // Legs: blue overalls.
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -34 + bob);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -34 + bob);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();

    // Torso: red shirt under blue overall straps.
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(0, -58 + bob, 22, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-12, -78 + bob);
    ctx.lineTo(-6, -52 + bob);
    ctx.moveTo(12, -78 + bob);
    ctx.lineTo(6, -52 + bob);
    ctx.stroke();

    // Arms: pumping while running, raised with the net when grabbing.
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 7;
    ctx.beginPath();
    if (farmer.grabbing) {
      ctx.moveTo(-14, -66 + bob);
      ctx.lineTo(-30, -96 + bob);
      ctx.moveTo(14, -66 + bob);
      ctx.lineTo(30, -96 + bob);
    } else {
      const armSwing = Math.sin(farmer.runPhase) * 10;
      ctx.moveTo(-16, -66 + bob);
      ctx.lineTo(-26 - armSwing, -44 + bob);
      ctx.moveTo(16, -66 + bob);
      ctx.lineTo(26 + armSwing, -44 + bob);
    }
    ctx.stroke();

    // Head + straw hat.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(0, -92 + bob, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(0, -100 + bob, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -106 + bob, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Grumpy eyes and moustache.
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(6, -94 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(2, -84 + bob, 12, 3);

    // Butterfly net, held out in front.
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, -70 + bob);
    ctx.lineTo(48, -84 + bob);
    ctx.stroke();
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(56, -92 + bob, 12, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  };

  return farmer;
}
