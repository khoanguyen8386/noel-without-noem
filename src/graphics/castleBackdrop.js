/**
 * White Pixel Snow Castle Backdrop ("Lâu Đài Tuyết")
 * Faithful 16-bit pixel rendering inspired by the reference photo:
 * - Multi-tiered pure-white stone walls with subtle pale-ice brick accents
 * - Tall central pointed spire & flanking conical towers
 * - Champagne gold (#F4D35E) crests, roof tips, medallions & grand arch gate
 * - Gently twinkling warm pixel windows (4 FPS discrete steps)
 * - 4 cute chubby pixel snowmen on pedestals wearing alternating blue & red hats/scarves
 */

import { scalePixelCanvas } from '../core/deviceGuard.js';
import { PixelAnimator } from './pixelAnimator.js';
import { drawPixelSnowmanMini } from './pixelSprites.js';

const LOGICAL_W = 320;
const LOGICAL_H = 148;

export class CastleBackdrop {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = scalePixelCanvas(canvas, LOGICAL_W, LOGICAL_H);
    this.animator = new PixelAnimator(3, (frame) => this.render(frame));
    // Pre-computed warm window positions [x, y, w, h, phase]
    this.windows = [
      [158, 22, 4, 5, 0],
      [149, 44, 3, 5, 1],
      [168, 44, 3, 5, 2],
      [139, 66, 3, 4, 3],
      [150, 66, 3, 4, 1],
      [167, 66, 3, 4, 0],
      [178, 66, 3, 4, 2],
      [96, 86, 3, 5, 2],
      [112, 86, 3, 5, 0],
      [205, 86, 3, 5, 1],
      [221, 86, 3, 5, 3],
      [50, 102, 2, 4, 1],
      [58, 102, 2, 4, 0],
      [260, 102, 2, 4, 2],
      [268, 102, 2, 4, 3],
    ];
  }

  mount() {
    this.ctx = scalePixelCanvas(this.canvas, LOGICAL_W, LOGICAL_H);
    this.animator.start();
  }

  unmount() {
    this.animator.stop();
  }

  redraw() {
    this.render(this.animator.frameIndex);
  }

  _rect(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  _triangleRoof(cx, baseY, halfW, height, colorMain = '#FFFFFF', colorShade = '#E4EFFA', goldTip = true) {
    for (let i = 0; i < height; i++) {
      const ratio = i / Math.max(1, height - 1);
      const half = Math.max(1, Math.round(halfW * ratio));
      const y = baseY - height + i;
      this._rect(cx - half, y, half, 1, colorMain);
      this._rect(cx, y, half + 1, 1, colorShade);
    }
    // Thin crisp outline on roof sides
    this.ctx.fillStyle = '#B8CDE2';
    for (let i = 0; i < height; i += 2) {
      const half = Math.max(1, Math.round(halfW * (i / Math.max(1, height - 1))));
      const y = baseY - height + i;
      this._rect(cx - half - 1, y, 1, 2, '#B8CDE2');
      this._rect(cx + half + 1, y, 1, 2, '#A5BCD4');
    }
    if (goldTip) {
      this._rect(cx - 1, baseY - height - 4, 3, 2, '#F4D35E');
      this._rect(cx, baseY - height - 6, 1, 2, '#FFF3B0');
      this._rect(cx - 1, baseY - height - 2, 3, 2, '#C9981C');
    }
  }

  _drawSnowflakeEmblem(cx, cy, color = '#4A90C2') {
    this._rect(cx - 2, cy, 5, 1, color);
    this._rect(cx, cy - 2, 1, 5, color);
    this._rect(cx - 1, cy - 1, 1, 1, color);
    this._rect(cx + 1, cy - 1, 1, 1, color);
    this._rect(cx - 1, cy + 1, 1, 1, color);
    this._rect(cx + 1, cy + 1, 1, 1, color);
  }

  _drawGoldMedallion(cx, cy) {
    this._rect(cx - 2, cy - 3, 5, 7, '#C9981C');
    this._rect(cx - 2, cy - 2, 4, 5, '#F4D35E');
    this._rect(cx - 1, cy - 2, 2, 3, '#FFF5B8');
  }

  _drawBattlements(x, y, width, color = '#FFFFFF', shade = '#DCE8F5') {
    for (let bx = x; bx < x + width; bx += 6) {
      this._rect(bx, y - 3, 4, 3, color);
      this._rect(bx + 3, y - 3, 1, 3, shade);
      this._rect(bx, y - 4, 4, 1, '#C5D8EC');
    }
  }

  _drawPedestal(cx, groundY, w = 30, h = 10) {
    const x = cx - Math.floor(w / 2);
    this._rect(x, groundY - h, w, h, '#FFFFFF');
    this._rect(x, groundY - h, w, 2, '#F4D35E');
    this._rect(x + w - 4, groundY - h + 2, 4, h - 2, '#DCE8F5');
    this._rect(x, groundY - h, 1, h, '#B8CDE2');
    this._rect(x + w - 1, groundY - h, 1, h, '#9FB8D1');
    this._drawSnowflakeEmblem(cx, groundY - 4, '#5B96C2');
  }

  _drawWallBricks(x, y, w, h) {
    this.ctx.fillStyle = '#EBF2FA';
    for (let row = y + 4; row < y + h; row += 6) {
      this._rect(x + 2, row, w - 4, 1, '#E6EFF9');
    }
  }

  render(frame = 0) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle soft pastel snow hill behind castle base
    this._rect(0, 126, LOGICAL_W, 22, '#FFFFFF');
    this._rect(0, 124, LOGICAL_W, 2, '#FFEAF2');
    this._rect(0, 134, LOGICAL_W, 14, '#F4F7FC');

    // Distant flanking pine silhouettes in pastel pink-mint frost
    const pines = [14, 24, 294, 304];
    pines.forEach((px) => {
      this._rect(px - 1, 118, 2, 8, '#C8A5A8');
      this._rect(px - 5, 113, 10, 5, '#D8EFE5');
      this._rect(px - 4, 108, 8, 5, '#E4F7EE');
      this._rect(px - 2, 104, 4, 4, '#FFFFFF');
    });

    // === OUTER WINGS ===
    // Left wall & wing
    this._rect(20, 88, 92, 38, '#FFFFFF');
    this._drawWallBricks(20, 88, 92, 38);
    this._drawBattlements(20, 88, 92);
    this._rect(20, 88, 2, 38, '#C5D8EC');

    // Right wall & wing
    this._rect(208, 88, 92, 38, '#FFFFFF');
    this._drawWallBricks(208, 88, 92, 38);
    this._drawBattlements(208, 88, 92);
    this._rect(298, 88, 2, 38, '#B8CDE2');

    // Left outer conical towers
    this._rect(28, 72, 22, 54, '#FFFFFF');
    this._rect(45, 72, 5, 54, '#E4EFFA');
    this._triangleRoof(39, 72, 14, 22);
    this._drawSnowflakeEmblem(39, 62, '#5B96C2');
    this._drawGoldMedallion(39, 86);

    this._rect(56, 66, 20, 60, '#FFFFFF');
    this._rect(72, 66, 4, 60, '#E4EFFA');
    this._triangleRoof(66, 66, 13, 20);
    this._drawGoldMedallion(66, 78);

    // Right outer conical towers
    this._rect(244, 66, 20, 60, '#FFFFFF');
    this._rect(260, 66, 4, 60, '#E4EFFA');
    this._triangleRoof(254, 66, 13, 20);
    this._drawGoldMedallion(254, 78);

    this._rect(270, 72, 22, 54, '#FFFFFF');
    this._rect(287, 72, 5, 54, '#E4EFFA');
    this._triangleRoof(281, 72, 14, 22);
    this._drawSnowflakeEmblem(281, 62, '#5B96C2');
    this._drawGoldMedallion(281, 86);

    // Mid-flank towers
    this._rect(86, 56, 32, 70, '#FFFFFF');
    this._rect(112, 56, 6, 70, '#E2EEF9');
    this._drawWallBricks(86, 56, 32, 70);
    this._drawBattlements(86, 56, 32);
    this._triangleRoof(102, 56, 18, 26);
    this._drawSnowflakeEmblem(102, 46, '#5B96C2');
    this._drawGoldMedallion(102, 74);

    this._rect(202, 56, 32, 70, '#FFFFFF');
    this._rect(228, 56, 6, 70, '#E2EEF9');
    this._drawWallBricks(202, 56, 32, 70);
    this._drawBattlements(202, 56, 32);
    this._triangleRoof(218, 56, 18, 26);
    this._drawSnowflakeEmblem(218, 46, '#5B96C2');
    this._drawGoldMedallion(218, 74);

    // === GRAND CENTRAL KEEP ===
    this._rect(118, 56, 84, 70, '#FFFFFF');
    this._rect(192, 56, 10, 70, '#E4EFFA');
    this._drawWallBricks(118, 56, 84, 70);
    this._drawBattlements(118, 56, 84);

    // Upper central turret
    this._rect(136, 34, 48, 26, '#FFFFFF');
    this._rect(178, 34, 6, 26, '#E4EFFA');
    this._drawBattlements(136, 34, 48);

    // Tall central spire + side pinnacles
    this._rect(149, 18, 22, 18, '#FFFFFF');
    this._triangleRoof(160, 18, 12, 14);
    this._drawGoldMedallion(160, 29);

    this._rect(132, 24, 12, 18, '#FFFFFF');
    this._triangleRoof(138, 24, 7, 13);

    this._rect(176, 24, 12, 18, '#FFFFFF');
    this._triangleRoof(182, 24, 7, 13);

    // Red-gold "Lâu Đài Tuyết" inspired pixel crest banner
    this._rect(141, 56, 38, 8, '#FFF5E4');
    this._rect(141, 56, 38, 1, '#F4D35E');
    this._rect(141, 63, 38, 1, '#F4D35E');
    // Pixel lettering stripes inside banner representing "SNOW CASTLE"
    for (let sx = 144; sx <= 174; sx += 3) {
      this._rect(sx, 58, 2, 4, '#B51E2B');
    }

    // === GRAND GOLDEN ARCH ENTRANCE ===
    this._rect(136, 84, 48, 42, '#FFFFFF');
    this._rect(140, 88, 40, 38, '#F4D35E');
    this._rect(143, 91, 34, 35, '#FFF5B8');
    this._rect(146, 94, 28, 32, '#C9981C');
    // Arch doorway inside gold frame
    this._rect(149, 98, 22, 28, '#53687E');
    this._rect(152, 95, 16, 4, '#53687E');
    // Subtle castle stairs
    this._rect(146, 122, 28, 2, '#E4EFFA');
    this._rect(142, 124, 36, 2, '#FFFFFF');
    // Golden crown flourish above arch
    this._rect(152, 82, 16, 3, '#F4D35E');
    this._rect(156, 78, 8, 4, '#F4D35E');
    this._rect(159, 75, 2, 3, '#FFF5B8');

    // === TWINKLING WARM PIXEL WINDOWS ===
    this.windows.forEach(([wx, wy, ww, wh, phase]) => {
      const lit = (frame + phase) % 4 !== 0;
      const color = lit ? '#FFE066' : '#8FA9C2';
      const glow = lit ? '#FFF8CC' : '#B5CBE0';
      this._rect(wx, wy, ww, wh, color);
      this._rect(wx, wy, 1, 2, glow);
    });

    // Cute castle banner snowflakes on courtyard walls
    this._drawSnowflakeEmblem(66, 108, '#4A90C2');
    this._drawSnowflakeEmblem(254, 108, '#4A90C2');

    // === 4 CUTE PIXEL SNOWMEN ON PEDESTALS (Alternating Blue & Red hats!) ===
    const snowmen = [
      { cx: 66, hat: '#2D6CDF', shade: '#1E4BA3' },   // Blue
      { cx: 120, hat: '#E63946', shade: '#B51E2B' },  // Red
      { cx: 200, hat: '#E63946', shade: '#B51E2B' },  // Red
      { cx: 254, hat: '#2D6CDF', shade: '#1E4BA3' },  // Blue
    ];

    snowmen.forEach((s) => {
      this._drawPedestal(s.cx, 134, 28, 10);
      drawPixelSnowmanMini(ctx, s.cx - 8, 100, 2, s.hat, s.shade);
    });

    // Foreground twinkling snow dust pixels along the courtyard bottom
    for (let i = 0; i < 16; i++) {
      const px = (i * 23 + frame * 3) % LOGICAL_W;
      const py = 136 + ((i * 7 + frame) % 10);
      this._rect(px, py, 2, 1, i % 3 === 0 ? '#FFC2D9' : '#FFFFFF');
    }
  }
}
