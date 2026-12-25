/**
 * 16-Bit Pixel Sprite Matrices & Cached Offscreen Renderers
 * Includes:
 * - 9 Christmas icons/stickers (Santa hat, candy cane, bell, stocking, tree, sleigh, snow globe, "25" calendar, gift box)
 * - Multi-pattern symmetrical pixel snowflakes (large ornate, medium crystal, tiny diamond/cross)
 * - Hearts, frost crystals, Sugar Candy Box, audio speaker icons, and default pixel partner avatar
 */

const spriteCache = new Map();

/**
 * Render an ASCII matrix + palette directly onto a 2D context.
 */
export function drawMatrix(ctx, matrix, palette, x = 0, y = 0, scale = 1) {
  for (let row = 0; row < matrix.length; row++) {
    const line = matrix[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x + col * scale), Math.round(y + row * scale), scale, scale);
    }
  }
}

/**
 * Create a cached offscreen canvas for a sprite matrix.
 */
export function renderMatrixToCanvas(key, matrix, palette, scale = 1) {
  const cacheKey = `${key}@${scale}`;
  if (spriteCache.has(cacheKey)) {
    return spriteCache.get(cacheKey);
  }
  const h = matrix.length;
  const w = matrix[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawMatrix(ctx, matrix, palette, 0, 0, scale);
  spriteCache.set(cacheKey, canvas);
  return canvas;
}

const CHRISTMAS_PALETTE = {
  '.': null,
  K: '#23111B', // dark outline
  R: '#E63946', // berry red
  r: '#B51E2B', // deep red shadow
  L: '#FF6B7B', // bright red highlight
  W: '#FFFFFF', // pure white
  C: '#E9ECF2', // cool snow shadow
  G: '#F4D35E', // champagne gold
  g: '#C9981C', // gold shadow
  Y: '#FFF2A6', // gold highlight
  T: '#2D9E5B', // pine green
  t: '#1C6E3D', // pine shadow
  E: '#55D17C', // bright green ribbon
  B: '#7AD0F5', // globe glass blue
  b: '#C9EEFF', // glass highlight
  N: '#8D5B3E', // warm wood brown
  n: '#5E3A26', // dark wood
  P: '#FFC2D9', // pastel pink
};

/**
 * 9 Classic 16-bit Christmas Icon Matrices (16x16)
 */
export const CHRISTMAS_ICON_MATRICES = {
  santaHat: [
    '......KKK.......',
    '.....KWWWK......',
    '.....KWWWK......',
    '....KKRRRKK.....',
    '...KLRRRRRRK....',
    '..KLRRRRRRRrK...',
    '..KRRRRRRRRrK...',
    '.KLRRRRRRRRRrK..',
    '.KRRRRRRRRRRrK..',
    '.KRRRRRRRRRRrK..',
    'KWWWWWWWWWWWWWK.',
    'KWWWWWWWWWWCWCK.',
    'KCCCCWWWWCCCCCK.',
    '.KKKKKKKKKKKKK..',
    '................',
    '................',
  ],
  candyCane: [
    '.....KKKKKK.....',
    '....KWWWRRRK....',
    '...KRRWWWRRRK...',
    '...KRRK..KWWK...',
    '...KWWK..KRRK...',
    '...KRRK..KKKK...',
    '...KWWK.........',
    '...KRRK.........',
    '...KWWK.........',
    '...KRRK.........',
    '...KWWK.........',
    '...KRRK.........',
    '...KWWK.........',
    '...KRRK.........',
    '....KK..........',
    '................',
  ],
  goldenBell: [
    '.......KK.......',
    '......KGGK......',
    '.....KYYYYK.....',
    '....KYGGGGgK....',
    '....KGGGGGGgK...',
    '....KGGGGGGgK...',
    '...KYGGGGGGgK...',
    '...KGGGGGGGGgK..',
    '..KYGGGGGGGGgK..',
    '..KGGGGGGGGGGgK.',
    '.KYYYYGGGGGGggK.',
    '.KGGGGGGGGGGGGK.',
    '..KKKKKggKKKKK..',
    '......KGGK......',
    '.......KK.......',
    '................',
  ],
  stocking: [
    '......KKKKKKKK..',
    '.....KWWWWWWWWK.',
    '.....KWWCCCCWWK.',
    '......KRRRRRRK..',
    '......KRWRWRWK..',
    '......KRRRRRrK..',
    '......KRRRRRrK..',
    '.....KLRRRRRrK..',
    '...KKLRRRRRRrK..',
    '..KWWWRRRRRRrK..',
    '.KWWWRRRRRRWWK..',
    '.KWWCRRRRRWWWK..',
    '.KCCCRRRRRrWWK..',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
  ],
  christmasTree: [
    '.......KK.......',
    '......KYYK......',
    '.......KK.......',
    '......KTTK......',
    '.....KTTTTK.....',
    '....KTRTTGTK....',
    '...KTTTTTTTTK...',
    '....KTTBTTTK....',
    '...KTTTTRTTTK...',
    '..KTTTTTTTYTTK..',
    '.KTBTTTTRTTTTTK.',
    'KTTTYTTTTTTTTTTK',
    '.KKKKKKNNKKKKKK.',
    '......KNNK......',
    '......KnnK......',
    '......KKKK......',
  ],
  sleigh: [
    '...........KKKK.',
    '..........KGGYYK',
    '...KKK...KGRRRK.',
    '..KGGGK..KRRRRK.',
    '..KRRRRKKRRRRrK.',
    '..KRRRRRRRRRRrK.',
    '..KRRRRRRRRRrK..',
    '..KRRRRRRRRrK...',
    '...KKKKKKKKK....',
    '....K.....K.....',
    '.KKKGGGGGGGGKKK.',
    'K..K........K..K',
    '.KKKKKKKKKKKKKK.',
    '................',
    '................',
    '................',
  ],
  snowGlobe: [
    '.....KKKKKK.....',
    '...KKbbbbbbKK...',
    '..KbWWWWBbbBbK..',
    '..KbBBWTTBBbBK..',
    '.KbBBBTTTTBBbBK.',
    '.KbBBTTRTTTBBbK.',
    '.KbBBTTTTTTBBbK.',
    '.KbWWTTNNTTWWbK.',
    '..KWWWWWWWWWWK..',
    '..KCCCCCCCCCCK..',
    '..KKNNNNNNNNKK..',
    '.KNNNYYYYYYNNNK.',
    '.KNNNNNNNNNNNNK.',
    '.KKKKKKKKKKKKKK.',
    '................',
    '................',
  ],
  calendar25: [
    '...KK......KK...',
    '.KKKKKKKKKKKKKK.',
    '.KCCCCCCCCCCCCK.',
    '.KWWWWWWWWWWWWK.',
    '.KKKKKKKKKKKKKK.',
    '.KWWWWWWWWWWWWK.',
    '.KWWWRRRWWRRRWK.',
    '.KWWWWWRWWRWWWK.',
    '.KWWWRRRWWRRRWK.',
    '.KWWRWWWWWWWRWK.',
    '.KWWWRRRWWRRRWK.',
    '.KWWWWWWWWWWCKK.',
    '.KWWWWWWWWWCWWK.',
    '.KKKKKKKKKKKKKK.',
    '................',
    '................',
  ],
  giftBox: [
    '....KK....KK....',
    '...KEEK..KEEK...',
    '...KEgEKKegEK...',
    '....KKGEEGKK....',
    '.KKKKKKKKKKKKKK.',
    '.KLRRREEERRRRrK.',
    '.KRRRRgEgRRRRrK.',
    '.KKKKKKKKKKKKKK.',
    '..KRRREgERRRrK..',
    '..KRRREgERRRrK..',
    '..KRRREgERRRrK..',
    '..KRRREgERRRrK..',
    '..KRRREgERRRrK..',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
  ],
};

export const CHRISTMAS_ICON_KEYS = Object.keys(CHRISTMAS_ICON_MATRICES);

export function getChristmasIcon(name, scale = 3) {
  const matrix = CHRISTMAS_ICON_MATRICES[name] || CHRISTMAS_ICON_MATRICES.giftBox;
  return renderMatrixToCanvas(`xmas:${name}`, matrix, CHRISTMAS_PALETTE, scale);
}

/**
 * Mount a crisp canvas copy of one of the 9 Christmas pixel icons into a container.
 */
export function createChristmasIconCanvas(name, scale = 3) {
  const src = getChristmasIcon(name, scale);
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.className = 'pixel-art';
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);
  return c;
}

/**
 * Symmetrical pixel snowflakes inspired by the user's snowflake sheet
 * (large ornate branched, medium crystal, small cross/diamond).
 */
export const SNOWFLAKE_MATRICES = {
  largeA: [
    '......X......',
    '....X.X.X....',
    '.....XXX.....',
    '..X...X...X..',
    '.X.X.X.X.X.X.',
    '..XXX.X.XXX..',
    'XXXXXX.XXXXXX',
    '..XXX.X.XXX..',
    '.X.X.X.X.X.X.',
    '..X...X...X..',
    '.....XXX.....',
    '....X.X.X....',
    '......X......',
  ],
  largeB: [
    '.....X.....',
    '...X.X.X...',
    '.X..XXX..X.',
    '..X..X..X..',
    '..XX.X.XX..',
    'XXXXX.XXXXX',
    '..XX.X.XX..',
    '..X..X..X..',
    '.X..XXX..X.',
    '...X.X.X...',
    '.....X.....',
  ],
  mediumA: [
    '...X...',
    '.X.X.X.',
    '..XXX..',
    'XXX.XXX',
    '..XXX..',
    '.X.X.X.',
    '...X...',
  ],
  mediumB: [
    '..X..',
    '.X.X.',
    'X.X.X',
    '.X.X.',
    '..X..',
  ],
  smallCross: [
    '.X.',
    'XXX',
    '.X.',
  ],
  dot: [
    'X',
  ],
};

export function getSnowflakeSprite(kind, color = '#FFFFFF', scale = 2) {
  const matrix = SNOWFLAKE_MATRICES[kind] || SNOWFLAKE_MATRICES.mediumA;
  return renderMatrixToCanvas(`flake:${kind}:${color}`, matrix, { '.': null, X: color }, scale);
}

/**
 * Pixel Hearts (pink, vibrant red, gold)
 */
const HEART_MATRIX = [
  '.XX.XX.',
  'XXXXXXX',
  'XXXXXXX',
  '.XXXXX.',
  '..XXX..',
  '...X...',
];

const HEART_OUTLINED_MATRIX = [
  '.KK.KK.',
  'KHHKRRK',
  'KHRRRRK',
  'KRRRRrK',
  '.KRRrK.',
  '..KrK..',
  '...K...',
];

export function getHeartSprite(color = '#FF2E63', scale = 2) {
  return renderMatrixToCanvas(`heart:${color}`, HEART_MATRIX, { '.': null, X: color }, scale);
}

export function getOutlinedHeartSprite(scale = 2) {
  return renderMatrixToCanvas('heart:outlined', HEART_OUTLINED_MATRIX, {
    '.': null,
    K: '#3D182C',
    H: '#FFB3C6',
    R: '#FF2E63',
    r: '#C9184A',
  }, scale);
}

/**
 * Pixel Frost Crystal Shard
 */
const FROST_MATRIX = [
  '..K..',
  '.KBK.',
  'KWBWK',
  '.KBK.',
  '..K..',
];

export function getFrostSprite(scale = 2) {
  return renderMatrixToCanvas('frost', FROST_MATRIX, {
    '.': null,
    K: '#1B4263',
    B: '#72DCFF',
    W: '#FFFFFF',
  }, scale);
}

/**
 * Audio On / Off Speaker Pixel Icons (12x12)
 */
const SPEAKER_ON_MATRIX = [
  '......K.....',
  '.....KK..K..',
  '..KKKKK...K.',
  '.KWWWWK.K.K.',
  '.KWWWWK..KK.',
  '.KWWWWK..KK.',
  '.KWWWWK.K.K.',
  '..KKKKK...K.',
  '.....KK..K..',
  '......K.....',
];

const SPEAKER_OFF_MATRIX = [
  '......K.....',
  '.....KK.....',
  '..KKKKK.K.K.',
  '.KWWWWK..K..',
  '.KWWWWK.K.K.',
  '.KWWWWK..K..',
  '.KWWWWK.K.K.',
  '..KKKKK.....',
  '.....KK.....',
  '......K.....',
];

export function drawAudioIcon(canvas, muted) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const mat = muted ? SPEAKER_OFF_MATRIX : SPEAKER_ON_MATRIX;
  const palette = { '.': null, K: muted ? '#B51E2B' : '#3D182C', W: '#FFC2D9' };
  drawMatrix(ctx, mat, palette, 0, 2, 2);
}

/**
 * Sugar Candy Box (24x20) — pastel pink & white box wrapped in candy ribbon
 * Used beneath the snow pile (Stage 2) and coated in sugar crust (Stage 3).
 */
const SUGAR_BOX_MATRIX = [
  '.....KKK......KKK.......',
  '....KPPPK....KPPPK......',
  '....KPWWPK..KPWWPK......',
  '.....KKKKGYYGKKKK.......',
  '.KKKKKKKKKKKKKKKKKKKKKK.',
  'KWWWWWWWWGYYGWWWWWWWWWWK',
  'KPPPPPPPPGGGGPPPPPPPPPPK',
  'KWWWWWPPPGYYGPPPPWWWWWCK',
  'KKKKKKKKKKKKKKKKKKKKKKKK',
  '.KPPPPPPPGYYGPPPPPPPPPK.',
  '.KPWWWWWWGGGGWWWWWWWWpK.',
  '.KPPPPPPPGYYGPPPPPPPPpK.',
  '.KWWWWWWWGYYGWWWWWWWWpK.',
  '.KPPPPPPPGYYGPPPPPPPPpK.',
  '.KWWWWWWWGYYGWWWWWWWWpK.',
  '.KPPPPPPPGYYGPPPPPPPPpK.',
  '.Kpppppppggggpppppppppk.',
  '.KKKKKKKKKKKKKKKKKKKKKK.',
];

const SUGAR_BOX_PALETTE = {
  '.': null,
  K: '#3D182C',
  W: '#FFFFFF',
  C: '#FFE4EF',
  P: '#FFB3C9',
  p: '#E883A7',
  G: '#F4D35E',
  g: '#C9981C',
  Y: '#FFF5B8',
  k: '#3D182C',
};

export function getSugarBoxCanvas(scale = 4) {
  return renderMatrixToCanvas('sugarBox', SUGAR_BOX_MATRIX, SUGAR_BOX_PALETTE, scale);
}

/**
 * Built-in fallback pixel partner holding out a half-heart (Remote Couple Mode)
 * Used if assets/images/partner-cutout.png is missing or removed by the user.
 */
const DEFAULT_PARTNER_MATRIX = [
  '.............KKKK...........',
  '............KRRRRK..........',
  '...........KRRRRRRK.........',
  '..........KRRRRRRRRKKK......',
  '.........KRRRRRRRRRKWK......',
  '........KWWWWWWWWWWKWK......',
  '........KWWWWWWWWWWKKK......',
  '........KHHHHHHHHHHK........',
  '.......KHHhHHHHHhHHHK.......',
  '.......KHHSSSSSSSSHHK.......',
  '.......KHSSSSSSSSSSHK.......',
  '.......KSSKSSSSSSKSSK.......',
  '.......KSSKSSSSSSKSSK.......',
  '.......KSBSSSSSSSSBSK.......',
  '.......KSSSSSKKSSSSSK.......',
  '........KSSSSSSSSSSK........',
  '.........KKKssssKKK.........',
  '....KKKK..KWWWWWWK..........',
  '...KPppPKKRRDRRRRRK.........',
  '..KPppPKKGGGGGGGGGGK........',
  '..KPPPPKGGGgYGGYgGGGK.......',
  '..KPPPKSSGGgGGGGgGGGK.......',
  '...KPPKSSGGGGGGGGGGGK.......',
  '....KPK.KGGGgYYgGGGGK.......',
  '.....K..KGGGGGGGGGGGK.......',
  '........KRRDRRRRRRDRK.......',
  '........KWWWWWWWWWWWK.......',
  '........KJJJJJJJJJJJK.......',
  '........KJJJJJKJJJJJK.......',
  '........KJJJJJKJJJJJK.......',
  '........KDDDDDKDDDDDK.......',
  '........KKKKKK.KKKKKK.......',
];

const DEFAULT_PARTNER_PALETTE = {
  '.': null,
  K: '#26121C',
  R: '#E63946',
  D: '#B51E2B',
  W: '#FFFDF7',
  H: '#3B241A',
  h: '#5C3A2A',
  S: '#FFE0C6',
  s: '#F2C4A5',
  B: '#F48FB1',
  G: '#2E8B57',
  g: '#20663F',
  Y: '#F4D35E',
  P: '#FF2E63',
  p: '#FF94B0',
  J: '#3A5683',
};

export function createDefaultPartnerCanvas(scale = 6) {
  return renderMatrixToCanvas('defaultPartner', DEFAULT_PARTNER_MATRIX, DEFAULT_PARTNER_PALETTE, scale);
}

/**
 * Pixel Ribbon / Bow accent for headers & vouchers
 */
export function drawPixelSnowmanMini(ctx, x, y, scale, hatColor = '#E63946', hatShade = '#B51E2B') {
  const palette = {
    '.': null,
    K: '#3D182C',
    W: '#FFFFFF',
    C: '#DCEBFA',
    H: hatColor,
    h: hatShade,
    O: '#F28C28',
  };
  const matrix = [
    '...HH...',
    '..HHHH..',
    '.HhhhhH.',
    '.WWWWWW.',
    '.WKWWKW.',
    '.WWWOOW.',
    '.CHHHHC.',
    'KWWWWWWK',
    'KWWWHWWK',
    'KWWWWCWK',
    'KWWWHWWK',
    '.KKKKKK.',
  ];
  drawMatrix(ctx, matrix, palette, x, y, scale);
}
