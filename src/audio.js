const MUTE_KEY = "clickmespook-mute";
let audioCtx = null;
let droneOsc = null;
let droneGain = null;
let muted = localStorage.getItem(MUTE_KEY) === "1";

function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audioCtx = new Ctx();

  droneOsc = audioCtx.createOscillator();
  droneGain = audioCtx.createGain();
  droneOsc.type = "triangle";
  droneOsc.frequency.value = 55;
  droneGain.gain.value = 0;
  droneOsc.connect(droneGain);
  droneGain.connect(audioCtx.destination);
  droneOsc.start();
}

function updateDrone(actId) {
    if (!audioCtx || !droneGain || !droneOsc) return;
    const now = audioCtx.currentTime;
    const targetFreq = 58 - actId * 4;
    const targetVol = muted ? 0 : Math.min(0.035, 0.006 + (actId - 1) * 0.007);
    droneOsc.frequency.setTargetAtTime(targetFreq, now, 0.6);
    droneGain.gain.setTargetAtTime(targetVol, now, 0.5);
}

function beep(freqStart, freqEnd, dur, type, vol) {
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
  gain.gain.setValueAtTime(vol || 0.8, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + dur);
}

function playClick(heatPct) {
    const base = 115 + (heatPct / 100) * 55;
    beep(base, 48, 0.06, "triangle", 0.09);
}
function playBuy() {
    beep(240, 340, 0.09, "sine", 0.06);
}
function playBlink() {
    beep(520, 290, 0.18, "sine", 0.06);
}
function playBite() {
    beep(150, 34, 0.24, "sawtooth", 0.1);
}
function toggleMute(actId) {
    muted = !muted;
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    if (!muted) ensureAudio();
    updateDrone(actId);
    return muted;
}

function playWisp(pale) {
  if (pale) {
    beep(660, 420, 0.25, "sine", 0.07);
  } else {
    beep(380, 620, 0.14, "sine", 0.07);
  }
}

function playStareBeat() {
  beep(62, 32, 0.16, "sine", 0.1);
}

function playBlowOut() {
  beep(180, 42, 0.35, "sawtooth", 0.08);
}

function playSpark(countLeft) {
  const base = 420 + (3 - countLeft) * 140;
  beep(base, base + 120, 0.12, "sine", 0.08);
}
