/**
 * High-Resolution 16-Bit Pixel Gift Voucher PNG Renderer (1080x640)
 * Shows prize title, Vietnamese description, recipient name, voucher code,
 * Cún Shiba pixel seal, and tilted red approval stamp "ĐÃ XÁC NHẬN VÔ ĐIỀU KIỆN ✓".
 */

import { giftConfig } from '../../config/giftConfig.js';
import { waitForFonts } from '../../core/deviceGuard.js';
import { getChristmasIcon, getSnowflakeSprite } from '../../graphics/pixelSprites.js';
import { createShibaStickerCanvas } from '../mascot/mascotSprite.js';

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * @param {{ id: string, title: string, description: string, code: string, icon: string, accent?: string }} prize
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function renderVoucherCanvas(prize) {
  await waitForFonts(1000);
  const W = 1080;
  const H = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Background pastel pink polka pattern frame
  ctx.fillStyle = '#FAD2E1';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let y = 0; y < H; y += 52) {
    for (let x = 0; x < W; x += 52) {
      const ox = (Math.floor(y / 52) % 2) * 26;
      ctx.fillRect(x + ox + 4, y, 10, 18);
      ctx.fillRect(x + ox, y + 4, 18, 10);
    }
  }

  // Stepped inner cream ticket
  ctx.fillStyle = '#3D182C';
  ctx.fillRect(28, 28, W - 56, H - 56);
  ctx.fillStyle = '#F4D35E';
  ctx.fillRect(36, 36, W - 72, H - 72);
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(48, 48, W - 96, H - 96);

  // Dashed ticket divider line
  ctx.strokeStyle = '#FFC2D9';
  ctx.lineWidth = 5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(760, 72);
  ctx.lineTo(760, H - 72);
  ctx.stroke();
  ctx.setLineDash([]);

  // Decorative top header ribbon
  ctx.fillStyle = prize.accent || '#E63946';
  ctx.fillRect(72, 72, 660, 70);
  ctx.fillStyle = '#3D182C';
  ctx.strokeStyle = '#3D182C';
  ctx.lineWidth = 4;
  ctx.strokeRect(72, 72, 660, 70);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px "Pixelify Sans", "Mali", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🎄 PHIẾU QUÀ GIÁNG SINH ĐẶC QUYỀN 🎄', 402, 118);

  // Corner snowflakes
  ctx.drawImage(getSnowflakeSprite('largeB', '#FFC2D9', 3), 78, 162);
  ctx.drawImage(getSnowflakeSprite('mediumA', '#F4D35E', 3), 686, 168);

  // Recipient label
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6B3B54';
  ctx.font = '700 24px "Mali", sans-serif';
  ctx.fillText(`Dành tặng riêng cho: ${giftConfig.recipientName} 💖`, 88, 224);

  // Prize Title
  ctx.fillStyle = '#B51E2B';
  ctx.font = '700 44px "Mali", "Pixelify Sans", sans-serif';
  const titleLines = wrapText(ctx, prize.title, 620);
  let y = 290;
  titleLines.forEach((line) => {
    ctx.fillText(line, 88, y);
    y += 54;
  });

  // Prize Description
  ctx.fillStyle = '#3D182C';
  ctx.font = '600 26px "Mali", sans-serif';
  const descLines = wrapText(ctx, prize.description, 610);
  y += 14;
  descLines.forEach((line) => {
    ctx.fillText(line, 88, y);
    y += 38;
  });

  // Footer voucher metadata
  ctx.fillStyle = '#6B3B54';
  ctx.font = '700 22px "Pixelify Sans", "Mali", sans-serif';
  ctx.fillText(`MÃ VOUCHER: ${prize.code}`, 88, H - 110);
  ctx.fillText(`NGÀY PHÁT HÀNH: ${giftConfig.eventDate}  •  TỪ: ${giftConfig.senderName}`, 88, H - 76);

  // Right stub: Pixel prize icon + Cún Shiba seal
  const iconCanvas = getChristmasIcon(prize.icon || 'giftBox', 7);
  ctx.drawImage(iconCanvas, 845, 92);

  const shiba = createShibaStickerCanvas(4, true);
  ctx.drawImage(shiba, 854, 240);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#3D182C';
  ctx.font = '700 22px "Pixelify Sans", "Mali", sans-serif';
  ctx.fillText(`${giftConfig.mascot.name} Bảo Chứng 🐾`, 904, 378);

  // Tilted Red Pixel Approval Stamp ("ĐÃ XÁC NHẬN VÔ ĐIỀU KIỆN ✓")
  ctx.save();
  ctx.translate(904, 480);
  ctx.rotate(-0.14);
  ctx.fillStyle = 'rgba(230, 57, 70, 0.12)';
  ctx.fillRect(-118, -50, 236, 100);
  ctx.strokeStyle = '#D62828';
  ctx.lineWidth = 6;
  ctx.strokeRect(-118, -50, 236, 100);
  ctx.strokeStyle = '#D62828';
  ctx.lineWidth = 2;
  ctx.strokeRect(-108, -40, 216, 80);

  ctx.fillStyle = '#D62828';
  ctx.textAlign = 'center';
  ctx.font = '700 21px "Pixelify Sans", "Mali", sans-serif';
  ctx.fillText('ĐÃ XÁC NHẬN', 0, -8);
  ctx.font = '700 19px "Pixelify Sans", "Mali", sans-serif';
  ctx.fillText('VÔ ĐIỀU KIỆN ✓', 0, 22);
  ctx.restore();

  return canvas;
}
