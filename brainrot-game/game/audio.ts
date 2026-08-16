// Audio system using Web Audio API — no external files needed

class AudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicOsc: OscillatorNode | null = null;
  private musicGain: GainNode | null = null;
  private musicInterval: number | null = null;

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
    } catch {
      this.ctx = null;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
  }

  private beep(freq: number, duration: number, type: OscillatorType = "sine", volume = 0.1) {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  ui() {
    this.beep(440, 0.1, "square", 0.05);
  }

  jump() {
    this.beep(600, 0.08, "sine", 0.06);
  }

  coin() {
    this.beep(800, 0.05, "square", 0.08);
    setTimeout(() => this.beep(1000, 0.05, "square", 0.08), 50);
  }

  hit() {
    this.beep(150, 0.2, "sawtooth", 0.12);
  }

  start() {
    this.startMusic();
  }

  private startMusic() {
    if (!this.ctx || this.muted) return;
    this.stopMusic();
    if (!this.ctx) return;

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.03;
    this.musicGain.connect(this.ctx.destination);

    const notes = [261, 329, 392, 523, 392, 329];
    let i = 0;
    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted) return;
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = notes[i % notes.length];
      osc.connect(this.musicGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.25);
      i++;
    }, 400);
  }

  stopMusic() {
    if (this.musicInterval !== null) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    if (this.musicOsc) {
      try {
        this.musicOsc.stop();
      } catch {
        // already stopped
      }
      this.musicOsc = null;
    }
    if (this.musicGain) {
      try {
        this.musicGain.disconnect();
      } catch {
        // already disconnected
      }
      this.musicGain = null;
    }
  }

  gameOver() {
    this.beep(200, 0.15, "sawtooth", 0.1);
    setTimeout(() => this.beep(150, 0.15, "sawtooth", 0.1), 150);
    setTimeout(() => this.beep(100, 0.3, "sawtooth", 0.1), 300);
  }
}

export const audio = new AudioEngine();
export default audio;
