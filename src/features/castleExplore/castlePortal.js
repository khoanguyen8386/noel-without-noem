/**
 * Castle Portal — Interactive Golden Archway Hotspot Overlay
 * - Anchors cleanly over the White Pixel Snow Castle's central golden archway
 * - Pulses softly with stepped pixel gold glow & twinkling star dots
 * - Visible once the Hub is unlocked (except while inside the Castle tab
 *   or during active Photobooth capture)
 * - Clicking plays royal 8-bit castle-door chime, sparks snowflakes,
 *   and navigates straight into the "Bên Trong Lâu Đài Tuyết" gallery
 */

import { giftConfig } from '../../config/giftConfig.js';
import { eventBus } from '../../core/eventBus.js';
import { audioEngine } from '../../core/audioEngine.js';

export class CastlePortal {
  /**
   * @param {HTMLElement} container
   * @param {() => void} onEnterCastle
   */
  constructor(container, onEnterCastle) {
    this.container = container;
    this.onEnterCastle = onEnterCastle;
    this.btnEl = null;
    this.unsubs = [];
    this.unlocked = false;
    this.inCastle = false;
    this.isCapturing = false;
  }

  mount() {
    if (!this.container) return;
    const label = giftConfig.castleExplore?.gateLabel || '🚪 Khám phá lâu đài';

    this.container.innerHTML = `
      <button
        type="button"
        class="castle-portal-btn is-hidden"
        data-castle-portal
        aria-label="Mở cổng khám phá bên trong Lâu Đài Tuyết"
      >
        <span class="castle-portal-spark castle-portal-spark--l" aria-hidden="true">✦</span>
        <span class="castle-portal-label">${label}</span>
        <span class="castle-portal-spark castle-portal-spark--r" aria-hidden="true">✦</span>
      </button>
    `;

    this.btnEl = this.container.querySelector('[data-castle-portal]');
    this.btnEl.addEventListener('click', () => {
      audioEngine.unlock();
      audioEngine.playCastleDoor();
      const rect = this.btnEl.getBoundingClientRect();
      eventBus.emit('snow:burst', {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        count: 34,
      });
      if (typeof this.onEnterCastle === 'function') {
        this.onEnterCastle();
      }
    });

    this.unsubs.push(
      eventBus.on('stage:change', ({ unlockedHub, tab }) => {
        this.unlocked = Boolean(unlockedHub);
        this.inCastle = tab === 'castle';
        this._syncVisibility();
      }),
      eventBus.on('photobooth:capturing', ({ active }) => {
        this.isCapturing = Boolean(active);
        this._syncVisibility();
      })
    );
  }

  _syncVisibility() {
    if (!this.btnEl) return;
    const shouldShow = this.unlocked && !this.inCastle && !this.isCapturing;
    this.btnEl.classList.toggle('is-hidden', !shouldShow);
  }

  unmount() {
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
    if (this.container) this.container.innerHTML = '';
    this.btnEl = null;
  }
}
