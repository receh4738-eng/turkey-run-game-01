// audio.js — one job: every sound in Gobble Getaway, synthesized live
// with WebAudio. No audio files, no network: short oscillator blips with
// gain envelopes. The context is created on the first player gesture
// (unlock), so browsers never autoplay anything.

export function createAudio() {
  let context = null;

  function ensure() {
    if (!context) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) context = new AC();
      } catch (error) {
        context = null;
      }
    }
    if (context && context.state === 'suspended') {
      context.resume().catch(() => {});
    }
    return context;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    const ac = ensure();
    if (!ac) return;
    const when = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, when);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, when + dur);
    gain.gain.setValueAtTime(vol || 0.12, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  return {
    // Call from a click / keydown so the context is allowed to start.
    unlock() {
      ensure();
    },
    jump() {
      tone(280, 0.16, 'square', 0.07, 640);
    },
    pickup() {
      tone(880, 0.09, 'sine', 0.11);
      tone(1318, 0.12, 'sine', 0.09, null, 0.07);
    },
    feather() {
      tone(659, 0.1, 'triangle', 0.11);
      tone(988, 0.1, 'triangle', 0.11, null, 0.08);
      tone(1318, 0.18, 'triangle', 0.11, null, 0.16);
    },
    pie() {
      tone(523, 0.12, 'triangle', 0.11);
      tone(784, 0.18, 'triangle', 0.11, null, 0.1);
    },
    hit() {
      tone(170, 0.25, 'sawtooth', 0.16, 65);
    },
    stumble() {
      tone(320, 0.12, 'square', 0.08, 180);
    },
    caught() {
      tone(220, 0.16, 'sawtooth', 0.14, 175);
      tone(175, 0.16, 'sawtooth', 0.14, 130, 0.13);
      tone(130, 0.34, 'sawtooth', 0.14, 85, 0.26);
    },
    escaped() {
      [523, 659, 784, 1047].forEach((freq, i) => {
        tone(freq, 0.2, 'triangle', 0.11, null, i * 0.11);
      });
    },
    click() {
      tone(520, 0.06, 'square', 0.07);
    },
    gobble() {
      tone(185, 0.09, 'square', 0.09, 140);
      tone(160, 0.09, 'square', 0.09, 118, 0.11);
    },
  };
}
