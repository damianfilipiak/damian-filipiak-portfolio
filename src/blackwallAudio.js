/* ============================================================================
   100% Original Copyright-Free Procedural Cyberpunk 2077 Blackwall Soundscape
   Synthesized live via Web Audio API (0 external copyrighted audio files):
   - Deep D1 sub-bass firewall drone (36.71 Hz)
   - Detuned dark minor-9th cyberspace pad with slow breathing lowpass filter
   - Subtle 92 BPM industrial low-end pulse
   - Distant Blackwall digital static whispers & metallic NetWatch pings
   ============================================================================ */

export class BlackwallAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.nodes = [];
    this.pingTimer = null;
    this.isRunning = false;
  }

  start() {
    if (this.isRunning) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Master bus with smooth fade-in
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.18, now + 1.4);
    master.connect(ctx.destination);
    this.master = master;

    // Warm dark lowpass filter shared by drones
    const mainFilter = ctx.createBiquadFilter();
    mainFilter.type = 'lowpass';
    mainFilter.frequency.setValueAtTime(280, now);
    mainFilter.Q.setValueAtTime(3.2, now);
    mainFilter.connect(master);

    // Slow LFO sweeping filter cutoff like the breathing Blackwall barrier
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.11, now);
    lfoGain.gain.setValueAtTime(165, now);
    lfo.connect(lfoGain);
    lfoGain.connect(mainFilter.frequency);
    lfo.start(now);

    // 1. Sub-bass sine + gritty sawtooth drone (D1 = 36.71 Hz & A1 = 55 Hz)
    const droneFreqs = [
      { type: 'sine', freq: 36.71, gain: 0.45 },
      { type: 'sawtooth', freq: 36.85, gain: 0.16 },
      { type: 'triangle', freq: 55.0, gain: 0.14 },
      { type: 'sawtooth', freq: 73.42, gain: 0.08 },
    ];

    const createdNodes = [master, mainFilter, lfo, lfoGain];

    droneFreqs.forEach(({ type, freq, gain }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(gain, now);
      osc.connect(g);
      g.connect(mainFilter);
      osc.start(now);
      createdNodes.push(osc, g);
    });

    // 2. Haunting Cyberpunk dark minor-9th cyberspace shimmer pad (D3, F3, A3, E4)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'bandpass';
    padFilter.frequency.setValueAtTime(640, now);
    padFilter.Q.setValueAtTime(1.8, now);

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.065, now);
    padFilter.connect(padGain);
    padGain.connect(master);

    const padLfo = ctx.createOscillator();
    const padLfoGain = ctx.createGain();
    padLfo.frequency.setValueAtTime(0.07, now);
    padLfoGain.gain.setValueAtTime(240, now);
    padLfo.connect(padLfoGain);
    padLfoGain.connect(padFilter.frequency);
    padLfo.start(now);
    createdNodes.push(padFilter, padGain, padLfo, padLfoGain);

    [146.83, 174.61, 220.0, 329.63].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq + (idx - 1.5) * 0.35, now);
      osc.connect(padFilter);
      osc.start(now);
      createdNodes.push(osc);
    });

    // 3. Subtle filtered pink-ish analog static hiss (Blackwall firewall hum)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      output[i] = (b0 + b1 + white * 0.04) * 0.6;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(1350, now);
    noiseFilter.Q.setValueAtTime(2.6, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.05, now);

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);
    noiseSrc.start(now);
    createdNodes.push(noiseSrc, noiseFilter, noiseGain);

    // 4. Periodic deep industrial pulse + distant cyberspace data ping
    let step = 0;
    const triggerPulse = () => {
      if (!this.isRunning || !this.ctx || !this.master) return;
      const t = this.ctx.currentTime;

      // Subtle low sub throb every beat
      const kickOsc = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(68, t);
      kickOsc.frequency.exponentialRampToValueAtTime(32, t + 0.24);
      kickGain.gain.setValueAtTime(step % 2 === 0 ? 0.28 : 0.14, t);
      kickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      kickOsc.connect(kickGain);
      kickGain.connect(this.master);
      kickOsc.start(t);
      kickOsc.stop(t + 0.34);

      // Occasional eerie NetWatch sonar / Blackwall harmonic ping
      if (step % 4 === 2 && Math.random() > 0.35) {
        const notes = [440, 523.25, 587.33, 659.25, 880];
        const freq = notes[Math.floor(Math.random() * notes.length)];
        const pingOsc = this.ctx.createOscillator();
        const pingGain = this.ctx.createGain();
        const pingFilter = this.ctx.createBiquadFilter();

        pingOsc.type = 'sine';
        pingOsc.frequency.setValueAtTime(freq, t);
        pingFilter.type = 'bandpass';
        pingFilter.frequency.setValueAtTime(freq, t);
        pingFilter.Q.setValueAtTime(6, t);

        pingGain.gain.setValueAtTime(0.0001, t);
        pingGain.gain.linearRampToValueAtTime(0.055, t + 0.04);
        pingGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);

        pingOsc.connect(pingFilter);
        pingFilter.connect(pingGain);
        pingGain.connect(this.master);
        pingOsc.start(t);
        pingOsc.stop(t + 1.15);
      }

      step++;
    };

    this.pingTimer = window.setInterval(triggerPulse, 652); // ~92 BPM
    this.nodes = createdNodes;
    this.isRunning = true;
  }

  stop() {
    if (!this.isRunning) return;
    this.isRunning = false;

    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }

    const ctx = this.ctx;
    const master = this.master;
    const oldNodes = this.nodes;
    this.nodes = [];
    this.master = null;

    if (ctx && master) {
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      } catch {
        // Ignore ramp errors if already closed
      }
      window.setTimeout(() => {
        oldNodes.forEach((node) => {
          try {
            if (typeof node.stop === 'function') node.stop();
            node.disconnect();
          } catch {
            // Already stopped
          }
        });
      }, 280);
    }
  }

  dispose() {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
