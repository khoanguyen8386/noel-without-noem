/**
 * Floating Pixel Shiba Inu Chatbot Widget ("Cún")
 * - Bottom-right anchored with stepped pixel speech bubble
 * - Auto-cycles cute Vietnamese quotes every 9–11s or immediately on tap
 * - Tap/Pet Cún -> happy jump + floating pink pixel hearts + 8-bit "arf!" chirp
 * - Reacts to EventBus stages, Blizzard, Frost Wind, Warm Wind, Photobooth & Lucky Draw
 * - Interactive Mini-Chat panel with 4 quick-reply prompt buttons + typewriter replies
 * - Smart collapse toggle & auto-tucks cleanly during active mobile camera capture
 */

import { giftConfig } from '../../config/giftConfig.js';
import { eventBus } from '../../core/eventBus.js';
import { audioEngine } from '../../core/audioEngine.js';
import { getHeartSprite } from '../../graphics/pixelSprites.js';
import { ShibaMascotSprite } from './mascotSprite.js';

export class MascotChat {
  /**
   * @param {HTMLElement} container
   */
  constructor(container) {
    this.container = container;
    this.sprite = null;
    this.bubbleEl = null;
    this.heartsLayer = null;
    this.quickPanel = null;
    this.quoteIdx = 0;
    this.cycleTimer = null;
    this.typeTimer = null;
    this.isOpen = false;
    this.isMinimized = false;
    this.isVoiceListening = false;
    this.noteTimer = null;
    this.unsubs = [];
    this.pinkHeartDataUrl = getHeartSprite('#FF6B7B', 2).toDataURL();
    this.redHeartDataUrl = getHeartSprite('#FF2E63', 2).toDataURL();
  }

  mount() {
    this.container.innerHTML = `
      <div class="mascot-bubble-wrap">
        <div class="mascot-quick-panel is-hidden" data-quick-panel role="region" aria-label="Hỏi Cún">
          <div class="mascot-quick-title">
            <span>💬 Chat cùng ${giftConfig.mascot.name}</span>
            <button type="button" class="mascot-mini-btn" data-close-chat aria-label="Đóng chat">✕</button>
          </div>
          ${giftConfig.mascot.quickReplies.map((q) => `
            <button type="button" class="mascot-quick-btn" data-reply-id="${q.id}">
              ${q.prompt}
            </button>
          `).join('')}
        </div>
        <div class="mascot-bubble" data-bubble></div>
      </div>

      <div class="mascot-dock">
        <div class="mascot-controls">
          <button type="button" class="mascot-mini-btn" data-toggle-chat title="Chat với Cún" aria-label="Mở khung chat với Cún">💬</button>
          <button type="button" class="mascot-mini-btn" data-toggle-hat title="Đội/bỏ mũ Noel cho Cún" aria-label="Đổi mũ Noel cho Cún">🎅</button>
          <button type="button" class="mascot-mini-btn" data-toggle-min title="Ẩn/hiện bóng thoại" aria-label="Thu gọn bóng thoại">—</button>
        </div>
        <button type="button" class="mascot-sprite-btn" data-pet-cun aria-label="Chạm vào Cún để nghe lời thương">
          <div class="mascot-hearts-layer" data-hearts aria-hidden="true"></div>
          <canvas class="pixel-art" data-mascot-canvas></canvas>
        </button>
      </div>
    `;

    this.bubbleEl = this.container.querySelector('[data-bubble]');
    this.heartsLayer = this.container.querySelector('[data-hearts]');
    this.quickPanel = this.container.querySelector('[data-quick-panel]');
    const canvas = this.container.querySelector('[data-mascot-canvas]');

    this.sprite = new ShibaMascotSprite(canvas, {
      wearSantaHat: giftConfig.mascot.wearSantaHat,
    });
    this.sprite.start();

    // Wire UI buttons
    this.container.querySelector('[data-pet-cun]').addEventListener('click', () => this._onPet());
    this.container.querySelector('[data-toggle-chat]').addEventListener('click', () => this._toggleChat());
    this.container.querySelector('[data-close-chat]').addEventListener('click', () => this._toggleChat(false));
    this.container.querySelector('[data-toggle-min]').addEventListener('click', () => this._toggleMinimize());
    this.container.querySelector('[data-toggle-hat]').addEventListener('click', () => {
      audioEngine.playClick();
      this.sprite.setSantaHat(!this.sprite.wearSantaHat);
      this._spawnHearts(1, false);
    });

    this.container.querySelectorAll('[data-reply-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-reply-id');
        const item = giftConfig.mascot.quickReplies.find((q) => q.id === id);
        if (!item) return;
        audioEngine.playArf();
        this.isMinimized = false;
        this.container.classList.remove('is-minimized');
        this.sprite.setMood(item.mood || 'happy', 3400);
        this._spawnHearts(3, item.mood === 'blush');
        this._typeMessage(item.reply);
        this._toggleChat(false);
        this._restartQuoteTimer(13000);
      });
    });

    // EventBus context-aware reactions
    const hints = giftConfig.mascot.stageHints;
    this.unsubs.push(
      eventBus.on('blizzard:start', () => {
        this.sprite.setMood('shiver', 3200);
        this.say(hints.BLIZZARD);
      }),
      eventBus.on('wind:frost', () => {
        this.sprite.setMood('shiver', 3600);
        this.say(hints.WIND_FROST);
      }),
      eventBus.on('wind:warm', () => {
        this.sprite.setMood('blush', 4200);
        this._spawnHearts(4, true);
        this.say(hints.WIND_WARM);
      }),
      eventBus.on('blow:progress', ({ active }) => {
        if (active) this.sprite.setMood('cheer', 700);
      }),
      eventBus.on('melt:progress', ({ active }) => {
        if (active) {
          this.sprite.setMood('blush', 900);
          if (Math.random() < 0.25) this._spawnHearts(1, true);
        }
      }),
      eventBus.on('stage:change', ({ to, tab }) => {
        const key = to === 'HUB' ? (tab || 'letter').toUpperCase() : to;
        if (key === 'LETTER') {
          this.sprite.setMood('happy', 3000);
          this.say(hints.LETTER);
        } else if (key === 'CASTLE') {
          this.sprite.setMood('cheer', 3400);
          this._spawnHearts(2, false);
          this.say(hints.CASTLE);
        } else if (key === 'PHOTOBOOTH') {
          this.sprite.setMood('pose', 3200);
          this.say(hints.PHOTOBOOTH);
        } else if (key === 'LUCKYDRAW') {
          this.sprite.setMood('celebrate', 3000);
          this.say(hints.LUCKYDRAW);
        } else if (hints[key]) {
          this.say(hints[key]);
        }
      }),
      eventBus.on('luckydraw:win', ({ allUnlocked }) => {
        this.sprite.setMood('celebrate', 4000);
        this._spawnHearts(4, true);
        this.say(allUnlocked
          ? 'Yayyy! Tất cả phần thưởng đều thuộc về dợ a rùi nè!! 💝🎉'
          : 'Chúc mừng công chúa nha! Bấm mở nốt 2 hộp còn lại đi nào! 🎁✨');
      }),
      eventBus.on('photobooth:capturing', ({ active }) => {
        this.container.classList.toggle('is-camera-tucked', Boolean(active) && window.innerWidth <= 520);
        if (active) this.sprite.setMood('pose', 1500);
      }),
      eventBus.on('mascot:react', ({ mood = 'happy', text, durationMs = 2600 }) => {
        this.sprite.setMood(mood, durationMs);
        if (text) this.say(text);
      }),
      eventBus.on('voice:start', () => {
        this.isVoiceListening = true;
        this.isMinimized = false;
        this.container.classList.remove('is-minimized');
        this.sprite.setMood('listen', 0);
        this.say('Suỵt... lắng nghe giọng anh nhắn cho Chou nè ♪ 💕');
        this._startMusicNotes();
      }),
      eventBus.on('voice:end', ({ paused, stopped } = {}) => {
        this.isVoiceListening = false;
        this._stopMusicNotes();
        if (paused || stopped) {
          this.sprite.setMood('idle', 0);
          return;
        }
        this.sprite.setMood('happy', 3800);
        this._spawnHearts(4, true);
        this.say('Nghe tan chảy chưa kìa, dợ iu của anh ơi! 💕');
        this._restartQuoteTimer(11500);
      })
    );

    // Initial greeting
    this.say(giftConfig.mascot.quotes[0]);
    this._restartQuoteTimer(10000);
  }

  unmount() {
    if (this.cycleTimer) clearInterval(this.cycleTimer);
    if (this.typeTimer) clearInterval(this.typeTimer);
    this._stopMusicNotes();
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
    if (this.sprite) this.sprite.stop();
    this.container.innerHTML = '';
  }

  _onPet() {
    audioEngine.playArf();
    this.isMinimized = false;
    this.container.classList.remove('is-minimized');
    this.sprite.setMood('happy', 1800);
    this._spawnHearts(3, false);
    this._nextQuote();
    this._restartQuoteTimer(10500);
  }

  _toggleChat(forceState = null) {
    this.isOpen = forceState !== null ? forceState : !this.isOpen;
    this.quickPanel.classList.toggle('is-hidden', !this.isOpen);
    if (this.isOpen) {
      this.isMinimized = false;
      this.container.classList.remove('is-minimized');
      audioEngine.playClick();
    }
  }

  _toggleMinimize() {
    this.isMinimized = !this.isMinimized;
    this.container.classList.toggle('is-minimized', this.isMinimized);
    if (this.isMinimized) this._toggleChat(false);
    audioEngine.playClick();
  }

  _nextQuote() {
    const quotes = giftConfig.mascot.quotes;
    this.quoteIdx = (this.quoteIdx + 1) % quotes.length;
    this.say(quotes[this.quoteIdx]);
  }

  _restartQuoteTimer(intervalMs = 10000) {
    if (this.cycleTimer) clearInterval(this.cycleTimer);
    this.cycleTimer = setInterval(() => {
      if (!document.hidden && !this.isMinimized && !this.isOpen && !this.isVoiceListening) {
        this._nextQuote();
      }
    }, intervalMs);
  }

  _startMusicNotes() {
    this._stopMusicNotes();
    this._spawnMusicNote();
    this.noteTimer = setInterval(() => this._spawnMusicNote(), 750);
  }

  _stopMusicNotes() {
    if (this.noteTimer) {
      clearInterval(this.noteTimer);
      this.noteTimer = null;
    }
  }

  _spawnMusicNote() {
    if (!this.heartsLayer) return;
    const span = document.createElement('span');
    span.className = 'mascot-note-float anim-note-float';
    span.textContent = Math.random() < 0.5 ? '♪' : '♫';
    span.style.left = `${16 + Math.random() * 64}%`;
    span.style.bottom = '62%';
    span.style.setProperty('--drift-x', `${Math.round((Math.random() - 0.5) * 28)}px`);
    this.heartsLayer.appendChild(span);
    setTimeout(() => span.remove(), 1350);
  }

  say(text) {
    if (!this.bubbleEl) return;
    if (this.typeTimer) {
      clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
    this.bubbleEl.textContent = text;
  }

  _typeMessage(text) {
    if (!this.bubbleEl) return;
    if (this.typeTimer) clearInterval(this.typeTimer);
    let idx = 0;
    this.bubbleEl.textContent = '';
    this.typeTimer = setInterval(() => {
      idx += 2;
      this.bubbleEl.textContent = text.slice(0, idx);
      if (idx >= text.length) {
        clearInterval(this.typeTimer);
        this.typeTimer = null;
      }
    }, 28);
  }

  _spawnHearts(count = 2, red = false) {
    if (!this.heartsLayer) return;
    const src = red ? this.redHeartDataUrl : this.pinkHeartDataUrl;
    for (let i = 0; i < count; i++) {
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.className = 'pixel-art anim-heart-rise';
      img.style.width = '14px';
      img.style.height = '12px';
      img.style.left = `${22 + Math.random() * 44}%`;
      img.style.bottom = '54%';
      img.style.setProperty('--drift-x', `${Math.round((Math.random() - 0.5) * 34)}px`);
      img.style.animationDelay = `${i * 0.09}s`;
      this.heartsLayer.appendChild(img);
      setTimeout(() => img.remove(), 1200);
    }
  }
}
