// Sound, synthesized with WebAudio (no sound files): a ratchet click per spin, a rising chime per
// word found (higher for longer words), a bright arpeggio for a key, and a low thud for nothing.

let audio = null;
let muted = false;

function ctx() {
  if (!audio) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio = new Ctor();
  }
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

function tone(freq, start, length, type = 'sine', gain = 0.12) {
  const a = ctx();
  if (!a || muted) return;
  const osc = a.createOscillator();
  const amp = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, a.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(gain, a.currentTime + start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + length);
  osc.connect(amp).connect(a.destination);
  osc.start(a.currentTime + start);
  osc.stop(a.currentTime + start + length + 0.02);
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

/** The sound of one spin and what it found. */
export function playSpin(record) {
  for (let i = 0; i < 3; i++) tone(1800 - i * 300, i * 0.025, 0.03, 'square', 0.03);
  if (!record || record.words.length === 0) {
    tone(110, 0.08, 0.18, 'triangle', 0.08);
    return;
  }
  const scale = [523, 587, 659, 784, 880, 1047, 1175];
  record.words.forEach((w, i) => tone(scale[Math.min(scale.length - 1, i + w.length - 3)], 0.08 + i * 0.09, 0.35, 'sine', 0.1));
  if (record.keys.length) [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3 + i * 0.08, 0.5, 'triangle', 0.09));
}
