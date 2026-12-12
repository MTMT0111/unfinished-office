(() => {
  'use strict';
  const button = document.getElementById('sound');
  const setting = 'night-block-sound';
  let enabled = false, context, master, timer, lastStep = '', bar = 0, theme = 'dock';
  try { enabled = localStorage.getItem(setting) === 'on'; } catch { /* Optional preference. */ }
  const roots = {dock:146.83, canal:146.83, coast:164.81, garden:196, fair:174.61,
    archive:130.81, market:174.61, factory:110, rail:123.47, rooftop:164.81};
  const melody = [7,null,null,8,7,null,3,null,null,1,0,null,5,null,null,null];
  let inBattle = false;

  function note(hz, length, volume, wave = 'sine', delay = 0) {
    if (!enabled || document.hidden || context?.state !== 'running') return;
    const at = context.currentTime + delay;
    const oscillator = context.createOscillator(), envelope = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = hz;
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + Math.min(.075, length * .15));
    envelope.gain.exponentialRampToValueAtTime(.0001, at + length);
    oscillator.connect(envelope).connect(master);
    oscillator.start(at);
    oscillator.stop(at + length + .02);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }

  function score() {
    const root = (roots[theme] || roots.dock) * .8;
    if (bar % 4 === 0) { note(root / 2, 2.65, .085); note(root * .75, 2.3, .04); }
    if (inBattle) { note(root / 2, .18, .15, 'triangle'); note(root / 2, .12, .07, 'triangle', .31); }
    const interval = melody[bar % melody.length];
    if (interval !== null) note(root * 2 ** (interval / 12), 1.5, .042, 'triangle');
    bar++;
  }

  function show() {
    button.dataset.icon = enabled ? 'sound' : 'mute';
    window.NightIcon.paint(button, enabled ? 'sound' : 'mute');
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? '关闭街区声音' : '开启街区声音');
  }

  async function sync() {
    if (!enabled || document.hidden) {
      clearInterval(timer); timer = null;
      if (context && context.state !== 'closed') await context.suspend().catch(() => {});
      return;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) { enabled = false; button.disabled = true; show(); return; }
    if (!context) {
      context = new Audio(); master = context.createGain(); master.gain.value = .56;
      master.connect(context.destination);
    }
    if (context.state !== 'running') await context.resume().catch(() => {});
    if (enabled && !document.hidden && !timer && context.state === 'running') {
      score(); timer = setInterval(score, 760);
    }
  }

  button.addEventListener('click', () => {
    enabled = !enabled;
    try { localStorage.setItem(setting, enabled ? 'on' : 'off'); } catch { /* Optional preference. */ }
    show(); sync();
  });
  for (const event of ['pointerdown','keydown']) document.addEventListener(event, () => {
    if (enabled && !timer) sync();
  });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { clearInterval(timer); timer = null; });
  window.addEventListener('pageshow', () => { if (context) sync(); });
  show();
  window.NightSound = {
    battle(active) { inBattle = Boolean(active); },
    move(state, district) {
      const pos = [district.id, state.player.x, state.player.y].join(',');
      if (lastStep && pos !== lastStep) note(state.player.x % 2 ? 94 : 102, .08, .07, 'triangle');
      theme = district.biome; lastStep = pos;
    },
    effect(kind) {
      const combatNotes = {
        attack:[233,.09,.07],roll:[174,.15,.06],hurt:[82,.3,.17],death:[55,1.6,.18],
        bonfire:[147,.9,.13],slain:[131,.43,.08],recover:[330,.55,.10],victory:[196,1.2,.13],
      };
      if(combatNotes[kind]){
        note(...combatNotes[kind],'triangle');
        if(kind==='bonfire'||kind==='victory')note(combatNotes[kind][0]*1.5,.9,.09,'sine',.22);
        return;
      }
      if (kind === 'blocked') { note(110, .13, .09, 'triangle'); return; }
      if (kind === 'inspect') return;
      const base = kind === 'exit' ? 293.66 : kind === 'lamp' ? 392 : 440;
      note(base, .26, .09); note(base * 1.5, .4, .065, 'sine', .09);
    },
  };
})();
