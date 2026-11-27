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
      level: { clock: 1, dirty: 1 }, best: { clock: 0, dirty: 0 } } });
  let save;
  try { save = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { save = fresh(); }
  save.stats = Object.assign(fresh().stats, save.stats || {});
  save.stats.level = Object.assign({ clock: 1, dirty: 1 }, save.stats.level);
  save.stats.best = Object.assign({ clock: 0, dirty: 0 }, save.stats.best);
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
      pop() { noise(.05, rand(900, 2000), 2.5, .6); },
      zap() { noise(.07, rand(3000, 6500), 1, .35); tone(rand(70, 180), .05, 'sawtooth', .07); },
      boom() { noise(1, 380, .7, 1, 0, 'lowpass'); tone(110, .7, 'sine', .45, 0, 35); },
      squeak() { tone(900, .12, 'triangle', .1, 0, 1500); tone(1400, .12, 'triangle', .1, .14, 800); tone(950, .12, 'triangle', .08, .28, 1600); },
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
    { id: 'fivestar', icon: '🏆', name: 'Five-Star Microwaver', desc: 'Score 450+ in a single shift.' },
    { id: 'internal', icon: '⏱️', name: 'Internal Clock', desc: 'Five PERFECTs in Broken Clock mode.' },
    { id: 'trust', icon: '🤨', name: 'Trust Issues', desc: "PERFECT while Gary's 'fixed' clock was lying." },
    { id: 'nose', icon: '👃', name: 'The Nose Knows', desc: 'PERFECT in Dirty Window without wiping.' },
    { id: 'popcorn', icon: '🍿', name: 'Popcorn Whisperer', desc: 'PERFECT popcorn. Listen to the pops.' },
    { id: 'butter', icon: '🧈', name: 'Butter Fingers', desc: 'Soften the butter to 90–110%. It only takes 4 seconds.' },
    { id: 'safety', icon: '🦺', name: 'Safety Inspector', desc: 'NOPE five things that should never be microwaved.' },
    { id: 'fireworks', icon: '🎆', name: 'Fireworks Show', desc: 'Microwave something metal. Oops.' },
    { id: 'eggsplosion', icon: '🥚', name: 'Egg-splosion', desc: 'You know what you did.' },
    { id: 'wasteful', icon: '🗑️', name: 'Wasteful', desc: 'NOPE a perfectly good food.' },
    { id: 'popsicle', icon: '🧊', name: 'Popsicle', desc: 'Serve something under 30% cooked.' },
    { id: 'lukewarm', icon: '😐', name: 'Lukewarm Larry', desc: 'Land between 49% and 51%. Exactly mediocre.' },
    { id: 'charcoal', icon: '⚫', name: 'Charcoal Artist', desc: 'Cook something past 180%.' },
    { id: 'firedept', icon: '🚒', name: 'Call the Fire Dept', desc: 'Let the smoke alarm end a dish for you.' },
    { id: 'fish', icon: '🐟', name: 'Office Criminal', desc: 'Microwave fish in the break room.' },
    { id: 'impatient', icon: '💨', name: 'Impatient', desc: 'Stop the microwave within 1 second.' },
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
    const nums = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const x = 275 + c * 23, y = 100 + r * 25, n = nums[r * 3 + c];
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
      <g id="${p}food" transform="translate(133 104) scale(1.45) translate(-50 -58)"><g class="mw-spin" id="${p}spin"></g></g>
      <g class="mw-sparks" fill="none" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">
        <path d="M60 58 L84 80 L72 86 L98 112"/><path d="M200 48 L176 74 L190 80 L164 106"/>
        <path d="M110 150 L134 126 L124 120 L150 98"/><path d="M214 150 L222 126 L208 124 L222 100"/>
        <path d="M52 140 L66 126 L58 120 L74 108"/>
      </g>
      <g class="mw-grime">
        <rect x="30" y="36" width="206" height="150" fill="#6f5c3b" opacity=".88"/>
        <ellipse cx="78" cy="78" rx="52" ry="34" fill="#54452a" opacity=".85"/>
        <ellipse cx="182" cy="140" rx="62" ry="32" fill="#836c45" opacity=".9"/>
        <ellipse cx="176" cy="68" rx="42" ry="22" fill="#9b8255" opacity=".75"/>
        <circle cx="112" cy="152" r="19" fill="#b5462f" opacity=".7"/><circle cx="125" cy="140" r="6" fill="#b5462f" opacity=".7"/>
        <circle cx="206" cy="98" r="11" fill="#d9a441" opacity=".75"/><circle cx="60" cy="118" r="7" fill="#d9a441" opacity=".6"/>
        <g fill="none" stroke="#c2ad83" stroke-width="1.8" opacity=".85">
          <ellipse cx="64" cy="150" rx="9" ry="12"/><ellipse cx="64" cy="150" rx="6" ry="8"/><ellipse cx="64" cy="150" rx="3" ry="4"/>
          <ellipse cx="214" cy="62" rx="8" ry="11"/><ellipse cx="214" cy="62" rx="5" ry="7"/><ellipse cx="214" cy="62" rx="2" ry="3"/>
        </g>
        <text x="96" y="114" transform="rotate(-8 120 110)" font-family="Gochi Hand, cursive" font-size="26" fill="#c9b48a" opacity=".9">wash me</text>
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

  // st: food state or 'plain' | 'zap' | 'splat'
  function foodSVG(f, pct = 0, st = 'plain') {
    const filt = { ice: 'fFrozen', frozen: 'fFrozen', over: 'fToasty', burnt: 'fBurnt', fire: 'fBurnt', zap: 'fToasty' }[st];
    const body = st === 'splat' ? EGG_SPLAT : f.draw(st === 'plain' ? 0 : pct);
    return `<svg viewBox="-8 -12 116 116" class="food-svg" aria-hidden="true"><g filter="url(#wobble)"><g${filt ? ` filter="url(#${filt})"` : ''}>${body}</g>${overlay(st)}</g></svg>`;
  }

  const LINES = {
    ice: ['The {f} is now a hockey puck.', 'Still frozen solid. Your dentist sends thanks.', 'You could ice skate on this {f}.'],
    frozen: ['Hot outside, iceberg inside.', 'The middle is still in a different season.', 'Your {f} is wearing a winter coat.'],
    cool: ['Lukewarm. Edible. Sad.', 'Almost! The center is shy.', 'Room temperature-ish. Meh.'],
    perfect: ["Chef's kiss. 💋", 'Restaurant quality (gas station restaurant).', 'Your {f} has never been happier.', 'Steamy, dreamy, perfect.', 'The break room applauds.'],
    over: ['A little crispy around the edges.', 'Slightly rubbery. Still counts.', 'Toasty! Some people like that.', 'The edges are now croutons.'],
    burnt: ["That's charcoal now.", 'The {f} has seen things.', "It's crunchy in ways it shouldn't be."],
    fire: ['THE {f} IS ON FIRE.', 'Someone pulled the fire alarm. It was you.', 'Gary is filming this for his story.'],
  };

  /* ================= SCREENS ================= */
  let G = null; // the current shift
  const MODES = { clock: { name: 'Broken Clock', icon: '⏰' }, dirty: { name: 'Dirty Window', icon: '🧽' } };
  const LEVEL_TEXT = {
    clock: { 1: 'The clock is dead. Read the label and count in your head.', 2: 'The display now shows pure nonsense. Ignore it.',
      3: 'Gary "fixed" the clock. When you see 🔧, it might be lying.', 4: 'Bigger, longer meals have joined the menu.',
      5: 'Gary is "fixing" things more often.', 6: 'Gary bought a toolbox. Trust no one.' },
    dirty: { 1: "Can't see a thing. Read the clues, sniff, listen. The clock works!", 2: 'Your nose is a little stuffy. Clues get fuzzier.',
      3: 'The clues are getting unreliable.', 4: 'Your nose is basically a guess generator now.',
      5: 'The whole break room smells. Trust your gut.', 6: 'Pure instinct. Good luck.' },
  };
  const NOISE = [0, 5, 9, 13, 17, 21, 25];

  const renderers = {};
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'scr-' + id));
    window.scrollTo(0, 0);
    if (renderers[id]) renderers[id]();
  }

  /* ---- title ---- */
  $('#title-art').innerHTML = microwaveSVG('t-');
  $('#t-spin').innerHTML = FOODS[0].draw();
  $('#title-art').classList.add('cooking');
  $('#t-display').textContent = '?:??';
  renderers.title = () => {
    for (const m of ['clock', 'dirty']) {
      $('#meta-' + m).textContent = `Lv ${save.stats.level[m]} · Best ${save.stats.best[m]}`;
    }
    // rotate the food in the title microwave
    $('#t-spin').innerHTML = pick(FOODS).draw(100);
  };
  renderers.title();

  /* ---- game screen setup ---- */
  $('#mw-holder').innerHTML = microwaveSVG('g-');
  const wrap = $('#mw-wrap'), disp = $('#g-display'), goBtn = $('#btn-go'), nopeBtn = $('#btn-nope'), wipeBtn = $('#btn-wipe');

  function modalOpen(html) { $('#sheet').innerHTML = html; $('#modal').hidden = false; $('#sheet').scrollTop = 0; }
  function modalClose() { $('#modal').hidden = true; }

  function startShift(mode) {
    SFX.init(); SFX.click();
    const level = save.stats.level[mode];
    let pool = FOODS;
    if (mode === 'clock') { const cap = [0, 16, 22, 30, 99, 99, 99][level]; pool = FOODS.filter(f => f.t <= cap); }
    const dishes = shuffle(pool).slice(0, 5);
    if (Math.random() < (level === 1 ? .4 : .55)) dishes[1 + Math.floor(Math.random() * 4)] = pick(FORBIDDEN);
    G = { mode, level, dishes, i: 0, score: 0, results: [], newAch: [], perfects: 0, cooking: false, done: true };
    if (new Date().getHours() < 4) unlock('nightowl');
    show('game');
    $('#mode-pill').textContent = `${MODES[mode].icon} Lv ${level}`;
    setupDish();
    // intro card
    modalOpen(`<div class="intro-ico">${MODES[mode].icon}</div><h2>${MODES[mode].name} · Lv ${level}</h2>
      <p>${LEVEL_TEXT[mode][level]}</p>
      <p style="font-size:16px;opacity:.75">5 dishes. Aim for 100%. Hit <b>NOPE</b> on anything that shouldn't be microwaved.</p>
      <button class="btn big c-lime" id="btn-clockin">Clock in ▸</button>`);
    $('#btn-clockin').onclick = () => { SFX.init(); SFX.click(); modalClose(); };
  }

  function renderTop() {
    $('#score').textContent = G.score;
    $('#dots').innerHTML = G.dishes.map((_, i) => {
      const r = G.results[i];
      let c = i === G.i && !r ? 'now' : '';
      if (r) c = r.kind === 'safe' ? 'safe' : r.kind === 'waste' ? 'waste' : r.kind === 'boom' ? 'bad'
        : (d => d <= 2 ? 'gold' : d <= 10 ? 'good' : d <= 30 ? 'meh' : 'bad')(Math.abs(r.pct - 100));
      return `<span class="dot ${c}"></span>`;
    }).join('');
  }

  const WEIGHT = ['', 'feathery', 'light-ish', 'hefty', 'HEAVY'];
  function renderCard() {
    const f = G.food;
    if (G.mode === 'clock') {
      const stripe = ['#ff4fa3', '#4cc9f0', '#9be564', '#ffd23f', '#7b5cff', '#ff7b39'][G.i % 6];
      $('#card').innerHTML = `<div class="label" style="--stripe:${stripe}">
        <div class="lbl-name">${f.name}</div>
        <div class="lbl-inst">Microwave on HIGH for <b>${fmt(f.t)}</b></div>
        <div class="lbl-note">${f.note}</div>
        ${G.lying ? '<div class="lbl-warn">🔧 Gary “fixed” the clock today.</div>' : ''}
      </div>`;
    } else {
      const bars = '▮'.repeat(f.weight) + '▯'.repeat(4 - f.weight);
      $('#card').innerHTML = `<div class="label mystery">
        <div class="lbl-name">${G.wiped ? `It's… ${f.name}!` : `Mystery Leftover #${G.i + 1}`}</div>
        <div class="clues">
          <span><b>⚖️ weight</b><span class="wbars">${bars}</span> ${WEIGHT[f.weight]}</span>
          <span><b>🔷 shape</b>${f.shape}</span>
          <span><b>👃 sniff</b>${f.smell}</span>
          <span><b>🫨 shake it</b>${f.shake}</span>
        </div>
      </div>`;
    }
  }

  function setGo(label, stop) { goBtn.textContent = label; goBtn.classList.toggle('stop', !!stop); }

  const GARBAGE = ['8:88', 'E:RR', '?:??', '0:0?', 'H:3L', 'P:!!', '9:-3', '88:88', 'NO', 'lol', '1:6Ω', '∞:00', '_:_', 'b0rk', '4:04', 'oops', '7:7?', '-:--', 'HI:)', 'BEEF', ':(', '0:00', '2:61', 'w:at'];
  function displayText(el) {
    if (G.mode === 'dirty') return fmt(el);
    if (G.lying) return fmt(el * G.rate);
    if (G.level === 1) return Math.floor(performance.now() / 600) % 2 ? '--:--' : '';
    return pick(GARBAGE);
  }
  // the junk display ticks on its own
  setInterval(() => {
    if (!G || G.mode !== 'clock' || G.lying || !$('#scr-game').classList.contains('active')) return;
    if (G.level >= 2 && Math.random() < .45) return; // jittery, irregular updates
    disp.textContent = displayText(0);
  }, 230);

  function setupDish() {
    const f = G.dishes[G.i];
    Object.assign(G, { food: f, cooking: false, done: false, wiped: false, lying: false, rate: 1, events: {}, el: 0 });
    if (G.mode === 'clock' && G.level >= 3) {
      const chance = [0, 0, 0, .35, .4, .55, .7][G.level];
      if (Math.random() < chance) {
        G.lying = true;
        const wild = G.level >= 6 ? .15 : 0;
        G.rate = Math.random() < .5 ? rand(.6 - wild, .8) : rand(1.25, 1.5 + wild);
      }
    }
    G.noise = G.mode === 'dirty' ? rand(-1, 1) * NOISE[G.level] : 0;
    renderTop(); renderCard();
    wrap.classList.remove('cooking', 'sparking', 'plasma', 'wiping');
    wrap.classList.toggle('dirty', G.mode === 'dirty');
    $('#g-spin').innerHTML = f.draw(0);
    const food = $('#g-food');
    if (G.mode === 'dirty') food.setAttribute('filter', 'url(#fBlur)'); else food.removeAttribute('filter');
    disp.textContent = G.mode === 'dirty' || G.lying ? '0:00' : displayText(0);
    setGo('START', false);
    goBtn.disabled = false; nopeBtn.disabled = false;
    $('.controls').classList.toggle('no-wipe', G.mode !== 'dirty'); wipeBtn.disabled = false;
    $('#bubbles').innerHTML = '';
    $('#hint').textContent = G.mode === 'clock'
      ? (G.i === 0 && G.level === 1 ? 'Press START, count in your head, press STOP. (Space bar works too.)' : 'Count carefully…')
      : (G.i === 0 && G.level === 1 ? 'Guess what it is, then cook it. Watch the bubbles for clues!' : 'Sniff. Listen. Guess.');
  }

  function bubble(text, cls = '') {
    const b = document.createElement('div');
    b.className = 'bub ' + cls; b.textContent = text;
    b.style.left = rand(4, cls === 'pop' ? 58 : 38) + '%';
    b.style.top = rand(2, 44) + '%';
    $('#bubbles').appendChild(b);
    setTimeout(() => b.remove(), cls === 'pop' ? 950 : 2500);
  }

  /* ---- cooking ---- */
  function onGo() {
    if (!G || G.done || !$('#modal').hidden) return;
    if (!G.cooking) startCook(); else stopCook(false);
  }

  function startCook() {
    SFX.init(); SFX.beep(); buzz(20);
    G.cooking = true; G.t0 = performance.now(); G.lastT = G.t0; G.nextClue = 1.1; G.sparked = false;
    wrap.classList.add('cooking');
    setGo('STOP', true); nopeBtn.disabled = true;
    SFX.humStart();
    G.raf = requestAnimationFrame(tick);
  }

  function tick(now) {
    if (!G || !G.cooking) return;
    const el = (now - G.t0) / 1000, dt = Math.min(.1, (now - G.lastT) / 1000);
    G.lastT = now; G.el = el;
    const f = G.food, pct = el / f.t * 100;
    if (G.mode === 'dirty' || G.lying) disp.textContent = displayText(el);
    if (f.forbidden) {
      if (forbiddenTick(el)) return;
    } else {
      if (f.id === 'popcorn') popcornTick(pct, dt);
      if (f.id === 'marshmallow' && pct > 70 && !G.events.mm && G.mode === 'dirty') { G.events.mm = 1; bubble("it's… growing?"); }
      if (G.mode === 'dirty' && el >= G.nextClue) { clue(pct); G.nextClue = el + rand(1.5, 2.3) + G.level * .25; }
      if (pct >= 320) { G.alarm = true; bubble('🚨 SMOKE ALARM 🚨', 'zap'); stopCook(true); return; }
    }
    G.raf = requestAnimationFrame(tick);
  }

  function popcornTick(pct, dt) {
    const rate = pct < 55 ? 0 : pct < 85 ? (pct - 55) / 30 * 7 : pct < 108 ? 9 : Math.max(.5, 9 - (pct - 108) / 5);
    if (Math.random() < rate * dt) { SFX.pop(); if (Math.random() < .45) bubble('POP!', 'pop'); }
  }

  // returns true if it ended the cook
  function forbiddenTick(el) {
    const f = G.food;
    if (f.kind === 'egg') {
      if (el > 1.2 && !G.events.wob) { G.events.wob = 1; bubble('*ominous wobbling*'); }
      if (el > 2.4) {
        SFX.boom(); buzz([90, 40, 160]);
        const fl = $('#flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
        bubble('💥 BOOM 💥', 'zap'); stopCook(true); return true;
      }
      return false;
    }
    if (el > .5) {
      if (!G.sparked) {
        G.sparked = true; wrap.classList.add('sparking');
        if (f.kind === 'plasma') wrap.classList.add('plasma');
        bubble(f.kind === 'plasma' ? '✨ PLASMA?! ✨' : '⚡ BZZZT ⚡', 'zap'); buzz([40, 30, 40, 30, 40]);
      }
      if (Math.random() < .3) SFX.zap();
    }
    if (el > 5) { bubble('*the breaker trips*'); stopCook(true); return true; }
    return false;
  }

  function clue(pct) {
    const f = G.food, p = pct + G.noise + rand(-4, 4);
    let list;
    if (p < 25) list = ['*hmmmmmm*', '…nothing yet', '*tink*', 'still cold vibes'];
    else if (p < 55) list = ['*faint crackle*', '*tick… tick*', 'the hum sounds hungry', `a faint whiff of ${f.smell}`];
    else if (p < 80) list = ['*sizzle*', `smells like ${f.smell}`, 'steam on the glass', 'getting warmer…'];
    else if (p < 95) list = ['*bubble bubble*', 'smells pretty good…', 'the grime is fogging up', '*happy sizzle*'];
    else if (p < 110) list = ['smells AMAZING', '*chef-level sizzle*', 'your stomach growls', '🤤🤤🤤'];
    else if (p < 145) list = ['smells… toasty?', '*angry sizzle*', 'a weird crackle', 'hmm, crispy smell'];
    else if (p < 210) list = ['is that smoke??', 'smells like a campfire', '*hiss* *POP*', 'someone coughs'];
    else list = ['🔥 smoke alarm chirps', 'everyone is staring', 'Gary is filming', '*crackle crackle*'];
    // at higher levels, sometimes the nose just gives up
    if (G.level >= 4 && Math.random() < .25) list = ['*hmm*', '…', '*mystery noises*'];
    bubble(pick(list));
  }

  function stopCook(auto) {
    if (!G.cooking) return;
    const el = auto ? G.el : (performance.now() - G.t0) / 1000;
    G.cooking = false; G.done = true; cancelAnimationFrame(G.raf);
    SFX.humStop();
    wrap.classList.remove('cooking', 'sparking', 'plasma');
    setGo('…', false); goBtn.disabled = true; nopeBtn.disabled = true; wipeBtn.disabled = true;
    if (!(G.food.forbidden && G.food.kind === 'egg')) SFX.ding();
    buzz(35);
    if (G.mode === 'clock') disp.textContent = 'DING';
    setTimeout(() => finishDish({ type: 'cook', el, auto }), 650);
  }

  function refuse() {
    if (!G || G.cooking || G.done || !$('#modal').hidden) return;
    G.done = true; SFX.click();
    goBtn.disabled = true; nopeBtn.disabled = true; wipeBtn.disabled = true;
    finishDish({ type: 'nope' });
  }

  function wipe() {
    if (!G || G.mode !== 'dirty' || G.wiped || G.done || !$('#modal').hidden) return;
    SFX.init(); SFX.squeak(); buzz(15);
    G.wiped = true; wipeBtn.disabled = true;
    wrap.classList.add('wiping'); $('#g-food').removeAttribute('filter');
    bubble('🧽 *squeak squeak*', 'wipe');
    renderCard();
    setTimeout(() => {
      if (!G || G.mode !== 'dirty') return;
      wrap.classList.remove('wiping');
      $('#g-food').setAttribute('filter', 'url(#fBlur)');
    }, 1700);
  }

  /* ---- results ---- */
  function finishDish(r) {
    const f = G.food, res = { food: f, kind: 'cook', points: 0, breakdown: [] };
    save.stats.dishes++;
    unlock('first');
    const fr = save.fridge[f.id] || (save.fridge[f.id] = { n: 0, best: null });

    if (r.type === 'nope') {
      if (f.forbidden) {
        Object.assign(res, { kind: 'safe', grade: 'SAFE!', points: 50, comment: `Good call. ${f.reason}` });
        res.breakdown.push(['Safety first!', 50]);
        save.stats.safe++; if (save.stats.safe >= 5) unlock('safety');
        fr.n++; SFX.yay();
      } else {
        Object.assign(res, { kind: 'waste', grade: 'WASTEFUL', points: 0, comment: `That was a perfectly good ${f.name.toLowerCase()}. Gary ate it out of the trash.` });
        save.stats.streak = 0; unlock('wasteful'); SFX.sad();
      }
    } else if (f.forbidden) {
      Object.assign(res, { kind: 'boom', el: r.el, grade: f.kind === 'egg' ? 'KABOOM!' : '⚡ ZAP! ⚡', points: 0, comment: f.reason });
      save.stats.streak = 0; fr.n++;
      unlock(f.kind === 'egg' ? 'eggsplosion' : 'fireworks');
      setTimeout(() => SFX.sad(), 300);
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
      if (G.wiped && pts > 0) { const w = Math.min(15, pts); pts -= w; res.breakdown.push(['Window peek', -w]); }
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
      if (G.mode === 'clock' && d <= 2) {
        save.stats.clockPerfects++; if (save.stats.clockPerfects >= 5) unlock('internal');
        if (G.lying) unlock('trust');
      }
      if (G.mode === 'dirty' && d <= 2 && !G.wiped) unlock('nose');
      if (r.el < 1) unlock('impatient');
      if (FOODS.every(x => save.fridge[x.id] && save.fridge[x.id].n > 0)) unlock('collector');
      if (d <= 10) SFX.yay(); else if (d > 40) setTimeout(() => SFX.sad(), 300);
    }
    G.score += res.points; G.results.push(res);
    persist(); renderTop(); showResult(res);
  }

  function showResult(res) {
    const f = res.food, last = G.i >= G.dishes.length - 1;
    let art, head = '', facts = '', color = '#1d1a2f';
    if (res.kind === 'cook') {
      art = foodSVG(f, res.pct, res.state);
      color = pctColor(res.pct);
      head = `<div class="res-pct" id="res-pct" style="color:${color}">0<small>% cooked</small></div>`;
      const you = res.el.toFixed(1), ideal = f.t.toFixed(1);
      if (G.mode === 'clock') {
        facts = `Target <b>${ideal}s</b> · You cooked <b>${you}s</b>` +
          (G.lying ? `<br>🔧 Gary's clock was running at <b>${G.rate.toFixed(2)}×</b> speed 🙄` : '');
      } else {
        facts = `It was: <b>${f.name}</b><br>Perfect time <b>${fmt(f.t)}</b> · You cooked <b>${you}s</b>`;
      }
    } else if (res.kind === 'boom') {
      art = foodSVG(f, 0, f.kind === 'egg' ? 'splat' : 'zap');
      color = '#ff4d4d';
      facts = G.mode === 'dirty' ? `It was: <b>${f.name}</b>. Should've hit NOPE.` : `Should've hit <b>NOPE</b>.`;
    } else if (res.kind === 'safe') {
      art = foodSVG(f); color = '#16a596';
      facts = `It was: <b>${f.name}</b>. Crisis averted.`;
    } else {
      art = foodSVG(f); color = '#888';
      facts = `It was: <b>${f.name}</b> (perfect time ${fmt(f.t)})`;
    }
    const total = res.breakdown.length ? `<ul class="res-break">${res.breakdown.map(([k, v]) => `<li><span>${k}</span><span class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : ''}${v}</span></li>`).join('')}<li class="total"><span>Total</span><span>+${res.points}</span></li></ul>`
      : `<ul class="res-break"><li class="total"><span>Total</span><span>+0</span></li></ul>`;
    modalOpen(`<div class="res-food">${art}</div>${head}
      <div class="stamp" style="background:${color}">${res.grade}</div>
      <p class="res-comment">${res.comment}</p>
      <div class="res-facts">${facts}</div>
      ${total}
      <button class="btn big ${last ? 'c-pink' : 'c-lime'}" id="btn-next">${last ? 'See my shift ▸' : 'Next dish ▸'}</button>`);
    $('#btn-next').onclick = nextDish;
    if (res.kind === 'cook') countUp($('#res-pct'), res.pct);
  }

  function countUp(el, target) {
    const t0 = performance.now(), dur = reduced ? 1 : 900;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      const v = target * e;
      el.firstChild.nodeValue = k < 1 ? Math.round(v) : (Math.abs(target - Math.round(target)) < .05 || target > 200 ? Math.round(target) : target.toFixed(1));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function nextDish() {
    SFX.click(); modalClose();
    if (G.i >= G.dishes.length - 1) return endShift();
    G.i++; setupDish();
  }

  /* ---- shift summary ---- */
  function endShift() {
    const s = G.score, stars = s >= 425 ? 3 : s >= 325 ? 2 : s >= 200 ? 1 : 0;
    save.stats.shifts++;
    unlock('shift');
    if (s >= 450) unlock('fivestar');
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
      const st = r.kind === 'cook' ? r.state : r.kind === 'boom' ? (r.food.kind === 'egg' ? 'splat' : 'zap') : 'plain';
      return `<div class="sum-row"><div class="mini">${foodSVG(r.food, r.pct || 0, st === 'perfect' ? 'plain' : st)}</div>
        <div class="nm">${r.food.name}<small>${sub}</small></div><div class="pts">+${r.points}</div></div>`;
    }).join('');
    const ach = G.newAch.map(id => ACH.find(a => a.id === id)).filter(Boolean);
    $('#summary').innerHTML = `
      <div class="sum-head">
        <h2>Shift over!</h2>
        <div class="stars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${.2 + i * .25}s">★</span>`).join('')}</div>
        <div class="big-score">${s}</div>
        <div>${ranks[stars]}</div>
        ${newBest && s > 0 ? '<div class="badge">NEW BEST!</div>' : ''}
      </div>
      <div class="sum-list">${rows}</div>
      ${lvl ? `<div class="lvl-up"><b>${MODES[G.mode].icon} Level ${lvl} unlocked!</b>${LEVEL_TEXT[G.mode][lvl]}</div>`
        : stars === 0 ? `<div class="lvl-up" style="background:#ffe1e1"><b>No stars this time</b>Score 200+ to level up.</div>` : ''}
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
    $('#fridge-count').textContent = `${known} / ${FOODS.length} foods discovered. Every food you cook lands here with its perfect time — study up for Dirty Window!`;
    $('#fridge-grid').innerHTML = FOODS.map(f => {
      const e = save.fridge[f.id];
      if (!e) return `<div class="fcard locked"><div class="art">${foodSVG(f)}</div><b>???</b><small>Not cooked yet</small></div>`;
      const best = e.best !== null ? `<br><small>Best: ${Math.round(e.best)}%</small>` : '';
      return `<div class="fcard"><div class="art">${foodSVG(f)}</div><b>${f.name}</b><span class="time">⏱ ${fmt(f.t)}</span>${best}<br><small>${e.n ? `Cooked ×${e.n}` : 'Thrown away 🗑️'}</small></div>`;
    }).join('');
    $('#nope-grid').innerHTML = FORBIDDEN.map(f => {
      const e = save.fridge[f.id];
      if (!e) return `<div class="fcard locked"><div class="art">${foodSVG(f)}</div><b>???</b><small>Not found yet</small></div>`;
      return `<div class="fcard danger"><div class="art">${foodSVG(f)}</div><b>${f.name}</b><small>${f.reason}</small></div>`;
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
    $('#stats').innerHTML = `Shifts worked: <b>${st.shifts}</b><br>Dishes served: <b>${st.dishes}</b><br>PERFECTs: <b>${st.perfects}</b><br>Best streak: <b>${st.bestStreak}</b><br>Disasters prevented: <b>${st.safe}</b><br>Best ⏰ ${st.best.clock} · Best 🧽 ${st.best.dirty}`;
  };
  $('#set-sound').onchange = e => { save.sound = e.target.checked; persist(); if (save.sound) { SFX.init(); SFX.beep(); } };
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
  wipeBtn.addEventListener('click', wipe);
  $('#btn-quit').addEventListener('click', () => {
    if (G && !G.done && !G.cooking && G.i === 0 && !G.results.length) { G = null; show('title'); return; }
    if (!confirm('Abandon this shift? Your progress on it will be lost.')) return;
    if (G && G.cooking) { G.cooking = false; cancelAnimationFrame(G.raf); SFX.humStop(); wrap.classList.remove('cooking', 'sparking', 'plasma'); }
    G = null; modalClose(); show('title');
  });
  document.addEventListener('keydown', e => {
    if (!$('#scr-game').classList.contains('active')) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      if (!$('#modal').hidden) { const b = $('#btn-next') || $('#btn-clockin'); if (b) b.click(); return; }
      onGo();
    } else if (e.key === 'n' || e.key === 'N') refuse();
    else if (e.key === 'w' || e.key === 'W') wipe();
  });
  document.addEventListener('contextmenu', e => { if (e.target.closest('.controls')) e.preventDefault(); });
  // stop the hum if the app gets backgrounded mid-cook (the timer keeps running, like a real microwave)
  document.addEventListener('visibilitychange', () => { if (document.hidden) SFX.humStop(); else if (G && G.cooking) SFX.humStart(); });

  /* ================= DOODLE LINE-BOIL ================= */
  if (!reduced) {
    const turb = $('#wobble feTurbulence'); let seed = 1;
    setInterval(() => { seed = seed % 3 + 1; turb.setAttribute('seed', seed); }, 160);
  }

  // dev-only peek hook for local testing
  if (location.hostname === 'localhost') window.__mw = { get G() { return G; }, setupDish: () => setupDish() };

  /* ================= PWA ================= */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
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
