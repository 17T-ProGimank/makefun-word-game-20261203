// Tiny WebAudio bleeps for EMBERLEX — no audio files, every sound is
// synthesized, so the game stays fully offline and file-free.
export function createSoundBank() {
  let ctx = null;
  let enabled = true;

  function audio() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, gainValue, when = 0) {
    if (!enabled) return;
    const ac = audio();
    if (!ac) return;
    const start = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + seconds);
  }

  return {
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    pick() {
      tone(520, 0.06, 'triangle', 0.08);
    },
    unpick() {
      tone(340, 0.05, 'triangle', 0.05);
    },
    bank(chain) {
      // A little rising arpeggio; higher chains climb higher.
      const base = 440 + Math.min(chain, 8) * 40;
      tone(base, 0.09, 'triangle', 0.1);
      tone(base * 1.25, 0.09, 'triangle', 0.1, 0.07);
      tone(base * 1.5, 0.14, 'triangle', 0.1, 0.14);
    },
    invalid() {
      tone(160, 0.12, 'sawtooth', 0.06);
      tone(120, 0.14, 'sawtooth', 0.06, 0.08);
    },
    burn() {
      tone(220, 0.25, 'sawtooth', 0.07);
      tone(110, 0.3, 'sawtooth', 0.06, 0.1);
    },
    levelUp() {
      tone(523, 0.1, 'square', 0.06);
      tone(659, 0.1, 'square', 0.06, 0.09);
      tone(784, 0.18, 'square', 0.06, 0.18);
    },
    quench() {
      tone(880, 0.2, 'sine', 0.08);
      tone(1174, 0.25, 'sine', 0.06, 0.12);
    },
    gameOver() {
      tone(392, 0.2, 'triangle', 0.09);
      tone(311, 0.2, 'triangle', 0.09, 0.18);
      tone(233, 0.4, 'triangle', 0.09, 0.36);
    },
  };
}
