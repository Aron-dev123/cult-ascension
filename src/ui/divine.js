// Göttlicher Zug: je Lehre eine kurze Papierszene über der Duellbühne (Feld 200 × 150, von links gesehen).
// Alles sind ausgeschnittene Formen mit heller Kante und Schatten; bewegt wird nur über CSS (style.css, .szene).
const f = (v) => +v.toFixed(1);
const cut = (d, fill, cls = '', k = 0) => `<path class="${cls}" style="--k:${k}" d="${d}" fill="${fill}"/>`;
const dot = (x, y, r, cls = '', k = 0, fill = '#fffdf0') => `<circle class="${cls}" style="--k:${k}" cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}"/>`;
const flame = (x, y, w, h) => `M${x} ${y}C${f(x - w)} ${f(y - h * 0.2)} ${f(x - w * 0.7)} ${f(y - h * 0.55)} ${f(x - w * 0.18)} ${f(y - h * 0.62)}C${f(x - w * 0.3)} ${f(y - h * 0.82)} ${f(x + w * 0.05)} ${f(y - h * 0.9)} ${f(x + w * 0.3)} ${f(y - h)}C${f(x + w * 0.2)} ${f(y - h * 0.74)} ${f(x + w * 1.05)} ${f(y - h * 0.5)} ${x + w} ${f(y - h * 0.24)}C${f(x + w * 0.9)} ${f(y - h * 0.05)} ${f(x + w * 0.5)} ${y} ${x} ${y}z`;
const eye = (x, y, s) => `M${f(x - s)} ${y}Q${x} ${f(y - s * 1.1)} ${f(x + s)} ${y}Q${x} ${f(y + s * 1.1)} ${f(x - s)} ${y}zM${x} ${f(y - s * 0.34)}a${f(s * 0.34)} ${f(s * 0.34)} 0 1 0 .1 0z`;
const star = (x, y, r, n = 7) => `M${Array.from({ length: n * 2 }, (_, k) => { const a = (k / (n * 2)) * Math.PI * 2, q = k % 2 ? r * 0.55 : r; return `${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q)}`; }).join('L')}z`;

const SCENES = {
  // Drei Feuerlagen rollen zum Gegner, Funken voraus
  flamme: () => `<g class="zug">${cut(flame(40, 150, 46, 126), '#c8382c', 'zack', 0)}${cut(flame(44, 150, 34, 96), '#f28a2e', 'zack', 1)}${cut(flame(48, 150, 21, 62), '#ffe08a', 'zack', 2)}${Array.from({ length: 9 }, (_, k) => dot(78 + (k * 37) % 46, 30 + (k * 29) % 96, 1.6 + (k % 3), 'funke', k, k % 2 ? '#ffe9a8' : '#ffb03c')).join('')}</g>`,
  // Felsen schieben sich vor den Gott
  fels: () => `${cut('M4 152L10 96L26 70L44 84L50 152z', '#8b7f86', 'hoch', 0)}${cut('M34 152L42 74L62 52L82 78L86 152z', '#a79a9c', 'hoch', 1)}${cut('M66 152L74 104L92 90L106 112L110 152z', '#776b78', 'hoch', 2)}${cut('M48 92L60 70L70 84L58 100z', '#c9bcb8', 'hoch', 1)}${Array.from({ length: 8 }, (_, k) => dot(12 + k * 13, 146 - (k % 3) * 5, 2 + (k % 2), 'staub', k, '#e9ddd0')).join('')}`,
  // Windbögen reißen den Gott zur Seite, gelochte Tritte bleiben zurück
  ausweichen: () => `${[[36, 0, '#fff6e2'], [66, 1, 'var(--c)'], [98, 2, '#fff6e2']].map(([y, k, c]) => cut(`M-10 ${y}Q60 ${y - 26} 128 ${y - 4}Q142 ${y - 1} 132 ${y + 7}Q66 ${y - 14} -10 ${y + 12}z`, c, 'wehen', k)).join('')}${Array.from({ length: 6 }, (_, k) => `<ellipse class="tritt" style="--k:${k}" cx="${16 + k * 13}" cy="${142 - (k % 2) * 7}" rx="4.6" ry="2.6" fill="#fffdf0"/>`).join('')}`,
  // Fest: drehende Sterne, Girlande, Konfetti
  rausch: () => `${cut('M-6 8Q50 40 100 14Q150 40 206 8L206 12Q150 45 100 19Q50 45 -6 12z', '#7c3355')}${Array.from({ length: 9 }, (_, k) => { const x = 8 + k * 23, y = 14 + Math.abs(Math.sin((k / 8) * Math.PI * 2)) * 14; return cut(`M${x - 6} ${f(y)}L${x + 6} ${f(y)}L${x} ${f(y + 13)}z`, ['#ffc436', 'var(--c)', '#fff6e2'][k % 3], 'wimpel', k); }).join('')}${cut(star(46, 78, 30, 9), 'var(--c)', 'kreisel', 0)}${cut(star(46, 78, 17, 7), '#ffe08a', 'kreisel zurueck', 1)}${Array.from({ length: 16 }, (_, k) => `<rect class="konfetti" style="--k:${k}" x="${(k * 47) % 196}" y="-8" width="5" height="3.4" fill="${['#ffc436', '#fff6e2', 'var(--c)', '#e9a7a0'][k % 4]}"/>`).join('')}`,
  // Augenkarten klappen rund um den Gegner auf
  trugbild: () => [[104, 40, 15, 0], [134, 22, 20, 1], [170, 34, 16, 2], [98, 84, 12, 3], [186, 78, 14, 4], [120, 116, 11, 5], [166, 118, 13, 6]].map(([x, y, s, k]) => `<g class="auge" style="--k:${k};transform-origin:${x}px ${y}px">${cut(eye(x, y, s * 1.3), '#2a1433')}${cut(eye(x, y, s), k % 2 ? 'var(--c)' : '#fffdf0')}</g>`).join(''),
  // Eine große Waage pendelt sich aus
  ausgleich: () => `${cut('M96 150L98 26L102 26L104 150z', '#7c3355', 'hoch', 0)}${cut(star(100, 24, 9, 8), '#ffe08a', 'kreisel', 0)}<g class="balken">${cut('M24 28Q100 14 176 28L176 33Q100 20 24 33z', '#ffc436')}${[[28, 'var(--c)'], [172, 'var(--o)']].map(([x, c]) => `<g class="schale" style="transform-origin:${x}px 30px"><path d="M${x} 31L${x - 19} 74M${x} 31L${x + 19} 74" stroke="#fff6e2" stroke-width="1.6" fill="none"/>${[0, 1, 2, 3].map((k) => cut(`M${x - 14} ${70 - k * 5}h28v3.6h-28z`, k % 2 ? '#fff6e2' : c)).join('')}${cut(`M${x - 23} 73Q${x} 94 ${x + 23} 73z`, '#fffdf0')}</g>`).join('')}</g>`,
};

// side: 'a' = eigener Gott links, 'b' = Rivale rechts (gespiegelt); color und other = Farben der beiden
export const divineScene = (id, side, color, other) => (SCENES[id] ? `<svg class="szene s-${id} ${side}" viewBox="0 0 200 150" preserveAspectRatio="none" aria-hidden="true" style="--c:${color};--o:${other}">${SCENES[id]()}</svg>` : '');
export const DIVINE_IDS = Object.keys(SCENES);
