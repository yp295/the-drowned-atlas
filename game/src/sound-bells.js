// Synthesised sound for the Drowned Atlas: harbour bells, ink-star
// chimes, tide-gate groans and the beacon relighting. No audio files;
// everything is WebAudio oscillators shaped by hand. Sound starts on
// the first key press or click, as browsers require.

export class SoundBells {
  constructor() {
    this.context = null;
    this.muted = false;
    this.master = null;
  }

  wake() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(frequency, seconds, { type = 'sine', gain = 0.16, delay = 0, slideTo = null } = {}) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(envelope).connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  bell(note = 660, delay = 0, gain = 0.14) {
    // A harbour bell: fundamental plus two inharmonic partials.
    this.tone(note, 1.4, { type: 'sine', gain, delay });
    this.tone(note * 2.76, 0.7, { type: 'sine', gain: gain * 0.35, delay });
    this.tone(note * 5.4, 0.3, { type: 'sine', gain: gain * 0.12, delay });
  }

  step(sprinting) {
    this.tone(sprinting ? 190 : 150, 0.07, { type: 'triangle', gain: 0.028 });
  }

  bumpWall() {
    this.tone(95, 0.12, { type: 'triangle', gain: 0.07, slideTo: 70 });
  }

  inkStar(count) {
    const scale = [880, 990, 1175, 1320, 1568, 1760];
    this.tone(scale[Math.min(scale.length - 1, count % scale.length)], 0.35, { gain: 0.09 });
  }

  compassRose() {
    [659, 880, 1318].forEach((note, i) => this.bell(note, i * 0.09, 0.1));
  }

  brassKey() {
    this.tone(1568, 0.18, { type: 'square', gain: 0.035 });
    this.tone(2093, 0.3, { type: 'square', gain: 0.03, delay: 0.08 });
  }

  tideGateOpens() {
    this.tone(82, 0.9, { type: 'sawtooth', gain: 0.05, slideTo: 55 });
    this.bell(392, 0.25, 0.1);
    this.bell(587, 0.45, 0.1);
  }

  gateLocked() {
    this.tone(220, 0.16, { type: 'square', gain: 0.045 });
    this.tone(185, 0.22, { type: 'square', gain: 0.045, delay: 0.13 });
  }

  thornSting() {
    this.tone(1245, 0.14, { type: 'sawtooth', gain: 0.05, slideTo: 620 });
  }

  oilFlask() {
    this.tone(523, 0.25, { type: 'triangle', gain: 0.08, slideTo: 784 });
  }

  wardenAlert() {
    this.tone(349, 0.3, { type: 'sawtooth', gain: 0.045, slideTo: 466 });
  }

  wardenCatches() {
    this.tone(196, 0.6, { type: 'sawtooth', gain: 0.1, slideTo: 98 });
    this.bell(262, 0.1, 0.12);
  }

  goldenThread() {
    [1047, 1319, 1568, 2093].forEach((note, i) => this.tone(note, 0.5, { gain: 0.06, delay: i * 0.07 }));
  }

  beaconRelit() {
    [392, 523, 659, 784, 1047].forEach((note, i) => this.bell(note, i * 0.16, 0.15));
    this.tone(131, 2.4, { type: 'triangle', gain: 0.08, delay: 0.1 });
  }

  runFailed() {
    [392, 330, 262, 196].forEach((note, i) => this.bell(note, i * 0.22, 0.11));
  }

  uiClick() {
    this.tone(740, 0.08, { type: 'triangle', gain: 0.05 });
  }
}
