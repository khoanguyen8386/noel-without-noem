/**
 * Stage 3 — Finger Warmth to Melt the Sugar Candy Box
 * - Dedicated pixel canvas (touch-action: none) showing the sparkling
 *   pastel pink-and-white Sugar Candy Box coated in a crystalline sugar shell
 * - Unified PointerEvent (touch & mouse) rubbing emits warm pink-gold glow,
 *   gradually melts frosted sugar cells transparent, spawns falling pixel
 *   sugar-syrup droplets, and plays warm 8-bit chime sparkles
 * - Displays pixel progress bar: "Độ ấm tan chảy: 0% → 100%"
 */

import { eventBus } from '../core/eventBus.js';
import { audioEngine } from '../core/audioEngine.js';
import { getSugarBoxCanvas } from '../graphics/pixelSprites.js';

const CANVAS_W = 240;
const CANVAS_H = 180;
const GRID_CELL = 8;
const GRID_COLS = CANVAS_W / GRID_CELL;
const GRID_ROWS = CANVAS_H / GRID_CELL;

// Box bounding region in logical canvas pixels (where sugar crust sits)
const CRUST_X1 = 44;
const CRUST_Y1 = 36;
const CRUST_X2 = 196;
const CRUST_Y2 = 150;

export function createMeltSugarStage(onComplete) {
  let root = null;
  let canvas = null;
  let ctx = null;
  let progressFill = null;
  let progressText = null;

  let rafId = null;
  let lastTime = 0;
  let isTouching = false;
  let pointerX = CANVAS_W / 2;
  let pointerY = CANVAS_H / 2;
  let glowAlpha = 0;
  let lastChimeAt = 0;
  let completed = false;

  // Logical sugar crust cells: 1 = frozen crystal, 0 = melted
  let crustCells = [];
  let totalCrustCells = 0;
  let meltedCount = 0;

  // Dripping pixel syrup droplets & warm sparkles
  let droplets = [];
  const boxCanvas = getSugarBoxCanvas(5);

  function initCrust() {
    crustCells = [];
    totalCrustCells = 0;
    meltedCount = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cx = c * GRID_CELL + GRID_CELL / 2;
        const cy = r * GRID_CELL + GRID_CELL / 2;
        const inside = cx >= CRUST_X1 && cx <= CRUST_X2 && cy >= CRUST_Y1 && cy <= CRUST_Y2;
        if (inside) {
          totalCrustCells++;
          crustCells.push({
            c,
            r,
            x: c * GRID_CELL,
            y: r * GRID_CELL,
            hp: 1.0, // melts smoothly when rubbed
            tint: (r + c) % 3 === 0 ? '#E0F7FF' : (r * 3 + c) % 4 === 0 ? '#FFE8F2' : '#FFFFFF',
            sparkle: (r * 7 + c * 11) % 9 === 0,
          });
        }
      }
    }
  }

  function spawnSyrupDroplet(x, y) {
    droplets.push({
      x: x + (Math.random() - 0.5) * 18,
      y: y + 4,
      vy: 42 + Math.random() * 55,
      size: Math.random() < 0.5 ? 4 : 6,
      color: Math.random() < 0.5 ? '#FFB3C9' : '#FFF0A5',
      life: 0,
      maxLife: 0.9 + Math.random() * 0.5,
    });
  }

  function mapPointerToCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;
    return { x, y };
  }

  function meltAt(x, y, strength = 0.65) {
    if (completed) return;
    let didMelt = false;
    const radius = 24;
    for (let i = 0; i < crustCells.length; i++) {
      const cell = crustCells[i];
      if (cell.hp <= 0) continue;
      const dx = cell.x + GRID_CELL / 2 - x;
      const dy = cell.y + GRID_CELL / 2 - y;
      if (dx * dx + dy * dy <= radius * radius) {
        cell.hp = Math.max(0, cell.hp - strength);
        didMelt = true;
        if (cell.hp === 0) {
          meltedCount++;
        }
      }
    }

    if (didMelt) {
      glowAlpha = 1;
      if (Math.random() < 0.55) {
        spawnSyrupDroplet(x, y);
      }
      const now = performance.now();
      if (now - lastChimeAt > 150) {
        lastChimeAt = now;
        const ratio = Math.min(1, meltedCount / Math.max(1, totalCrustCells * 0.78));
        audioEngine.playMeltChime(ratio);
      }
    }
  }

  function getProgressRatio() {
    // Reach 100% comfortably at ~78% crust cleared so corners never frustrate mobile users
    return Math.min(1, meltedCount / Math.max(1, totalCrustCells * 0.78));
  }

  function drawScene(now) {
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Cozy warm cream-pink backdrop
    ctx.fillStyle = '#FFF5F9';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#FFE4EF';
    ctx.fillRect(0, 146, CANVAS_W, 34);

    // Glowing Sugar Candy Box underneath the frost-sugar crust
    const bx = Math.round((CANVAS_W - boxCanvas.width) / 2);
    const by = 48;
    ctx.drawImage(boxCanvas, bx, by);

    // Subtle shimmer peeking through melted areas
    const ratio = getProgressRatio();
    if (ratio > 0.2) {
      ctx.fillStyle = '#F4D35E';
      const blink = Math.floor(now / 180) % 2 === 0;
      if (blink) {
        ctx.fillRect(58, 36, 4, 4);
        ctx.fillRect(176, 42, 4, 4);
        ctx.fillRect(118, 28, 4, 4);
      }
    }

    // Draw remaining crystalline pixel sugar crust
    for (let i = 0; i < crustCells.length; i++) {
      const cell = crustCells[i];
      if (cell.hp <= 0) continue;
      ctx.globalAlpha = Math.min(0.95, 0.25 + cell.hp * 0.7);
      ctx.fillStyle = cell.tint;
      ctx.fillRect(cell.x, cell.y, GRID_CELL, GRID_CELL);
      ctx.fillStyle = '#B8E8FA';
      ctx.fillRect(cell.x + GRID_CELL - 1, cell.y + GRID_CELL - 1, 1, 1);
      if (cell.sparkle && Math.floor(now / 280 + cell.c) % 3 === 0) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cell.x + 2, cell.y + 2, 3, 3);
      }
    }
    ctx.globalAlpha = 1;

    // Warm pink-gold pixel glow around pointer
    if (glowAlpha > 0.05) {
      ctx.globalAlpha = glowAlpha * 0.55;
      ctx.fillStyle = '#FFD1DC';
      ctx.fillRect(Math.round(pointerX - 18), Math.round(pointerY - 18), 36, 36);
      ctx.fillStyle = '#FFF0A5';
      ctx.fillRect(Math.round(pointerX - 10), Math.round(pointerY - 10), 20, 20);
      ctx.globalAlpha = 1;
    }

    // Dripping pixel sugar syrup droplets
    for (let i = 0; i < droplets.length; i++) {
      const d = droplets[i];
      const alpha = Math.max(0, 1 - d.life / d.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#3D182C';
      ctx.fillRect(Math.round(d.x) - 1, Math.round(d.y) - 1, d.size + 2, d.size + 2);
      ctx.fillStyle = d.color;
      ctx.fillRect(Math.round(d.x), Math.round(d.y), d.size, d.size);
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (isTouching) {
      meltAt(pointerX, pointerY, dt * 3.8);
    }
    glowAlpha = Math.max(0, glowAlpha - dt * 2.8);

    for (let i = droplets.length - 1; i >= 0; i--) {
      const d = droplets[i];
      d.life += dt;
      d.y += d.vy * dt;
      d.vy += 90 * dt;
      if (d.life >= d.maxLife) droplets.splice(i, 1);
    }

    const ratio = getProgressRatio();
    const pct = Math.min(100, Math.round(ratio * 100));
    if (progressFill) progressFill.style.width = `${pct}%`;
    if (progressText) progressText.textContent = `${pct}%`;

    eventBus.emit('melt:progress', { progress: ratio, active: isTouching && !completed });

    drawScene(now);

    if (!completed && ratio >= 1) {
      completed = true;
      eventBus.emit('snow:burst', { count: 48 });
      audioEngine.playFanfare();
      setTimeout(() => {
        if (typeof onComplete === 'function') onComplete();
      }, 650);
      return;
    }

    rafId = requestAnimationFrame(loop);
  }

  return {
    mount(container) {
      completed = false;
      isTouching = false;
      droplets = [];
      initCrust();

      root = document.createElement('section');
      root.className = 'stage-panel anim-stage-in';
      root.innerHTML = `
        <div class="pixel-card pixel-card--pink" style="display:flex;flex-direction:column;align-items:center;gap:14px;">
          <span class="pixel-badge">✨ Bước 2 / 2 — Làm tan hộp đường</span>
          <h2 class="pixel-heading" style="font-size:clamp(1.2rem,3.6vw,1.65rem);">
            Xoa ấm hộp kẹo đường đi nè!
          </h2>
          <p class="pixel-subtitle">
            Hộp quà đang phủ lớp đường băng lấp lánh 🍬 Dùng ngón tay (hoặc chuột) xoa nhẹ lên hộp để hơi ấm làm tan chảy nha!
          </p>

          <div class="melt-arena">
            <canvas width="${CANVAS_W}" height="${CANVAS_H}" class="pixel-art" data-melt-canvas></canvas>
          </div>

          <div class="pixel-progress-wrap">
            <div class="pixel-progress-label">
              <span>🔥 Độ ấm tan chảy</span>
              <span data-pct>0%</span>
            </div>
            <div class="pixel-progress pixel-progress--warm" role="progressbar" aria-valuemin="0" aria-valuemax="100">
              <div class="pixel-progress__fill" data-fill></div>
            </div>
          </div>

          <button type="button" class="pixel-btn pixel-btn--subtle pixel-btn--sm" data-quick-warm>
            Hơi ấm phép thuật (Xoa giúp 100%) ✨
          </button>
        </div>
      `;

      canvas = root.querySelector('[data-melt-canvas]');
      ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      progressFill = root.querySelector('[data-fill]');
      progressText = root.querySelector('[data-pct]');

      const onDown = (e) => {
        audioEngine.unlock();
        isTouching = true;
        const p = mapPointerToCanvas(e);
        pointerX = p.x;
        pointerY = p.y;
        canvas.setPointerCapture?.(e.pointerId);
        meltAt(p.x, p.y, 0.72);
      };
      const onMove = (e) => {
        if (!isTouching) return;
        const p = mapPointerToCanvas(e);
        pointerX = p.x;
        pointerY = p.y;
        meltAt(p.x, p.y, 0.55);
      };
      const onUp = () => {
        isTouching = false;
      };

      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);

      root.querySelector('[data-quick-warm]').addEventListener('click', () => {
        audioEngine.unlock();
        for (let i = 0; i < crustCells.length; i++) {
          crustCells[i].hp = 0;
        }
        meltedCount = totalCrustCells;
        spawnSyrupDroplet(120, 90);
      });

      root._cleanupPointers = () => {
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      container.appendChild(root);
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    },

    unmount() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (root && root._cleanupPointers) root._cleanupPointers();
      if (root) {
        root.remove();
        root = null;
      }
    },
  };
}
