// Synthesized sound: no audio files, every effect is an oscillator.
// The context is created on the first user gesture (browser autoplay rules).

export function createAudio() {
  const audio = { ctx: null, master: null, thrustOsc: null, thrustGain: null, enabled: true };

  function ensure() {
    if (audio.ctx) return true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.35;
      audio.master.connect(audio.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!audio.enabled || !ensure()) return;
    try {
      const t0 = audio.ctx.currentTime;
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol || 0.2, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(audio.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }

  return {
    unlock() { ensure(); },
    setMuted(muted) {
      audio.enabled = !muted;
      if (audio.master) audio.master.gain.value = muted ? 0 : 0.35;
      this.setThrust(false);
    },
    click() { tone(660, 0.07, 'triangle', 0.12); },
    scanTick() { tone(1180, 0.05, 'square', 0.05); },
    surveyed() { tone(523, 0.14, 'sine', 0.2); setTimeout(() => tone(784, 0.2, 'sine', 0.2), 90); },
    anomaly() { tone(392, 0.18, 'triangle', 0.18, 587); },
    hazard() { tone(180, 0.25, 'sawtooth', 0.22, 90); },
    flareWarn() { tone(440, 0.3, 'square', 0.08, 880); },
    setThrust(on) {
      if (!audio.enabled || !ensure()) return;
      try {
        if (on && !audio.thrustOsc) {
          const osc = audio.ctx.createOscillator();
          const gain = audio.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.value = 52;
          gain.gain.value = 0.0;
          gain.gain.linearRampToValueAtTime(0.05, audio.ctx.currentTime + 0.15);
          const filter = audio.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 320;
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(audio.master);
          osc.start();
          audio.thrustOsc = osc;
          audio.thrustGain = gain;
        } else if (!on && audio.thrustOsc) {
          const osc = audio.thrustOsc;
          const gain = audio.thrustGain;
          gain.gain.linearRampToValueAtTime(0.0, audio.ctx.currentTime + 0.12);
          setTimeout(() => { try { osc.stop(); } catch { /* already stopped */ } }, 200);
          audio.thrustOsc = null;
          audio.thrustGain = null;
        }
      } catch { /* ignore */ }
    },
  };
}
