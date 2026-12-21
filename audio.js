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
const supportedCues = new Set(['tap','correct','wrong','complete','chalk-write','erase','board-wipe']);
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

/* Original foley synthesis: filtered noise mimics the irregular friction of
 * chalk grains; short low transients give the impression of a rigid cover.
 * The sound is generated locally rather than playing copyrighted recordings. */
let foleyBuffer = null;
function chalkNoise(at, length, level, fromHz, toHz, attack = .035, q = .65) {
  if (!ctx || ctx.state !== 'running' || voices.size >= 28) return;
  let source, filter, gain, record;
  try {
    if (!foleyBuffer) {
      foleyBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 1.5), ctx.sampleRate);
      const samples = foleyBuffer.getChannelData(0);
      let slow = 0;
      for (let k = 0; k < samples.length; k++) {
        const white = Math.random() * 2 - 1;
        slow = .86 * slow + .14 * white;
        // The small random amplitude variations simulate chalk grains.
        samples[k] = (white * .68 + slow * .32) * (.8 + Math.random() * .2);
      }
    }
    source = ctx.createBufferSource(); source.buffer = foleyBuffer;
    filter = ctx.createBiquadFilter(); filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(fromHz, at);
    filter.frequency.exponentialRampToValueAtTime(toHz, at + length * .82);
    gain = ctx.createGain();
    gain.gain.setValueAtTime(ampFloor, at);
    gain.gain.linearRampToValueAtTime(level, at + Math.min(attack,length * .38));
    gain.gain.linearRampToValueAtTime(level * .45, at + length * .62);
    gain.gain.exponentialRampToValueAtTime(ampFloor, at + length);
    source.connect(filter); filter.connect(gain); gain.connect(effects);
    record = {osc: source, gain, bus: effects}; voices.add(record);
    source.onended = () => { voices.delete(record); try { source.disconnect(); filter.disconnect(); gain.disconnect(); } catch {} };
    source.start(at, Math.random() * Math.max(0,foleyBuffer.duration - length -.02)); source.stop(at + length + .006);
  } catch {
    if (record) voices.delete(record);
    try { source?.disconnect(); filter?.disconnect(); gain?.disconnect(); } catch {}
  }
}
function chalkStroke(at, variant = 0, level = 1, duration = .12) {
  // A powdery, intermittent scrape with quiet resonances from the slate.
  const hz = 1700 + variant * 170;
  chalkNoise(at,duration,.16*level,hz,2850,.012,.9);
  chalkNoise(at+.012,duration*.75,.065*level,3900,2200,.009,1.3);
}
function wipe(at,level=1){
  // Felt, not paper: low, broad friction and a tiny second pass.
  chalkNoise(at,.27,.25*level,490,850,.039,.65);
  chalkNoise(at+.046,.21,.105*level,970,470,.025,.5);
  chalkNoise(at+.18,.20,.16*level,740,380,.027,.8);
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
  const throttle = kind === 'tap' ? 45 : kind === 'chalk-write' || kind === 'erase' ? 145 : 70;
  if (now - (lastCue.get(kind) ?? -Infinity) < throttle) return;
  lastCue.set(kind, now);
  const at = ctx.currentTime + 0.008;
  const color = cueVariant(variant);
  if (kind === 'tap') {
    // The dry knock of a chalk tip touching the slate.
    tone(effects, 690 + color * 40, at, .039, .043, {attack:.003,endFrequency:350});
    chalkNoise(at,.055,.15,2100,800,.004,.8);
  } else if (kind === 'chalk-write') {
    chalkStroke(at,color,.85,.14);
  } else if (kind === 'erase') {
    wipe(at,.8);
  } else if (kind === 'board-wipe') {
    wipe(at,.72);
    chalkStroke(at+.305,color,.63,.18);
  } else if (kind === 'correct') {
    chalkStroke(at,color,.83,.075);
    chalkStroke(at+.085,color,.93,.125);
  } else if (kind === 'wrong') {
    wipe(at,.52);
  } else if (kind === 'complete') {
    chalkStroke(at,color,.92,.11);
    chalkStroke(at+.13,(color+1)%4,.95,.16);
    tone(effects,780,at+.31,.056,.055,{attack:.004,endFrequency:420});
  }
}

/** Semantic game feedback; calling without a browser gesture cannot start audio.
 * The correct/wrong cue replaces the same click's generic pencil cue. */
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
  // Navigation plays its own paper/cover sound when the route changes.
  if (target.closest('[data-nav],[data-back],[data-rank],[data-play],[data-result]')) return;
  // Allow the game's semantic feedback handler to replace this cue on the
  // same interaction instead of stacking two sounds over each other.
  const variant = target.closest('[data-audio-variant]')?.dataset?.audioVariant ?? (target.textContent?.length ?? 0) % 4;
  const erasing = /cancella|togli tutte|azzera|svuota|gomma|cancellino|reset/i.test((target.getAttribute('aria-label')||'')+' '+(target.textContent||''));
  tapTimer = setTimeout(() => { tapTimer = null; feedback(erasing?'erase':'tap', variant); }, 28);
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
