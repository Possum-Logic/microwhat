'use strict';
/* Microwhat? — game logic */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = s => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= SAVE ================= */
  const KEY = 'microwhat.v1';
  const fresh = () => ({ sound: true, haptics: true, ach: {}, fridge: {},
    stats: { shifts: 0, dishes: 0, perfects: 0, clockPerfects: 0, safe: 0, streak: 0, bestStreak: 0,
      level: { clock: 1, rush: 1 }, best: { clock: 0, rush: 0 } } });
  let save;
  try { save = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { save = fresh(); }
  save.stats = Object.assign(fresh().stats, save.stats || {});
  save.stats.level = Object.assign({ clock: 1, rush: 1 }, save.stats.level);
  save.stats.best = Object.assign({ clock: 0, rush: 0 }, save.stats.best);
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } };

  const buzz = p => { if (save.haptics && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };

  /* ================= SOUND (all synthesized) ================= */
  const SFX = (() => {
    let ctx = null, master = null, noiseBuf = null, hum = null;
    function init() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = .7; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const ok = () => ctx && save.sound;
    function tone(freq, dur, type = 'sine', vol = .2, when = 0, slideTo) {
      if (!ok()) return;
      const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05);
    }
    function noise(dur, freq = 1000, q = 1, vol = .3, when = 0, type = 'bandpass') {
      if (!ok()) return;
      const t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f).connect(g).connect(master); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
    }
    return {
      init,
      click() { tone(640, .06, 'square', .06); },
      beep() { tone(1480, .11, 'square', .07); },
      ding() { tone(1318, 1.5, 'sine', .28); tone(1760, 1.2, 'sine', .14, .02); tone(2637, .5, 'sine', .05, .02); },
      shortDing() { tone(1318, .6, 'sine', .2); tone(1760, .5, 'sine', .1, .02); },
      bell() { tone(880, .18, 'triangle', .1); tone(659, .3, 'triangle', .1, .16); },
      coin() { tone(988, .08, 'square', .06); tone(1319, .22, 'square', .06, .08); },
      bonk() { tone(150, .3, 'sawtooth', .1, 0, 90); },
      pop() { noise(.05, rand(900, 2000), 2.5, .6); },
      zap() { noise(.07, rand(3000, 6500), 1, .35); tone(rand(70, 180), .05, 'sawtooth', .07); },
      crackle() { noise(.05, rand(1500, 3000), 1.5, .3); },
      cough() { noise(.18, 700, 1.2, .5); noise(.15, 600, 1.2, .4, .25); },
      boom() { noise(1, 380, .7, 1, 0, 'lowpass'); tone(110, .7, 'sine', .45, 0, 35); },
      sad() { [392, 370, 349, 311].forEach((f, i) => tone(f, i === 3 ? .8 : .3, 'triangle', .16, i * .32, i === 3 ? 290 : 0)); },
      yay() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .28, 'triangle', .16, i * .09)); },
      fanfare() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, .32, 'square', .05, i * .08)); },
      humStart() {
        if (!ok() || hum) return;
        const t = ctx.currentTime, o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o1.type = 'sawtooth'; o1.frequency.value = 58; o2.type = 'sine'; o2.frequency.value = 121;
        f.type = 'lowpass'; f.frequency.value = 340;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.1, t + .25);
        o1.connect(f); o2.connect(f); f.connect(g).connect(master); o1.start(); o2.start();
        hum = { o1, o2, g };
      },
      humStop() {
        if (!hum) return;
        const { o1, o2, g } = hum, t = ctx.currentTime;
        g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(g.gain.value, .0002), t); g.gain.exponentialRampToValueAtTime(.0001, t + .15);
        o1.stop(t + .2); o2.stop(t + .2); hum = null;
      },
    };
  })();

  /* ================= ACHIEVEMENTS ================= */
  const ACH = [
    { id: 'first', icon: '🍽️', name: 'First Bite', desc: 'Serve your very first dish.' },
    { id: 'perfect', icon: '⭐', name: "Chef's Kiss", desc: 'Get a PERFECT (98–102%).' },
    { id: 'bullseye', icon: '🎯', name: 'Bullseye', desc: 'Hit 100% on the nose (within half a percent).' },
    { id: 'triple', icon: '🌟', name: 'Hat Trick', desc: 'Three PERFECTs in one shift.' },
    { id: 'streak5', icon: '🔥', name: 'Hot Streak', desc: 'Five dishes in a row at 90–110%.' },
    { id: 'shift', icon: '📋', name: 'Clocked In', desc: 'Finish a full shift.' },
    { id: 'fivestar', icon: '🏆', name: 'Five-Star Microwaver', desc: 'Score 450+ in a Broken Clock shift.' },
    { id: 'internal', icon: '⏱️', name: 'Internal Clock', desc: 'Five PERFECTs in Broken Clock mode.' },
    { id: 'trust', icon: '🤨', name: 'Trust Issues', desc: "PERFECT while Gary's 'fixed' clock was lying." },
    { id: 'juggler', icon: '🤹', name: 'Juggler', desc: 'Serve two 90–110% dishes within 2 seconds of each other.' },
    { id: 'service', icon: '😊', name: 'Customer Service', desc: 'Finish a Lunch Rush without anyone storming off.' },
    { id: 'rushhero', icon: '🍱', name: 'Rush Hour Hero', desc: 'Earn 3 stars in Lunch Rush.' },
    { id: 'gary', icon: '🙄', name: 'Not Today, Gary', desc: 'NOPE something Gary cut the line with.' },
    { id: 'popcorn', icon: '🍿', name: 'Popcorn Whisperer', desc: 'PERFECT popcorn. Listen to the pops.' },
    { id: 'butter', icon: '🧈', name: 'Butter Fingers', desc: 'Soften the butter to 90–110%. It only takes 4 seconds.' },
    { id: 'turkey', icon: '🦃', name: 'Leftover Season', desc: 'PERFECTLY reheat the Thanksgiving plate.' },
    { id: 'safety', icon: '🦺', name: 'Safety Inspector', desc: 'NOPE five things that should never be microwaved.' },
    { id: 'inspector', icon: '🕵️', name: 'Health Inspector', desc: 'NOPE every kind of no-no item at least once.' },
    { id: 'fireworks', icon: '🎆', name: 'Fireworks Show', desc: 'Microwave something metal. Oops.' },
    { id: 'eggsplosion', icon: '🥚', name: 'Egg-splosion', desc: 'You know what you did.' },
    { id: 'meltdown', icon: '🫠', name: 'Meltdown', desc: "Melt something that wasn't microwave-safe." },
    { id: 'tears', icon: '😭', name: 'Office Tear Gas', desc: 'Microwave the ghost peppers.' },
    { id: 'wasteful', icon: '🗑️', name: 'Wasteful', desc: 'NOPE a perfectly good food.' },
    { id: 'popsicle', icon: '🧊', name: 'Popsicle', desc: 'Serve something under 30% cooked.' },
    { id: 'lukewarm', icon: '😐', name: 'Lukewarm Larry', desc: 'Land between 49% and 51%. Exactly mediocre.' },
    { id: 'charcoal', icon: '⚫', name: 'Charcoal Artist', desc: 'Cook something past 180%.' },
    { id: 'firedept', icon: '🚒', name: 'Call the Fire Dept', desc: 'Set off the smoke alarm, or set something on fire.' },
    { id: 'fish', icon: '🐟', name: 'Office Criminal', desc: 'Microwave fish in the break room.' },
    { id: 'impatient', icon: '💨', name: 'Impatient', desc: 'Stop a dish within 1 second.' },
    { id: 'collector', icon: '🧺', name: 'Fridge Raider', desc: 'Cook every food at least once.' },
    { id: 'regular', icon: '🔁', name: 'Break Room Regular', desc: 'Finish 10 shifts.' },
    { id: 'nightowl', icon: '🌙', name: 'Midnight Snack', desc: 'Start a shift between midnight and 4 AM.' },
    { id: 'maxlevel', icon: '👑', name: 'Microwave Monarch', desc: 'Reach level 6 in either mode.' },
  ];

  const toastQ = []; let toasting = false;
  function unlock(id) {
    if (save.ach[id]) return;
    save.ach[id] = Date.now(); persist();
    if (G) G.newAch.push(id);
    toastQ.push(id); if (!toasting) nextToast();
  }
  function nextToast() {
    const id = toastQ.shift();
    if (!id) { toasting = false; return; }
    toasting = true;
    const a = ACH.find(x => x.id === id), el = $('#toast');
    el.innerHTML = `<span class="t-ico">${a.icon}</span><div><small>Achievement unlocked!</small><br><b>${a.name}</b></div>`;
    el.classList.add('show'); SFX.fanfare(); buzz([30, 40, 30]);
    setTimeout(() => { el.classList.remove('show'); setTimeout(nextToast, 400); }, toastQ.length ? 1700 : 2500);
  }

  /* ================= ART ================= */
  function microwaveSVG(p) {
    const keys = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const x = 275 + c * 23, y = 100 + r * 25, n = r * 3 + c + 1;
      keys.push(`<circle cx="${x}" cy="${y}" r="9.5" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="12" font-family="Gochi Hand, cursive" fill="${INK}">${n}</text>`);
    }
    return `<svg viewBox="0 0 360 238" class="mw-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <clipPath id="${p}clip"><rect x="30" y="36" width="206" height="150" rx="18"/></clipPath>
    <radialGradient id="${p}glow" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#fff7b0"/><stop offset="1" stop-color="#ffb627"/></radialGradient>
  </defs>
  <g filter="url(#wobble)">
    <rect x="36" y="212" width="40" height="16" rx="5" fill="${INK}"/><rect x="284" y="212" width="40" height="16" rx="5" fill="${INK}"/>
    <rect x="10" y="12" width="340" height="206" rx="28" fill="#2ec4b6" stroke="${INK}" stroke-width="5"/>
    <path d="M28 22 H330" stroke="#8ff5ea" stroke-width="7" stroke-linecap="round" opacity=".8"/>
    <rect x="22" y="28" width="222" height="166" rx="24" fill="#22a99c" stroke="${INK}" stroke-width="4"/>
    <g clip-path="url(#${p}clip)">
      <rect x="30" y="36" width="206" height="150" fill="#3b2f55"/>
      <rect class="mw-glow" x="30" y="36" width="206" height="150" fill="url(#${p}glow)"/>
      <ellipse cx="133" cy="168" rx="86" ry="15" fill="#e8f6ff" stroke="${INK}" stroke-width="3" opacity=".9"/>
      <g transform="translate(133 104) scale(1.45) translate(-50 -58)"><g class="mw-spin" id="${p}spin"></g></g>
      <g class="mw-sparks" fill="none" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">
        <path d="M60 58 L84 80 L72 86 L98 112"/><path d="M200 48 L176 74 L190 80 L164 106"/>
        <path d="M110 150 L134 126 L124 120 L150 98"/><path d="M214 150 L222 126 L208 124 L222 100"/>
        <path d="M52 140 L66 126 L58 120 L74 108"/>
      </g>
      <path d="M44 50 L84 50 M44 62 L62 62" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".3"/>
    </g>
    <rect x="30" y="36" width="206" height="150" rx="18" fill="none" stroke="${INK}" stroke-width="4"/>
    <rect x="236" y="68" width="11" height="88" rx="5" fill="#ffd23f" stroke="${INK}" stroke-width="3"/>
    <rect x="254" y="28" width="88" height="178" rx="16" fill="#ff4fa3" stroke="${INK}" stroke-width="4"/>
    ${keys.join('')}
    <rect x="266" y="176" width="64" height="20" rx="8" fill="#ffd23f" stroke="${INK}" stroke-width="2.5"/>
    <text x="298" y="191" text-anchor="middle" font-size="13" font-family="Chewy, cursive" fill="${INK}">3000</text>
  </g>
  <rect x="262" y="38" width="72" height="40" rx="7" fill="#10202a" stroke="${INK}" stroke-width="3"/>
  <text class="mw-display" id="${p}display" x="298" y="65" text-anchor="middle">0:00</text>
</svg>`;
  }

  function flake(x, y, s = 6, c = '#3fb4ea') {
    return `<path d="M${x - s} ${y}h${2 * s}M${x} ${y - s}v${2 * s}M${x - s * .7} ${y - s * .7}l${s * 1.4} ${s * 1.4}M${x + s * .7} ${y - s * .7}l${-s * 1.4} ${s * 1.4}" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>`;
  }
  const star = (x, y, r, d = 0) => `<path class="twinkle" style="animation-delay:${d}s" d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z" fill="#ffd23f" stroke="${INK}" stroke-width="2"/>`;
  const flame = (x, y, h, d) => `<g class="flame" style="animation-delay:${d}s"><path d="M${x - 10} ${y} Q${x - 14} ${y - h * .5} ${x} ${y - h} Q${x + 14} ${y - h * .5} ${x + 10} ${y} Z" fill="#ff7b39" stroke="${INK}" stroke-width="2.5"/><path d="M${x - 5} ${y} Q${x - 6} ${y - h * .35} ${x} ${y - h * .6} Q${x + 6} ${y - h * .35} ${x + 5} ${y} Z" fill="#ffd23f"/></g>`;
  const cloud = (x, y, s, c = '#6b6b6b') => `<g fill="${c}" stroke="${INK}" stroke-width="2" opacity=".9"><circle cx="${x}" cy="${y}" r="${8 * s}"/><circle cx="${x + 9 * s}" cy="${y - 4 * s}" r="${9 * s}"/><circle cx="${x + 18 * s}" cy="${y}" r="${7 * s}"/></g>`;

  function overlay(st) {
    switch (st) {
      case 'ice': return `<rect x="2" y="10" width="96" height="88" rx="14" fill="#bfefff" opacity=".55" stroke="#3fb4ea" stroke-width="3"/>` + flake(12, 18) + flake(88, 22) + flake(14, 90) + flake(86, 88, 5) + flake(50, 8, 5);
      case 'frozen': return `<path d="M20 30 l4 13 l4 -13 M42 25 l3 10 l3 -10 M64 28 l4 15 l4 -15" fill="#dff6ff" stroke="#3fb4ea" stroke-width="2.5" stroke-linejoin="round"/>` + flake(10, 20) + flake(90, 22) + flake(90, 84, 5);
      case 'cool': return flake(10, 22, 5) + flake(90, 34, 4);
      case 'perfect': return [30, 50, 70].map((x, i) => `<path class="steam" style="animation-delay:${i * .45}s" d="M${x} 24 q-6 -7 0 -14 q6 -7 0 -14" fill="none" stroke="#b4bfd0" stroke-width="4.5" stroke-linecap="round"/>`).join('') + star(10, 40, 7, 0) + star(92, 56, 6, .4) + star(84, 14, 5, .8);
      case 'over': return cloud(60, 14, .8, '#9a9a9a');
      case 'burnt': return cloud(14, 18, 1, '#555') + cloud(54, 8, 1.2, '#444');
      case 'fire': return cloud(18, 2, 1, '#444') + flame(28, 54, 40, 0) + flame(52, 48, 54, .12) + flame(74, 56, 38, .22);
      case 'zap': return `<g fill="none" stroke="#ffd23f" stroke-width="4" stroke-linejoin="round"><path d="M8 20 L24 34 L14 38 L32 54"/><path d="M92 14 L76 32 L88 36 L68 52"/><path d="M84 92 L72 74 L82 72 L66 58"/></g>` + cloud(36, 8, .9, '#777');
      case 'melt': return `<path d="M24 78 q-3 10 0 18 q3 -8 0 -18 M48 82 q-3 9 0 14 q3 -6 0 -14 M72 78 q-3 10 0 16 q3 -8 0 -16" fill="#e6e6e6" stroke="${INK}" stroke-width="2"/>` + cloud(30, 10, 1, '#8a8a8a');
      case 'gas': return cloud(4, 24, 1.1, '#b8e986') + cloud(56, 12, 1.2, '#9be564') + cloud(62, 84, 1, '#b8e986') + cloud(0, 80, .9, '#9be564');
      default: return '';
    }
  }

  function stateOf(pct) {
    const d = Math.abs(pct - 100);
    if (d <= 10) return 'perfect';
    if (pct < 30) return 'ice'; if (pct < 60) return 'frozen'; if (pct < 90) return 'cool';
    if (pct <= 150) return 'over'; if (pct <= 220) return 'burnt'; return 'fire';
  }
  function gradeOf(pct) {
    const d = Math.abs(pct - 100);
    if (d <= 2) return 'PERFECT!'; if (d <= 5) return 'DELICIOUS!'; if (d <= 10) return 'TASTY';
    if (pct < 30) return 'POPSICLE'; if (pct < 60) return 'STILL FROZEN'; if (pct < 90) return 'LUKEWARM';
    if (pct <= 150) return 'OVERCOOKED'; if (pct <= 220) return 'CHARCOAL'; return 'ON FIRE';
  }
  const pctColor = pct => { const d = Math.abs(pct - 100); return d <= 2 ? '#ffcc00' : d <= 10 ? '#9be564' : pct < 100 ? '#4cc9f0' : pct <= 150 ? '#ff7b39' : '#ff4d4d'; };

  // what happens when a never-microwave item goes in
  const DISASTER = {
    egg: { grade: 'KABOOM!', st: 'splat', ach: 'eggsplosion' },
    metal: { grade: '⚡ ZAP! ⚡', st: 'zap', ach: 'fireworks' },
    plasma: { grade: '✨ PLASMA ✨', st: 'zap', ach: 'fireworks' },
    melt: { grade: 'MELTED!', st: 'melt', ach: 'meltdown' },
    gas: { grade: '*COUGH*', st: 'gas', ach: 'tears' },
    fire: { grade: '🔥 FIRE! 🔥', st: 'fire', ach: 'firedept' },
  };

  // st: food state, or 'plain' | 'zap' | 'splat' | 'melt' | 'gas'
  function foodSVG(f, pct = 0, st = 'plain') {
    const filt = { ice: 'fFrozen', frozen: 'fFrozen', over: 'fToasty', burnt: 'fBurnt', fire: 'fBurnt', zap: 'fToasty', melt: 'fToasty' }[st];
    const body = st === 'splat' ? EGG_SPLAT : f.draw(['plain', 'zap', 'melt', 'gas', 'fire'].includes(st) && f.forbidden ? 0 : st === 'plain' ? 0 : pct);
    return `<svg viewBox="-8 -12 116 116" class="food-svg" aria-hidden="true"><g filter="url(#wobble)"><g${filt ? ` filter="url(#${filt})"` : ''}>${body}</g>${overlay(st)}</g></svg>`;
  }
  const resultArt = r => r.kind === 'cook' ? foodSVG(r.food, r.pct, r.state) : r.kind === 'boom' ? foodSVG(r.food, 0, DISASTER[r.food.kind].st) : foodSVG(r.food);

  const LINES = {
    ice: ['The {f} is now a hockey puck.', 'Still frozen solid. Your dentist sends thanks.', 'You could ice skate on this {f}.'],
    frozen: ['Hot outside, iceberg inside.', 'The middle is still in a different season.', 'Your {f} is wearing a winter coat.'],
    cool: ['Lukewarm. Edible. Sad.', 'Almost! The center is shy.', 'Room temperature-ish. Meh.'],
    perfect: ["Chef's kiss. 💋", 'Restaurant quality (gas station restaurant).', 'Your {f} has never been happier.', 'Steamy, dreamy, perfect.', 'The break room applauds.'],
    over: ['A little crispy around the edges.', 'Slightly rubbery. Still counts.', 'Toasty! Some people like that.', 'The edges are now croutons.'],
    burnt: ["That's charcoal now.", 'The {f} has seen things.', "It's crunchy in ways it shouldn't be."],
    fire: ['THE {f} IS ON FIRE.', 'Someone pulled the fire alarm. It was you.', 'Gary is filming this for his story.'],
  };

  /* ================= SHARED: JUDGING A DISH ================= */
  // r.type: 'cook' | 'nope' | 'angry'.  ctx: { quiet, gary, lying, mode }
  function judge(f, r, ctx = {}) {
    const res = { food: f, kind: 'cook', points: 0, breakdown: [] };
    const fr = save.fridge[f.id] || (save.fridge[f.id] = { n: 0, best: null });
    const good = () => ctx.quiet ? SFX.coin() : SFX.yay();
    const bad = () => ctx.quiet ? SFX.bonk() : setTimeout(() => SFX.sad(), 300);
    save.stats.dishes++;
    unlock('first');

    if (r.type === 'angry') {
      Object.assign(res, { kind: 'angry', grade: 'STORMED OFF', comment: `${ctx.name} got tired of waiting.` });
      save.stats.streak = 0;
    } else if (r.type === 'nope') {
      if (f.forbidden) {
        Object.assign(res, { kind: 'safe', grade: 'SAFE!', points: 50, comment: `Good call. ${f.reason}` });
        res.breakdown.push(['Safety first!', 50]);
        save.stats.safe++; if (save.stats.safe >= 5) unlock('safety');
        if (ctx.gary) unlock('gary');
        fr.n++; fr.noped = true;
        if (FORBIDDEN.every(x => save.fridge[x.id] && save.fridge[x.id].noped)) unlock('inspector');
        good();
      } else {
        Object.assign(res, { kind: 'waste', grade: 'WASTEFUL', comment: `That was a perfectly good ${f.name.toLowerCase()}. Gary ate it out of the trash.` });
        save.stats.streak = 0; unlock('wasteful'); bad();
      }
    } else if (f.forbidden) {
      const D = DISASTER[f.kind];
      Object.assign(res, { kind: 'boom', el: r.el, grade: D.grade, comment: f.reason });
      save.stats.streak = 0; fr.n++;
      unlock(D.ach); bad();
    } else {
      const pct = r.el / f.t * 100, d = Math.abs(pct - 100);
      Object.assign(res, { pct, el: r.el, state: stateOf(pct), grade: gradeOf(pct) });
      res.comment = (r.auto ? 'The smoke alarm ended this one for you. ' : '') + pick(LINES[res.state]).replace('{f}', f.name.toLowerCase());
      let pts = Math.max(0, Math.round(100 - d * 2.5));
      res.breakdown.push([`${Math.round(pct)}% cooked`, pts]);
      if (d <= 2) { pts += 25; res.breakdown.push(['Perfect bonus', 25]); G.perfects++; save.stats.perfects++; }
      if (d <= 10) {
        save.stats.streak++; save.stats.bestStreak = Math.max(save.stats.bestStreak, save.stats.streak);
        const sb = Math.min(25, 5 * (save.stats.streak - 1));
        if (sb > 0) { pts += sb; res.breakdown.push([`Streak ×${save.stats.streak}`, sb]); }
      } else save.stats.streak = 0;
      res.points = pts;

      fr.n++; if (fr.best === null || Math.abs(fr.best - 100) > d) fr.best = pct;

      if (d <= .5) unlock('bullseye');
      if (d <= 2) unlock('perfect');
      if (G.perfects >= 3) unlock('triple');
      if (save.stats.streak >= 5) unlock('streak5');
      if (pct < 30) unlock('popsicle');
      if (pct >= 49 && pct <= 51) unlock('lukewarm');
      if (pct > 180) unlock('charcoal');
      if (r.auto) unlock('firedept');
      if (f.id === 'fish') unlock('fish');
      if (f.id === 'popcorn' && d <= 2) unlock('popcorn');
      if (f.id === 'butter' && d <= 10) unlock('butter');
      if (f.id === 'turkey' && d <= 2) unlock('turkey');
      if (ctx.mode === 'clock' && d <= 2) {
        save.stats.clockPerfects++; if (save.stats.clockPerfects >= 5) unlock('internal');
        if (ctx.lying) unlock('trust');
      }
      if (r.el < 1) unlock('impatient');
      if (FOODS.every(x => save.fridge[x.id] && save.fridge[x.id].n > 0)) unlock('collector');
      if (d <= 10) good(); else if (d > 40) bad();
    }
    persist();
    return res;
  }

  /* ================= SHARED: A MICROWAVE ================= */
  function makeUnit(p, wrap, holder, bubbles) {
    holder.innerHTML = microwaveSVG(p);
    return { p, wrap, bubbles, disp: $('#' + p + 'display'), spin: $('#' + p + 'spin'), food: null, cooking: false, t0: 0, el: 0, events: {} };
  }
  function unitLoad(U, f) {
    U.food = f; U.events = {}; U.el = 0;
    U.spin.innerHTML = f ? f.draw(0) : '';
    U.wrap.classList.remove('cooking', 'sparking', 'plasma', 'flames', 'gassy');
  }
  function unitStart(U, now) { U.cooking = true; U.t0 = now; U.el = 0; U.wrap.classList.add('cooking'); }
  function unitStop(U) { U.cooking = false; U.wrap.classList.remove('cooking', 'sparking', 'plasma', 'flames', 'gassy'); }

  function bubble(U, text, cls = '') {
    const b = document.createElement('div');
    b.className = 'bub ' + cls; b.textContent = text;
    b.style.left = rand(2, cls === 'pop' ? 58 : 30) + '%';
    b.style.top = rand(0, 40) + '%';
    U.bubbles.appendChild(b);
    setTimeout(() => b.remove(), cls === 'pop' ? 950 : 2500);
  }
  function flash() { const fl = $('#flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }

  // runs every frame while a unit cooks. Returns 'auto' if the microwave stops itself.
  function unitTick(U, el, dt) {
    const f = U.food, pct = el / f.t * 100;
    if (f.forbidden) return disasterTick(U, el);
    if (f.id === 'popcorn') {
      const rate = pct < 55 ? 0 : pct < 85 ? (pct - 55) / 30 * 7 : pct < 108 ? 9 : Math.max(.5, 9 - (pct - 108) / 5);
      if (Math.random() < rate * dt) { SFX.pop(); if (Math.random() < .4) bubble(U, 'POP!', 'pop'); }
    }
    if (pct >= 320) { bubble(U, '🚨 SMOKE ALARM 🚨', 'zap'); return 'auto'; }
    return null;
  }

  function disasterTick(U, el) {
    const f = U.food, ev = U.events;
    const once = (k, t, fn) => { if (el > t && !ev[k]) { ev[k] = 1; fn(); } };
    switch (f.kind) {
      case 'egg':
        once('a', 1.2, () => bubble(U, '*ominous wobbling*'));
        if (el > 2.4) { SFX.boom(); buzz([90, 40, 160]); flash(); bubble(U, '💥 BOOM 💥', 'zap'); return 'auto'; }
        break;
      case 'metal': case 'plasma':
        once('a', .5, () => {
          U.wrap.classList.add('sparking'); if (f.kind === 'plasma') U.wrap.classList.add('plasma');
          bubble(U, f.kind === 'plasma' ? '✨ PLASMA?! ✨' : '⚡ BZZZT ⚡', 'zap'); buzz([40, 30, 40, 30, 40]);
        });
        if (el > .5 && Math.random() < .3) SFX.zap();
        if (el > 5) { bubble(U, '*the breaker trips*'); return 'auto'; }
        break;
      case 'melt':
        once('a', 1, () => bubble(U, '*bubbling plastic*'));
        once('b', 2.4, () => bubble(U, 'smells like… chemicals'));
        if (el > 4) { bubble(U, '🫠 it melted to the tray', 'zap'); return 'auto'; }
        break;
      case 'gas':
        once('a', .9, () => { bubble(U, '*sniff* …achoo'); U.wrap.classList.add('gassy'); });
        once('b', 2, () => { bubble(U, '😭 everyone is coughing'); SFX.cough(); buzz([30, 60, 30]); });
        if (el > 3.4) { bubble(U, '🚪 the office evacuates', 'zap'); SFX.cough(); return 'auto'; }
        break;
      case 'fire':
        once('a', 1.2, () => bubble(U, 'smells like a campfire'));
        once('b', 2.6, () => { U.wrap.classList.add('sparking', 'flames'); bubble(U, '🔥 FLAMES 🔥', 'zap'); buzz([60, 40, 60]); });
        if (el > 2.6 && Math.random() < .25) SFX.crackle();
        if (el > 4.2) { bubble(U, '🧯 *fire extinguisher noises*'); return 'auto'; }
        break;
    }
    return null;
  }

  /* ================= SCREENS ================= */
  let G = null; // the current shift
  const MODES = { clock: { name: 'Broken Clock', icon: '⏰' }, rush: { name: 'Lunch Rush', icon: '🍱' } };
  const LEVEL_TEXT = {
    clock: { 1: 'The clock is dead. Read the label and count in your head.', 2: 'The display now shows pure nonsense. Ignore it.',
      3: 'Gary "fixed" the clock. When you see 🔧, it might be lying.', 4: 'Bigger, longer meals have joined the menu.',
      5: 'Gary is "fixing" things more often.', 6: 'Gary bought a toolbox. Trust no one.' },
    rush: { 1: 'Two microwaves, a line of hungry coworkers. Both clocks work… for now.', 2: 'More coworkers, less patience. Gary might cut the line.',
      3: "The LEFT microwave's clock just broke. Count in your head!", 4: 'Lunch hour is getting crowded.',
      5: 'Both clocks are broken now. Pure counting.', 6: 'The whole office is hungry. And impatient.' },
  };

  const renderers = {};
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'scr-' + id));
    window.scrollTo(0, 0);
    if (renderers[id]) renderers[id]();
  }
  function modalOpen(html) { $('#sheet').innerHTML = html; $('#modal').hidden = false; $('#sheet').scrollTop = 0; }
  function modalClose() { $('#modal').hidden = true; }

  /* ---- title ---- */
  $('#title-art').innerHTML = microwaveSVG('t-');
  $('#title-art').classList.add('cooking');
  $('#t-display').textContent = '?:??';
  renderers.title = () => {
    for (const m of ['clock', 'rush']) $('#meta-' + m).textContent = `Lv ${save.stats.level[m]} · Best ${save.stats.best[m]}`;
    $('#t-spin').innerHTML = pick(FOODS).draw(100);
  };
  renderers.title();

  function startShift(mode) {
    SFX.init(); SFX.click();
    stopRushLoop();
    const level = save.stats.level[mode];
    G = { mode, level, score: 0, results: [], newAch: [], perfects: 0 };
    if (new Date().getHours() < 4) unlock('nightowl');
    if (mode === 'clock') startClock(level); else startRush(level);
    modalOpen(`<div class="intro-ico">${MODES[mode].icon}</div><h2>${MODES[mode].name} · Lv ${level}</h2>
      <p>${LEVEL_TEXT[mode][level]}</p>
      <p class="intro-small">${mode === 'clock'
        ? '5 dishes. Aim for 100%. Hit <b>NOPE</b> on anything that shouldn\'t be microwaved.'
        : 'Tap an empty microwave to load the next order. Tap it again to stop it. Hit <b>NOPE</b> on anything that shouldn\'t be microwaved. Don\'t let anyone wait too long!'}</p>
      <button class="btn big c-lime" id="btn-clockin">Clock in ▸</button>`);
    $('#btn-clockin').onclick = () => { SFX.init(); SFX.click(); modalClose(); if (G && G.mode === 'rush') G.paused = false; };
  }

  /* ======================================================
     MODE 1: BROKEN CLOCK
     ====================================================== */
  const CU = makeUnit('g-', $('#mw-wrap'), $('#mw-holder'), $('#bubbles'));
  const goBtn = $('#btn-go'), nopeBtn = $('#btn-nope');

  function startClock(level) {
    const cap = [0, 16, 22, 30, 99, 99, 99][level];
    const dishes = shuffle(FOODS.filter(f => f.t <= cap)).slice(0, 5);
    if (Math.random() < (level === 1 ? .4 : .55)) dishes[1 + Math.floor(Math.random() * 4)] = pick(FORBIDDEN);
    Object.assign(G, { dishes, i: 0, done: true });
    show('game');
    $('#mode-pill').textContent = `⏰ Lv ${level}`;
    setupDish();
  }

  function renderTop() {
    $('#score').textContent = G.score;
    $('#dots').innerHTML = G.dishes.map((_, i) => {
      const r = G.results[i];
      return `<span class="dot ${r ? dotClass(r) : i === G.i ? 'now' : ''}"></span>`;
    }).join('');
  }
  const dotClass = r => r.kind === 'safe' ? 'safe' : r.kind === 'waste' ? 'waste' : r.kind === 'boom' || r.kind === 'angry' ? 'bad'
    : (d => d <= 2 ? 'gold' : d <= 10 ? 'good' : d <= 30 ? 'meh' : 'bad')(Math.abs(r.pct - 100));

  function renderCard() {
    const f = G.food;
    const stripe = ['#ff4fa3', '#4cc9f0', '#9be564', '#ffd23f', '#7b5cff', '#ff7b39'][G.i % 6];
    $('#card').innerHTML = `<div class="label" style="--stripe:${stripe}">
      <div class="lbl-name">${f.name}</div>
      <div class="lbl-inst">Microwave on HIGH for <b>${fmt(f.t)}</b></div>
      <div class="lbl-note">${f.note}</div>
      ${G.lying ? '<div class="lbl-warn">🔧 Gary “fixed” the clock today.</div>' : ''}
    </div>`;
  }

  function setGo(label, stop) { goBtn.textContent = label; goBtn.classList.toggle('stop', !!stop); }

  const GARBAGE = ['8:88', 'E:RR', '?:??', '0:0?', 'H:3L', 'P:!!', '9:-3', '88:88', 'NO', 'lol', '1:6Ω', '∞:00', '_:_', 'b0rk', '4:04', 'oops', '7:7?', '-:--', 'HI:)', 'BEEF', ':(', '0:00', '2:61', 'w:at'];
  function clockText(el) {
    if (G.lying) return fmt(el * G.rate);
    if (G.level === 1) return Math.floor(performance.now() / 600) % 2 ? '--:--' : '';
    return pick(GARBAGE);
  }
  // the junk display ticks on its own
  setInterval(() => {
    if (!G || G.mode !== 'clock' || G.lying || !$('#scr-game').classList.contains('active')) return;
    if (G.level >= 2 && Math.random() < .45) return; // jittery, irregular updates
    CU.disp.textContent = clockText(0);
  }, 230);

  function setupDish() {
    const f = G.dishes[G.i];
    Object.assign(G, { food: f, cooking: false, done: false, lying: false, rate: 1 });
    if (G.level >= 3) {
      const chance = [0, 0, 0, .35, .4, .55, .7][G.level];
      if (Math.random() < chance) {
        G.lying = true;
        const wild = G.level >= 6 ? .15 : 0;
        G.rate = Math.random() < .5 ? rand(.6 - wild, .8) : rand(1.25, 1.5 + wild);
      }
    }
    renderTop(); renderCard();
    unitLoad(CU, f);
    CU.disp.textContent = G.lying ? '0:00' : clockText(0);
    setGo('START', false);
    goBtn.disabled = false; nopeBtn.disabled = false;
    CU.bubbles.innerHTML = '';
    $('#hint').textContent = G.i === 0 && G.level === 1 ? 'Press START, count in your head, press STOP. (Space bar works too.)' : 'Count carefully…';
  }

  function onGo() {
    if (!G || G.mode !== 'clock' || G.done || !$('#modal').hidden) return;
    if (!G.cooking) startCook(); else stopCook(false);
  }

  function startCook() {
    SFX.init(); SFX.beep(); buzz(20);
    G.cooking = true; unitStart(CU, performance.now());
    setGo('STOP', true); nopeBtn.disabled = true;
    SFX.humStart();
    G.raf = requestAnimationFrame(clockTick);
  }

  function clockTick(now) {
    if (!G || G.mode !== 'clock' || !G.cooking) return;
    const el = (now - CU.t0) / 1000, dt = Math.min(.1, el - CU.el);
    CU.el = el;
    if (G.lying) CU.disp.textContent = clockText(el);
    if (unitTick(CU, el, dt) === 'auto') { stopCook(true); return; }
    G.raf = requestAnimationFrame(clockTick);
  }

  function stopCook(auto) {
    if (!G.cooking) return;
    const el = auto ? CU.el : (performance.now() - CU.t0) / 1000;
    G.cooking = false; G.done = true; cancelAnimationFrame(G.raf);
    unitStop(CU); SFX.humStop();
    setGo('…', false); goBtn.disabled = true; nopeBtn.disabled = true;
    if (!(G.food.forbidden && G.food.kind === 'egg')) SFX.ding();
    buzz(35);
    CU.disp.textContent = 'DING';
    setTimeout(() => finishDish({ type: 'cook', el, auto }), 650);
  }

  function refuse() {
    if (!G || G.mode !== 'clock' || G.cooking || G.done || !$('#modal').hidden) return;
    G.done = true; SFX.click();
    goBtn.disabled = true; nopeBtn.disabled = true;
    finishDish({ type: 'nope' });
  }

  function finishDish(r) {
    const res = judge(G.food, r, { mode: 'clock', lying: G.lying });
    G.score += res.points; G.results.push(res);
    renderTop(); showResult(res);
  }

  function showResult(res) {
    const f = res.food, last = G.i >= G.dishes.length - 1;
    let head = '', facts = '', color = '#1d1a2f';
    if (res.kind === 'cook') {
      color = pctColor(res.pct);
      head = `<div class="res-pct" id="res-pct" style="color:${color}">0<small>% cooked</small></div>`;
      facts = `Target <b>${f.t.toFixed(1)}s</b> · You cooked <b>${res.el.toFixed(1)}s</b>` +
        (G.lying ? `<br>🔧 Gary's clock was running at <b>${G.rate.toFixed(2)}×</b> speed 🙄` : '');
    } else if (res.kind === 'boom') { color = '#ff4d4d'; facts = `Should've hit <b>NOPE</b>.`; }
    else if (res.kind === 'safe') { color = '#2ec4b6'; facts = `Crisis averted.`; }
    else { color = '#aaa'; facts = `Perfect time was ${fmt(f.t)}.`; }
    const rows = res.breakdown.map(([k, v]) => `<li><span>${k}</span><span class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : ''}${v}</span></li>`).join('');
    modalOpen(`<div class="res-food">${resultArt(res)}</div>${head}
      <div class="stamp" style="background:${color}">${res.grade}</div>
      <p class="res-comment">${res.comment}</p>
      <div class="res-facts">${facts}</div>
      <ul class="res-break">${rows}<li class="total"><span>Total</span><span>+${res.points}</span></li></ul>
      <button class="btn big ${last ? 'c-pink' : 'c-lime'}" id="btn-next">${last ? 'See my shift ▸' : 'Next dish ▸'}</button>`);
    $('#btn-next').onclick = nextDish;
    if (res.kind === 'cook') countUp($('#res-pct'), res.pct);
  }

  function countUp(el, target) {
    const t0 = performance.now(), dur = reduced ? 1 : 900;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.firstChild.nodeValue = k < 1 ? Math.round(target * e) : (Math.abs(target - Math.round(target)) < .05 || target > 200 ? Math.round(target) : target.toFixed(1));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function nextDish() {
    SFX.click(); modalClose();
    if (G.i >= G.dishes.length - 1) return endShift();
    G.i++; setupDish();
  }

  /* ======================================================
     MODE 2: LUNCH RUSH
     ====================================================== */
  const RU = [
    makeUnit('a-', $('#wrap-a'), $('#hold-a'), $('#bub-a')),
    makeUnit('b-', $('#wrap-b'), $('#hold-b'), $('#bub-b')),
  ];
  RU.forEach((U, i) => { U.slot = $$('.slot')[i]; U.ticket = U.slot.querySelector('.ticket'); });

  const NAMES = ['Brenda', 'Kev', 'Tasha', 'Raj', 'Linda', 'Marco', 'Dee', 'Priya', 'Stan', 'Jo', 'Bao', 'Nell', 'Otis', 'Fern', 'Hank', 'Ivy', 'Rosa', 'Trev', 'Mo', 'Gwen'];
  const SKIN = ['#f9d5b4', '#e8b48a', '#c98d5e', '#8d5a3b', '#5e3b26', '#ffd9c2'];
  const HAIR = ['#1d1a2f', '#6b3e1e', '#e09b1a', '#d62828', '#7b5cff', '#2ec4b6', '#ff4fa3', '#9aa5ad'];
  const SHIRT = ['#ff4fa3', '#4cc9f0', '#9be564', '#ffd23f', '#7b5cff', '#ff7b39', '#2ec4b6'];

  function faceSVG(c, mood) {
    const { skin, hair, shirt, style } = c.look;
    const hairPath = c.gary
      ? `<path d="M22 40 Q22 30 28 28 M78 40 Q78 30 72 28" stroke="${hair}" stroke-width="6" fill="none" stroke-linecap="round"/>`
      : [`<path d="M20 44 Q18 14 50 14 Q82 14 80 44 Q70 26 50 28 Q30 26 20 44 Z" fill="${hair}" ${S}/>`,
        `<path d="M18 50 Q14 12 50 12 Q86 12 82 50 L82 70 L74 70 L72 36 Q50 28 28 36 L26 70 L18 70 Z" fill="${hair}" ${S}/>`,
        `<circle cx="50" cy="14" r="10" fill="${hair}" ${S}/><path d="M22 40 Q24 20 50 20 Q76 20 78 40 Q64 28 50 30 Q36 28 22 40 Z" fill="${hair}" ${S}/>`,
        `<path d="M24 34 l4 -14 l6 10 l6 -14 l6 12 l6 -14 l6 12 l6 -10 l4 16 Z" fill="${hair}" ${S}/>`][style];
    const mouth = mood === 'happy' ? `<path d="M40 60 Q50 70 60 60" fill="none" ${S}/>`
      : mood === 'ok' ? `<path d="M41 63 H59" ${S}/>`
      : `<path d="M40 66 Q50 56 60 66" fill="none" ${S}/>`;
    const brows = mood === 'mad' ? `<path d="M34 40 l10 4 M66 40 l-10 4" ${S}/>` : '';
    const extra = c.gary ? `<circle cx="40" cy="48" r="8" fill="none" ${S}/><circle cx="60" cy="48" r="8" fill="none" ${S}/><path d="M48 48 h4" ${S}/><path d="M38 58 Q50 54 62 58 Q56 62 50 59 Q44 62 38 58 Z" fill="#6b3e1e" ${S}/>` : '';
    const steam = mood === 'mad' ? `<path class="steam" d="M16 22 q-4 -6 0 -12 M84 22 q4 -6 0 -12" fill="none" stroke="#d62828" stroke-width="3" stroke-linecap="round"/>` : '';
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><g filter="url(#wobble)">
      <path d="M18 100 Q20 78 50 78 Q80 78 82 100 Z" fill="${shirt}" ${S}/>
      <circle cx="50" cy="48" r="30" fill="${skin}" ${S}/>${hairPath}
      <circle cx="40" cy="48" r="3.2" fill="${INK}"/><circle cx="60" cy="48" r="3.2" fill="${INK}"/>${brows}${mouth}${extra}
      ${mood === 'mad' ? '<circle cx="32" cy="58" r="4" fill="#ff6b6b" opacity=".7"/><circle cx="68" cy="58" r="4" fill="#ff6b6b" opacity=".7"/>' : ''}${steam}
    </g></svg>`;
  }

  let custId = 0;
  function makeCustomer(gary = false) {
    const L = G.level;
    let food;
    if (gary) food = Math.random() < .75 ? pick(FORBIDDEN) : pick(G.pool);
    else food = Math.random() < .15 ? pick(FORBIDDEN) : pick(G.pool);
    const max = Math.max(18, 36 - L * 2.5) * (gary ? .8 : 1);
    return {
      id: ++custId, gary, food, name: gary ? 'Gary' : pick(NAMES), patience: max, max,
      look: gary ? { skin: '#f9d5b4', hair: '#9aa5ad', shirt: '#9be564', style: 0 }
        : { skin: pick(SKIN), hair: pick(HAIR), shirt: pick(SHIRT), style: Math.floor(Math.random() * 4) },
    };
  }

  function startRush(level) {
    const cap = [0, 22, 30, 99, 99, 99, 99][level];
    const n = 5 + level;
    Object.assign(G, {
      pool: FOODS.filter(f => f.t <= cap), now: 0, paused: true, over: false, lastTs: performance.now(),
      queue: [], spawnLeft: n, total: n, served: 0, nextArrival: 0, lastGood: -9, angry: 0,
      garyAt: level >= 2 && Math.random() < .5 + level * .1 ? rand(12, 35) : null,
    });
    G.queue.push(makeCustomer(), makeCustomer()); G.spawnLeft -= 2;
    G.nextArrival = rand(4, 6);
    RU.forEach((U, i) => {
      unitLoad(U, null); U.cust = null; U.broken = 0; U.bubbles.innerHTML = '';
      U.badClock = (level >= 3 && i === 0) || level >= 5;
      U.disp.textContent = U.badClock ? '--:--' : '0:00';
      renderSlot(U);
    });
    $('#rush-pill').textContent = `🍱 Lv ${level}`;
    $('#rush-msg').textContent = level === 1 ? 'Tap an empty microwave to load the next order.' : '';
    renderQueue(); renderRushTop();
    show('rush');
    G.raf = requestAnimationFrame(rushTick);
  }
  function stopRushLoop() { if (G && G.mode === 'rush') { G.over = true; cancelAnimationFrame(G.raf); } SFX.humStop(); }

  function renderRushTop() {
    $('#rush-score').textContent = G.score;
    $('#rush-count').textContent = `${G.results.length}/${G.total}`;
  }

  function moodOf(c) { const k = c.patience / c.max; return k > .55 ? 'happy' : k > .25 ? 'ok' : 'mad'; }

  function renderQueue() {
    const shown = G.queue.slice(0, 4), extra = G.queue.length - shown.length;
    $('#queue').innerHTML = shown.map((c, i) => {
      const m = moodOf(c); c.mood = m;
      return `<div class="cust ${i === 0 ? 'front' : ''} ${c.gary ? 'gary' : ''}" data-id="${c.id}">
        ${i === 0 ? `<span class="tag">${c.gary ? 'CUT IN LINE!' : 'NEXT'}</span>` : ''}
        <div class="face">${faceSVG(c, m)}</div>
        <div class="cname">${c.name}</div>
        <div class="fmini">${foodSVG(c.food)}</div>
        <div class="fname">${c.food.name}</div>
        <div class="tt">${fmt(c.food.t)}</div>
        <div class="pat"><i style="width:${Math.max(0, c.patience / c.max * 100)}%"></i></div>
      </div>`;
    }).join('') + (extra > 0 ? `<div class="more">+${extra}</div>` : '') +
      (!G.queue.length ? `<div class="empty-q">${G.spawnLeft || G.garyAt !== null ? 'Waiting for the next coworker…' : 'Nobody left in line!'}</div>` : '');
    $('#btn-rnope').disabled = !G.queue.length;
    G.qDirty = false;
  }

  function updateQueueBars() {
    for (const c of G.queue.slice(0, 4)) {
      const el = $(`.cust[data-id="${c.id}"]`); if (!el) continue;
      el.querySelector('.pat i').style.width = Math.max(0, c.patience / c.max * 100) + '%';
      const m = moodOf(c);
      if (m !== c.mood) { c.mood = m; el.querySelector('.face').innerHTML = faceSVG(c, m); el.classList.toggle('mad', m === 'mad'); }
    }
  }

  function renderSlot(U) {
    const t = U.ticket;
    U.slot.classList.toggle('busy', U.cooking);
    U.slot.classList.toggle('broken', U.broken > 0);
    if (U.broken > 0) {
      t.innerHTML = `<div class="tk-top">🔧 Resetting…</div><div class="big">${Math.ceil(U.broken)}</div>`;
    } else if (U.cooking) {
      t.innerHTML = `<div class="tk-top">${U.cust.name}'s ${U.food.name}</div>
        <div class="tk-row"><span class="goal">🎯 ${fmt(U.food.t)}</span><span class="big" id="${U.p}big">${U.disp.textContent}</span></div>
        <div class="tk-hint">tap to STOP</div>`;
    } else {
      t.innerHTML = G.queue.length ? `<div class="tk-top">Empty</div><div class="tk-load">TAP TO LOAD</div>`
        : `<div class="tk-top">Empty</div><div class="tk-hint">waiting for orders…</div>`;
    }
  }

  function rushTick(ts) {
    if (!G || G.mode !== 'rush' || G.over) return;
    const dt = Math.min(.1, (ts - G.lastTs) / 1000); G.lastTs = ts;
    if (!G.paused && $('#modal').hidden) {
      G.now += dt;
      // new coworkers wander in
      if (G.spawnLeft > 0 && G.now >= G.nextArrival && G.queue.length < 6) {
        G.queue.push(makeCustomer()); G.spawnLeft--; G.qDirty = true; SFX.bell();
        const L = G.level;
        G.nextArrival = G.now + rand(5.5 - L * .35, 8 - L * .5);
      }
      // Gary cuts the line
      if (G.garyAt !== null && G.now >= G.garyAt) {
        G.queue.unshift(makeCustomer(true)); G.total++; G.garyAt = null; G.qDirty = true;
        $('#rush-msg').textContent = '🙄 Gary just cut the line. Of course he did.'; SFX.bonk(); buzz(40);
      }
      // patience drains
      for (const c of G.queue) c.patience -= dt;
      for (const c of G.queue.filter(c => c.patience <= 0)) {
        G.queue.splice(G.queue.indexOf(c), 1); G.qDirty = true; G.angry++;
        const res = judge(c.food, { type: 'angry' }, { quiet: true, name: c.name });
        G.results.push(res); SFX.bonk(); buzz(60);
        $('#rush-msg').textContent = `😤 ${c.name} got tired of waiting and left.`;
      }
      // microwaves
      for (const U of RU) {
        if (U.broken > 0) {
          const before = Math.ceil(U.broken); U.broken = Math.max(0, U.broken - dt);
          if (Math.ceil(U.broken) !== before) renderSlot(U);
        }
        if (U.cooking) {
          const el = G.now - U.t0, ddt = el - U.el; U.el = el;
          U.disp.textContent = U.badClock ? (Math.random() < .15 ? pick(GARBAGE) : U.disp.textContent) : fmt(el);
          const big = $('#' + U.p + 'big'); if (big) big.textContent = U.disp.textContent;
          if (unitTick(U, el, ddt) === 'auto') rushServe(U, true);
        }
      }
      if (G.qDirty) { renderQueue(); RU.forEach(U => { if (!U.cooking && !U.broken) renderSlot(U); }); }
      else updateQueueBars();
      renderRushTop();
      if (!G.spawnLeft && G.garyAt === null && !G.queue.length && !RU.some(U => U.cooking)) {
        G.over = true; SFX.humStop();
        const shift = G;
        setTimeout(() => { if (G === shift) endShift(); }, 900);
        return;
      }
    }
    G.raf = requestAnimationFrame(rushTick);
  }

  function humSync() { if (RU.some(U => U.cooking)) SFX.humStart(); else SFX.humStop(); }

  function slotTap(U) {
    if (!G || G.mode !== 'rush' || G.paused || G.over || !$('#modal').hidden) return;
    SFX.init();
    if (U.broken > 0) { bubble(U, '🔧 still resetting…'); return; }
    if (U.cooking) { rushServe(U, false); return; }
    const c = G.queue.shift();
    if (!c) { bubble(U, 'nobody in line'); return; }
    G.qDirty = true;
    U.cust = c; unitLoad(U, c.food); unitStart(U, G.now);
    U.disp.textContent = U.badClock ? pick(GARBAGE) : '0:00';
    SFX.beep(); buzz(15); humSync(); renderSlot(U);
    $('#rush-msg').textContent = '';
  }

  function rushServe(U, auto) {
    const c = U.cust, f = U.food, el = auto ? U.el : G.now - U.t0;
    unitStop(U); humSync();
    const res = judge(f, { type: 'cook', el, auto }, { quiet: true, mode: 'rush' });
    res.cust = c;
    G.results.push(res); G.score += res.points; G.served++;
    if (res.kind === 'boom') {
      U.broken = 4;
      $('#rush-msg').innerHTML = `<b>${res.grade}</b> ${f.name}: ${f.reason}`;
    } else {
      SFX.shortDing();
      const d = Math.abs(res.pct - 100);
      if (d <= 10) { if (G.now - G.lastGood <= 2) unlock('juggler'); G.lastGood = G.now; }
      bubble(U, `+${res.points} · ${Math.round(res.pct)}% ${res.grade}`, d <= 10 ? 'pop' : d <= 30 ? '' : 'zap');
    }
    U.food = null; U.cust = null; U.spin.innerHTML = '';
    U.disp.textContent = U.badClock ? '--:--' : 'DING';
    renderSlot(U); renderRushTop();
  }

  function rushNope() {
    if (!G || G.mode !== 'rush' || G.paused || G.over || !$('#modal').hidden) return;
    const c = G.queue.shift(); if (!c) return;
    SFX.click(); G.qDirty = true;
    const res = judge(c.food, { type: 'nope' }, { quiet: true, gary: c.gary });
    res.cust = c; G.results.push(res); G.score += res.points;
    $('#rush-msg').innerHTML = c.food.forbidden
      ? `✅ <b>+50</b> Nice! ${c.food.name}: ${c.food.reason}`
      : `🗑️ That was a perfectly good ${c.food.name.toLowerCase()}. ${c.name} is sad.`;
    renderRushTop();
  }

  /* ---- shift summary ---- */
  function endShift() {
    const s = G.score, per = G.results.length || 1;
    const stars = s >= per * 85 ? 3 : s >= per * 65 ? 2 : s >= per * 40 ? 1 : 0;
    save.stats.shifts++;
    unlock('shift');
    if (G.mode === 'clock' && s >= 450) unlock('fivestar');
    if (G.mode === 'rush' && G.angry === 0) unlock('service');
    if (G.mode === 'rush' && stars === 3) unlock('rushhero');
    if (save.stats.shifts >= 10) unlock('regular');
    const prevBest = save.stats.best[G.mode], newBest = s > prevBest;
    if (newBest) save.stats.best[G.mode] = s;
    let lvl = null;
    if (stars >= 1 && save.stats.level[G.mode] < 6) {
      lvl = ++save.stats.level[G.mode];
      if (lvl === 6) unlock('maxlevel');
    }
    persist();
    const ranks = ['Fire Hazard', 'Break Room Rookie', 'Reheat Specialist', 'Microwave Legend'];
    const rows = G.results.map(r => {
      const sub = r.kind === 'cook' ? `${Math.round(r.pct)}% · ${r.grade}` : r.grade;
      const who = r.cust ? `<small class="who">for ${r.cust.name}</small>` : '';
      return `<div class="sum-row"><div class="mini">${r.kind === 'cook' && r.state === 'perfect' ? foodSVG(r.food) : resultArt(r)}</div>
        <div class="nm">${r.food.name}${who}<small>${sub}</small></div><div class="pts">+${r.points}</div></div>`;
    }).join('');
    const ach = G.newAch.map(id => ACH.find(a => a.id === id)).filter(Boolean);
    const need = Math.round(per * 40);
    $('#summary').innerHTML = `
      <div class="sum-head">
        <h2>Shift over!</h2>
        <div class="stars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${.2 + i * .25}s">★</span>`).join('')}</div>
        <div class="big-score">${s}</div>
        <div>${ranks[stars]}${G.mode === 'rush' && G.angry ? ` · ${G.angry} stormed off 😤` : ''}</div>
        ${newBest && s > 0 ? '<div class="badge">NEW BEST!</div>' : ''}
      </div>
      <div class="sum-list">${rows}</div>
      ${lvl ? `<div class="lvl-up"><b>${MODES[G.mode].icon} Level ${lvl} unlocked!</b>${LEVEL_TEXT[G.mode][lvl]}</div>`
        : stars === 0 ? `<div class="lvl-up" style="background:#ffe1e1"><b>No stars this time</b>Score ${need}+ to level up.</div>` : ''}
      ${ach.length ? `<div class="new-ach">${ach.map(a => `<span>${a.icon} ${a.name}</span>`).join('')}</div>` : ''}
      <div class="sum-btns">
        <button class="btn c-lime" id="btn-again">Another shift</button>
        <button class="btn c-white" id="btn-menu">Menu</button>
      </div>`;
    const mode = G.mode;
    $('#btn-again').onclick = () => startShift(mode);
    $('#btn-menu').onclick = () => { SFX.click(); G = null; show('title'); };
    show('summary');
    if (stars >= 2) setTimeout(() => SFX.yay(), 300);
  }

  /* ---- fridge ---- */
  renderers.fridge = () => {
    const known = FOODS.filter(f => save.fridge[f.id]).length;
    $('#fridge-count').textContent = `${known} / ${FOODS.length} foods discovered. Every food lands here with its perfect cook time.`;
    $('#fridge-grid').innerHTML = FOODS.map(f => {
      const e = save.fridge[f.id];
      if (!e) return `<div class="fcard locked"><div class="art">${foodSVG(f)}</div><b>???</b><small>Not cooked yet</small></div>`;
      const best = e.best !== null ? `<br><small>Best: ${Math.round(e.best)}%</small>` : '';
      return `<div class="fcard"><div class="art">${foodSVG(f)}</div><b>${f.name}</b><span class="time">⏱ ${fmt(f.t)}</span>${best}<br><small>${e.n ? `Cooked ×${e.n}` : 'Thrown away 🗑️'}</small></div>`;
    }).join('');
    const nk = FORBIDDEN.filter(f => save.fridge[f.id]).length;
    $('#nope-count').textContent = `${nk} / ${FORBIDDEN.length} found`;
    $('#nope-grid').innerHTML = FORBIDDEN.map(f => {
      const e = save.fridge[f.id];
      if (!e) return `<div class="fcard locked"><div class="art">${foodSVG(f)}</div><b>???</b><small>Not found yet</small></div>`;
      return `<div class="fcard danger"><div class="art">${foodSVG(f)}</div><b>${f.name}</b><small>${f.reason}</small>${e.noped ? '<br><span class="time">✅ NOPE\'d</span>' : ''}</div>`;
    }).join('');
  };

  /* ---- trophies ---- */
  renderers.trophies = () => {
    const n = ACH.filter(a => save.ach[a.id]).length;
    $('#trophy-count').textContent = `${n} / ${ACH.length} unlocked`;
    $('#trophy-list').innerHTML = ACH.map(a => `<div class="trophy ${save.ach[a.id] ? '' : 'locked'}">
      <div class="ti">${a.icon}</div><div><b>${a.name}</b><small>${a.desc}</small></div></div>`).join('');
  };

  /* ---- settings ---- */
  renderers.settings = () => {
    $('#set-sound').checked = save.sound; $('#set-haptics').checked = save.haptics;
    const st = save.stats;
    $('#stats').innerHTML = `Shifts worked: <b>${st.shifts}</b><br>Dishes served: <b>${st.dishes}</b><br>PERFECTs: <b>${st.perfects}</b><br>Best streak: <b>${st.bestStreak}</b><br>Disasters prevented: <b>${st.safe}</b><br>Best ⏰ ${st.best.clock} · Best 🍱 ${st.best.rush}`;
  };
  $('#set-sound').onchange = e => { save.sound = e.target.checked; persist(); if (save.sound) { SFX.init(); SFX.beep(); } else SFX.humStop(); };
  $('#set-haptics').onchange = e => { save.haptics = e.target.checked; persist(); buzz(30); };
  $('#btn-reset').onclick = () => {
    if (!confirm('Reset ALL progress, levels, trophies and the Fridge? This cannot be undone.')) return;
    const keep = { sound: save.sound, haptics: save.haptics };
    save = Object.assign(fresh(), keep); persist(); renderers.settings();
  };

  /* ================= INPUT ================= */
  $$('[data-mode]').forEach(b => b.addEventListener('click', () => startShift(b.dataset.mode)));
  $$('[data-go]').forEach(b => b.addEventListener('click', () => { SFX.init(); SFX.click(); show(b.dataset.go); }));
  // pointerdown (not click) so START/STOP fire the instant your finger lands — this is a timing game
  goBtn.addEventListener('pointerdown', e => { e.preventDefault(); onGo(); });
  nopeBtn.addEventListener('click', refuse);
  RU.forEach(U => U.slot.addEventListener('pointerdown', e => { e.preventDefault(); slotTap(U); }));
  $('#btn-rnope').addEventListener('click', rushNope);

  function quit() {
    const fresh = G && !G.results.length && (G.mode === 'rush' ? G.paused || !RU.some(U => U.cooking) && G.now < 1 : !G.cooking);
    if (!fresh && !confirm('Abandon this shift? Your progress on it will be lost.')) return;
    if (G && G.mode === 'clock' && G.cooking) { G.cooking = false; cancelAnimationFrame(G.raf); unitStop(CU); }
    if (G && G.mode === 'rush') { RU.forEach(unitStop); stopRushLoop(); }
    SFX.humStop(); G = null; modalClose(); show('title');
  }
  $('#btn-quit').addEventListener('click', quit);
  $('#btn-rquit').addEventListener('click', quit);

  document.addEventListener('keydown', e => {
    const inClock = $('#scr-game').classList.contains('active'), inRush = $('#scr-rush').classList.contains('active');
    if (!inClock && !inRush) return;
    if (!$('#modal').hidden) {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); const b = $('#btn-next') || $('#btn-clockin'); if (b && !e.repeat) b.click(); }
      return;
    }
    if (e.repeat) return;
    if (inClock) {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); onGo(); }
      else if (e.key === 'n' || e.key === 'N') refuse();
    } else {
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') slotTap(RU[0]);
      else if (e.key === 'l' || e.key === 'L' || e.key === 'ArrowRight') slotTap(RU[1]);
      else if (e.key === 'n' || e.key === 'N') rushNope();
    }
  });
  document.addEventListener('contextmenu', e => { if (e.target.closest('.controls, .twin')) e.preventDefault(); });
  // stop the hum if the app gets backgrounded mid-cook
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) SFX.humStop();
    else if (G && (G.mode === 'clock' ? G.cooking : RU.some(U => U.cooking))) SFX.humStart();
  });

  /* ================= DOODLE LINE-BOIL ================= */
  if (!reduced) {
    const turb = $('#wobble feTurbulence'); let seed = 1;
    setInterval(() => { seed = seed % 3 + 1; turb.setAttribute('seed', seed); }, 160);
  }

  // dev-only peek hook for local testing
  if (location.hostname === 'localhost') window.__mw = { get G() { return G; }, setupDish: () => setupDish(), makeCustomer, RU };

  /* ================= PWA ================= */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadController = !!navigator.serviceWorker.controller;
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    // a new version was installed: reload into it, but never in the middle of a shift
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !G) location.reload(); });
  }
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; $('#btn-install').hidden = false; });
  $('#btn-install').addEventListener('click', async () => {
    if (!deferredInstall) return;
    deferredInstall.prompt(); await deferredInstall.userChoice.catch(() => {});
    deferredInstall = null; $('#btn-install').hidden = true;
  });
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone) $('#ios-hint').hidden = false;
})();
