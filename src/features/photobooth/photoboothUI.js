/**
 * Bright Christmas Pixel Photobooth UI
 * - Front camera preview mirrored horizontally + gallery upload fallback
 * - 3 bright skin-flattering filters (Snowy Milk, Cream Pastel, Original Bright)
 * - Remote Couple Mode PNG overlay with drag, scale, flip & opacity controls
 * - Pixel 3-2-1 countdown + 250ms warm-white flash + shutter SFX (4 auto shots)
 * - Live final preview allowing frame & layout switching before PNG export
 */

import { giftConfig } from '../../config/giftConfig.js';
import { eventBus } from '../../core/eventBus.js';
import { audioEngine } from '../../core/audioEngine.js';
import { exportCanvasPng } from '../../core/deviceGuard.js';
import { CameraService } from './cameraService.js';
import { RemoteCoupleOverlay } from './remoteCouple.js';
import { PHOTOBOOTH_FILTERS, renderPhotoboothComposite } from './framesRenderer.js';

export function createPhotoboothUI(modalRoot) {
  let root = null;
  let camera = new CameraService();
  let couple = new RemoteCoupleOverlay();
  let flashEl = null;

  let activeFilter = 'snowyMilk';
  let activeLayout = '1x4';
  let activeFrame = 'pinkPolka';
  let capturedPhotos = [];
  let finalCanvas = null;
  let isCapturing = false;
  let captureAborted = false;
  let previewMode = false;

  async function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function triggerFlash() {
    if (!flashEl) return;
    flashEl.classList.add('is-flashing');
    setTimeout(() => {
      flashEl?.classList.remove('is-flashing');
    }, 250);
  }

  async function renderFinalPreview() {
    if (!root || capturedPhotos.length === 0) return;
    const wrap = root.querySelector('[data-final-wrap]');
    if (!wrap) return;
    wrap.innerHTML = '<p class="pixel-subtitle">Đang ghép khung ảnh Noel pixel... ✨</p>';
    finalCanvas = await renderPhotoboothComposite(capturedPhotos, {
      frameId: activeFrame,
      layout: activeLayout,
    });
    finalCanvas.className = 'pixel-art';
    wrap.innerHTML = '';
    wrap.appendChild(finalCanvas);
  }

  function updateModeVisibility() {
    if (!root) return;
    root.querySelector('[data-shoot-view]')?.classList.toggle('is-hidden', previewMode);
    root.querySelector('[data-preview-view]')?.classList.toggle('is-hidden', !previewMode);
  }

  async function startCameraView() {
    const videoEl = root.querySelector('[data-pb-video]');
    const fallbackEl = root.querySelector('[data-pb-fallback]');
    const fallbackMsg = root.querySelector('[data-fallback-msg]');
    const shootBtn = root.querySelector('[data-start-shoot]');

    const res = await camera.start(videoEl);
    if (res.ok) {
      videoEl.classList.remove('is-hidden');
      fallbackEl.classList.add('is-hidden');
      shootBtn.disabled = false;
    } else {
      videoEl.classList.add('is-hidden');
      fallbackEl.classList.remove('is-hidden');
      fallbackMsg.textContent = res.reason;
      shootBtn.disabled = true;
    }
  }

  async function runAutoFourShotSequence() {
    if (isCapturing || !camera.isActive) return;
    isCapturing = true;
    captureAborted = false;
    capturedPhotos = [];
    eventBus.emit('photobooth:capturing', { active: true });

    const cdOverlay = root.querySelector('[data-countdown-overlay]');
    const cdNum = root.querySelector('[data-countdown-num]');
    const shotBadge = root.querySelector('[data-shot-badge]');
    const shootBtn = root.querySelector('[data-start-shoot]');
    shootBtn.disabled = true;

    for (let shot = 1; shot <= 4; shot++) {
      if (captureAborted) break;
      shotBadge.classList.remove('is-hidden');
      shotBadge.textContent = `Tấm ${shot} / 4`;

      for (let count = 3; count >= 1; count--) {
        if (captureAborted) break;
        cdOverlay.classList.remove('is-hidden');
        cdNum.textContent = String(count);
        audioEngine.playCountdownBeep(count);
        await sleep(750);
      }

      if (captureAborted) break;
      cdOverlay.classList.add('is-hidden');
      audioEngine.playCountdownBeep(0);
      triggerFlash();
      audioEngine.playShutter();

      const frame = camera.captureFrame(
        PHOTOBOOTH_FILTERS[activeFilter].css,
        (ctx, w, h) => couple.drawOverlayToContext(ctx, w, h)
      );
      if (frame) capturedPhotos.push(frame);
      await sleep(520);
    }

    cdOverlay?.classList.add('is-hidden');
    shotBadge?.classList.add('is-hidden');
    isCapturing = false;
    shootBtn.disabled = !camera.isActive;
    eventBus.emit('photobooth:capturing', { active: false });

    if (!captureAborted && capturedPhotos.length > 0) {
      previewMode = true;
      camera.stop();
      updateModeVisibility();
      await renderFinalPreview();
      eventBus.emit('mascot:react', {
        mood: 'celebrate',
        text: 'Ảnh xinh xỉu lun dợ a ơi!! Đổi khung xem thử rồi tải PNG nha 💖',
      });
    }
  }

  return {
    mount(container) {
      flashEl = document.getElementById('flash-overlay');
      previewMode = false;
      capturedPhotos = [];
      captureAborted = false;

      root = document.createElement('section');
      root.className = 'stage-panel stage-panel--wide anim-stage-in';
      root.innerHTML = `
        <div class="pixel-card" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
            <span class="pixel-badge">📸 Christmas Pixel Photobooth</span>
            <h2 class="pixel-heading" style="font-size:clamp(1.2rem,3.4vw,1.6rem);">
              Chụp Ảnh Kỷ Niệm Giáng Sinh
            </h2>
          </div>

          <!-- SHOOTING VIEW -->
          <div class="photobooth-layout" data-shoot-view>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="pb-stage-box" data-pb-stage>
                <video class="pb-video filter-${activeFilter}" data-pb-video autoplay muted playsinline></video>
                <div class="pb-camera-fallback is-hidden" data-pb-fallback>
                  <div style="font-size:2rem;">📷</div>
                  <p class="pixel-subtitle" data-fallback-msg style="font-size:0.88rem;"></p>
                  <label class="pixel-btn pixel-btn--pink pixel-btn--sm" style="cursor:pointer;">
                    🖼️ Chọn ảnh từ thư viện (1–4 tấm)
                    <input type="file" accept="image/*" multiple class="sr-only" data-gallery-input>
                  </label>
                  <button type="button" class="pixel-btn pixel-btn--cream pixel-btn--sm" data-retry-cam>
                    🔄 Thử mở lại camera
                  </button>
                </div>
                <div class="pb-shot-badge is-hidden" data-shot-badge>Tấm 1 / 4</div>
                <div class="pb-countdown-overlay is-hidden" data-countdown-overlay>
                  <div class="pb-countdown-num" data-countdown-num>3</div>
                </div>
              </div>

              <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
                <button type="button" class="pixel-btn pixel-btn--primary" data-start-shoot>
                  📸 Chụp tự động 4 tấm
                </button>
                <label class="pixel-btn pixel-btn--cream pixel-btn--sm" style="cursor:pointer;">
                  🖼️ Tải ảnh sẵn có
                  <input type="file" accept="image/*" multiple class="sr-only" data-gallery-input-alt>
                </label>
              </div>
            </div>

            <!-- Controls Panel -->
            <div class="pb-controls-card">
              <div class="pb-control-group">
                <span class="pb-label">1. Bộ lọc sáng da</span>
                <div class="pb-pill-row" data-filter-pills>
                  ${Object.values(PHOTOBOOTH_FILTERS).map((f) => `
                    <button type="button" class="pb-pill ${f.id === activeFilter ? 'is-active' : ''}" data-filter="${f.id}">
                      ${f.label}
                    </button>
                  `).join('')}
                </div>
              </div>

              <div class="pb-control-group">
                <span class="pb-label">2. Bố cục ảnh</span>
                <div class="pb-pill-row" data-layout-pills>
                  <button type="button" class="pb-pill ${activeLayout === '1x4' ? 'is-active' : ''}" data-layout="1x4">
                    Dọc 1x4 (Life4Cuts)
                  </button>
                  <button type="button" class="pb-pill ${activeLayout === '2x2' ? 'is-active' : ''}" data-layout="2x2">
                    Lưới 2x2
                  </button>
                </div>
              </div>

              <div class="pb-control-group">
                <span class="pb-label">3. Khung Noel pixel</span>
                <div class="pb-pill-row" data-frame-pills>
                  ${giftConfig.photoboothFrames.map((fr) => `
                    <button type="button" class="pb-pill ${fr.id === activeFrame ? 'is-active' : ''}" data-frame="${fr.id}">
                      ${fr.shortName}
                    </button>
                  `).join('')}
                </div>
              </div>

              <!-- Remote Couple Mode -->
              <div class="pb-couple-box">
                <label class="pixel-switch">
                  <input type="checkbox" data-couple-toggle>
                  <span>💑 Chụp đôi từ xa cùng ${giftConfig.senderName}</span>
                </label>
                <div class="is-hidden" data-couple-controls style="display:flex;flex-direction:column;gap:8px;">
                  <p style="font-size:0.78rem;color:var(--ink-soft);font-weight:600;">
                    Kéo trực tiếp hình trên khung camera để căn dáng tạo tim / áp má nha!
                  </p>
                  <div class="pb-slider-row">
                    <span>Cỡ</span>
                    <input type="range" min="0.4" max="1.8" step="0.05" value="0.85" data-couple-scale>
                  </div>
                  <div class="pb-slider-row">
                    <span>Độ rõ</span>
                    <input type="range" min="0.3" max="1" step="0.05" value="0.92" data-couple-opacity>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="pb-pill" data-couple-flip>↔ Lật ngang</button>
                    <label class="pb-pill" style="cursor:pointer;">
                      📤 Đổi ảnh PNG của người ấy
                      <input type="file" accept="image/png,image/*" class="sr-only" data-couple-upload>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- FINAL PREVIEW VIEW -->
          <div class="is-hidden" data-preview-view style="display:flex;flex-direction:column;align-items:center;gap:14px;">
            <div class="pb-pill-row" data-preview-frames style="justify-content:center;">
              ${giftConfig.photoboothFrames.map((fr) => `
                <button type="button" class="pb-pill ${fr.id === activeFrame ? 'is-active' : ''}" data-pframe="${fr.id}">
                  ${fr.name}
                </button>
              `).join('')}
            </div>
            <div class="pb-pill-row" data-preview-layouts style="justify-content:center;">
              <button type="button" class="pb-pill ${activeLayout === '1x4' ? 'is-active' : ''}" data-playout="1x4">1x4 Dọc</button>
              <button type="button" class="pb-pill ${activeLayout === '2x2' ? 'is-active' : ''}" data-playout="2x2">2x2 Lưới</button>
            </div>

            <div class="pb-final-canvas-wrap" data-final-wrap></div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
              <button type="button" class="pixel-btn pixel-btn--primary" data-download-photo>
                💾 Tải ảnh kỷ niệm (PNG)
              </button>
              <button type="button" class="pixel-btn pixel-btn--cream" data-retake-photo>
                🔄 Chụp lại
              </button>
            </div>
          </div>
        </div>
      `;

      // Attach Remote Couple overlay inside camera stage box
      const stageBox = root.querySelector('[data-pb-stage]');
      couple.attachOverlay(stageBox);
      couple.loadDefault();

      // Wire Filter pills
      const videoEl = root.querySelector('[data-pb-video]');
      root.querySelectorAll('[data-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioEngine.playClick();
          activeFilter = btn.dataset.filter;
          videoEl.className = `pb-video filter-${activeFilter}`;
          root.querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
        });
      });

      // Wire Layout pills
      const syncLayoutButtons = () => {
        root.querySelectorAll('[data-layout]').forEach((b) => b.classList.toggle('is-active', b.dataset.layout === activeLayout));
        root.querySelectorAll('[data-playout]').forEach((b) => b.classList.toggle('is-active', b.dataset.playout === activeLayout));
      };
      root.querySelectorAll('[data-layout]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioEngine.playClick();
          activeLayout = btn.dataset.layout;
          syncLayoutButtons();
        });
      });
      root.querySelectorAll('[data-playout]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          audioEngine.playClick();
          activeLayout = btn.dataset.playout;
          syncLayoutButtons();
          await renderFinalPreview();
        });
      });

      // Wire Frame pills
      const syncFrameButtons = () => {
        root.querySelectorAll('[data-frame]').forEach((b) => b.classList.toggle('is-active', b.dataset.frame === activeFrame));
        root.querySelectorAll('[data-pframe]').forEach((b) => b.classList.toggle('is-active', b.dataset.pframe === activeFrame));
      };
      root.querySelectorAll('[data-frame]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioEngine.playClick();
          activeFrame = btn.dataset.frame;
          syncFrameButtons();
        });
      });
      root.querySelectorAll('[data-pframe]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          audioEngine.playClick();
          activeFrame = btn.dataset.pframe;
          syncFrameButtons();
          await renderFinalPreview();
        });
      });

      // Wire Remote Couple Mode controls
      const coupleToggle = root.querySelector('[data-couple-toggle]');
      const coupleControls = root.querySelector('[data-couple-controls]');
      coupleToggle.addEventListener('change', () => {
        audioEngine.playClick();
        const on = coupleToggle.checked;
        couple.setEnabled(on);
        coupleControls.classList.toggle('is-hidden', !on);
      });
      root.querySelector('[data-couple-scale]').addEventListener('input', (e) => {
        couple.setScale(e.target.value);
      });
      root.querySelector('[data-couple-opacity]').addEventListener('input', (e) => {
        couple.setOpacity(e.target.value);
      });
      root.querySelector('[data-couple-flip]').addEventListener('click', () => {
        audioEngine.playClick();
        couple.toggleFlip();
      });
      root.querySelector('[data-couple-upload]').addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const ok = await couple.loadUserFile(file);
        if (ok) {
          coupleToggle.checked = true;
          coupleControls.classList.remove('is-hidden');
        }
      });

      // Gallery fallback upload handlers
      const handleGalleryUpload = async (e) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        audioEngine.playClick();
        const loaded = await camera.loadGalleryFrames(
          files,
          PHOTOBOOTH_FILTERS[activeFilter].css,
          (ctx, w, h) => couple.drawOverlayToContext(ctx, w, h)
        );
        if (loaded.length > 0) {
          capturedPhotos = loaded;
          previewMode = true;
          camera.stop();
          updateModeVisibility();
          await renderFinalPreview();
        }
      };
      root.querySelector('[data-gallery-input]').addEventListener('change', handleGalleryUpload);
      root.querySelector('[data-gallery-input-alt]').addEventListener('change', handleGalleryUpload);

      root.querySelector('[data-retry-cam]').addEventListener('click', () => {
        audioEngine.playClick();
        startCameraView();
      });

      root.querySelector('[data-start-shoot]').addEventListener('click', () => {
        audioEngine.unlock();
        runAutoFourShotSequence();
      });

      root.querySelector('[data-download-photo]').addEventListener('click', () => {
        if (!finalCanvas) return;
        audioEngine.playClick();
        exportCanvasPng(
          finalCanvas,
          `noel-photobooth-${giftConfig.recipientName.toLowerCase().replace(/\s+/g, '-')}-${activeLayout}.png`,
          modalRoot
        );
      });

      root.querySelector('[data-retake-photo]').addEventListener('click', () => {
        audioEngine.playClick();
        previewMode = false;
        capturedPhotos = [];
        updateModeVisibility();
        startCameraView();
      });

      container.appendChild(root);
      startCameraView();
    },

    unmount() {
      captureAborted = true;
      isCapturing = false;
      eventBus.emit('photobooth:capturing', { active: false });
      camera.stop();
      couple.destroy();
      if (root) {
        root.remove();
        root = null;
      }
    },
  };
}
