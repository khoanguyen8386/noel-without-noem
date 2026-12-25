/**
 * Global Full-Screen Pixel Snow Canvas
 * Features:
 * - Light-pink (#FFE4EF, #FFC2D9) and milky-white (#FFFFFF) symmetrical pixel snowflakes
 * - Adaptive particle budget (Mobile: ~40; Tablet/Desktop: ~70–86)
 * - Reacts to EventBus:
 *   + blizzard:start / blizzard:end (dense diagonal storm)
 *   + wind:frost / wind:warm (bends global falling snow with the breeze)
 *   + snow:burst (radial snowflake explosion for Love Letter & Lucky Draw)
 */

import { eventBus } from '../core/eventBus.js';
import { detectDeviceProfile, scaleDprCanvas } from '../core/deviceGuard.js';
import { getSnowflakeSprite } from './pixelSprites.js';

const FLAKE_KINDS = ['largeA', 'largeB', 'mediumA', 'mediumB', 'smallCross', 'dot'];
const FLAKE_COLORS = ['#FFE4EF', '#FFC2D9', '#FFFFFF', '#FFFFFF', '#FFE4EF'];

export class SnowCanvas {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.ctx = null;
    this.rafId = null;
    this.lastTime = 0;
    this.unsubs = [];

    this.flakes = [];
    this.burstParticles = [];
    this.blizzardActive = false;
    this.windForceX = 0; // pixels/sec horizontal gust offset
    this.targetWindForceX = 0;
    this.windResetTimer = null;

    // Pre-cache crisp pixel sprites for smooth 60fps
    this.sprites = {};
    FLAKE_KINDS.forEach((kind) => {
      FLAKE_COLORS.forEach((color) => {
        const scale = kind === 'dot' ? 3 : kind === 'smallCross' ? 2 : 2;
        this.sprites[`${kind}:${color}`] = getSnowflakeSprite(kind, color, scale);
      });
    });
    this.goldBurstSprite = getSnowflakeSprite('mediumB', '#F4D35E', 2);
    this.redBurstSprite = getSnowflakeSprite('smallCross', '#FF6B7B', 2);
  }

  mount() {
    this.resize();
    this._seedFlakes();

    this.unsubs.push(
      eventBus.on('blizzard:start', () => {
        this.blizzardActive = true;
        this.targetWindForceX = -290;
        this._seedFlakes(true);
      }),
      eventBus.on('blizzard:end', () => {
        this.blizzardActive = false;
        this.targetWindForceX = 0;
        this._seedFlakes(false);
      }),
      eventBus.on('wind:frost', ({ direction = 1, durationMs = 4500 } = {}) => {
        this._applyTemporaryWind(direction * 145, durationMs);
      }),
      eventBus.on('wind:warm', ({ direction = 1, durationMs = 4800 } = {}) => {
        this._applyTemporaryWind(direction * 95, durationMs);
      }),
      eventBus.on('snow:burst', (payload = {}) => {
        this.triggerBurst(payload.x, payload.y, payload.count);
      })
    );

    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this._update(dt);
      this._draw();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  unmount() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.windResetTimer) {
      clearTimeout(this.windResetTimer);
      this.windResetTimer = null;
    }
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
  }

  resize() {
    this.width = window.innerWidth || 360;
    this.height = window.innerHeight || 640;
    const { ctx } = scaleDprCanvas(this.canvas, this.width, this.height, 1.5);
    this.ctx = ctx;
  }

  _applyTemporaryWind(force, durationMs) {
    if (this.blizzardActive) return;
    this.targetWindForceX = force;
    if (this.windResetTimer) clearTimeout(this.windResetTimer);
    this.windResetTimer = setTimeout(() => {
      if (!this.blizzardActive) {
        this.targetWindForceX = 0;
      }
    }, Math.max(1200, durationMs));
  }

  _createFlake(randomY = true, stormBoost = false) {
    const kindRoll = Math.random();
    let kind = 'mediumA';
    if (kindRoll < 0.14) kind = 'largeA';
    else if (kindRoll < 0.28) kind = 'largeB';
    else if (kindRoll < 0.50) kind = 'mediumA';
    else if (kindRoll < 0.68) kind = 'mediumB';
    else if (kindRoll < 0.86) kind = 'smallCross';
    else kind = 'dot';

    const color = FLAKE_COLORS[Math.floor(Math.random() * FLAKE_COLORS.length)];
    const sprite = this.sprites[`${kind}:${color}`];

    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : -20 - Math.random() * 40,
      vy: stormBoost ? 140 + Math.random() * 140 : 22 + Math.random() * 38,
      drift: (Math.random() - 0.5) * 18,
      phase: Math.random() * Math.PI * 2,
      swayAmp: 12 + Math.random() * 16,
      alpha: kind === 'dot' ? 0.72 : 0.88,
      sprite,
    };
  }

  _seedFlakes(storm = false) {
    const { particleBudget } = detectDeviceProfile();
    const targetCount = storm ? Math.min(130, particleBudget * 2) : particleBudget;
    this.flakes = [];
    for (let i = 0; i < targetCount; i++) {
      this.flakes.push(this._createFlake(true, storm));
    }
  }

  /**
   * Radial pixel snowflake explosion (Love Letter reveal, Lucky Draw win, Twist!)
   */
  triggerBurst(originX, originY, count = 52) {
    const cx = originX ?? this.width * 0.5;
    const cy = originY ?? this.height * 0.42;
    const pool = [
      this.sprites['largeA:#FFE4EF'],
      this.sprites['largeB:#FFFFFF'],
      this.sprites['mediumA:#FFC2D9'],
      this.goldBurstSprite,
      this.redBurstSprite,
    ];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 90 + Math.random() * 240;
      this.burstParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        gravity: 220 + Math.random() * 80,
        life: 0,
        maxLife: 1.1 + Math.random() * 0.9,
        sprite: pool[i % pool.length],
      });
    }
  }

  _update(dt) {
    // Ease wind force gently for organic transition
    this.windForceX += (this.targetWindForceX - this.windForceX) * Math.min(1, dt * 3.5);

    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      f.phase += dt * (this.blizzardActive ? 5.0 : 1.5);
      f.x += (f.drift + Math.sin(f.phase) * f.swayAmp + this.windForceX) * dt;
      f.y += f.vy * dt;

      if (f.y > this.height + 28) {
        f.y = -24;
        f.x = Math.random() * this.width;
      }
      if (f.x < -36) f.x = this.width + 28;
      if (f.x > this.width + 36) f.x = -28;
    }

    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const p = this.burstParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.burstParticles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  _draw() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(f.sprite, Math.round(f.x), Math.round(f.y));
    }

    for (let i = 0; i < this.burstParticles.length; i++) {
      const p = this.burstParticles[i];
      const remaining = 1 - p.life / p.maxLife;
      ctx.globalAlpha = Math.max(0, Math.min(1, remaining * 1.4));
      ctx.drawImage(p.sprite, Math.round(p.x), Math.round(p.y));
    }

    ctx.globalAlpha = 1;
  }
}
