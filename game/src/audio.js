// audio.js — all sound is synthesized with WebAudio, no audio files.
// A cheerful banjo-ish pluck loop plus gobbles, thuds and fanfares.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    // A bouncy autumn jig in C major pentatonic (Hz).
    this.melody = [523, 659, 784, 659, 587, 523, 587, 659, 784, 880, 784, 659, 587, 523, 0, 392];
    this.bass = [131, 131, 196, 131, 165, 131, 196, 131, 175, 131, 196, 165, 131, 98, 131, 131];
  }

  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return !!this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  gobble() {
    // Two quick "buk-buk" chirps, higher on the second.
    this.tone(420, 0.09, 'square', 0.12, 0, 300);
    this.tone(560, 0.12, 'square', 0.14, 0.09, 380);
  }

  jump() {
    this.tone(280, 0.16, 'sine', 0.1, 0, 640);
  }

  slide() {
    this.tone(500, 0.14, 'sawtooth', 0.05, 0, 180);
  }

  thud() {
    this.tone(140, 0.22, 'triangle', 0.22, 0, 55);
    this.tone(90, 0.3, 'sine', 0.18, 0, 40);
  }

  knifeWhoosh() {
    this.tone(900, 0.18, 'sawtooth', 0.05, 0, 240);
  }

  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.14, i * 0.11));
  }

  caughtSting() {
    [392, 370, 349, 330].forEach((f, i) => this.tone(f, 0.3, 'sawtooth', 0.09, i * 0.14));
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const m = this.melody[this.musicStep % this.melody.length];
      const b = this.bass[this.musicStep % this.bass.length];
      if (m) this.tone(m, 0.16, 'triangle', 0.05);
      if (this.musicStep % 2 === 0) this.tone(b, 0.3, 'sine', 0.045);
      this.musicStep++;
    }, 170);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
