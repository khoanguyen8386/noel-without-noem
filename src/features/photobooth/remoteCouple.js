/**
 * Remote Couple Mode PNG Overlay Controller
 * - Loads giftConfig.remotePartnerImage (./assets/images/partner-cutout.png)
 *   with automatic graceful fallback to the built-in pixel partner avatar
 * - Allows user to upload a custom transparent PNG cutout
 * - Unified PointerEvent drag-to-position, zoom scale slider, horizontal flip,
 *   and guide opacity slider
 * - Exposes drawOverlayToContext(ctx, w, h) using normalized coordinates so
 *   live preview and captured 4-shot strips align 1:1 across phone/iPad/desktop
 */

import { giftConfig } from '../../config/giftConfig.js';
import { createDefaultPartnerCanvas } from '../../graphics/pixelSprites.js';

export class RemoteCoupleOverlay {
  constructor() {
    this.enabled = false;
    this.source = null;        // HTMLImageElement or HTMLCanvasElement
    this.sourceUrl = '';
    this.isPixelFallback = false;
    this.objectUrl = null;

    // Normalized position inside the 4:3 frame
    this.xNorm = 0.72;         // center-x fraction (0..1)
    this.yNorm = 1.0;          // bottom-y fraction (0..1)
    this.scale = 0.85;         // fraction of base height
    this.flipX = false;
    this.opacity = 0.92;

    this.overlayEl = null;
    this.imgEl = null;
    this.isDragging = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.origXNorm = 0.72;
    this.origYNorm = 1.0;
    this.cleanupFns = [];
  }

  /**
   * Load default partner PNG with graceful fallback to built-in pixel avatar.
   */
  async loadDefault() {
    const ok = await this._tryLoadImage(giftConfig.remotePartnerImage);
    if (!ok) {
      const fallbackCanvas = createDefaultPartnerCanvas(6);
      this.source = fallbackCanvas;
      this.sourceUrl = fallbackCanvas.toDataURL('image/png');
      this.isPixelFallback = true;
    } else {
      this.isPixelFallback = true; // default shipped PNG is crisp pixel art too
    }
    this.syncDom();
  }

  /**
   * Replace cutout with user-uploaded transparent PNG.
   * @param {File} file
   */
  async loadUserFile(file) {
    if (!file) return false;
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    const url = URL.createObjectURL(file);
    const ok = await this._tryLoadImage(url);
    if (ok) {
      this.objectUrl = url;
      this.isPixelFallback = false;
      this.enabled = true;
      this.syncDom();
      return true;
    }
    URL.revokeObjectURL(url);
    return false;
  }

  _tryLoadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.source = img;
        this.sourceUrl = src;
        resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = src;
    });
  }

  attachOverlay(containerEl) {
    this.detachOverlay();
    this.overlayEl = document.createElement('div');
    this.overlayEl.className = 'pb-partner-overlay is-hidden';
    this.imgEl = document.createElement('img');
    this.imgEl.className = 'pb-partner-img';
    this.imgEl.alt = 'Ảnh ghép người ấy';
    this.overlayEl.appendChild(this.imgEl);
    containerEl.appendChild(this.overlayEl);

    const onDown = (e) => {
      if (!this.enabled) return;
      this.isDragging = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.origXNorm = this.xNorm;
      this.origYNorm = this.yNorm;
      this.overlayEl.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e) => {
      if (!this.isDragging || !this.overlayEl) return;
      const rect = this.overlayEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dx = (e.clientX - this.dragStartX) / rect.width;
      const dy = (e.clientY - this.dragStartY) / rect.height;
      this.xNorm = Math.max(0.08, Math.min(0.92, this.origXNorm + dx));
      this.yNorm = Math.max(0.35, Math.min(1.12, this.origYNorm + dy));
      this.syncDom();
    };
    const onUp = () => {
      this.isDragging = false;
    };

    this.overlayEl.addEventListener('pointerdown', onDown);
    this.overlayEl.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    this.cleanupFns.push(() => {
      this.overlayEl?.removeEventListener('pointerdown', onDown);
      this.overlayEl?.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    });

    this.syncDom();
  }

  detachOverlay() {
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
      this.imgEl = null;
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    this.syncDom();
  }

  setScale(val) {
    this.scale = Math.max(0.4, Math.min(1.8, Number(val) || 0.85));
    this.syncDom();
  }

  toggleFlip() {
    this.flipX = !this.flipX;
    this.syncDom();
    return this.flipX;
  }

  setOpacity(val) {
    this.opacity = Math.max(0.3, Math.min(1, Number(val) || 0.92));
    this.syncDom();
  }

  syncDom() {
    if (!this.overlayEl || !this.imgEl) return;
    this.overlayEl.classList.toggle('is-hidden', !this.enabled || !this.source);
    if (!this.source) return;
    if (this.imgEl.src !== this.sourceUrl) {
      this.imgEl.src = this.sourceUrl;
    }
    this.imgEl.classList.toggle('pixel-art', this.isPixelFallback);
    const heightPct = this.scale * 76;
    this.imgEl.style.height = `${heightPct}%`;
    this.imgEl.style.width = 'auto';
    this.imgEl.style.left = `${this.xNorm * 100}%`;
    this.imgEl.style.bottom = `${(1 - this.yNorm) * 100}%`;
    this.imgEl.style.opacity = String(this.opacity);
    this.imgEl.style.transform = `translateX(-50%) scaleX(${this.flipX ? -1 : 1})`;
  }

  /**
   * Composite the partner PNG cleanly onto a captured photo canvas.
   */
  drawOverlayToContext(ctx, targetW, targetH) {
    if (!this.enabled || !this.source) return;
    const srcW = this.source.naturalWidth || this.source.width || 160;
    const srcH = this.source.naturalHeight || this.source.height || 200;
    const drawH = targetH * 0.76 * this.scale;
    const drawW = (srcW / Math.max(1, srcH)) * drawH;
    const cx = targetW * this.xNorm;
    const bottomY = targetH * this.yNorm;

    ctx.save();
    ctx.globalAlpha = Math.max(0.85, this.opacity); // crisp export visibility
    ctx.imageSmoothingEnabled = !this.isPixelFallback;
    ctx.translate(cx, bottomY);
    if (this.flipX) ctx.scale(-1, 1);
    ctx.drawImage(this.source, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
  }

  destroy() {
    this.detachOverlay();
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }
}
