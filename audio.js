/* BrainBoard — original, procedural sounds. No assets, network, or audio autoplay.
 * First user interaction unlocks Web Audio on Safari/iOS, then all effects and
 * the optional ambient soundtrack use independent volume controls.
 */
let readSettings = () => ({});
let ctx = null, effects = null, ambience = null, output = null;
let installed = false, activated = false, resumePending = null;
let musicTimer = null, tapTimer = null, musicStep = 0, nextChordAt = 0;
let pendingCue = null, visibilityEpoch = 0;
const voices = new Set();
const lastCue = new Map();
const ampFloor = 0.0001;
const supportedCues = new Set(['tap', 'correct', 'wrong', 'complete']);
const clamp = (value, fallback) => typeof value === 'number' && Number.isFinite(value)
  ? Math.max(0, Math.min(1, value)) : fallback;

function preferences() {
  let value;
  try { value = readSettings() || {}; } catch { value = {}; }
  return {
    sound: value.sound !== false && value.audio !== false,
    music: value.music === true,
    volume: clamp(value.volume, 0.65),
    musicVolume: clamp(value.musicVolume, 0.35)
  };
}
function visible() { return !globalThis.document?.hidden; }
function available(p) { return visible() && ((p.sound && p.volume > 0) || (p.music && p.musicVolume > 0)); }
function cancelTap() { if (tapTimer != null) clearTimeout(tapTimer); tapTimer = null; }
function time() { return globalThis.performance?.now?.() ?? Date.now(); }

function buildContext() {
  if (ctx) return ctx;
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Audio) return null;
  try {
    ctx = new Audio();
    output = ctx.createGain();
    effects = ctx.createGain();
    ambience = ctx.createGain();
    output.gain.value = 0.8;
    effects.gain.value = 0;
    ambience.gain.value = 0;
    effects.connect(output); ambience.connect(output); output.connect(ctx.destination);
    // iOS may interrupt playback for a telephone call or another app. Wait for
    // a trusted interaction to resume rather than fighting the system.
    if (typeof ctx.addEventListener === 'function') ctx.addEventListener('statechange', () => {
      if (ctx.state !== 'running') stopMusic(false);
      else updateAudio(false);
    });
    return ctx;
  } catch {
    if (ctx?.close) { try { ctx.close().catch(() => {}); } catch {} }
    ctx = effects = ambience = output = null;
    return null;
  }
}
function ramp(bus, value, duration = 0.1) {
  if (!ctx || !bus) return;
  const at = ctx.currentTime;
  try {
    if (typeof bus.gain.cancelAndHoldAtTime === 'function') bus.gain.cancelAndHoldAtTime(at);
    else { bus.gain.cancelScheduledValues(at); bus.gain.setValueAtTime(bus.gain.value, at); }
    bus.gain.linearRampToValueAtTime(value, at + duration);
  } catch { bus.gain.value = value; }
}

/* A quiet oscillator voice with a click-free envelope. All nodes are cleaned
 * as soon as the note ends, including future-scheduled music voices. */
function tone(bus, frequency, at, length, level, options = {}) {
  if (!ctx || ctx.state !== 'running' || voices.size >= 28) return;
  let osc, gain, record;
  try {
    osc = ctx.createOscillator(); gain = ctx.createGain();
    const attack = Math.min(length * 0.8, options.attack ?? 0.012);
    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(frequency, at);
    if (options.endFrequency) osc.frequency.exponentialRampToValueAtTime(options.endFrequency, at + length * 0.7);
    gain.gain.setValueAtTime(ampFloor, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    if (options.sustain) gain.gain.setValueAtTime(level * 0.75, at + Math.max(attack, length * 0.58));
    gain.gain.exponentialRampToValueAtTime(ampFloor, at + length);
    osc.connect(gain); gain.connect(bus);
    record = {osc, gain, bus}; voices.add(record);
    osc.onended = () => {
      voices.delete(record);
      try { osc.disconnect(); gain.disconnect(); } catch {}
    };
    osc.start(at); osc.stop(at + length + 0.012);
  } catch {
    if (record) voices.delete(record);
    try { osc?.disconnect(); gain?.disconnect(); } catch {}
  }
}

function stopVoices(bus, delay) {
  if (!ctx || !bus) return;
  for (const voice of voices) {
    if (voice.bus !== bus) continue;
    try { voice.osc.stop(ctx.currentTime + delay); } catch {}
    // Drop references immediately to keep the scheduler voice cap available.
    // onended still disconnects the nodes when the short fade has finished.
    voices.delete(voice);
  }
}

// Four open, original ambient voicings. Music is synthesized at runtime and
// contains no samples or recordings. Bell tones gently trace different notes.
const midi = note => 440 * 2 ** ((note - 69) / 12);
const voicings = [
  [50, 57, 64, 69], [47, 54, 62, 66], [43, 55, 62, 66], [45, 57, 62, 64]
];
const bellPattern = [[69, 76], [66, 74], [67, 74], [69, 76], [74, 81], [71, 78], [66, 79], [69, 74]];
const chordLength = 6.4;
function ambientChord(at, step) {
  const notes = voicings[step % voicings.length];
  notes.forEach((note, i) => tone(ambience, midi(note), at + i * 0.09, chordLength + 1, i === 0 ? 0.053 : 0.029,
    {attack: 1.65 + i * 0.16, sustain: true, type: 'sine'}));
  const bells = bellPattern[step % bellPattern.length];
  tone(ambience, midi(bells[0]), at + 1.3, 2.8, 0.043, {attack: 0.13});
  tone(ambience, midi(bells[1]), at + 4.05, 2.1, 0.021, {attack: 0.11});
}
function scheduleMusic() {
  if (!ctx || ctx.state !== 'running' || !visible() || !preferences().music) return;
  // If a background browser throttles the interval, never try to replay a
  // backlog. Resume at the next phrase instead.
  if (nextChordAt < ctx.currentTime - 0.2) nextChordAt = ctx.currentTime + 0.06;
  if (nextChordAt <= ctx.currentTime + 0.2) {
    ambientChord(Math.max(nextChordAt, ctx.currentTime + 0.025), musicStep++);
    nextChordAt += chordLength;
  }
}
function startMusic() {
  if (musicTimer != null || !ctx || ctx.state !== 'running' || !visible()) return;
  nextChordAt = ctx.currentTime + 0.05;
  scheduleMusic(); musicTimer = setInterval(scheduleMusic, 150);
}
function stopMusic(fade = true) {
  if (musicTimer != null) clearInterval(musicTimer);
  musicTimer = null;
  if (ctx && ambience) { ramp(ambience, 0, fade ? 0.18 : 0.012); stopVoices(ambience, fade ? 0.2 : 0.018); }
}

/** Apply changes made by the settings screen. Safe before audio is initialized. */
export function updateAudio(allowResume = true) {
  const p = preferences();
  // Turning sound/music on from Settings can be the very first audio gesture.
  if (allowResume && activated && (!ctx || ctx.state !== 'running') && available(p)) resumeAudio();
  if (!ctx) return;
  const active = visible() && ctx.state === 'running';
  ramp(effects, active && p.sound ? p.volume : 0, 0.035);
  if (!p.sound || !p.volume) { cancelTap(); pendingCue = null; stopVoices(effects, 0.045); }
  if (active && p.music && p.musicVolume > 0) {
    ramp(ambience, p.musicVolume, 0.9); startMusic();
  } else stopMusic();
}

function resumeAudio(forceGesture = false) {
  if (!activated || !available(preferences())) return;
  const ac = buildContext();
  if (!ac || ac.state === 'closed') return;
  if (ac.state === 'running') { updateAudio(false); return; }
  if (resumePending && !forceGesture) return;
  const epoch = visibilityEpoch;
  try {
    // Invoke resume synchronously during the trusted gesture; Safari requires it.
    const task = Promise.resolve(ac.resume()).then(() => {
      if (!visible()) { try { ac.suspend().catch(() => {}); } catch {} return; }
      updateAudio(false);
      if (epoch === visibilityEpoch && pendingCue && time() - pendingCue.at < 400) playCue(pendingCue.kind, pendingCue.variant);
      pendingCue = null;
    }).catch(() => {}).finally(() => { if (resumePending === task) resumePending = null; });
    resumePending = task;
  } catch { resumePending = null; }
}

function cueVariant(variant) {
  if (typeof variant === 'number' && Number.isFinite(variant)) return Math.abs(Math.round(variant)) % 4;
  let hash = 0;
  for (const char of String(variant ?? '')) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 4;
}
function playCue(kind, variant = 0) {
  const p = preferences();
  if (!p.sound || p.volume <= 0 || !ctx || ctx.state !== 'running' || !visible()) return;
  const now = time();
  const throttle = kind === 'tap' ? 45 : 70;
  if (now - (lastCue.get(kind) ?? -Infinity) < throttle) return;
  lastCue.set(kind, now);
  const at = ctx.currentTime + 0.008;
  const color = cueVariant(variant);
  const shift = [0, 2, -2, 4][color];
  if (kind === 'tap') {
    // A soft water drop, using a downward pitch sweep and a short second partial.
    const pitch = 960 + color * 55;
    tone(effects, pitch, at, 0.115, 0.083, {attack: 0.004, endFrequency: pitch * 0.68});
    tone(effects, pitch * 1.5, at + 0.004, 0.055, 0.021, {attack: 0.003, endFrequency: pitch * 1.08});
  } else if (kind === 'correct') {
    tone(effects, midi(72 + shift), at, 0.22, 0.098, {attack: 0.008});
    tone(effects, midi(79 + shift), at + 0.075, 0.34, 0.065, {attack: 0.012});
  } else if (kind === 'wrong') {
    // A muted, rounded 'plop', not an abrasive negative buzzer.
    tone(effects, 350 + color * 16, at, 0.18, 0.07, {attack: 0.014, endFrequency: 260});
    tone(effects, 460 + color * 19, at + 0.045, 0.18, 0.025, {attack: 0.02, endFrequency: 315});
  } else if (kind === 'complete') {
    [62, 69, 76, 81].forEach((note, i) => tone(effects, midi(note + shift), at + i * 0.095, 0.65 + i * 0.06, 0.09 - i * 0.01, {attack: 0.025}));
  }
}

/** Semantic game feedback; calling without a browser gesture cannot start audio.
 * The correct/wrong cue replaces the same click's generic water-drop cue. */
export function feedback(kind = 'tap', variant = 0) {
  if (!supportedCues.has(kind)) return;
  if (kind !== 'tap') cancelTap();
  const p = preferences();
  if (!p.sound || p.volume <= 0 || !activated || !visible()) return;
  if (ctx?.state === 'running') playCue(kind, variant);
  else if (resumePending) pendingCue = {kind, variant, at: time()};
}

function unlock(event) {
  if (event?.isTrusted === false || !visible()) return;
  activated = true;
  // In some Safari versions touch-down is not a qualifying activation. A
  // later trusted pointer-up/touch-end can resume even if that first promise
  // is still pending.
  resumeAudio(true);
}
function onClick(event) {
  if (event.isTrusted === false) return;
  unlock(event);
  const target = event.target?.closest?.('button, [role="button"], a[href], select, input[type="checkbox"], input[type="radio"]');
  if (!target || target.disabled || target.getAttribute('aria-disabled') === 'true' || target.closest('[data-silent]')) return;
  cancelTap();
  // Allow the game's semantic feedback handler to replace this cue on the
  // same interaction instead of stacking two sounds over each other.
  const variant = target.closest('[data-audio-variant]')?.dataset?.audioVariant ?? (target.textContent?.length ?? 0) % 4;
  tapTimer = setTimeout(() => { tapTimer = null; feedback('tap', variant); }, 28);
}
function onVisibility() {
  visibilityEpoch++;
  if (!visible()) {
    cancelTap(); pendingCue = null; stopMusic(false); stopVoices(effects, 0.018);
    if (ctx?.state === 'running') { try { Promise.resolve(ctx.suspend()).then(() => { if (visible()) resumeAudio(); }).catch(() => {}); } catch {} }
  } else if (activated) {
    // Audio was already unlocked earlier in this session. A platform that
    // still requires another gesture simply stays silent until that gesture.
    resumeAudio();
  }
}

/** Install once from the app shell; no audio context is created here. */
export function initAudio(getSettings) {
  if (typeof getSettings === 'function') readSettings = getSettings;
  if (installed || !globalThis.document?.addEventListener) return;
  installed = true;
  document.addEventListener('pointerdown', unlock, {capture: true, passive: true});
  document.addEventListener('pointerup', unlock, {capture: true, passive: true});
  document.addEventListener('touchend', unlock, {capture: true, passive: true});
  document.addEventListener('keydown', unlock, {capture: true});
  document.addEventListener('click', onClick, {capture: true, passive: true});
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('brainboard:feedback', e => feedback(typeof e.detail === 'string' ? e.detail : e.detail?.kind));
}
