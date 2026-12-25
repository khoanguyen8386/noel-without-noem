/**
 * Grand Finale Room Inside the Snow Castle — Nha Trang Tết Promise
 * - Fires festive fanfare, radial pixel snowflake explosion & Cún celebration reaction
 * - Renders an animated 16-bit Pixel Nha Trang Coastal Tết Scene canvas:
 *   shimmering turquoise ocean waves, warm coastal lanterns, palm trees,
 *   falling peach/apricot blossoms & bursting pixel fireworks (6 FPS discrete retro feel)
 * - Displays the heartfelt Nha Trang Tết Promise scroll + tilted red approval stamp
 * - Exports a keepsake 1080x640 Pixel Promise Ticket PNG (iOS-safe long-press modal)
 */

import { giftConfig } from '../../config/giftConfig.js';
import { eventBus } from '../../core/eventBus.js';
import { audioEngine } from '../../core/audioEngine.js';
import { exportCanvasPng, waitForFonts } from '../../core/deviceGuard.js';
import { PixelAnimator } from '../../graphics/pixelAnimator.js';
import { getChristmasIcon, getHeartSprite, getSnowflakeSprite } from '../../graphics/pixelSprites.js';
import { createShibaStickerCanvas } from '../mascot/mascotSprite.js';

const SCENE_W = 280;
const SCENE_H = 112;

function drawCoastalTetScene(ctx, frame, fireworks) {
  ctx.imageSmoothingEnabled = false;
  // Pastel sunset-to-evening winter coastal sky (banded pixel gradient)
  const skyBands = ['#2D1E4F', '#492D66', '#834A7E', '#D17A93', '#F9B3C4', '#FFE5B4'];
  const bandH = 11;
  skyBands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bandH, SCENE_W, bandH + 1);
  });

  // Twinkling pixel stars
  for (let i = 0; i < 18; i++) {
    const sx = (i * 37 + 11) % SCENE_W;
    const sy = 5 + ((i * 19) % 34);
    if ((frame + i) % 3 !== 0) {
      ctx.fillStyle = i % 2 === 0 ? '#FFFDF7' : '#F4D35E';
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Soft glowing full moon over Nha Trang bay
  ctx.fillStyle = '#FFF5B8';
  ctx.fillRect(216, 14, 18, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(218, 16, 14, 14);
  ctx.fillStyle = '#2D1E4F';
  ctx.fillRect(216, 14, 2, 2);
  ctx.fillRect(232, 14, 2, 2);
  ctx.fillRect(216, 30, 2, 2);
  ctx.fillRect(232, 30, 2, 2);

  // Distant Nha Trang mountain island silhouette
  ctx.fillStyle = '#3B3060';
  ctx.fillRect(156, 56, 70, 12);
  ctx.fillRect(168, 50, 44, 6);
  ctx.fillRect(182, 46, 20, 4);

  // Turquoise shimmering pixel ocean waves
  ctx.fillStyle = '#1B8AA8';
  ctx.fillRect(0, 64, SCENE_W, 24);
  ctx.fillStyle = '#28A9C7';
  ctx.fillRect(0, 68, SCENE_W, 10);
  ctx.fillStyle = '#7EE8FA';
  for (let x = 0; x < SCENE_W; x += 22) {
    const wx = (x + frame * 4) % SCENE_W;
    ctx.fillRect(wx, 67 + (x % 3) * 3, 10, 2);
  }
  // Golden moon reflection on waves
  ctx.fillStyle = '#FFF2A6';
  for (let r = 0; r < 5; r++) {
    const off = (frame + r) % 2 === 0 ? -2 : 2;
    ctx.fillRect(214 + off + r * 2, 66 + r * 4, 20 - r * 3, 2);
  }

  // Warm sandy beach & Tran Phu promenade edge
  ctx.fillStyle = '#FCE6C9';
  ctx.fillRect(0, 88, SCENE_W, 24);
  ctx.fillStyle = '#F2C99A';
  ctx.fillRect(0, 96, SCENE_W, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 86, SCENE_W, 3); // pixel seafoam strip

  // Cute pixel coastal palm trees flanking both sides
  [18, 252].forEach((px) => {
    ctx.fillStyle = '#6E473B';
    ctx.fillRect(px, 60, 4, 34);
    ctx.fillStyle = '#2D9E5B';
    ctx.fillRect(px - 10, 56, 24, 5);
    ctx.fillRect(px - 6, 52, 16, 4);
    ctx.fillRect(px - 14, 60, 8, 3);
    ctx.fillRect(px + 10, 60, 8, 3);
    // Warm Tết mini fairy lights on palm
    ctx.fillStyle = frame % 2 === 0 ? '#F4D35E' : '#FF6B7B';
    ctx.fillRect(px - 8, 59, 2, 2);
    ctx.fillRect(px + 8, 59, 2, 2);
  });

  // Hanging red Tết lanterns across upper frame
  ctx.fillStyle = '#3D182C';
  ctx.fillRect(0, 4, SCENE_W, 1);
  [36, 92, 148, 204].forEach((lx, i) => {
    const sway = (frame + i) % 2 === 0 ? 0 : 1;
    ctx.fillStyle = '#E63946';
    ctx.fillRect(lx + sway, 6, 8, 8);
    ctx.fillStyle = '#F4D35E';
    ctx.fillRect(lx + 2 + sway, 5, 4, 2);
    ctx.fillRect(lx + 2 + sway, 14, 4, 2);
    ctx.fillRect(lx + 3 + sway, 16, 2, 3);
  });

  // Falling pink peach blossoms (Hoa đào Tết)
  for (let i = 0; i < 10; i++) {
    const bx = (i * 29 + frame * 3) % SCENE_W;
    const by = (i * 17 + frame * 5) % SCENE_H;
    ctx.fillStyle = i % 2 === 0 ? '#FFC2D9' : '#FFF0A5';
    ctx.fillRect(bx, by, 3, 2);
  }

  // Pixel fireworks bursts
  fireworks.forEach((fw) => {
    const step = (frame + fw.phase) % 8;
    const radius = step * 3;
    if (step > 5) return;
    ctx.fillStyle = fw.color;
    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [-1, 1], [1, -1], [-1, -1],
    ];
    dirs.forEach(([dx, dy]) => {
      ctx.fillRect(Math.round(fw.x + dx * radius), Math.round(fw.y + dy * radius), 2, 2);
    });
    if (step === 0 || step === 1) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(fw.x - 1, fw.y - 1, 3, 3);
    }
  });
}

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
 * Render high-resolution 1080x640 PNG keepsake ticket for the Nha Trang Tết Promise.
 */
async function renderPromiseTicketCanvas() {
  await waitForFonts(1000);
  const finale = giftConfig.castleExplore.finale;
  const W = 1080;
  const H = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Background pastel pink-gold border
  ctx.fillStyle = '#FAD2E1';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  for (let y = 0; y < H; y += 52) {
    for (let x = 0; x < W; x += 52) {
      const ox = (Math.floor(y / 52) % 2) * 26;
      ctx.fillRect(x + ox + 4, y, 10, 18);
      ctx.fillRect(x + ox, y + 4, 18, 10);
    }
  }

  // Stepped gold-ink cream ticket
  ctx.fillStyle = '#3D182C';
  ctx.fillRect(28, 28, W - 56, H - 56);
  ctx.fillStyle = '#F4D35E';
  ctx.fillRect(36, 36, W - 72, H - 72);
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(48, 48, W - 96, H - 96);

  // Header ribbon
  ctx.fillStyle = '#E63946';
  ctx.fillRect(72, 72, W - 144, 72);
  ctx.strokeStyle = '#3D182C';
  ctx.lineWidth = 4;
  ctx.strokeRect(72, 72, W - 144, 72);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px "Pixelify Sans", "Mali", sans-serif';
  ctx.fillText(finale.badge || '🌸 Hẹn Ước Mùa Xuân 🌸', W / 2, 118);

  // Left body copy
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B51E2B';
  ctx.font = '700 34px "Mali", "Pixelify Sans", sans-serif';
  let y = 212;
  const maxW = 630;
  wrapText(ctx, finale.message || 'Dề Nha Trang chụp thêm ảnh Tết em nhé, iu emm ❤️', maxW).forEach((line) => {
    ctx.fillText(line, 86, y);
    y += 46;
  });

  ctx.fillStyle = '#3D182C';
  ctx.font = '600 25px "Mali", sans-serif';
  y += 18;
  wrapText(ctx, finale.subText || '', maxW).forEach((line) => {
    ctx.fillText(line, 86, y);
    y += 38;
  });

  ctx.fillStyle = '#D62828';
  ctx.font = '700 23px "Mali", sans-serif';
  y += 26;
  wrapText(ctx, `✓ ${finale.acceptedToast || ''}`, maxW).forEach((line) => {
    if (y < H - 135) {
      ctx.fillText(line, 86, y);
      y += 34;
    }
  });

  // Footer metadata
  ctx.fillStyle = '#6B3B54';
  ctx.font = '700 22px "Pixelify Sans", "Mali", sans-serif';
  ctx.fillText(`MÃ VÉ HẸN: ${finale.ticketCode || 'TET-NHATRANG-2027'}`, 86, H - 106);
  ctx.fillText(`TỪ: ${giftConfig.senderName}  •  DÀNH CHO: ${giftConfig.recipientName} ❤️`, 86, H - 72);

  // Right stub: cute icons + Shiba seal + stamp
  ctx.strokeStyle = '#FFC2D9';
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(750, 168);
  ctx.lineTo(750, H - 70);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.drawImage(getSnowflakeSprite('largeB', '#FFC2D9', 3), 790, 180);
  ctx.drawImage(getHeartSprite('#FF2E63', 4), 926, 186);
  ctx.drawImage(getChristmasIcon('sleigh', 5), 840, 212);
  ctx.drawImage(createShibaStickerCanvas(4, true), 852, 300);

  // Tilted red promise stamp
  ctx.save();
  ctx.translate(888, 490);
  ctx.rotate(-0.14);
  ctx.fillStyle = 'rgba(230, 57, 70, 0.12)';
  ctx.fillRect(-122, -46, 244, 92);
  ctx.strokeStyle = '#D62828';
  ctx.lineWidth = 6;
  ctx.strokeRect(-122, -46, 244, 92);
  ctx.fillStyle = '#D62828';
  ctx.textAlign = 'center';
  ctx.font = '700 18px "Pixelify Sans", "Mali", sans-serif';
  ctx.fillText('CAM KẾT CHẮC CHẮN', 0, -8);
  ctx.font = '700 21px "Pixelify Sans", "Mali", sans-serif';
  ctx.fillText('100% HẸN TẾT ✓', 0, 20);
  ctx.restore();

  return canvas;
}

export function createCastleFinaleView({ modalRoot, onBackToGallery, onGoLuckyDraw }) {
  let root = null;
  let sceneAnimator = null;
  let accepted = false;
  const redHeartUrl = getHeartSprite('#FF2E63', 2).toDataURL();
  const pinkHeartUrl = getHeartSprite('#FF8FA3', 2).toDataURL();

  function spawnCelebrationHearts(hostEl) {
    if (!hostEl) return;
    for (let i = 0; i < 8; i++) {
      const img = document.createElement('img');
      img.src = i % 2 === 0 ? redHeartUrl : pinkHeartUrl;
      img.alt = '';
      img.className = 'pixel-art anim-note-float';
      img.style.position = 'absolute';
      img.style.width = '16px';
      img.style.height = '14px';
      img.style.left = `${12 + Math.random() * 76}%`;
      img.style.bottom = '16px';
      img.style.setProperty('--drift-x', `${Math.round((Math.random() - 0.5) * 42)}px`);
      img.style.animationDelay = `${i * 0.06}s`;
      hostEl.appendChild(img);
      setTimeout(() => img.remove(), 1450);
    }
  }

  return {
    mount(container) {
      accepted = false;
      const finale = giftConfig.castleExplore.finale;
      const fireworks = [
        { x: 64, y: 26, color: '#FFF2A6', phase: 0 },
        { x: 142, y: 20, color: '#FF8FA3', phase: 3 },
        { x: 196, y: 34, color: '#7EE8FA', phase: 5 },
      ];

      audioEngine.playFanfare();
      eventBus.emit('snow:burst', { count: 72 });
      eventBus.emit('mascot:react', {
        mood: 'celebrate',
        text: giftConfig.mascot.stageHints.CASTLE_FINALE,
        durationMs: 5200,
      });

      root = document.createElement('div');
      root.className = 'castle-finale-card anim-stage-in';
      root.innerHTML = `
        <span class="pixel-badge">${finale.badge}</span>
        <h2 class="pixel-heading castle-finale-title">${finale.message}</h2>

        <div class="castle-tet-scene-wrap">
          <canvas width="${SCENE_W}" height="${SCENE_H}" class="pixel-art castle-tet-scene" data-tet-canvas></canvas>
        </div>

        <div class="castle-promise-scroll">
          <p class="castle-promise-subtext">${finale.subText}</p>
          <div class="castle-accepted-toast is-hidden" data-accepted-toast role="status" aria-live="polite">
            <span class="castle-accepted-hearts" data-accepted-hearts aria-hidden="true"></span>
            <p class="castle-accepted-text">${finale.acceptedToast}</p>
            <div class="castle-stamp-badge anim-stamp-pop">${finale.stampText || 'ĐÃ CHỐT KÈO NHA TRANG ✓'}</div>
          </div>
        </div>

        <div class="castle-finale-actions">
          <button type="button" class="pixel-btn pixel-btn--primary anim-pixel-pulse" data-accept-promise>
            ${finale.acceptButtonText}
          </button>
          <button type="button" class="pixel-btn pixel-btn--gold" data-save-ticket>
            💾 Lưu Vé Hẹn Tết Nha Trang (PNG)
          </button>
          <button type="button" class="pixel-btn pixel-btn--cream" data-back-hall>
            🖼️ Xem lại hành lang ảnh
          </button>
          <button type="button" class="pixel-btn pixel-btn--pink" data-go-lucky>
            🎁 Qua Bốc thăm quà Noel
          </button>
        </div>
      `;

      const sceneCanvas = root.querySelector('[data-tet-canvas]');
      const sceneCtx = sceneCanvas.getContext('2d');
      sceneAnimator = new PixelAnimator(6, (frame) => {
        drawCoastalTetScene(sceneCtx, frame, fireworks);
      });
      sceneAnimator.start();

      const acceptBtn = root.querySelector('[data-accept-promise]');
      const toastEl = root.querySelector('[data-accepted-toast]');
      const heartsEl = root.querySelector('[data-accepted-hearts]');
      const saveBtn = root.querySelector('[data-save-ticket]');

      acceptBtn.addEventListener('click', () => {
        audioEngine.unlock();
        audioEngine.playFanfare();
        eventBus.emit('snow:burst', { count: 85 });
        eventBus.emit('mascot:react', {
          mood: 'celebrate',
          text: finale.acceptedToast,
          durationMs: 5500,
        });

        if (!accepted) {
          accepted = true;
          toastEl.classList.remove('is-hidden');
          toastEl.classList.add('anim-stage-in');
          acceptBtn.classList.remove('anim-pixel-pulse');
          acceptBtn.textContent = '💖 Đã đồng ý chốt kèo!';
          saveBtn.classList.add('anim-pixel-pulse');
        }
        spawnCelebrationHearts(heartsEl);
      });

      saveBtn.addEventListener('click', async () => {
        audioEngine.playClick();
        const ticketCanvas = await renderPromiseTicketCanvas();
        exportCanvasPng(
          ticketCanvas,
          `ve-hen-tet-nha-trang-${giftConfig.recipientName.toLowerCase().replace(/\s+/g, '-')}.png`,
          modalRoot
        );
      });

      root.querySelector('[data-back-hall]').addEventListener('click', () => {
        audioEngine.playClick();
        if (typeof onBackToGallery === 'function') onBackToGallery();
      });

      root.querySelector('[data-go-lucky]').addEventListener('click', () => {
        audioEngine.playClick();
        if (typeof onGoLuckyDraw === 'function') onGoLuckyDraw();
      });

      container.appendChild(root);
    },

    unmount() {
      if (sceneAnimator) {
        sceneAnimator.stop();
        sceneAnimator = null;
      }
      if (root) {
        root.remove();
        root = null;
      }
    },
  };
}
