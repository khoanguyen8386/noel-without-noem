/**
 * Photobooth Filters, Layouts & 4 Pastel Christmas Pixel Frames Renderer
 * - 3 Skin-flattering bright filters: Snowy Milk, Cream Pastel, Original Bright
 * - 2 Layouts: 1x4 Vertical Strip (Life4Cuts) & 2x2 Grid
 * - 4 Bright Christmas Pixel Frames:
 *   1. Pink Polka Snow
 *   2. Snow Castle Cream
 *   3. Candy Cane Mint
 *   4. Pixel Holiday Stickers (9 icons + Cún Shiba pixel sticker)
 * - Auto footer text: "Merry Christmas 2026 • [senderName] & [recipientName]"
 */

import { giftConfig } from '../../config/giftConfig.js';
import { waitForFonts } from '../../core/deviceGuard.js';
import {
  CHRISTMAS_ICON_KEYS,
  drawPixelSnowmanMini,
  getChristmasIcon,
  getSnowflakeSprite,
} from '../../graphics/pixelSprites.js';
import { createShibaStickerCanvas } from '../mascot/mascotSprite.js';

export const PHOTOBOOTH_FILTERS = Object.freeze({
  snowyMilk: {
    id: 'snowyMilk',
    label: 'Snowy Milk 🥛',
    css: 'brightness(1.12) contrast(0.95) saturate(1.06) sepia(0.06) hue-rotate(-8deg)',
  },
  creamPastel: {
    id: 'creamPastel',
    label: 'Cream Pastel 🍦',
    css: 'brightness(1.08) contrast(0.94) saturate(1.08) sepia(0.14)',
  },
  originalBright: {
    id: 'originalBright',
    label: 'Original Bright ✨',
    css: 'brightness(1.06) contrast(1.02)',
  },
});

/**
 * Render the final high-res composite photo strip or 2x2 grid onto a Canvas.
 * @param {HTMLCanvasElement[]} photos Array of 4 captured/uploaded canvases
 * @param {{ frameId?: string, layout?: '1x4' | '2x2' }} options
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function renderPhotoboothComposite(photos, options = {}) {
  await waitForFonts(1000);
  const frameId = options.frameId || 'pinkPolka';
  const layout = options.layout === '2x2' ? '2x2' : '1x4';

  const isGrid = layout === '2x2';
  const padX = isGrid ? 48 : 44;
  const padTop = isGrid ? 78 : 88;
  const padBottom = isGrid ? 118 : 138;
  const gap = isGrid ? 26 : 24;
  const cellW = isGrid ? 520 : 600;
  const cellH = Math.round(cellW * 0.75); // 4:3

  const W = isGrid ? padX * 2 + cellW * 2 + gap : padX * 2 + cellW;
  const H = isGrid
    ? padTop + padBottom + cellH * 2 + gap
    : padTop + padBottom + cellH * 4 + gap * 3;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Draw frame backdrop & borders
  drawFrameBackground(ctx, W, H, frameId, layout);

  // Draw header title badge
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = frameId === 'candyMint' ? '#1E5B42' : '#B51E2B';
  ctx.font = `700 ${isGrid ? 30 : 28}px "Pixelify Sans", "Mali", sans-serif`;
  ctx.fillText('★ MERRY CHRISTMAS ★', W / 2, isGrid ? 48 : 52);
  ctx.restore();

  // Compute slot positions
  const slots = [];
  if (isGrid) {
    slots.push(
      [padX, padTop],
      [padX + cellW + gap, padTop],
      [padX, padTop + cellH + gap],
      [padX + cellW + gap, padTop + cellH + gap]
    );
  } else {
    for (let i = 0; i < 4; i++) {
      slots.push([padX, padTop + i * (cellH + gap)]);
    }
  }

  // Draw the 4 photos with crisp pixel borders
  slots.forEach(([sx, sy], i) => {
    const photo = photos[i] || photos[0];
    // Pixel drop shadow
    ctx.fillStyle = 'rgba(61, 24, 44, 0.2)';
    ctx.fillRect(sx + 6, sy + 6, cellW, cellH);
    // White inner mat + dark ink border
    ctx.fillStyle = '#3D182C';
    ctx.fillRect(sx - 4, sy - 4, cellW + 8, cellH + 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(sx, sy, cellW, cellH);
    if (photo) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(photo, sx, sy, cellW, cellH);
      ctx.restore();
    }
  });

  // Draw frame-specific pixel decorations on top of border margins
  drawFrameDecorations(ctx, W, H, frameId, slots, cellW, cellH, isGrid);

  // Auto footer text
  const footerText = `Merry Christmas ${giftConfig.year} • ${giftConfig.senderName} & ${giftConfig.recipientName}`;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = frameId === 'candyMint' ? '#1E5B42' : '#3D182C';
  ctx.font = `700 ${isGrid ? 28 : 24}px "Mali", "Pixelify Sans", sans-serif`;
  ctx.fillText(footerText, W / 2, H - (isGrid ? 42 : 46));

  ctx.fillStyle = '#B51E2B';
  ctx.font = `600 ${isGrid ? 18 : 17}px "Pixelify Sans", "Mali", sans-serif`;
  ctx.fillText(`${giftConfig.eventDate} • Snow Castle Studio`, W / 2, H - (isGrid ? 18 : 20));
  ctx.restore();

  return canvas;
}

function drawFrameBackground(ctx, W, H, frameId) {
  if (frameId === 'pinkPolka') {
    ctx.fillStyle = '#FAD2E1';
    ctx.fillRect(0, 0, W, H);
    // Crisp staggered white pixel polka dots
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    for (let y = 0; y < H; y += 44) {
      for (let x = 0; x < W; x += 44) {
        const ox = (Math.floor(y / 44) % 2) * 22;
        ctx.fillRect(x + ox + 4, y, 12, 20);
        ctx.fillRect(x + ox, y + 4, 20, 12);
      }
    }
  } else if (frameId === 'snowCastle') {
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(0, 0, W, H);
    // Champagne gold outer trim
    ctx.fillStyle = '#F4D35E';
    ctx.fillRect(0, 0, W, 16);
    ctx.fillRect(0, H - 16, W, 16);
    ctx.fillRect(0, 0, 16, H);
    ctx.fillRect(W - 16, 0, 16, H);
    ctx.fillStyle = '#C9981C';
    ctx.fillRect(16, 16, W - 32, 4);
    ctx.fillRect(16, H - 20, W - 32, 4);
  } else if (frameId === 'candyMint') {
    // Diagonal red-white candy cane outer border around pastel mint center
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#E63946';
    const stripe = 28;
    for (let d = -H; d < W + H; d += stripe * 2) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + stripe, 0);
      ctx.lineTo(d + stripe - H, H);
      ctx.lineTo(d - H, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#C8F7DC';
    ctx.fillRect(20, 20, W - 40, H - 40);
    ctx.fillStyle = '#3D182C';
    ctx.fillRect(18, 18, W - 36, 4);
    ctx.fillRect(18, H - 22, W - 36, 4);
    ctx.fillRect(18, 18, 4, H - 36);
    ctx.fillRect(W - 22, 18, 4, H - 36);
  } else {
    // Pixel Holiday Stickers frame
    ctx.fillStyle = '#FFF7EA';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFB3C9';
    ctx.fillRect(0, 0, W, 14);
    ctx.fillRect(0, H - 14, W, 14);
    ctx.fillRect(0, 0, 14, H);
    ctx.fillRect(W - 14, 0, 14, H);
  }

  // Crisp outer pixel ink border
  ctx.strokeStyle = '#3D182C';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, W - 8, H - 8);
}

function drawFrameDecorations(ctx, W, H, frameId, slots, cellW, cellH, isGrid) {
  ctx.imageSmoothingEnabled = false;
  const flakePink = getSnowflakeSprite('largeB', '#FFFFFF', 3);
  const flakeSmall = getSnowflakeSprite('mediumA', '#FFE4EF', 3);

  if (frameId === 'pinkPolka') {
    // Light-pink & white pixel snowflakes hugging corners
    ctx.drawImage(flakePink, 18, 18);
    ctx.drawImage(flakePink, W - 52, 18);
    ctx.drawImage(flakeSmall, 24, H - 102);
    ctx.drawImage(flakeSmall, W - 48, H - 102);
    const heartIcon = getChristmasIcon('giftBox', 3);
    ctx.drawImage(heartIcon, 28, H - 68);
    ctx.drawImage(heartIcon, W - 76, H - 68);
  } else if (frameId === 'snowCastle') {
    // Cute alternating blue & red hat snowmen flanking the footer!
    drawPixelSnowmanMini(ctx, 28, H - 110, 5, '#2D6CDF', '#1E4BA3');
    drawPixelSnowmanMini(ctx, W - 70, H - 110, 5, '#E63946', '#B51E2B');
    // Gold star snowflakes top corners
    ctx.drawImage(getSnowflakeSprite('mediumB', '#F4D35E', 4), 24, 24);
    ctx.drawImage(getSnowflakeSprite('mediumB', '#F4D35E', 4), W - 48, 24);
  } else if (frameId === 'candyMint') {
    // Candy canes & holly gifts
    const cane = getChristmasIcon('candyCane', 3);
    const tree = getChristmasIcon('christmasTree', 3);
    ctx.drawImage(cane, 28, 24);
    ctx.drawImage(cane, W - 76, 24);
    ctx.drawImage(tree, 28, H - 100);
    ctx.drawImage(tree, W - 76, H - 100);
  } else {
    // Pack ALL 9 pixel Christmas icons + cute Cún Shiba sticker!
    const shiba = createShibaStickerCanvas(2, true);
    ctx.drawImage(shiba, W - 78, H - 96);
    const leftIcons = CHRISTMAS_ICON_KEYS.slice(0, 5);
    const rightIcons = CHRISTMAS_ICON_KEYS.slice(5);
    leftIcons.forEach((key, idx) => {
      const icon = getChristmasIcon(key, 3);
      const y = isGrid ? 78 + idx * 140 : 120 + idx * 320;
      if (y < H - 130) ctx.drawImage(icon, 6, y);
    });
    rightIcons.forEach((key, idx) => {
      const icon = getChristmasIcon(key, 3);
      const y = isGrid ? 120 + idx * 165 : 220 + idx * 370;
      if (y < H - 130) ctx.drawImage(icon, W - 54, y);
    });
    // Also place mini icon bar above footer
    const stripY = H - 118;
    const step = (W - 140) / CHRISTMAS_ICON_KEYS.length;
    CHRISTMAS_ICON_KEYS.forEach((key, idx) => {
      const icon = getChristmasIcon(key, 2);
      ctx.drawImage(icon, Math.round(32 + idx * step), stripY);
    });
  }

  // Subtle corner sparkle pixel dots on every slot
  slots.forEach(([sx, sy], i) => {
    if (i % 2 === 0) {
      ctx.drawImage(getSnowflakeSprite('smallCross', '#FFF2A6', 3), sx + cellW - 14, sy + 6);
    }
  });
}
