// The Last Light — sound: every effect is synthesised with WebAudio, so the
// game ships no audio files and makes no network request. Silent until the
// first click (browsers demand a gesture before sound), and mutable with M.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  /** Create the audio context on the first user gesture. Safe to call often. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.16;
  }

  /** One short tone: frequency, seconds, shape and volume. */
  tone(freq, seconds, type = 'sine', volume = 1, when = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.05);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  /** Play a named game event. Unknown names are ignored. */
  play(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'blip': this.tone(660, 0.07, 'triangle', 0.5); break;
      case 'step': this.tone(180, 0.05, 'triangle', 0.25); break;
      case 'pickup': this.tone(523, 0.09, 'sine', 0.7); this.tone(784, 0.12, 'sine', 0.6, 0.08); break;
      case 'talk': this.tone(392, 0.1, 'sine', 0.5); this.tone(494, 0.12, 'sine', 0.45, 0.09); break;
      case 'greet': this.tone(330, 0.12, 'sine', 0.5); this.tone(415, 0.12, 'sine', 0.45, 0.1); this.tone(494, 0.16, 'sine', 0.5, 0.2); break;
      case 'unlock': this.tone(220, 0.1, 'square', 0.3); this.tone(440, 0.14, 'square', 0.3, 0.1); break;
      case 'crank': this.tone(140, 0.2, 'sawtooth', 0.25); this.tone(280, 0.2, 'sine', 0.4, 0.12); break;
      case 'oil': this.tone(300, 0.16, 'sine', 0.4); this.tone(240, 0.2, 'sine', 0.35, 0.1); break;
      case 'light':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.55, i * 0.09));
        break;
      case 'door': this.tone(98, 0.25, 'triangle', 0.5); break;
      case 'start': this.tone(392, 0.14, 'sine', 0.5); this.tone(587, 0.2, 'sine', 0.5, 0.12); break;
      default: break;
    }
  }
}
