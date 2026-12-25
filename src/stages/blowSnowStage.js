/**
 * Stage 2 — Blow Into Mic to Clear the Snow
 * - Thick pile of pixel snow clusters covers the Sugar Candy Box
 * - Requests microphone via getUserMedia + AnalyserNode
 * - Anti-noise smoothing accumulator: sustained blowing over ~1.35s fills
 *   the "Sức gió" progress bar (0% -> 100%) and dynamically scatters snow chunks sideways
 * - Mandatory always-visible fallback button:
 *   "Đang ở nơi đông người / không bật mic? Nhấn giữ để thổi hộ 💨"
 * - Strictly stops all active mic MediaStreamTracks on unmount()
 */

import { eventBus } from '../core/eventBus.js';
import { audioEngine } from '../core/audioEngine.js';
import { getSugarBoxCanvas } from '../graphics/pixelSprites.js';

const CANVAS_W = 240;
const CANVAS_H = 180;
const BLOW_REQUIRED_SEC = 1.35;

export function createBlowSnowStage(onComplete) {
  let root = null;
  let canvas = null;
  let ctx = null;
  let progressFill = null;
  let progressText = null;
  let micStatusText = null;
  let micDot = null;

  let rafId = null;
  let lastTime = 0;
  let progress = 0; // 0..1
  let completed = false;
  let isHoldingFallback = false;
  let lastTickSoundAt = 0;

  // Mic resources
  let micStream = null;
  let micCtx = null;
  let micAnalyser = null;
  let micData = null;
  let noiseFloor = 0.035;
  let micReady = false;

  // Pixel snow chunks covering the Sugar Candy Box
  let snowChunks = [];
  const boxCanvas = getSugarBoxCanvas(5);

  function initSnowChunks() {
    snowChunks = [];
    // Build a dense dome of chunky pixel snow blocks over the box
    const cols = 14;
    const rows = 9;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const nx = (c - (cols - 1) / 2) / (cols / 2);
        const ny = (r - 1) / rows;
        // Dome shape so mound looks cozy and thick
        if (nx * nx * 0.85 + (1 - ny) * (1 - ny) * 0.65 > 1.18) continue;
        const baseX = 36 + c * 12 + (r % 2) * 3;
        const baseY = 58 + r * 12;
        const dir = baseX < CANVAS_W / 2 ? -1 : 1;
        snowChunks.push({
          x: baseX,
          y: baseY,
          vx: 0,
          vy: 0,
          size: 14 + ((r + c) % 3) * 4,
          color: (r + c) % 4 === 0 ? '#FFE4EF' : (r + c) % 3 === 0 ? '#F2F7FC' : '#FFFFFF',
          threshold: Math.random() * 0.92,
          dir,
          scattered: false,
        });
      }
    }
  }

  function stopMic() {
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    if (micCtx) {
      micCtx.close().catch(() => {});
      micCtx = null;
    }
    micAnalyser = null;
    micData = null;
    micReady = false;
  }

  async function tryStartMic() {
    if (micReady || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      updateMicStatus('Chưa có mic — hãy nhấn giữ nút thổi hộ bên dưới nhé 💨', false);
      return;
    }
    updateMicStatus('Đang xin quyền micro...', false);
    try {
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
          video: false,
        });
      } catch {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      micCtx = new AudioCtx();
      const source = micCtx.createMediaStreamSource(micStream);
      micAnalyser = micCtx.createAnalyser();
      micAnalyser.fftSize = 256;
      micAnalyser.smoothingTimeConstant = 0.65;
      source.connect(micAnalyser);
      micData = new Uint8Array(micAnalyser.frequencyBinCount);
      micReady = true;
      updateMicStatus('Micro đã bật! Thổi nhẹ vào mic đi nè 🌬️', true);
    } catch {
      updateMicStatus('Không bật được mic — dùng nút nhấn giữ để thổi hộ nhé 💨', false);
    }
  }

  function updateMicStatus(text, isLive) {
    if (micStatusText) micStatusText.textContent = text;
    if (micDot) micDot.classList.toggle('is-live', Boolean(isLive));
  }

  function sampleMicWind() {
    if (!micReady || !micAnalyser || !micData) return 0;
    micAnalyser.getByteFrequencyData(micData);
    // Focus on low/mid air-blow band
    let sum = 0;
    const count = Math.min(28, micData.length);
    for (let i = 1; i < count; i++) {
      sum += micData[i] / 255;
    }
    const energy = sum / Math.max(1, count - 1);
    // Adaptive noise floor when ambient room is quiet
    if (energy < noiseFloor) {
      noiseFloor = noiseFloor * 0.92 + energy * 0.08;
    }
    const delta = energy - Math.max(0.14, noiseFloor * 1.85);
    return delta > 0 ? Math.min(1.5, delta * 4.5) : 0;
  }

  function drawScene(isBlowing) {
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle pastel snow ground line
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 152, CANVAS_W, 28);
    ctx.fillStyle = '#FFE4EF';
    ctx.fillRect(0, 150, CANVAS_W, 3);

    // Reveal the Sugar Candy Box beneath!
    const bx = Math.round((CANVAS_W - boxCanvas.width) / 2);
    const by = 68;
    ctx.drawImage(boxCanvas, bx, by);

    // Draw wind streaks while blowing
    if (isBlowing) {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      for (let i = 0; i < 4; i++) {
        const sy = 40 + ((Math.floor(performance.now() / 60) * 19 + i * 33) % 100);
        const sx = (Math.floor(performance.now() / 20) * 9 + i * 65) % CANVAS_W;
        ctx.fillRect(sx, sy, 28, 3);
      }
    }

    // Draw pixel snow mound blocks
    for (let i = 0; i < snowChunks.length; i++) {
      const ch = snowChunks[i];
      if (ch.y > CANVAS_H + 30 || ch.x < -40 || ch.x > CANVAS_W + 40) continue;
      ctx.fillStyle = '#DCEBF7';
      ctx.fillRect(Math.round(ch.x) + 1, Math.round(ch.y) + 2, ch.size, ch.size);
      ctx.fillStyle = ch.color;
      ctx.fillRect(Math.round(ch.x), Math.round(ch.y), ch.size, ch.size);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(ch.x) + 2, Math.round(ch.y) + 2, Math.max(2, ch.size - 8), 3);
    }
  }

  function updateLoop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const micForce = sampleMicWind();
    const holdingForce = isHoldingFallback ? 1.05 : 0;
    const windPower = Math.max(micForce, holdingForce);
    const active = windPower > 0.15;

    if (!completed && active) {
      progress = Math.min(1, progress + (dt * windPower) / BLOW_REQUIRED_SEC);
      if (now - lastTickSoundAt > 140) {
        audioEngine.playBlowTick();
        lastTickSoundAt = now;
      }
      eventBus.emit('blow:progress', { progress, active: true });
    } else if (!completed) {
      eventBus.emit('blow:progress', { progress, active: false });
    }

    // Scatter snow blocks progressively as progress increases
    for (let i = 0; i < snowChunks.length; i++) {
      const ch = snowChunks[i];
      if (!ch.scattered && progress >= ch.threshold) {
        ch.scattered = true;
        ch.vx = ch.dir * (110 + Math.random() * 140);
        ch.vy = -55 - Math.random() * 85;
      }
      if (ch.scattered) {
        ch.x += ch.vx * dt;
        ch.y += ch.vy * dt;
        ch.vy += 260 * dt;
      }
    }

    const pct = Math.min(100, Math.round(progress * 100));
    if (progressFill) progressFill.style.width = `${pct}%`;
    if (progressText) progressText.textContent = `${pct}%`;

    drawScene(active);

    if (!completed && progress >= 1) {
      completed = true;
      audioEngine.playMeltChime(0.8);
      eventBus.emit('snow:burst', { count: 28 });
      stopMic();
      setTimeout(() => {
        if (typeof onComplete === 'function') onComplete();
      }, 650);
      return;
    }

    rafId = requestAnimationFrame(updateLoop);
  }

  return {
    mount(container) {
      progress = 0;
      completed = false;
      isHoldingFallback = false;
      initSnowChunks();

      root = document.createElement('section');
      root.className = 'stage-panel anim-stage-in';
      root.innerHTML = `
        <div class="pixel-card" style="display:flex;flex-direction:column;align-items:center;gap:14px;">
          <span class="pixel-badge">🌬️ Bước 1 / 2 — Thổi bay tuyết</span>
          <h2 class="pixel-heading" style="font-size:clamp(1.2rem,3.6vw,1.65rem);">
            Hộp quà bị tuyết vùi mất rồi!
          </h2>
          <p class="pixel-subtitle">
            Ôi bão tuyết che mất hộp quà rồi! Thổi vào điện thoại để thổi bay tuyết đi nhé 🌬️
          </p>

          <div class="blow-arena">
            <canvas width="${CANVAS_W}" height="${CANVAS_H}" class="pixel-art" data-blow-canvas></canvas>
          </div>

          <div class="pixel-progress-wrap">
            <div class="pixel-progress-label">
              <span>💨 Sức gió</span>
              <span data-pct>0%</span>
            </div>
            <div class="pixel-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100">
              <div class="pixel-progress__fill" data-fill></div>
            </div>
          </div>

          <div class="mic-status-pill">
            <span class="mic-dot" data-mic-dot></span>
            <span data-mic-status>Nhấn nút bên dưới để bật mic hoặc giữ để thổi hộ</span>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;width:100%;max-width:380px;">
            <button type="button" class="pixel-btn pixel-btn--pink" data-enable-mic>
              🎙️ Bật micro để thổi tuyết
            </button>
            <button
              type="button"
              class="pixel-btn pixel-btn--primary"
              data-hold-blow
              style="touch-action:none;user-select:none;"
            >
              Đang ở nơi đông người / không bật mic? Nhấn giữ để thổi hộ 💨
            </button>
          </div>
        </div>
      `;

      canvas = root.querySelector('[data-blow-canvas]');
      ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      progressFill = root.querySelector('[data-fill]');
      progressText = root.querySelector('[data-pct]');
      micStatusText = root.querySelector('[data-mic-status]');
      micDot = root.querySelector('[data-mic-dot]');

      const micBtn = root.querySelector('[data-enable-mic]');
      micBtn.addEventListener('click', () => {
        audioEngine.unlock();
        audioEngine.playClick();
        tryStartMic();
      });

      const holdBtn = root.querySelector('[data-hold-blow]');
      const startHold = (e) => {
        e.preventDefault();
        audioEngine.unlock();
        isHoldingFallback = true;
      };
      const stopHold = () => {
        isHoldingFallback = false;
      };
      holdBtn.addEventListener('pointerdown', startHold);
      window.addEventListener('pointerup', stopHold);
      window.addEventListener('pointercancel', stopHold);
      holdBtn.addEventListener('pointerleave', stopHold);
      root._stopHoldCleanup = () => {
        window.removeEventListener('pointerup', stopHold);
        window.removeEventListener('pointercancel', stopHold);
      };

      // Gently try requesting mic automatically on supported browsers
      tryStartMic();

      container.appendChild(root);
      lastTime = performance.now();
      rafId = requestAnimationFrame(updateLoop);
    },

    unmount() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      stopMic();
      if (root && root._stopHoldCleanup) root._stopHoldCleanup();
      if (root) {
        root.remove();
        root = null;
      }
    },
  };
}
