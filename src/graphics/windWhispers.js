/**
 * Random Ambient Wind Whispers Overlay
 * Non-blocking (pointer-events: none) upper-sky atmospheric effect sweeping every 14–24s:
 *
 * Type A — Frosty Snow Gust ("Cơn gió giá tuyết"):
 *   Sweeping icy-white & pale-cyan wind streaks + frost crystals + text:
 *   "anh iu Min Chou nhiều lắm" (icy snow-white & frost-blue pixel outline)
 *
 * Type B — Warm Loving Gust ("Cơn gió nóng iu thương"):
 *   Warm rose-gold & soft-coral breeze ribbons + floating pixel hearts + text:
 *   "em mãi là cục cưng của a, đừng giận a nữa nhé." (vibrant red pixel lettering + white outline)
 */

import { giftConfig } from '../config/giftConfig.js';
import { eventBus } from '../core/eventBus.js';
import { audioEngine } from '../core/audioEngine.js';
import { scaleDprCanvas } from '../core/deviceGuard.js';
import { getFrostSprite, getHeartSprite, getSnowflakeSprite } from './pixelSprites.js';

export class WindWhispers {
  /**
   * @param {HTMLElement} container
   */
  constructor(container) {
    this.container = container;
    this.canvas = null;
    this.ctx = null;
    this.banner = null;

    this.active = false;      // Unlocked after intro blizzard
    this.paused = false;      // Paused during Photobooth countdown/capture
    this.voicePaused = false; // Paused while personal voice note is playing
    this.isPlaying = false;
    this.nextWindType = 'frost'; // Alternate nicely so recipient sees both!
    this.scheduleTimer = null;
    this.timers = [];
    this.rafId = null;
    this.particles = [];
    this.streaks = [];
    this.unsubs = [];

    this.frostSprite = getFrostSprite(2);
    this.snowSparkSprite = getSnowflakeSprite('smallCross', '#FFFFFF', 2);
    this.heartRedSprite = getHeartSprite('#FF2E63', 2);
    this.heartPinkSprite = getHeartSprite('#FF8FA3', 2);
  }

  mount() {
    this.container.innerHTML = '';
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'wind-canvas pixel-art';
    this.banner = document.createElement('div');
    this.banner.className = 'wind-banner is-hidden';
    this.container.appendChild(this.canvas);
    this.container.appendChild(this.banner);
    this.resize();

    this.unsubs.push(
      eventBus.on('blizzard:end', () => {
        this.active = true;
        // Show the first sweet breeze ~9s after the storm clears, then 14–24s randomly
        this._scheduleNext(9000);
      }),
      eventBus.on('wind:pause', ({ paused }) => {
        this.paused = Boolean(paused);
        if (this.paused && this.isPlaying) {
          this._clearCurrentGust();
        }
      }),
      eventBus.on('photobooth:capturing', ({ active }) => {
        this.paused = Boolean(active);
        if (this.paused && this.isPlaying) {
          this._clearCurrentGust();
        }
      }),
      eventBus.on('voice:start', () => {
        this.voicePaused = true;
        if (this.isPlaying) {
          this._clearCurrentGust();
        }
      }),
      eventBus.on('voice:end', () => {
        this.voicePaused = false;
        if (this.active && !this.paused && !this.isPlaying) {
          this._scheduleNext();
        }
      })
    );
  }

  unmount() {
    this._clearSchedule();
    this._clearCurrentGust();
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
    this.container.innerHTML = '';
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(140, rect.height || 180);
    const { ctx } = scaleDprCanvas(this.canvas, w, h, 1.5);
    this.ctx = ctx;
    this.width = w;
    this.height = h;
  }

  _scheduleNext(forcedDelayMs = null) {
    this._clearSchedule();
    if (!this.active) return;
    const { min, max } = giftConfig.windWhispers.intervalMs;
    const delay = forcedDelayMs ?? Math.floor(min + Math.random() * (max - min));
    this.scheduleTimer = setTimeout(() => {
      if (!this.active || this.paused || this.voicePaused || document.hidden || this.isPlaying) {
        this._scheduleNext(4500);
        return;
      }
      this.playGust(this.nextWindType);
      this.nextWindType = this.nextWindType === 'frost' ? 'warm' : 'frost';
    }, delay);
  }

  _clearSchedule() {
    if (this.scheduleTimer) {
      clearTimeout(this.scheduleTimer);
      this.scheduleTimer = null;
    }
  }

  _clearCurrentGust() {
    this.isPlaying = false;
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.particles = [];
    this.streaks = [];
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
    if (this.banner) {
      this.banner.className = 'wind-banner is-hidden';
      this.banner.textContent = '';
    }
  }

  /**
   * Play a Frosty Snow Gust or Warm Loving Gust.
   * @param {'frost' | 'warm'} type
   */
  playGust(type = 'frost') {
    this._clearCurrentGust();
    this.resize();
    this.isPlaying = true;

    const cfg = type === 'frost'
      ? giftConfig.windWhispers.frostWind
      : giftConfig.windWhispers.warmWind;
    const direction = type === 'frost' ? 1 : -1;
    const holdMs = cfg.holdMs || (type === 'frost' ? 3800 : 4200);
    const totalMs = holdMs + 1450;

    // Emit global event so SnowCanvas tilts & Cún Mascot reacts!
    eventBus.emit(type === 'frost' ? 'wind:frost' : 'wind:warm', {
      text: cfg.text,
      direction,
      durationMs: totalMs,
    });

    if (type === 'frost') {
      audioEngine.playFrostWind();
    } else {
      audioEngine.playWarmWind();
    }

    // Seed sweeping wind-stream pixel streaks & floating sprites
    this._seedWindEffects(type, direction);

    // Animate wind banner lifecycle: enter -> hold -> dissolve
    this.banner.textContent = cfg.text;
    this.banner.className = [
      'wind-banner',
      type === 'frost' ? 'wind-banner--frost' : 'wind-banner--warm',
      direction === 1 ? 'is-entering-ltr' : 'is-entering-rtl',
    ].join(' ');

    this.timers.push(
      setTimeout(() => {
        if (!this.isPlaying) return;
        this.banner.classList.remove('is-entering-ltr', 'is-entering-rtl');
        this.banner.classList.add(type === 'frost' ? 'is-holding-frost' : 'is-holding-warm');
      }, 650),
      setTimeout(() => {
        if (!this.isPlaying) return;
        this.banner.classList.remove('is-holding-frost', 'is-holding-warm');
        this.banner.classList.add('is-leaving');
      }, 650 + holdMs),
      setTimeout(() => {
        this._clearCurrentGust();
        this._scheduleNext();
      }, totalMs + 120)
    );

    // Start pixel wind particle loop
    let last = performance.now();
    const step = (now) => {
      if (!this.isPlaying) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this._updateAndDrawEffects(dt, type, direction);
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  _seedWindEffects(type, direction) {
    this.streaks = [];
    this.particles = [];
    const streakCount = 12;
    for (let i = 0; i < streakCount; i++) {
      this.streaks.push({
        x: direction === 1 ? -120 - Math.random() * 260 : this.width + Math.random() * 260,
        y: 16 + Math.random() * (this.height - 32),
        w: 44 + Math.random() * 72,
        h: i % 3 === 0 ? 4 : 2,
        speed: 240 + Math.random() * 190,
        color: type === 'frost'
          ? (i % 2 === 0 ? '#FFFFFF' : '#B8ECFF')
          : (i % 2 === 0 ? '#FFB3C6' : '#F4D35E'),
      });
    }

    const pCount = 22;
    for (let i = 0; i < pCount; i++) {
      const sprite = type === 'frost'
        ? (i % 2 === 0 ? this.frostSprite : this.snowSparkSprite)
        : (i % 2 === 0 ? this.heartRedSprite : this.heartPinkSprite);
      this.particles.push({
        x: direction === 1 ? -40 - Math.random() * this.width * 0.7 : this.width + Math.random() * this.width * 0.7,
        y: 18 + Math.random() * (this.height - 36),
        speed: 130 + Math.random() * 130,
        phase: Math.random() * Math.PI * 2,
        amp: 8 + Math.random() * 12,
        vyBias: type === 'warm' ? -12 - Math.random() * 10 : 6,
        sprite,
      });
    }
  }

  _updateAndDrawEffects(dt, type, direction) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Draw crisp horizontal pixel wind ribbons
    for (let i = 0; i < this.streaks.length; i++) {
      const s = this.streaks[i];
      s.x += direction * s.speed * dt;
      if (direction === 1 && s.x > this.width + 80) s.x = -s.w - Math.random() * 120;
      if (direction === -1 && s.x < -s.w - 80) s.x = this.width + Math.random() * 120;
      ctx.globalAlpha = type === 'frost' ? 0.78 : 0.65;
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.round(s.w), s.h);
      // Small trailing pixel dash
      ctx.fillRect(Math.round(s.x - direction * 12), Math.round(s.y + (i % 2 === 0 ? 4 : -4)), 8, 2);
    }

    // Draw swirling frost crystals or rising pixel hearts
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.phase += dt * 4.2;
      p.x += direction * p.speed * dt;
      p.y += (Math.sin(p.phase) * p.amp * 0.4 + p.vyBias) * dt;
      if (direction === 1 && p.x > this.width + 32) {
        p.x = -24;
        p.y = 20 + Math.random() * (this.height - 40);
      } else if (direction === -1 && p.x < -32) {
        p.x = this.width + 24;
        p.y = 20 + Math.random() * (this.height - 40);
      }
      ctx.drawImage(p.sprite, Math.round(p.x), Math.round(p.y));
    }

    ctx.globalAlpha = 1;
  }
}
