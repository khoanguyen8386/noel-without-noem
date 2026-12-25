/**
 * Christmas Lucky Draw UI
 * - 3 animated pixel gift boxes/stockings with a shuffle button before picking
 * - Selecting 1 box shakes it intensely, bursts snowflakes & confetti, and reveals
 *   the high-res Pixel Gift Voucher with PNG download
 * - Sweet Finale Twist: after opening the 1st box, shows a loving bonus button
 *   to unlock the remaining 2 boxes so Min Chou gets ALL 3 prizes!
 */

import { giftConfig } from '../../config/giftConfig.js';
import { eventBus } from '../../core/eventBus.js';
import { audioEngine } from '../../core/audioEngine.js';
import { exportCanvasPng } from '../../core/deviceGuard.js';
import { createChristmasIconCanvas } from '../../graphics/pixelSprites.js';
import { renderVoucherCanvas } from './voucherRenderer.js';

const BOX_ICONS = ['giftBox', 'stocking', 'giftBox'];

export function createLuckyDrawUI(modalRoot) {
  let root = null;
  let order = [0, 1, 2]; // Shuffled prize indices
  let openedSlots = new Set();
  let busy = false;
  let voucherCanvases = new Map();

  function renderBoxes() {
    const grid = root.querySelector('[data-boxes-grid]');
    if (!grid) return;
    grid.innerHTML = '';

    order.forEach((prizeIdx, slotIdx) => {
      const opened = openedSlots.has(slotIdx);
      const prize = giftConfig.prizes[prizeIdx];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lucky-box-card ${opened ? 'is-opened' : ''}`;
      btn.dataset.slot = String(slotIdx);
      btn.disabled = opened || busy;

      const iconName = opened ? prize.icon : BOX_ICONS[slotIdx % BOX_ICONS.length];
      btn.appendChild(createChristmasIconCanvas(iconName, 4));

      const label = document.createElement('span');
      label.className = 'lucky-box-label';
      label.textContent = opened ? 'Đã mở ✓' : `Hộp quà #${slotIdx + 1}`;
      btn.appendChild(label);

      btn.addEventListener('click', () => handlePickSlot(slotIdx, btn));
      grid.appendChild(btn);
    });

    const shuffleBtn = root.querySelector('[data-shuffle-btn]');
    if (shuffleBtn) {
      shuffleBtn.classList.toggle('is-hidden', openedSlots.size > 0);
    }
  }

  async function appendVoucherCard(prize) {
    const stack = root.querySelector('[data-vouchers-stack]');
    if (!stack || voucherCanvases.has(prize.id)) return;

    const card = document.createElement('div');
    card.className = 'voucher-card anim-stage-in';
    const canvas = await renderVoucherCanvas(prize);
    voucherCanvases.set(prize.id, canvas);

    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;align-items:center;justify-content:space-between;width:100%;max-width:580px;gap:8px;flex-wrap:wrap;';
    actions.innerHTML = `
      <span class="pixel-badge">🎁 ${prize.title}</span>
      <button type="button" class="pixel-btn pixel-btn--primary pixel-btn--sm" data-save-voucher>
        💾 Lưu phiếu quà (PNG)
      </button>
    `;
    actions.querySelector('[data-save-voucher]').addEventListener('click', () => {
      audioEngine.playClick();
      exportCanvasPng(canvas, `voucher-${prize.code}.png`, modalRoot);
    });

    card.appendChild(canvas);
    card.appendChild(actions);
    stack.appendChild(card);
  }

  function updateTwistBanner() {
    const twist = root.querySelector('[data-twist-box]');
    if (!twist) return;
    const showTwist = openedSlots.size >= 1 && openedSlots.size < 3;
    twist.classList.toggle('is-hidden', !showTwist);
  }

  function handlePickSlot(slotIdx, btnEl) {
    if (busy || openedSlots.has(slotIdx)) return;
    busy = true;
    audioEngine.unlock();
    audioEngine.playShuffle();
    btnEl.classList.add('is-rattling');

    setTimeout(async () => {
      btnEl.classList.remove('is-rattling');
      openedSlots.add(slotIdx);
      busy = false;
      const prize = giftConfig.prizes[order[slotIdx]];

      audioEngine.playFanfare();
      eventBus.emit('snow:burst', { count: 50 });
      eventBus.emit('luckydraw:win', {
        prize,
        allUnlocked: openedSlots.size === 3,
      });

      renderBoxes();
      await appendVoucherCard(prize);
      updateTwistBanner();
    }, 680);
  }

  async function unlockAllRemaining() {
    if (busy) return;
    busy = true;
    audioEngine.playFanfare();
    eventBus.emit('snow:burst', { count: 72 });

    for (let slotIdx = 0; slotIdx < order.length; slotIdx++) {
      if (!openedSlots.has(slotIdx)) {
        openedSlots.add(slotIdx);
        const prize = giftConfig.prizes[order[slotIdx]];
        await appendVoucherCard(prize);
      }
    }

    busy = false;
    renderBoxes();
    updateTwistBanner();
    eventBus.emit('luckydraw:win', {
      prize: giftConfig.prizes[order[0]],
      allUnlocked: true,
    });
  }

  function handleShuffle() {
    if (busy || openedSlots.size > 0) return;
    audioEngine.unlock();
    audioEngine.playShuffle();
    // Fisher-Yates shuffle
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const cards = root.querySelectorAll('.lucky-box-card');
    cards.forEach((c, i) => {
      c.style.setProperty('--shuf-x', i === 0 ? '26px' : i === 2 ? '-26px' : '12px');
      c.classList.add('is-shuffling');
      setTimeout(() => c.classList.remove('is-shuffling'), 900);
    });
  }

  return {
    mount(container) {
      order = [0, 1, 2];
      openedSlots = new Set();
      voucherCanvases = new Map();
      busy = false;

      root = document.createElement('section');
      root.className = 'stage-panel anim-stage-in';
      root.innerHTML = `
        <div class="pixel-card" style="display:flex;flex-direction:column;align-items:center;gap:14px;">
          <span class="pixel-badge">🎁 Christmas Lucky Draw</span>
          <h2 class="pixel-heading" style="font-size:clamp(1.25rem,3.6vw,1.7rem);">
            Bốc Thăm Trúng Thưởng Noel
          </h2>
          <p class="pixel-subtitle">
            Xáo trộn rồi chọn 1 hộp quà bất kỳ nhé công chúa của ${giftConfig.senderName}! ✨
          </p>

          <button type="button" class="pixel-btn pixel-btn--gold pixel-btn--sm" data-shuffle-btn>
            🔀 Xáo trộn hộp quà
          </button>

          <div class="lucky-boxes-grid" data-boxes-grid></div>

          <!-- Sweet Finale Twist Banner -->
          <div class="lucky-twist-box is-hidden" data-twist-box>
            <p class="pixel-subtitle" style="font-size:0.94rem;color:var(--berry-dark);font-weight:700;">
              Vì hôm nay là Giáng sinh và là em, bấm để mở nốt 2 hộp còn lại lấy hết luôn nhé! 💝
            </p>
            <button type="button" class="pixel-btn pixel-btn--primary anim-pixel-pulse" data-unlock-all>
              Mở hết cả 2 hộp còn lại luôn! 🎁💝
            </button>
          </div>

          <div class="vouchers-stack" data-vouchers-stack></div>
        </div>
      `;

      root.querySelector('[data-shuffle-btn]').addEventListener('click', handleShuffle);
      root.querySelector('[data-unlock-all]').addEventListener('click', unlockAllRemaining);

      renderBoxes();
      container.appendChild(root);
    },

    unmount() {
      busy = false;
      if (root) {
        root.remove();
        root = null;
      }
    },
  };
}
