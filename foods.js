'use strict';
/* Microwhat? — the food database + doodle art.
   Every drawing lives in a 100x100 box. Wobbly lines come from the #wobble filter. */

const INK = '#1d1a2f';
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* t = perfect cook time in seconds (the Microwhat 3000 is absurdly powerful)
   weight 1-4, shape/smell/shake = Dirty Window clues */
const FOODS = [
  { id: 'pizza', name: 'Leftover Pizza', t: 12, weight: 1, shape: 'a floppy triangle', smell: 'oregano', shake: 'flops around',
    note: 'From Tuesday. Probably fine.',
    draw: () => `<path d="M14 30 Q50 14 86 30 L54 90 Z" fill="#ffcf4a" ${S}/>
      <path d="M15 30 Q50 15 85 30" fill="none" stroke="#d9822b" stroke-width="9" stroke-linecap="round"/>
      <path d="M14 30 Q50 14 86 30 L54 90 Z" fill="none" ${S}/>
      <circle cx="42" cy="44" r="7" fill="#e63946" ${S}/><circle cx="62" cy="42" r="6" fill="#e63946" ${S}/><circle cx="52" cy="64" r="6" fill="#e63946" ${S}/>
      <path d="M36 58 q3 4 0 8" fill="none" stroke="#9be564" stroke-width="3"/>` },

  { id: 'burrito', name: 'Frozen Burrito', t: 30, weight: 3, shape: 'a lumpy log', smell: 'beans', shake: 'heavy thud',
    note: 'Contains up to 40% burrito.',
    draw: () => `<g transform="rotate(-14 50 56)"><rect x="10" y="38" width="80" height="36" rx="18" fill="#f2cf8d" ${S}/>
      <path d="M30 40 Q35 56 30 72 M50 39 Q55 56 50 73" fill="none" stroke="#c9a061" stroke-width="2.5"/>
      <rect x="58" y="45" width="22" height="14" rx="3" fill="#ff4fa3" ${S}/><path d="M62 52 h14" stroke="#fff" stroke-width="2.5"/></g>` },

  { id: 'noodles', name: 'Cup Noodles', t: 20, weight: 1, shape: 'a foam cup', smell: 'salt & regret', shake: 'sloshy',
    note: 'Add water. (Someone did.)',
    draw: () => `<path d="M24 30 Q30 16 36 30 Q42 16 48 30 Q54 16 60 30 Q66 16 72 30" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>
      <path d="M22 32 L78 32 L70 90 L30 90 Z" fill="#fff" ${S}/>
      <path d="M24 48 L76 48 L74 62 L26 62 Z" fill="#ff5a36" ${S}/>
      <rect x="18" y="27" width="64" height="9" rx="3" fill="#ffd23f" ${S}/>` },

  { id: 'popcorn', name: 'Popcorn', t: 25, weight: 1, shape: 'a flat paper pillow', smell: 'fake butter', shake: 'rattly',
    note: 'Listen for the pops!',
    draw: (p = 0) => {
      const n = p < 50 ? 0 : clamp(Math.round((p - 50) / 55 * 9), 0, 9);
      const spots = [[34, 40], [50, 36], [66, 40], [42, 30], [58, 30], [50, 22], [30, 30], [70, 30], [40, 18]];
      const puffs = spots.slice(0, n).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#fff8dc" ${S}/>`).join('');
      return `${puffs}<path d="M26 42 L74 42 L68 92 L32 92 Z" fill="#fff" ${S}/>
        <path d="M38 43 L40 91 M50 43 L50 91 M62 43 L60 91" stroke="#e63946" stroke-width="6"/>
        <path d="M26 42 L74 42 L68 92 L32 92 Z" fill="none" ${S}/>`;
    } },

  { id: 'hotdog', name: 'Hot Dog', t: 8, weight: 1, shape: 'a sad tube', smell: 'mystery meat', shake: 'rolls around',
    note: 'Ingredients: yes.',
    draw: () => `<ellipse cx="50" cy="62" rx="40" ry="16" fill="#f4b860" ${S}/>
      <rect x="8" y="47" width="84" height="16" rx="8" fill="#d6453d" ${S}/>
      <path d="M16 55 L23 49 L30 58 L38 49 L46 58 L54 49 L62 58 L70 49 L78 58 L85 52" fill="none" stroke="#ffd23f" stroke-width="3.5" stroke-linecap="round"/>` },

  { id: 'mac', name: 'Mac & Cheese', t: 22, weight: 2, shape: 'a little tub', smell: 'cheese', shake: 'gloopy',
    note: "Stir halfway. (You won't.)",
    draw: () => `<path d="M18 44 L82 44 L76 88 L24 88 Z" fill="#4cc9f0" ${S}/>
      <ellipse cx="50" cy="44" rx="32" ry="10" fill="#ffc93c" ${S}/>
      <path d="M34 42 q4 -6 8 0 M48 47 q4 -6 8 0 M60 40 q4 -6 8 0 M42 38 q3 -5 7 0" fill="none" stroke="#e09b1a" stroke-width="3" stroke-linecap="round"/>
      <path d="M30 66 h40" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` },

  { id: 'coffee', name: "Yesterday's Coffee", t: 15, weight: 2, shape: 'a mug with a handle', smell: 'burnt beans', shake: 'sloshy',
    note: "World's Okayest Mug.",
    draw: () => `<path d="M66 46 Q88 44 86 60 Q84 76 66 72" fill="none" stroke="${INK}" stroke-width="8"/>
      <path d="M66 46 Q88 44 86 60 Q84 76 66 72" fill="none" stroke="#7b5cff" stroke-width="3"/>
      <rect x="22" y="34" width="46" height="54" rx="8" fill="#7b5cff" ${S}/>
      <ellipse cx="45" cy="36" rx="20" ry="5" fill="#6b3e1e" ${S}/>
      <path d="M45 70 l-8 -9 q-3 -6 3 -8 q4 -1 5 4 q1 -5 5 -4 q6 2 3 8 z" fill="#ff4fa3" ${S}/>` },

  { id: 'butter', name: 'Stick of Butter', t: 4, weight: 1, shape: 'a cold brick', smell: 'dairy', shake: 'solid thunk',
    note: 'Soften ONLY. 4 seconds, champ.',
    draw: () => `<path d="M14 58 L42 44 L86 52 L58 68 Z" fill="#fff3a6" ${S}/>
      <path d="M14 58 L58 68 L58 82 L14 72 Z" fill="#ffe066" ${S}/>
      <path d="M58 68 L86 52 L86 66 L58 82 Z" fill="#f5cf3a" ${S}/>
      <path d="M24 64 L50 70" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'marshmallow', name: 'Giant Marshmallow', t: 6, weight: 1, shape: 'a squishy puff', smell: 'sugar', shake: 'silent',
    note: 'It will grow. Do not panic.',
    draw: (p = 0) => {
      const s = 1 + clamp(p, 0, 200) / 100 * 0.45;
      return `<g transform="translate(50 62) scale(${s.toFixed(2)}) translate(-50 -62)">
        <path d="M30 46 Q30 38 50 38 Q70 38 70 46 L70 76 Q70 84 50 84 Q30 84 30 76 Z" fill="#fff" ${S}/>
        <ellipse cx="50" cy="46" rx="20" ry="7" fill="#ffe3f1" ${S}/>
        <circle cx="43" cy="62" r="2.5" fill="${INK}"/><circle cx="57" cy="62" r="2.5" fill="${INK}"/>
        <path d="M45 70 q5 4 10 0" fill="none" ${S} stroke-width="2.5"/>
        <circle cx="38" cy="68" r="3" fill="#ffb3d9"/><circle cx="62" cy="68" r="3" fill="#ffb3d9"/></g>`;
    } },

  { id: 'soup', name: 'Tomato Soup', t: 26, weight: 3, shape: 'a bowl', smell: 'tomato', shake: 'sloshy',
    note: 'Cover it or the walls get soup.',
    draw: () => `<path d="M12 52 Q50 54 88 52 Q86 88 50 90 Q14 88 12 52 Z" fill="#ff4fa3" ${S}/>
      <ellipse cx="50" cy="52" rx="38" ry="10" fill="#ff7b39" ${S}/>
      <circle cx="40" cy="51" r="2.5" fill="#fff"/><circle cx="58" cy="53" r="2.5" fill="#9be564"/><circle cx="64" cy="49" r="2" fill="#fff"/>
      <path d="M26 72 q6 -4 12 0 q6 4 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'lasagna', name: "Grandma's Lasagna", t: 38, weight: 4, shape: 'a dense slab', smell: 'garlic', shake: 'does not move',
    note: 'Made with love and 9 cheeses.',
    draw: () => `<rect x="12" y="40" width="76" height="46" rx="5" fill="#f7d27a"/>
      <path d="M12 53 Q30 48 50 54 T88 52" stroke="#d62828" stroke-width="7" fill="none"/>
      <path d="M12 68 Q30 63 50 69 T88 67" stroke="#d62828" stroke-width="7" fill="none"/>
      <path d="M12 41 Q30 35 50 41 T88 40" stroke="#ffe066" stroke-width="7" fill="none"/>
      <rect x="12" y="40" width="76" height="46" rx="5" fill="none" ${S}/>
      <path d="M40 32 q2 -4 6 -2" stroke="#2a9d3f" stroke-width="4" fill="none" stroke-linecap="round"/>` },

  { id: 'rolls', name: 'Pizza Rolls', t: 16, weight: 1, shape: 'a pile of tiny pillows', smell: 'lava', shake: 'rattly',
    note: 'Interior: temperature of the sun.',
    draw: () => [[30, 52], [52, 48], [72, 56], [40, 70], [62, 72], [50, 32]].map(([x, y]) =>
      `<rect x="${x - 11}" y="${y - 8}" width="22" height="16" rx="7" fill="#f2b95e" ${S}/><path d="M${x - 4} ${y} h8" stroke="#d9822b" stroke-width="2.5" stroke-linecap="round"/>`).join('') },

  { id: 'potato', name: 'A Whole Potato', t: 35, weight: 3, shape: 'a dirt rock', smell: 'earth', shake: 'thunk',
    note: 'Poke holes first. (Not with the microwave fork.)',
    draw: () => `<path d="M16 60 Q14 36 44 34 Q80 30 86 54 Q90 82 56 84 Q20 88 16 60 Z" fill="#b5835a" ${S}/>
      <circle cx="36" cy="50" r="2.5" fill="${INK}"/><circle cx="60" cy="46" r="2" fill="${INK}"/><circle cx="70" cy="66" r="2.5" fill="${INK}"/><circle cx="44" cy="70" r="2" fill="${INK}"/>
      <path d="M28 58 q6 -3 10 0" fill="none" stroke="#e0b088" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'fish', name: 'Fish Fillet', t: 18, weight: 2, shape: 'floppy and flat', smell: 'the ocean', shake: 'flops',
    note: 'Your coworkers will remember this.',
    draw: () => `<path d="M12 58 Q40 30 72 54 L90 38 L86 58 L90 78 L72 64 Q40 86 12 58 Z" fill="#4cc9f0" ${S}/>
      <path d="M26 52 l6 6 m0 -6 l-6 6" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M44 50 q4 7 0 14 M54 50 q4 7 0 14" fill="none" stroke="#2a8fb0" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M20 64 q4 2 8 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` },

  { id: 'cookie', name: 'Cookie', t: 5, weight: 1, shape: 'a flat disc', smell: 'sugar', shake: 'silent',
    note: 'Warm and gooey, not crunchy.',
    draw: () => `<path d="M20 58 Q20 28 50 28 Q82 28 80 58 Q80 88 50 88 Q22 88 20 58 Z" fill="#d9a066" ${S}/>
      <path d="M70 34 l6 -4 l2 8 z" fill="#fff4d6"/>
      ${[[38, 46], [58, 44], [48, 62], [66, 66], [34, 70], [52, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#5a3214"/>`).join('')}` },

  { id: 'burger', name: 'Leftover Burger', t: 14, weight: 2, shape: 'a squished stack', smell: 'grill', shake: 'squishes',
    note: 'From a drive-thru. Last night.',
    draw: () => `<path d="M14 72 L86 72 Q86 86 50 86 Q14 86 14 72 Z" fill="#f4a259" ${S}/>
      <rect x="14" y="58" width="72" height="13" rx="6" fill="#6b3e1e" ${S}/>
      <path d="M12 56 Q22 49 32 56 T52 56 T72 56 T90 56" stroke="#9be564" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M14 52 Q50 16 86 52 Z" fill="#f4a259" ${S}/>
      ${[[36, 38], [50, 32], [62, 40], [44, 44]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.5" ry="1.5" fill="#fff"/>`).join('')}` },

  { id: 'broccoli', name: 'Steamed Broccoli', t: 10, weight: 1, shape: 'a tiny tree', smell: 'vegetables (ew)', shake: 'rustly',
    note: 'Mom said eat it.',
    draw: () => `<path d="M44 58 L42 88 L60 88 L56 58 Z" fill="#9be564" ${S}/>
      <circle cx="34" cy="50" r="15" fill="#2a9d3f" ${S}/><circle cx="66" cy="50" r="15" fill="#2a9d3f" ${S}/><circle cx="50" cy="36" r="17" fill="#2a9d3f" ${S}/>
      <circle cx="44" cy="32" r="3" fill="#7fd36b"/><circle cx="62" cy="46" r="3" fill="#7fd36b"/><circle cx="30" cy="48" r="3" fill="#7fd36b"/>` },

  { id: 'taco', name: 'Taco', t: 9, weight: 1, shape: 'a crunchy U', smell: 'cumin', shake: 'crumbly',
    note: 'Shell may shatter. Emotionally.',
    draw: () => `<path d="M18 44 Q24 30 34 40 Q42 28 52 38 Q62 28 70 40 Q78 30 84 44" fill="#9be564" ${S}/>
      <circle cx="36" cy="42" r="5" fill="#e63946" ${S}/><circle cx="62" cy="40" r="5" fill="#e63946" ${S}/>
      <path d="M26 44 h50" stroke="#8b4a2b" stroke-width="7" stroke-linecap="round"/>
      <path d="M12 44 Q12 86 50 86 Q88 86 88 44 Z" fill="#ffd23f" ${S}/>
      <circle cx="34" cy="64" r="2" fill="#e0a820"/><circle cx="62" cy="70" r="2" fill="#e0a820"/><circle cx="50" cy="56" r="2" fill="#e0a820"/>` },

  { id: 'pancakes', name: 'Pancake Stack', t: 11, weight: 2, shape: 'a stack of discs', smell: 'syrup', shake: 'floppy',
    note: 'Breakfast for dinner!',
    draw: () => `${[0, 1, 2, 3].map(i => `<ellipse cx="50" cy="${80 - i * 11}" rx="36" ry="9" fill="#f2c078" ${S}/>`).join('')}
      <path d="M22 47 Q30 52 30 62 Q34 56 36 48 M62 48 Q66 58 70 58 Q72 52 76 46" fill="#a0521d" stroke="#a0521d" stroke-width="4" stroke-linecap="round"/>
      <rect x="42" y="38" width="16" height="9" rx="2" fill="#ffe066" ${S}/>` },

  { id: 'pie', name: 'Slice of Pie', t: 13, weight: 2, shape: 'a wedge', smell: 'berries', shake: 'wobbly',
    note: 'À la mode not included.',
    draw: () => `<path d="M14 72 Q50 82 86 72 L86 84 Q50 94 14 84 Z" fill="#7b5cff" ${S}/>
      <path d="M50 26 L86 72 Q50 82 14 72 Z" fill="#f2c078" ${S}/>
      <path d="M40 54 l6 4 M54 50 l6 6 M46 66 l8 2" stroke="#c08040" stroke-width="3" stroke-linecap="round"/>` },
];

/* things that should NEVER go in a microwave — hit NOPE */
const FORBIDDEN = [
  { id: 'fork', name: 'A Fork', t: 20, forbidden: true, kind: 'metal', weight: 1, shape: 'a pointy thing', smell: 'metal?', shake: 'it clinks!',
    note: 'Instructions written in crayon by Gary.', reason: 'Metal + microwave = indoor lightning.',
    draw: () => `<g transform="rotate(28 50 55)"><rect x="46" y="48" width="8" height="44" rx="4" fill="#cfd8dc" ${S}/>
      <path d="M34 14 L34 38 Q34 52 50 52 Q66 52 66 38 L66 14 Z" fill="#cfd8dc" ${S}/>
      <path d="M42 14 L42 36 M50 14 L50 36 M58 14 L58 36" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>` },

  { id: 'egg', name: 'Egg (still in the shell)', t: 15, forbidden: true, kind: 'egg', weight: 1, shape: 'a smooth oval', smell: 'nothing', shake: 'something sloshes',
    note: 'Gary says: "trust me bro".', reason: 'Whole eggs build up steam and EXPLODE.',
    draw: () => `<ellipse cx="50" cy="56" rx="25" ry="32" fill="#fff6e6" ${S}/>
      <circle cx="43" cy="54" r="2.5" fill="${INK}"/><circle cx="57" cy="54" r="2.5" fill="${INK}"/>
      <path d="M44 66 q6 -4 12 0" fill="none" ${S} stroke-width="2.5"/>
      <path d="M70 36 q4 4 2 8" fill="none" stroke="#4cc9f0" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'foil', name: 'Foil-Wrapped Burrito', t: 30, forbidden: true, kind: 'metal', weight: 3, shape: 'a crinkly log', smell: 'beans… and metal?', shake: 'crinkles',
    note: 'Wrapped "for freshness".', reason: 'Aluminum foil sparks like a tiny thunderstorm.',
    draw: () => `<g transform="rotate(-14 50 56)"><rect x="10" y="38" width="80" height="36" rx="18" fill="#c9cfd6" ${S}/>
      <path d="M20 48 l8 6 l-6 6 l10 4 M44 42 l6 8 l-8 6 l8 10 M66 44 l8 6 l-6 8 l8 6" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M8 50 l-6 -4 M8 60 l-6 2 M92 50 l6 -4 M92 62 l6 3" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>` },

  { id: 'takeout', name: 'Takeout Box', t: 20, forbidden: true, kind: 'metal', weight: 2, shape: 'a box with a wire handle', smell: 'lo mein', shake: 'the handle rattles',
    note: 'Leftover lo mein! Wire handle and all.', reason: 'That little wire handle is metal. Zap city.',
    draw: () => `<path d="M32 46 Q50 4 68 46" fill="none" stroke="#9aa5ad" stroke-width="5"/>
      <path d="M24 46 L76 46 L70 88 L30 88 Z" fill="#fff" ${S}/>
      <path d="M20 46 L36 30 L64 30 L80 46 Z" fill="#f4f4f4" ${S}/>
      <path d="M40 62 q10 -10 20 0 q-10 10 -20 0 M44 74 h12" fill="none" stroke="#e63946" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'grapes', name: 'Halved Grapes', t: 10, forbidden: true, kind: 'plasma', weight: 1, shape: 'little round bits', smell: 'fruit', shake: 'rolls',
    note: 'Saw this trick on the internet.', reason: 'Grape halves make actual PLASMA. Science, but no.',
    draw: () => `${[[36, 52], [56, 50], [46, 68], [66, 68], [28, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#9b5de5" ${S}/><circle cx="${x - 3}" cy="${y - 3}" r="3" fill="#d7b8ff"/>`).join('')}
      <path d="M48 40 q2 -10 10 -14" fill="none" stroke="#2a9d3f" stroke-width="4" stroke-linecap="round"/>` },

  { id: 'phone', name: 'Your Phone', t: 20, forbidden: true, kind: 'metal', weight: 1, shape: 'a flat rectangle', smell: 'nothing', shake: 'it buzzes?!',
    note: 'Battery is cold. Gary had an idea.', reason: 'Do not microwave your phone. Why is this a rule.',
    draw: () => `<rect x="32" y="16" width="36" height="70" rx="8" fill="#2b2d42" ${S}/>
      <rect x="36" y="24" width="28" height="50" rx="3" fill="#4cc9f0"/>
      <circle cx="50" cy="80" r="2.5" fill="#888"/>
      <path d="M42 44 l4 4 l8 -10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },
];

const ALL_FOODS = FOODS.concat(FORBIDDEN);

const EGG_SPLAT = `<path d="M20 60 Q8 42 28 38 Q32 18 52 28 Q70 14 76 36 Q96 40 84 58 Q98 78 74 80 Q66 98 48 86 Q28 96 26 80 Q6 76 20 60 Z" fill="#fff6e6" ${S}/>
  <circle cx="52" cy="58" r="15" fill="#ffc93c" ${S}/>
  <path d="M12 26 l8 4 l-6 6 z M86 22 l-6 8 l9 2 z M90 90 l-10 -4 l2 -8 z" fill="#fff" ${S}/>`;
