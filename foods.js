'use strict';
/* Microwhat? — the food database + doodle art.
   Every drawing lives in a 100x100 box. Wobbly lines come from the #wobble filter. */

const INK = '#1d1a2f';
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* t = perfect cook time in seconds (the Microwhat 3000 is absurdly powerful)
 */
const FOODS = [
  { id: 'pizza', name: 'Leftover Pizza', t: 12,
    note: 'From Tuesday. Probably fine.',
    draw: () => `<path d="M14 30 Q50 14 86 30 L54 90 Z" fill="#ffcf4a" ${S}/>
      <path d="M15 30 Q50 15 85 30" fill="none" stroke="#d9822b" stroke-width="9" stroke-linecap="round"/>
      <path d="M14 30 Q50 14 86 30 L54 90 Z" fill="none" ${S}/>
      <circle cx="42" cy="44" r="7" fill="#e63946" ${S}/><circle cx="62" cy="42" r="6" fill="#e63946" ${S}/><circle cx="52" cy="64" r="6" fill="#e63946" ${S}/>
      <path d="M36 58 q3 4 0 8" fill="none" stroke="#9be564" stroke-width="3"/>` },

  { id: 'burrito', name: 'Frozen Burrito', t: 30,
    note: 'Contains up to 40% burrito.',
    draw: () => `<g transform="rotate(-14 50 56)"><rect x="10" y="38" width="80" height="36" rx="18" fill="#f2cf8d" ${S}/>
      <path d="M30 40 Q35 56 30 72 M50 39 Q55 56 50 73" fill="none" stroke="#c9a061" stroke-width="2.5"/>
      <rect x="58" y="45" width="22" height="14" rx="3" fill="#ff4fa3" ${S}/><path d="M62 52 h14" stroke="#fff" stroke-width="2.5"/></g>` },

  { id: 'noodles', name: 'Cup Noodles', t: 20,
    note: 'Add water. (Someone did.)',
    draw: () => `<path d="M24 30 Q30 16 36 30 Q42 16 48 30 Q54 16 60 30 Q66 16 72 30" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>
      <path d="M22 32 L78 32 L70 90 L30 90 Z" fill="#fff" ${S}/>
      <path d="M24 48 L76 48 L74 62 L26 62 Z" fill="#ff5a36" ${S}/>
      <rect x="18" y="27" width="64" height="9" rx="3" fill="#ffd23f" ${S}/>` },

  { id: 'popcorn', name: 'Popcorn', t: 25,
    note: 'Listen for the pops!',
    draw: (p = 0) => {
      const n = p < 50 ? 0 : clamp(Math.round((p - 50) / 55 * 9), 0, 9);
      const spots = [[34, 40], [50, 36], [66, 40], [42, 30], [58, 30], [50, 22], [30, 30], [70, 30], [40, 18]];
      const puffs = spots.slice(0, n).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#fff8dc" ${S}/>`).join('');
      return `${puffs}<path d="M26 42 L74 42 L68 92 L32 92 Z" fill="#fff" ${S}/>
        <path d="M38 43 L40 91 M50 43 L50 91 M62 43 L60 91" stroke="#e63946" stroke-width="6"/>
        <path d="M26 42 L74 42 L68 92 L32 92 Z" fill="none" ${S}/>`;
    } },

  { id: 'hotdog', name: 'Hot Dog', t: 8,
    note: 'Ingredients: yes.',
    draw: () => `<ellipse cx="50" cy="62" rx="40" ry="16" fill="#f4b860" ${S}/>
      <rect x="8" y="47" width="84" height="16" rx="8" fill="#d6453d" ${S}/>
      <path d="M16 55 L23 49 L30 58 L38 49 L46 58 L54 49 L62 58 L70 49 L78 58 L85 52" fill="none" stroke="#ffd23f" stroke-width="3.5" stroke-linecap="round"/>` },

  { id: 'mac', name: 'Mac & Cheese', t: 22,
    note: "Stir halfway. (You won't.)",
    draw: () => `<path d="M18 44 L82 44 L76 88 L24 88 Z" fill="#4cc9f0" ${S}/>
      <ellipse cx="50" cy="44" rx="32" ry="10" fill="#ffc93c" ${S}/>
      <path d="M34 42 q4 -6 8 0 M48 47 q4 -6 8 0 M60 40 q4 -6 8 0 M42 38 q3 -5 7 0" fill="none" stroke="#e09b1a" stroke-width="3" stroke-linecap="round"/>
      <path d="M30 66 h40" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` },

  { id: 'coffee', name: "Yesterday's Coffee", t: 15,
    note: "World's Okayest Mug.",
    draw: () => `<path d="M66 46 Q88 44 86 60 Q84 76 66 72" fill="none" stroke="${INK}" stroke-width="8"/>
      <path d="M66 46 Q88 44 86 60 Q84 76 66 72" fill="none" stroke="#7b5cff" stroke-width="3"/>
      <rect x="22" y="34" width="46" height="54" rx="8" fill="#7b5cff" ${S}/>
      <ellipse cx="45" cy="36" rx="20" ry="5" fill="#6b3e1e" ${S}/>
      <path d="M45 70 l-8 -9 q-3 -6 3 -8 q4 -1 5 4 q1 -5 5 -4 q6 2 3 8 z" fill="#ff4fa3" ${S}/>` },

  { id: 'butter', name: 'Stick of Butter', t: 4,
    note: 'Soften ONLY. 4 seconds, champ.',
    draw: () => `<path d="M14 58 L42 44 L86 52 L58 68 Z" fill="#fff3a6" ${S}/>
      <path d="M14 58 L58 68 L58 82 L14 72 Z" fill="#ffe066" ${S}/>
      <path d="M58 68 L86 52 L86 66 L58 82 Z" fill="#f5cf3a" ${S}/>
      <path d="M24 64 L50 70" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'marshmallow', name: 'Giant Marshmallow', t: 6,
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

  { id: 'soup', name: 'Tomato Soup', t: 26,
    note: 'Cover it or the walls get soup.',
    draw: () => `<path d="M12 52 Q50 54 88 52 Q86 88 50 90 Q14 88 12 52 Z" fill="#ff4fa3" ${S}/>
      <ellipse cx="50" cy="52" rx="38" ry="10" fill="#ff7b39" ${S}/>
      <circle cx="40" cy="51" r="2.5" fill="#fff"/><circle cx="58" cy="53" r="2.5" fill="#9be564"/><circle cx="64" cy="49" r="2" fill="#fff"/>
      <path d="M26 72 q6 -4 12 0 q6 4 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'lasagna', name: "Grandma's Lasagna", t: 38,
    note: 'Made with love and 9 cheeses.',
    draw: () => `<rect x="12" y="40" width="76" height="46" rx="5" fill="#f7d27a"/>
      <path d="M12 53 Q30 48 50 54 T88 52" stroke="#d62828" stroke-width="7" fill="none"/>
      <path d="M12 68 Q30 63 50 69 T88 67" stroke="#d62828" stroke-width="7" fill="none"/>
      <path d="M12 41 Q30 35 50 41 T88 40" stroke="#ffe066" stroke-width="7" fill="none"/>
      <rect x="12" y="40" width="76" height="46" rx="5" fill="none" ${S}/>
      <path d="M40 32 q2 -4 6 -2" stroke="#2a9d3f" stroke-width="4" fill="none" stroke-linecap="round"/>` },

  { id: 'rolls', name: 'Pizza Rolls', t: 16,
    note: 'Interior: temperature of the sun.',
    draw: () => [[30, 52], [52, 48], [72, 56], [40, 70], [62, 72], [50, 32]].map(([x, y]) =>
      `<rect x="${x - 11}" y="${y - 8}" width="22" height="16" rx="7" fill="#f2b95e" ${S}/><path d="M${x - 4} ${y} h8" stroke="#d9822b" stroke-width="2.5" stroke-linecap="round"/>`).join('') },

  { id: 'potato', name: 'A Whole Potato', t: 35,
    note: 'Poke holes first. (Not with the microwave fork.)',
    draw: () => `<path d="M16 60 Q14 36 44 34 Q80 30 86 54 Q90 82 56 84 Q20 88 16 60 Z" fill="#b5835a" ${S}/>
      <circle cx="36" cy="50" r="2.5" fill="${INK}"/><circle cx="60" cy="46" r="2" fill="${INK}"/><circle cx="70" cy="66" r="2.5" fill="${INK}"/><circle cx="44" cy="70" r="2" fill="${INK}"/>
      <path d="M28 58 q6 -3 10 0" fill="none" stroke="#e0b088" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'fish', name: 'Fish Fillet', t: 18,
    note: 'Your coworkers will remember this.',
    draw: () => `<path d="M12 58 Q40 30 72 54 L90 38 L86 58 L90 78 L72 64 Q40 86 12 58 Z" fill="#4cc9f0" ${S}/>
      <path d="M26 52 l6 6 m0 -6 l-6 6" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M44 50 q4 7 0 14 M54 50 q4 7 0 14" fill="none" stroke="#2a8fb0" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M20 64 q4 2 8 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` },

  { id: 'cookie', name: 'Cookie', t: 5,
    note: 'Warm and gooey, not crunchy.',
    draw: () => `<path d="M20 58 Q20 28 50 28 Q82 28 80 58 Q80 88 50 88 Q22 88 20 58 Z" fill="#d9a066" ${S}/>
      <path d="M70 34 l6 -4 l2 8 z" fill="#fff4d6"/>
      ${[[38, 46], [58, 44], [48, 62], [66, 66], [34, 70], [52, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#5a3214"/>`).join('')}` },

  { id: 'burger', name: 'Leftover Burger', t: 14,
    note: 'From a drive-thru. Last night.',
    draw: () => `<path d="M14 72 L86 72 Q86 86 50 86 Q14 86 14 72 Z" fill="#f4a259" ${S}/>
      <rect x="14" y="58" width="72" height="13" rx="6" fill="#6b3e1e" ${S}/>
      <path d="M12 56 Q22 49 32 56 T52 56 T72 56 T90 56" stroke="#9be564" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M14 52 Q50 16 86 52 Z" fill="#f4a259" ${S}/>
      ${[[36, 38], [50, 32], [62, 40], [44, 44]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.5" ry="1.5" fill="#fff"/>`).join('')}` },

  { id: 'broccoli', name: 'Steamed Broccoli', t: 10,
    note: 'Mom said eat it.',
    draw: () => `<path d="M44 58 L42 88 L60 88 L56 58 Z" fill="#9be564" ${S}/>
      <circle cx="34" cy="50" r="15" fill="#2a9d3f" ${S}/><circle cx="66" cy="50" r="15" fill="#2a9d3f" ${S}/><circle cx="50" cy="36" r="17" fill="#2a9d3f" ${S}/>
      <circle cx="44" cy="32" r="3" fill="#7fd36b"/><circle cx="62" cy="46" r="3" fill="#7fd36b"/><circle cx="30" cy="48" r="3" fill="#7fd36b"/>` },

  { id: 'taco', name: 'Taco', t: 9,
    note: 'Shell may shatter. Emotionally.',
    draw: () => `<path d="M18 44 Q24 30 34 40 Q42 28 52 38 Q62 28 70 40 Q78 30 84 44" fill="#9be564" ${S}/>
      <circle cx="36" cy="42" r="5" fill="#e63946" ${S}/><circle cx="62" cy="40" r="5" fill="#e63946" ${S}/>
      <path d="M26 44 h50" stroke="#8b4a2b" stroke-width="7" stroke-linecap="round"/>
      <path d="M12 44 Q12 86 50 86 Q88 86 88 44 Z" fill="#ffd23f" ${S}/>
      <circle cx="34" cy="64" r="2" fill="#e0a820"/><circle cx="62" cy="70" r="2" fill="#e0a820"/><circle cx="50" cy="56" r="2" fill="#e0a820"/>` },

  { id: 'pancakes', name: 'Pancake Stack', t: 11,
    note: 'Breakfast for dinner!',
    draw: () => `${[0, 1, 2, 3].map(i => `<ellipse cx="50" cy="${80 - i * 11}" rx="36" ry="9" fill="#f2c078" ${S}/>`).join('')}
      <path d="M22 47 Q30 52 30 62 Q34 56 36 48 M62 48 Q66 58 70 58 Q72 52 76 46" fill="#a0521d" stroke="#a0521d" stroke-width="4" stroke-linecap="round"/>
      <rect x="42" y="38" width="16" height="9" rx="2" fill="#ffe066" ${S}/>` },

  { id: 'pie', name: 'Slice of Pie', t: 13,
    note: 'À la mode not included.',
    draw: () => `<path d="M14 72 Q50 82 86 72 L86 84 Q50 94 14 84 Z" fill="#7b5cff" ${S}/>
      <path d="M50 26 L86 72 Q50 82 14 72 Z" fill="#f2c078" ${S}/>
      <path d="M40 54 l6 4 M54 50 l6 6 M46 66 l8 2" stroke="#c08040" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'nuggets', name: 'Chicken Nuggets', t: 10, note: 'Dino-shaped. Probably.',
    draw: () => `<path d="M68 76 L90 76 L87 92 L71 92 Z" fill="#e63946" ${S}/>` +
      [[28, 50], [50, 42], [70, 52], [36, 70], [56, 68]].map(([x, y]) => `<path d="M${x - 13} ${y} Q${x - 12} ${y - 11} ${x} ${y - 9} Q${x + 14} ${y - 10} ${x + 12} ${y + 2} Q${x + 10} ${y + 11} ${x - 2} ${y + 9} Q${x - 14} ${y + 9} ${x - 13} ${y} Z" fill="#e9a93b" ${S}/><circle cx="${x - 3}" cy="${y - 2}" r="1.6" fill="#b8741a"/><circle cx="${x + 4}" cy="${y + 3}" r="1.6" fill="#b8741a"/>`).join('') },

  { id: 'friedrice', name: 'Fried Rice', t: 20, note: 'From the place with the cat.',
    draw: () => `<path d="M58 12 L84 50 M68 10 L90 46" stroke="#c08040" stroke-width="5" stroke-linecap="round"/>
      <path d="M20 54 Q24 34 50 34 Q76 34 80 54 Z" fill="#fff3c4" ${S}/>
      <circle cx="36" cy="46" r="2.8" fill="#2a9d3f"/><circle cx="56" cy="42" r="2.8" fill="#2a9d3f"/><circle cx="66" cy="49" r="2.8" fill="#2a9d3f"/><circle cx="45" cy="41" r="2.5" fill="#ff7b39"/><circle cx="60" cy="50" r="2.5" fill="#ff7b39"/><circle cx="30" cy="51" r="2.5" fill="#ffd23f"/>
      <path d="M12 54 L88 54 Q86 88 50 90 Q14 88 12 54 Z" fill="#ff4fa3" ${S}/>
      <path d="M26 70 q8 6 16 0 q8 -6 16 0 q8 6 16 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'cocoa', name: 'Hot Cocoa', t: 16, note: 'Marshmallows: mandatory.',
    draw: () => `<path d="M66 46 Q88 44 86 60 Q84 76 66 72" fill="none" stroke="${INK}" stroke-width="8"/>
      <path d="M66 46 Q88 44 86 60 Q84 76 66 72" fill="none" stroke="#2ec4b6" stroke-width="3"/>
      <rect x="22" y="34" width="46" height="54" rx="8" fill="#2ec4b6" ${S}/>
      <ellipse cx="45" cy="36" rx="20" ry="5" fill="#7a4a2a" ${S}/>
      <rect x="31" y="25" width="11" height="10" rx="2" fill="#fff" ${S} transform="rotate(-12 36 30)"/><rect x="47" y="26" width="11" height="10" rx="2" fill="#fff" ${S} transform="rotate(10 52 31)"/>
      <path d="M32 58 h26 M32 70 h26" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/>` },

  { id: 'quesadilla', name: 'Quesadilla', t: 11, note: 'Cheese, tortilla, destiny.',
    draw: () => `<path d="M10 72 Q10 30 50 30 Q90 30 90 72 Z" fill="#f2cf8d" ${S}/>
      <path d="M30 42 l8 24 M48 36 l6 30 M66 42 l4 24" stroke="#b5835a" stroke-width="3" stroke-linecap="round"/>
      <path d="M22 72 q2 10 6 0 M44 72 q2 14 7 0 M70 72 q2 9 5 0" fill="#ffd23f" ${S}/>` },

  { id: 'spaghetti', name: 'Spaghetti', t: 22, note: "Somebody's mom made this.",
    draw: () => `<ellipse cx="50" cy="66" rx="42" ry="20" fill="#fff" ${S}/>
      <path d="M22 66 q8 -14 16 0 t16 0 t16 0 M26 72 q8 -12 16 0 t16 0 t14 0 M32 58 q8 -10 16 0 t16 0" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>
      <path d="M36 52 Q50 42 66 52 Q62 64 48 62 Q34 62 36 52 Z" fill="#d62828" ${S}/>
      <circle cx="44" cy="53" r="5" fill="#8b4a2b" ${S}/><circle cx="58" cy="52" r="5" fill="#8b4a2b" ${S}/>` },

  { id: 'corn', name: 'Corn on the Cob', t: 24, note: 'Still has the husk on. Rustic!',
    draw: () => `<g transform="rotate(-25 50 56)"><path d="M14 56 Q28 30 44 50 Q30 62 14 56 Z" fill="#9be564" ${S}/><path d="M14 58 Q30 80 44 62 Z" fill="#7fd36b" ${S}/>
      <rect x="34" y="42" width="56" height="28" rx="14" fill="#ffd23f" ${S}/>
      ${[46, 56, 66, 76].map(x => `<path d="M${x} 44 v24" stroke="#e0a820" stroke-width="2"/>`).join('')}<path d="M38 56 h48" stroke="#e0a820" stroke-width="2"/></g>` },

  { id: 'waffle', name: 'Frozen Waffle', t: 7, note: "Toaster's broken. Again.",
    draw: () => `<rect x="18" y="26" width="64" height="64" rx="12" fill="#e9a93b" ${S}/>
      ${[34, 50, 66].map(v => `<path d="M${v} 28 v60 M20 ${v + 8} h60" stroke="#b8741a" stroke-width="3"/>`).join('')}
      <rect x="18" y="26" width="64" height="64" rx="12" fill="none" ${S}/>
      <rect x="42" y="46" width="16" height="10" rx="2" fill="#fff3a6" ${S}/>` },

  { id: 'chili', name: 'Bowl of Chili', t: 26, note: "Gary's award-winning recipe (he says).",
    draw: () => `<path d="M12 52 Q50 54 88 52 Q86 88 50 90 Q14 88 12 52 Z" fill="#ffd23f" ${S}/>
      <ellipse cx="50" cy="52" rx="38" ry="10" fill="#a52a1a" ${S}/>
      ${[[34, 50], [48, 54], [62, 49], [70, 54], [40, 55]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="2" fill="#5a1a0e"/>`).join('')}
      <path d="M30 48 l6 -3 M52 47 l7 2 M62 52 l5 -3" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>
      <path d="M26 74 q6 -4 12 0 q6 4 12 0 q6 -4 12 0" fill="none" stroke="#d62828" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'brownie', name: 'Brownie', t: 6, note: "Just one. (It's never one.)",
    draw: () => `<path d="M16 52 L42 40 L86 48 L60 62 Z" fill="#7a4a2a" ${S}/>
      <path d="M16 52 L60 62 L60 78 L16 68 Z" fill="#5a3214" ${S}/>
      <path d="M60 62 L86 48 L86 64 L60 78 Z" fill="#4a2810" ${S}/>
      <path d="M32 48 l8 3 l6 -3 M52 46 l6 4" fill="none" stroke="#a06a40" stroke-width="2.5" stroke-linecap="round"/>` },

  { id: 'eggroll', name: 'Egg Roll', t: 12, note: 'Crispy outside, lava inside.',
    draw: () => `<g transform="rotate(-18 50 56)"><rect x="12" y="40" width="76" height="30" rx="15" fill="#e9a93b" ${S}/>
      <path d="M30 42 q-4 13 0 26 M52 41 q-4 14 0 28 M72 42 q-4 13 0 26" fill="none" stroke="#b8741a" stroke-width="2.5"/>
      <circle cx="40" cy="50" r="1.8" fill="#b8741a"/><circle cx="62" cy="60" r="1.8" fill="#b8741a"/></g>` },

  { id: 'mugcake', name: 'Mug Cake', t: 9, note: 'Mix, nuke, regret nothing.',
    draw: () => `<path d="M66 50 Q86 50 84 64 Q82 78 66 74" fill="none" stroke="${INK}" stroke-width="7"/>
      <rect x="22" y="40" width="46" height="50" rx="8" fill="#ff7b39" ${S}/>
      <path d="M18 44 Q20 18 45 18 Q70 18 72 44 Z" fill="#6b3e1e" ${S}/>
      <path d="M30 30 l3 -3 M44 24 l3 2 M56 30 l3 -2" stroke="#f2c078" stroke-width="3" stroke-linecap="round"/>
      <path d="M30 64 h30" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` },

  { id: 'turkey', name: 'Thanksgiving Plate', t: 28, note: 'Leftovers, day 2. The best day.',
    draw: () => `<ellipse cx="50" cy="62" rx="44" ry="24" fill="#fff" ${S}/><ellipse cx="50" cy="62" rx="34" ry="17" fill="none" stroke="#4cc9f0" stroke-width="2.5"/>
      <path d="M16 60 Q22 44 44 48 Q48 62 32 70 Q18 70 16 60 Z" fill="#d9a066" ${S}/>
      <path d="M50 56 Q52 42 64 44 Q76 46 74 58 Q62 64 50 56 Z" fill="#fff8e8" ${S}/><path d="M56 50 q6 -4 12 2" fill="none" stroke="#8b4a2b" stroke-width="4" stroke-linecap="round"/>
      <circle cx="52" cy="72" r="6" fill="#c1121f" ${S}/><circle cx="63" cy="73" r="5" fill="#c1121f" ${S}/>
      <path d="M72 64 l12 4 M70 70 l12 2" stroke="#2a9d3f" stroke-width="4" stroke-linecap="round"/>` },

  { id: 'oatmeal', name: 'Oatmeal', t: 17, note: 'Watch it — it bubbles over.',
    draw: () => `<path d="M12 52 Q50 54 88 52 Q86 88 50 90 Q14 88 12 52 Z" fill="#4cc9f0" ${S}/>
      <ellipse cx="50" cy="52" rx="38" ry="10" fill="#e8d2a6" ${S}/>
      <circle cx="38" cy="51" r="3" fill="#3a2a8a"/><circle cx="58" cy="49" r="3" fill="#3a2a8a"/><circle cx="64" cy="54" r="2.5" fill="#6b3e1e"/><circle cx="46" cy="55" r="2.5" fill="#6b3e1e"/>
      <path d="M24 70 h52" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 6"/>` },

  { id: 'tots', name: 'Tater Tots', t: 13, note: 'Little potato barrels of joy.',
    draw: () => `<path d="M60 74 q14 -6 26 4 q-6 12 -22 8 z" fill="#d62828" ${S}/>` +
      [[26, 58], [44, 54], [34, 72], [52, 70], [62, 56], [44, 38], [28, 42]].map(([x, y]) => `<rect x="${x - 9}" y="${y - 7}" width="18" height="14" rx="5" fill="#e9a93b" ${S}/><circle cx="${x - 3}" cy="${y}" r="1.4" fill="#b8741a"/><circle cx="${x + 3}" cy="${y - 2}" r="1.4" fill="#b8741a"/>`).join('') },
];

/* things that should NEVER go in a microwave — hit NOPE */
const FORBIDDEN = [
  { id: 'fork', name: 'A Fork', t: 20, forbidden: true, kind: 'metal',
    note: 'Instructions written in crayon by Gary.', reason: 'Metal + microwave = indoor lightning.',
    draw: () => `<g transform="rotate(28 50 55)"><rect x="46" y="48" width="8" height="44" rx="4" fill="#cfd8dc" ${S}/>
      <path d="M34 14 L34 38 Q34 52 50 52 Q66 52 66 38 L66 14 Z" fill="#cfd8dc" ${S}/>
      <path d="M42 14 L42 36 M50 14 L50 36 M58 14 L58 36" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>` },

  { id: 'egg', name: 'Egg (still in the shell)', t: 15, forbidden: true, kind: 'egg',
    note: 'Gary says: "trust me bro".', reason: 'Whole eggs build up steam and EXPLODE.',
    draw: () => `<ellipse cx="50" cy="56" rx="25" ry="32" fill="#fff6e6" ${S}/>
      <circle cx="43" cy="54" r="2.5" fill="${INK}"/><circle cx="57" cy="54" r="2.5" fill="${INK}"/>
      <path d="M44 66 q6 -4 12 0" fill="none" ${S} stroke-width="2.5"/>
      <path d="M70 36 q4 4 2 8" fill="none" stroke="#4cc9f0" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'foil', name: 'Foil-Wrapped Burrito', t: 30, forbidden: true, kind: 'metal',
    note: 'Wrapped "for freshness".', reason: 'Aluminum foil sparks like a tiny thunderstorm.',
    draw: () => `<g transform="rotate(-14 50 56)"><rect x="10" y="38" width="80" height="36" rx="18" fill="#c9cfd6" ${S}/>
      <path d="M20 48 l8 6 l-6 6 l10 4 M44 42 l6 8 l-8 6 l8 10 M66 44 l8 6 l-6 8 l8 6" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M8 50 l-6 -4 M8 60 l-6 2 M92 50 l6 -4 M92 62 l6 3" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>` },

  { id: 'takeout', name: 'Takeout Box', t: 20, forbidden: true, kind: 'metal',
    note: 'Leftover lo mein! Wire handle and all.', reason: 'That little wire handle is metal. Zap city.',
    draw: () => `<path d="M32 46 Q50 4 68 46" fill="none" stroke="#9aa5ad" stroke-width="5"/>
      <path d="M24 46 L76 46 L70 88 L30 88 Z" fill="#fff" ${S}/>
      <path d="M20 46 L36 30 L64 30 L80 46 Z" fill="#f4f4f4" ${S}/>
      <path d="M40 62 q10 -10 20 0 q-10 10 -20 0 M44 74 h12" fill="none" stroke="#e63946" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'grapes', name: 'Halved Grapes', t: 10, forbidden: true, kind: 'plasma',
    note: 'Saw this trick on the internet.', reason: 'Grape halves make actual PLASMA. Science, but no.',
    draw: () => `${[[36, 52], [56, 50], [46, 68], [66, 68], [28, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#9b5de5" ${S}/><circle cx="${x - 3}" cy="${y - 3}" r="3" fill="#d7b8ff"/>`).join('')}
      <path d="M48 40 q2 -10 10 -14" fill="none" stroke="#2a9d3f" stroke-width="4" stroke-linecap="round"/>` },

  { id: 'phone', name: 'Your Phone', t: 20, forbidden: true, kind: 'metal',
    note: 'Battery is cold. Gary had an idea.', reason: 'Do not microwave your phone. Why is this a rule.',
    draw: () => `<rect x="32" y="16" width="36" height="70" rx="8" fill="#2b2d42" ${S}/>
      <rect x="36" y="24" width="28" height="50" rx="3" fill="#4cc9f0"/>
      <circle cx="50" cy="80" r="2.5" fill="#888"/>
      <path d="M42 44 l4 4 l8 -10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },

  { id: 'travelmug', name: 'Steel Travel Mug', t: 15, forbidden: true, kind: 'metal',
    note: 'Keeps coffee hot for 12 hours (allegedly).', reason: 'Stainless steel blocks microwaves and sparks. Pour it into a real mug!',
    draw: () => `<path d="M32 30 L68 30 L64 90 L36 90 Z" fill="#b8c4cc" ${S}/>
      <rect x="28" y="18" width="44" height="14" rx="5" fill="#2b2d42" ${S}/>
      <path d="M41 36 L39 84" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <rect x="44" y="52" width="18" height="14" rx="3" fill="#ff4fa3" ${S}/>` },

  { id: 'goldplate', name: "Grandma's Fancy Plate", t: 20, forbidden: true, kind: 'metal',
    note: 'The one with the pretty gold rim.', reason: 'That gold trim is real metal. It sparks, and the plate is ruined.',
    draw: () => `<ellipse cx="50" cy="60" rx="44" ry="26" fill="#ffd23f" ${S}/><ellipse cx="50" cy="60" rx="37" ry="20" fill="#fff" ${S}/>
      <circle cx="30" cy="60" r="4" fill="#ff4fa3"/><circle cx="70" cy="58" r="4" fill="#7b5cff"/><circle cx="50" cy="47" r="4" fill="#ff4fa3"/><circle cx="50" cy="73" r="3.5" fill="#7b5cff"/>
      <path d="M12 54 l5 2 M86 52 l-5 3" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>` },

  { id: 'styrofoam', name: 'Foam Takeout Box', t: 18, forbidden: true, kind: 'melt',
    note: 'Leftover wings. Foam box and all.', reason: 'Lots of foam containers melt and leak chemicals into your food.',
    draw: () => `<path d="M14 50 L24 30 L76 30 L86 50 Z" fill="#fff" ${S}/>
      <path d="M14 52 L86 52 L80 84 L20 84 Z" fill="#f2f2f2" ${S}/>
      <path d="M44 52 l6 8 l6 -8" fill="#fff" ${S}/>
      ${[[30, 40], [60, 38], [44, 36], [30, 68], [64, 72], [48, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#c9cfd6"/>`).join('')}` },

  { id: 'peppers', name: 'Ghost Peppers', t: 10, forbidden: true, kind: 'gas',
    note: 'Gary: "I just want them warm."', reason: 'Heating super-hot peppers fills the air with spicy fumes. Basically pepper spray.',
    draw: () => [[30, 60, -20, '#d62828'], [52, 56, 8, '#ff7b39'], [72, 62, 26, '#c1121f']].map(([x, y, r, c]) =>
      `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 9} ${y - 18} Q${x + 12} ${y - 20} ${x + 8} ${y} Q${x + 4} ${y + 22} ${x - 2} ${y + 26} Q${x - 10} ${y + 10} ${x - 9} ${y - 18} Z" fill="${c}" ${S}/><path d="M${x} ${y - 19} q2 -8 8 -10" fill="none" stroke="#2a9d3f" stroke-width="4" stroke-linecap="round"/></g>`).join('') +
      `<path d="M47 49 l5 2 M58 49 l-5 2" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>` },

  { id: 'salsajar', name: 'Jar of Salsa (lid on)', t: 15, forbidden: true, kind: 'metal',
    note: 'Metal lid. Screwed on tight.', reason: 'Metal lid = sparks. Sealed jar = pressure. Double nope.',
    draw: () => `<rect x="28" y="34" width="44" height="54" rx="10" fill="#d62828" ${S}/>
      <rect x="24" y="22" width="52" height="14" rx="4" fill="#9aa5ad" ${S}/>
      <path d="M31 25 v8 M39 25 v8 M47 25 v8 M55 25 v8 M63 25 v8 M71 25 v8" stroke="${INK}" stroke-width="1.5"/>
      <rect x="36" y="52" width="28" height="18" rx="3" fill="#fff3c4" ${S}/><path d="M42 61 h16" stroke="#d62828" stroke-width="3" stroke-linecap="round"/>
      <path d="M33 42 v38" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>` },

  { id: 'paperbag', name: 'Brown Paper Lunch Bag', t: 25, forbidden: true, kind: 'fire',
    note: 'Gary wants to reheat his whole lunch, bag and all.', reason: 'Paper bags can catch fire in the microwave.',
    draw: () => `<path d="M24 34 L76 34 L80 90 L20 90 Z" fill="#c8a06a" ${S}/>
      <path d="M24 34 L30 22 L70 22 L76 34" fill="#b58a52" ${S}/>
      <path d="M34 50 q6 -6 10 0 q4 6 10 0 q4 -6 10 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      <text x="50" y="74" text-anchor="middle" font-family="Gochi Hand, cursive" font-size="14" fill="${INK}">GARY</text>` },

  { id: 'hbegg', name: 'Hard-Boiled Egg', t: 12, forbidden: true, kind: 'egg',
    note: "Already cooked, so it's fine… right?", reason: 'Even hard-boiled eggs can explode. Slice it up first!',
    draw: () => `<ellipse cx="50" cy="58" rx="24" ry="30" fill="#fffaf0" ${S}/>
      <path d="M36 46 q6 -8 12 -6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <g transform="rotate(10 66 71)"><rect x="56" y="64" width="20" height="14" rx="3" fill="#ffd23f" ${S}/><text x="66" y="75" text-anchor="middle" font-size="9" font-family="Chewy, cursive" fill="${INK}">HB</text></g>` },

  { id: 'socks', name: "Gary's Wet Socks", t: 30, forbidden: true, kind: 'fire',
    note: 'He stepped in a puddle. He has a meeting.', reason: 'Drying clothes in the microwave is a classic way to start a fire. Also: ew.',
    draw: () => [[0, '#ff4fa3'], [38, '#4cc9f0']].map(([dx, c]) => `<g transform="translate(${dx} ${dx ? 6 : 0})"><path d="M20 18 L40 18 L40 60 Q40 80 24 80 L12 80 Q4 80 6 70 Q8 62 20 62 Z" fill="${c}" ${S}/><path d="M20 28 h20 M20 38 h20" stroke="#fff" stroke-width="4"/></g>`).join('') +
      `<path d="M30 88 q-3 5 0 7 q3 -2 0 -7 M62 92 q-3 5 0 7 q3 -2 0 -7" fill="#4cc9f0" stroke="${INK}" stroke-width="1.5"/>` },
];

const ALL_FOODS = FOODS.concat(FORBIDDEN);

const EGG_SPLAT = `<path d="M20 60 Q8 42 28 38 Q32 18 52 28 Q70 14 76 36 Q96 40 84 58 Q98 78 74 80 Q66 98 48 86 Q28 96 26 80 Q6 76 20 60 Z" fill="#fff6e6" ${S}/>
  <circle cx="52" cy="58" r="15" fill="#ffc93c" ${S}/>
  <path d="M12 26 l8 4 l-6 6 z M86 22 l-6 8 l9 2 z M90 90 l-10 -4 l2 -8 z" fill="#fff" ${S}/>`;
