// lightweight web audio synthesizer so sound effects always work without external assets

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('savon_muted') === '1';
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('savon_muted', this.muted ? '1' : '0');
    if (!this.muted) this.pop();
    return this.muted;
  }

  tone(freq, duration, type = 'sine', gainVal = 0.12, delay = 0, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    }

    gain.gain.setValueAtTime(gainVal, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  }

  pop() {
    this.tone(420, 0.08, 'sine', 0.12, 0, 780);
  }

  cardPlay() {
    this.tone(260, 0.07, 'triangle', 0.14, 0, 520);
    this.tone(620, 0.05, 'sine', 0.08, 0.04, 380);
  }

  cardDraw() {
    this.tone(340, 0.06, 'sine', 0.1, 0, 580);
  }

  cardGive() {
    this.tone(480, 0.09, 'triangle', 0.11, 0, 300);
  }

  yourTurn() {
    this.tone(523.25, 0.12, 'triangle', 0.14, 0);
    this.tone(659.25, 0.18, 'triangle', 0.16, 0.11);
  }

  safe() {
    this.tone(523.25, 0.12, 'triangle', 0.14, 0);
    this.tone(659.25, 0.12, 'triangle', 0.14, 0.09);
    this.tone(783.99, 0.24, 'triangle', 0.16, 0.18);
  }

  lawyer() {
    this.tone(440, 0.16, 'sawtooth', 0.11, 0, 310);
    this.tone(330, 0.28, 'sawtooth', 0.13, 0.16, 196);
  }

  zap() {
    this.tone(880, 0.08, 'sawtooth', 0.12, 0, 210);
    this.tone(740, 0.12, 'square', 0.1, 0.08, 160);
  }

  soapDrop() {
    // cartoon slip slide + heavy splash thud
    this.tone(920, 0.42, 'sine', 0.18, 0, 140);
    this.tone(135, 0.35, 'triangle', 0.24, 0.4, 52);
    this.tone(95, 0.4, 'sawtooth', 0.14, 0.42, 42);
  }
}

export const sfx = new SoundFX();
