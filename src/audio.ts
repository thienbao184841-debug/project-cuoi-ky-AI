// audio.ts — Cosmic Sound Synthesizer Engine using Web Audio API
// No external assets required. 100% self-contained and robust.

let audioCtx: AudioContext | null = null;
let bgmOsc1: OscillatorNode | null = null;
let bgmOsc2: OscillatorNode | null = null;
let bgmGain: GainNode | null = null;
let lfo: OscillatorNode | null = null;
let isMuted = true;

function initAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

export function startBGM() {
  initAudioContext();
  if (!audioCtx) return;

  if (bgmOsc1 || bgmOsc2) return; // Already playing

  // Cosmic Drone Synthesizer: 2 detuned oscillators through low pass filter
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(150, audioCtx.currentTime); // very warm low hum
  filter.Q.setValueAtTime(1, audioCtx.currentTime);

  bgmOsc1 = audioCtx.createOscillator();
  bgmOsc1.type = 'triangle';
  bgmOsc1.frequency.setValueAtTime(110, audioCtx.currentTime); // A2

  bgmOsc2 = audioCtx.createOscillator();
  bgmOsc2.type = 'triangle';
  bgmOsc2.frequency.setValueAtTime(110.5, audioCtx.currentTime); // slightly detuned for chorus effect

  bgmGain = audioCtx.createGain();
  bgmGain.gain.setValueAtTime(isMuted ? 0 : 0.05, audioCtx.currentTime); // very soft ambient hum

  // LFO (Low Frequency Oscillator) to modulate filter cutoff slowly (cosmic drift)
  lfo = audioCtx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.08, audioCtx.currentTime); // extremely slow (12.5s cycle)
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.setValueAtTime(40, audioCtx.currentTime); // Modulate filter by +/- 40Hz

  // Connections
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);

  bgmOsc1.connect(filter);
  bgmOsc2.connect(filter);
  filter.connect(bgmGain);
  bgmGain.connect(audioCtx.destination);

  // Start oscillators
  bgmOsc1.start();
  bgmOsc2.start();
  lfo.start();
}

export function toggleBGM(on: boolean) {
  initAudioContext();
  isMuted = !on;
  if (!bgmGain) {
    if (on) startBGM();
    return;
  }
  
  if (audioCtx) {
    const targetGain = on ? 0.05 : 0;
    bgmGain.gain.linearRampToValueAtTime(targetGain, audioCtx.currentTime + 1.0); // smooth fade
  }
}

export function playHover() {
  try {
    initAudioContext();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(900, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1300, audioCtx.currentTime + 0.08);
    
    gain.gain.setValueAtTime(0.015, audioCtx.currentTime); // very quiet
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.08);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.08);
  } catch {
    // blocked
  }
}

export function playClick() {
  try {
    initAudioContext();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 0.1);
    
    gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.1);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  } catch {
    // blocked
  }
}

export function playStartSound() {
  try {
    initAudioContext();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const noiseGain = audioCtx.createGain();
    const oscGain = audioCtx.createGain();
    
    // Sweep oscillator
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(450, audioCtx.currentTime + 0.4);
    
    // Add low pass filter for beefy engine sound
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, audioCtx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.4);
    
    oscGain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.4);
    
    // Generate brief white noise burst (igniter)
    const bufferSize = audioCtx.sampleRate * 0.2; // 200ms
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    
    noiseGain.gain.setValueAtTime(0.03, audioCtx.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.2);
    
    osc.connect(filter);
    filter.connect(oscGain);
    oscGain.connect(audioCtx.destination);
    
    noise.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.4);
    
    noise.start();
    noise.stop(audioCtx.currentTime + 0.2);
  } catch {
    // blocked
  }
}

export function playWinSound() {
  try {
    initAudioContext();
    if (!audioCtx) return;
    
    // Arpeggio: C4 (261.63Hz) -> E4 (329.63Hz) -> G4 (392.00Hz) -> C5 (523.25Hz)
    const notes = [261.63, 329.63, 392.00, 523.25];
    notes.forEach((freq, idx) => {
      const timeOffset = idx * 0.12;
      const osc = audioCtx!.createOscillator();
      const gain = audioCtx!.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx!.currentTime + timeOffset);
      
      gain.gain.setValueAtTime(0, audioCtx!.currentTime + timeOffset);
      gain.gain.linearRampToValueAtTime(0.08, audioCtx!.currentTime + timeOffset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx!.currentTime + timeOffset + 0.6);
      
      osc.connect(gain);
      gain.connect(audioCtx!.destination);
      
      osc.start(audioCtx!.currentTime + timeOffset);
      osc.stop(audioCtx!.currentTime + timeOffset + 0.6);
    });
  } catch {
    // blocked
  }
}

export function playLossSound() {
  try {
    initAudioContext();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(80, audioCtx.currentTime + 0.6);
    
    // Add LFO modulation to create alarm siren effect
    const lfo = audioCtx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(12, audioCtx.currentTime); // 12Hz vibra
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.setValueAtTime(15, audioCtx.currentTime);
    
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.6);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    lfo.start();
    osc.start();
    
    lfo.stop(audioCtx.currentTime + 0.6);
    osc.stop(audioCtx.currentTime + 0.6);
  } catch {
    // blocked
  }
}

export function playStepSound() {
  try {
    initAudioContext();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1600, audioCtx.currentTime); // very high blip
    
    // Make it extremely short and quiet so it sounds like calculations, not beeps
    gain.gain.setValueAtTime(0.008, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.015);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.015);
  } catch {
    // blocked
  }
}
