/**
 * Cross-device guards for Mobile (iOS Safari & Android Chrome),
 * iPad/Tablet (portrait & landscape), and Desktop browsers:
 * - Dynamic viewport height (--app-dvh)
 * - DPR canvas scaling with crisp pixel rendering
 * - Adaptive particle budgets
 * - First-gesture AudioContext unlock
 * - iOS-safe PNG export with long-press modal preview
 */

export function detectDeviceProfile() {
  const ua = navigator.userAgent || '';
  const width = window.innerWidth || 1024;
  const isIOS = /iPad|iPhone|iPod/.test(ua)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMobile = width <= 480;
  const isTablet = width > 480 && width <= 1024;

  return {
    isIOS,
    isMobile,
    isTablet,
    isDesktop: width > 1024,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    // Adaptive snowflake budget for smooth 60fps without overheating
    particleBudget: isMobile ? 40 : isTablet ? 70 : 86,
  };
}

/**
 * Keeps CSS --app-dvh in sync with visualViewport / innerHeight
 * so iOS Safari's dynamic address bar never clips buttons.
 */
export function setupViewportVars() {
  const update = () => {
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty('--app-dvh', `${Math.round(h)}px`);
  };
  update();
  window.addEventListener('resize', update, { passive: true });
  window.addEventListener('orientationchange', () => setTimeout(update, 180), { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', update, { passive: true });
  }
  return update;
}

/**
 * Scales a canvas to a CSS size multiplied by capped DPR while keeping
 * imageSmoothingEnabled disabled for crisp pixel-art graphics.
 */
export function scaleDprCanvas(canvas, cssWidth, cssHeight, maxDpr = 2) {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.max(1, Math.round(cssWidth * dpr));
  const h = Math.max(1, Math.round(cssHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  return { ctx, dpr, width: cssWidth, height: cssHeight };
}

/**
 * Configures a low-resolution logical pixel canvas that scales crisply via CSS.
 */
export function scalePixelCanvas(canvas, logicalWidth, logicalHeight) {
  if (canvas.width !== logicalWidth || canvas.height !== logicalHeight) {
    canvas.width = logicalWidth;
    canvas.height = logicalHeight;
  }
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

/**
 * Unlocks Web AudioContext, primes audio assets, and starts BGM
 * on the first real user-activation gesture (click / pointerup / touchend / keydown).
 * Keeps listeners attached until AudioContext actually reaches 'running'.
 */
export function bindAudioUnlock(audioEngine) {
  const events = ['click', 'pointerup', 'touchend', 'keydown'];
  const unlock = () => {
    audioEngine.unlock();
    if (typeof audioEngine.primeAudioAssets === 'function') {
      audioEngine.primeAudioAssets();
    }
    if (!audioEngine.isMuted() && !audioEngine.bgmRunning) {
      audioEngine.startBgm();
    }
    const ctx = audioEngine.getContext?.();
    if (ctx && ctx.state === 'running') {
      events.forEach((evt) => window.removeEventListener(evt, unlock, true));
    }
  };
  events.forEach((evt) => window.addEventListener(evt, unlock, { capture: true, passive: true }));
}

/**
 * Wait briefly for web fonts so Vietnamese diacritics render cleanly on Canvas.
 */
export async function waitForFonts(timeoutMs = 1500) {
  if (!document.fonts || !document.fonts.ready) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  } catch {
    // Proceed gracefully if font API rejects
  }
}

/**
 * Trigger a safe PNG download from a Canvas.
 * On iOS Safari (or when showModalAlways=true), also displays a stepped pixel
 * modal showing the rendered PNG so the user can long-press -> Save to Photos.
 */
export function exportCanvasPng(canvas, filename, modalRoot = null, options = {}) {
  const { isIOS } = detectDeviceProfile();
  const dataUrl = canvas.toDataURL('image/png');

  // Attempt standard download via blob URL for broad browser compatibility
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');

  if ((isIOS || options.showModalOnDesktop) && modalRoot) {
    showSaveImageModal(modalRoot, dataUrl, filename);
  }
}

export function showSaveImageModal(modalRoot, dataUrl, filename) {
  modalRoot.innerHTML = '';
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.innerHTML = `
    <div class="modal-box">
      <h3 class="pixel-heading" style="font-size:1.15rem;">Lưu ảnh kỷ niệm 💖</h3>
      <p class="pixel-subtitle" style="font-size:0.88rem;">
        Trên iPhone/iPad: <strong>nhấn giữ vào ảnh</strong> bên dưới rồi chọn
        <strong>"Lưu vào Ảnh"</strong> (Save to Photos) nhé!
      </p>
      <img src="${dataUrl}" alt="${filename}" class="modal-preview-img">
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
        <button type="button" class="pixel-btn pixel-btn--primary pixel-btn--sm" data-close>Đóng lại</button>
      </div>
    </div>
  `;
  const close = () => {
    backdrop.remove();
  };
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.closest('[data-close]')) {
      close();
    }
  });
  modalRoot.appendChild(backdrop);
}
