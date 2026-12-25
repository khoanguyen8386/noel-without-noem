/**
 * Multi-state Pixel Shiba Inu Puppy ("Cún") Sprite Engine
 * Faithfully styled after the uploaded Shiba reference image:
 * - Warm orange-tan fur, cream belly & cheeks, two tiny cream eyebrow dots
 * - Rosy pink pixel blush, crisp dark pixel outline, happy W-shaped smile
 * - Curled tail that wags rhythmically + toggleable tiny pixel Santa hat
 * - Frame-by-frame states: idle, happy, shiver, blush, cheer, pose, celebrate
 */

import { PixelAnimator } from '../../graphics/pixelAnimator.js';
import { drawMatrix } from '../../graphics/pixelSprites.js';

const BASE_W = 24;
const BASE_H = 26; // Extra top room for Santa hat + jump bounce

const SHIBA_PALETTE = {
  '.': null,
  K: '#23111B', // dark pixel outline
  O: '#F29F4B', // Shiba warm orange-tan fur
  o: '#D97E2E', // warm shade
  C: '#FDEED5', // cream belly / muzzle / brow dots
  c: '#E9CFA8', // cream shade
  B: '#F48FB1', // rosy pink blush
  b: '#FF4D79', // deep blush (blush mood)
  R: '#E63946', // Santa hat red
  r: '#B51E2B', // Santa hat shadow
  W: '#FFFFFF', // Santa hat fluffy white
  I: '#72DCFF', // tiny frost puff (shiver)
  G: '#F4D35E', // gold sparkle
};

// Seated Shiba Inu body (24x20) — exact cozy silhouette with curled tail on right
const SHIBA_HEAD_BODY = [
  '.....KK......KK.........',
  '....KOOK....KOOK........',
  '....KCOKKKKKKOCK........',
  '....KCOOOOOOOOCK........',
  '...KOOOOOOCOOOOOK.......',
  '...KOOCOOOOOOCOOK.......',
  '...KOOKOOOOOOKOOK.......',
  '..KCCCKOOOOOOKCCCK......',
  '..KCBCKOOCCOOOKCBK......',
  '..KCCCCCKKKKCCCCCK......',
  '...KCCCKCCCCKCCCK..KKK..',
  '....KKKKCCCCKKKK..KCCOK.',
  '....KOOCCCCCCOOOK.KCOoK.',
  '....KOOCCCCCCOOOK.KCOoK.',
  '....KOOCCcCCCOoOK.KCCoK.',
  '....KOOOCCCCOOooKKOOoK..',
  '....KOoOCCCCOoooOOOOOK..',
  '....KCCKOOOOOKCCKKKKK...',
  '....KKKKK..KKKKK........',
  '........................',
];

// Happy eyes (^ ^) row overrides
const HAPPY_EYE_ROW = '...KCKOOCOOOCOKCK.......';
const BLINK_EYE_ROW = '...KOOOCCOOCCOOOK.......';

// Alternate curled tail frame (wagging up-right 1px)
const TAIL_WAG_ROWS = {
  10: '...KCCCKCCCCKCCCK...KKK.',
  11: '....KKKKCCCCKKKK...KCOoK',
  12: '....KOOCCCCCCOOOK..KCCoK',
  13: '....KOOCCCCCCOOOK.KCCoK.',
  14: '....KOOCCcCCCOoOK.KOOoK.',
};

// Tiny toggleable pixel Santa hat placed on top of Shiba's head
const SANTA_HAT_ROWS = [
  '..........KKKK..........',
  '.........KRRRRK.........',
  '........KRRRRRRKKK......',
  '.......KRRRRRRRKWK......',
  '......KWWWWWWWWWWK......',
];

export class ShibaMascotSprite {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ wearSantaHat?: boolean }} [options]
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.canvas.width = BASE_W * 4;
    this.canvas.height = BASE_H * 4;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.mood = 'idle';
    this.wearSantaHat = options.wearSantaHat !== false;
    this.moodTimer = null;
    this.animator = new PixelAnimator(6, (frame) => this.render(frame));
  }

  start() {
    this.animator.start();
  }

  stop() {
    if (this.moodTimer) {
      clearTimeout(this.moodTimer);
      this.moodTimer = null;
    }
    this.animator.stop();
  }

  setSantaHat(enabled) {
    this.wearSantaHat = Boolean(enabled);
    this.render(this.animator.frameIndex);
  }

  setMood(mood, revertAfterMs = 0) {
    this.mood = mood || 'idle';
    if (this.moodTimer) {
      clearTimeout(this.moodTimer);
      this.moodTimer = null;
    }
    if (this.mood === 'shiver') this.animator.setFps(10);
    else if (this.mood === 'happy' || this.mood === 'celebrate') this.animator.setFps(8);
    else if (this.mood === 'listen') this.animator.setFps(5);
    else this.animator.setFps(5);

    this.render(this.animator.frameIndex);

    if (revertAfterMs > 0) {
      this.moodTimer = setTimeout(() => {
        this.mood = 'idle';
        this.animator.setFps(5);
        this.render(this.animator.frameIndex);
      }, revertAfterMs);
    }
  }

  render(frame = 0) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const scale = 4;

    // Frame-based offsets (strict discrete integer pixels)
    let ox = 0;
    let oy = 5;

    if (this.mood === 'idle') {
      oy = 5 + (frame % 6 === 3 ? 1 : 0); // subtle 1px breathing bob
    } else if (this.mood === 'happy' || this.mood === 'celebrate') {
      oy = 5 - (frame % 2 === 0 ? 2 : 0); // joyful jump
    } else if (this.mood === 'shiver') {
      ox = frame % 2 === 0 ? -1 : 1;      // cute shiver
    } else if (this.mood === 'cheer') {
      oy = 5 - (frame % 2 === 0 ? 1 : 0);
    } else if (this.mood === 'listen') {
      // Gentle left-right sway listening to voice recording beat
      const sway = [-1, 0, 1, 0];
      ox = sway[frame % 4];
      oy = 5 + (frame % 2 === 0 ? 0 : 1);
    } else if (this.mood === 'pose') {
      oy = 4;
    }

    // Build active matrix clone
    const matrix = SHIBA_HEAD_BODY.slice();

    // Wag curled tail rhythmically
    const wagNow = (this.mood === 'happy' || this.mood === 'celebrate' || this.mood === 'cheer')
      ? frame % 2 === 0
      : frame % 4 === 1;
    if (wagNow) {
      Object.entries(TAIL_WAG_ROWS).forEach(([rowIdx, line]) => {
        matrix[Number(rowIdx)] = line;
      });
    }

    // Eye expressions
    if (
      this.mood === 'happy'
      || this.mood === 'celebrate'
      || this.mood === 'blush'
      || this.mood === 'pose'
      || this.mood === 'listen'
    ) {
      matrix[6] = HAPPY_EYE_ROW;
    } else if (this.mood === 'idle' && frame % 16 === 0) {
      matrix[6] = BLINK_EYE_ROW;
    }

    // Deeper blush tint during warm wind / blush / happy / listening
    const palette = { ...SHIBA_PALETTE };
    if (this.mood === 'blush' || this.mood === 'happy' || this.mood === 'listen') {
      palette.B = palette.b;
    }

    // Draw Shiba body
    drawMatrix(ctx, matrix, palette, ox * scale, oy * scale, scale);

    // Optional cute Santa hat
    if (this.wearSantaHat) {
      const hatOffsetY = Math.max(0, oy - 4);
      drawMatrix(ctx, SANTA_HAT_ROWS, palette, ox * scale, hatOffsetY * scale, scale);
    }

    // Small pixel accents for expressive moods
    if (this.mood === 'shiver') {
      ctx.fillStyle = '#72DCFF';
      ctx.fillRect((2 + (frame % 2)) * scale, 10 * scale, scale, scale);
      ctx.fillRect(1 * scale, 12 * scale, scale, scale);
    } else if (this.mood === 'celebrate' || this.mood === 'cheer') {
      ctx.fillStyle = frame % 2 === 0 ? '#F4D35E' : '#FF6B7B';
      ctx.fillRect(2 * scale, 4 * scale, scale, scale);
      ctx.fillRect(20 * scale, 3 * scale, scale, scale);
      ctx.fillRect(22 * scale, 7 * scale, scale, scale);
    } else if (this.mood === 'listen') {
      // Tiny pixel music-note sparkles bobbing beside Cún
      const ny = frame % 2 === 0 ? 4 : 3;
      ctx.fillStyle = '#E63946';
      ctx.fillRect(2 * scale, ny * scale, scale, scale * 3);
      ctx.fillRect(1 * scale, (ny + 2) * scale, scale, scale);
      ctx.fillRect(2 * scale, ny * scale, scale * 2, scale);
      ctx.fillStyle = '#F4D35E';
      ctx.fillRect(21 * scale, (ny + 1) * scale, scale, scale * 3);
      ctx.fillRect(20 * scale, (ny + 3) * scale, scale, scale);
    }
  }
}

/**
 * Utility to render a small static Shiba sticker onto Photobooth frames or Vouchers!
 */
export function createShibaStickerCanvas(scale = 3, withSantaHat = true) {
  const c = document.createElement('canvas');
  c.width = BASE_W * scale;
  c.height = BASE_H * scale;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const matrix = SHIBA_HEAD_BODY.slice();
  matrix[6] = HAPPY_EYE_ROW;
  drawMatrix(ctx, matrix, SHIBA_PALETTE, 0, 5 * scale, scale);
  if (withSantaHat) {
    drawMatrix(ctx, SANTA_HAT_ROWS, SHIBA_PALETTE, 0, 1 * scale, scale);
  }
  return c;
}
