/**
 * Stage 0 & 1 — Welcome & Sudden Blizzard Ambush
 * - Opens on Pink Polka-Dot + White Pixel Snow Castle scene
 * - Displays all 9 Christmas pixel icons decorating the welcome card
 * - Clicking "Chạm để mở quà Giáng Sinh 🎄" unlocks AudioContext, starts BGM
 * - After 0.6s calm -> triggers sudden blizzard (~2.8s): screen shake,
 *   stickers scatter sideways, 8-bit wind-howl SFX, thick pixel snow pile
 *   buries the Sugar Candy Box before advancing to Stage 2 (BLOW).
 */

import { giftConfig } from '../config/giftConfig.js';
import { eventBus } from '../core/eventBus.js';
import { audioEngine } from '../core/audioEngine.js';
import {
  CHRISTMAS_ICON_KEYS,
  createChristmasIconCanvas,
  getSugarBoxCanvas,
} from '../graphics/pixelSprites.js';

export function createIntroBlizzardStage(onComplete) {
  let root = null;
  let timers = [];
  let triggered = false;
  let appShell = null;

  return {
    mount(container) {
      triggered = false;
      appShell = document.getElementById('app-shell');

      root = document.createElement('section');
      root.className = 'stage-panel anim-stage-in';
      root.innerHTML = `
        <div class="pixel-card" data-intro-card>
          <span class="pixel-badge" style="margin-bottom:10px;">✨ Quà Giáng Sinh Đặc Biệt</span>
          <h1 class="pixel-heading" style="font-size:clamp(1.4rem,4.2vw,2rem);margin-bottom:8px;">
            Giáng Sinh An Lành<br>Dành Cho ${giftConfig.recipientName} 💖
          </h1>
          <p class="pixel-subtitle" data-intro-msg style="margin-bottom:12px;">
            ${giftConfig.senderName} đã chuẩn bị một món quà 16-bit nhỏ xíu thật ngọt ngào bên trong Lâu Đài Tuyết này. Chạm nút bên dưới để mở quà nhé!
          </p>

          <div class="intro-stickers-ring" data-stickers-ring aria-hidden="true"></div>

          <div class="intro-gift-preview anim-pixel-float" data-gift-preview></div>

          <div style="margin-top:18px;display:flex;justify-content:center;">
            <button type="button" class="pixel-btn pixel-btn--primary anim-pixel-pulse" data-open-gift>
              Chạm để mở quà Giáng Sinh 🎄
            </button>
          </div>
        </div>
      `;

      // Populate all 9 pixel Christmas stickers
      const ring = root.querySelector('[data-stickers-ring]');
      CHRISTMAS_ICON_KEYS.forEach((key, idx) => {
        const slot = document.createElement('div');
        slot.className = 'intro-sticker-slot';
        slot.dataset.dir = idx % 2 === 0 ? 'left' : 'right';
        slot.appendChild(createChristmasIconCanvas(key, 3));
        ring.appendChild(slot);
      });

      // Preview Sugar Candy Box inside card
      const preview = root.querySelector('[data-gift-preview]');
      const box = getSugarBoxCanvas(4);
      const boxCopy = document.createElement('canvas');
      boxCopy.width = box.width;
      boxCopy.height = box.height;
      boxCopy.className = 'pixel-art';
      boxCopy.style.width = '88px';
      boxCopy.style.height = 'auto';
      const bCtx = boxCopy.getContext('2d');
      bCtx.imageSmoothingEnabled = false;
      bCtx.drawImage(box, 0, 0);
      preview.appendChild(boxCopy);

      const openBtn = root.querySelector('[data-open-gift]');
      openBtn.addEventListener('click', () => {
        if (triggered) return;
        triggered = true;
        openBtn.disabled = true;
        openBtn.classList.remove('anim-pixel-pulse');
        openBtn.textContent = 'Đang mở hộp quà... ✨';

        // Unlock audio, prime voice-note.mp3 & start upgraded 8-bit Christmas medley
        audioEngine.unlock();
        audioEngine.primeAudioAssets();
        audioEngine.startBgm();
        audioEngine.playClick();

        // 0.6s of calm, then sudden blizzard strikes!
        timers.push(setTimeout(() => {
          const msg = root.querySelector('[data-intro-msg]');
          const card = root.querySelector('[data-intro-card]');
          if (msg) {
            msg.textContent = 'Khoan đã... trời đột nhiên nổi gió rồi!! Bão tuyết ập tới!! ❄️🌬️';
          }
          if (appShell) appShell.classList.add('is-blizzard-shaking');
          if (card) card.style.background = 'rgba(232, 246, 255, 0.96)';

          // Blow all 9 stickers sideways off screen
          root.querySelectorAll('.intro-sticker-slot').forEach((slot, i) => {
            const cls = slot.dataset.dir === 'left' ? 'is-blown-left' : 'is-blown-right';
            slot.style.animationDelay = `${i * 0.04}s`;
            slot.classList.add(cls);
          });

          audioEngine.playBlizzardHowl();
          eventBus.emit('blizzard:start', {});

          // Storm lasts ~2.6s, then clears into thick snow pile covering the box
          timers.push(setTimeout(() => {
            if (appShell) appShell.classList.remove('is-blizzard-shaking');
            eventBus.emit('blizzard:end', {});
            if (typeof onComplete === 'function') onComplete();
          }, 2650));
        }, 600));
      });

      container.appendChild(root);
    },

    unmount() {
      timers.forEach((t) => clearTimeout(t));
      timers = [];
      if (appShell) appShell.classList.remove('is-blizzard-shaking');
      if (root) {
        root.remove();
        root = null;
      }
    },
  };
}
