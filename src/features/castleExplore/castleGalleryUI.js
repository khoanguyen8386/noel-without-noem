/**
 * Inside-the-Castle 16-Bit Gallery Hallway ("Bên Trong Lâu Đài Tuyết")
 * - Royal pastel-cream & champagne-gold pixel hallway with flickering pixel candle sconces
 * - Displays 6–8 couple photos (default: 8 uploaded memories) inside a stepped golden frame
 * - Uses object-fit: contain on a soft cream-plum mat so portrait & landscape faces never crop
 * - Unified PointerEvent horizontal swipe, touch-friendly Prev/Next buttons (>= 44x44px),
 *   keyboard ArrowLeft/ArrowRight, and clickable step indicator dots
 * - Final photo highlights the golden CTA door opening castleFinaleView.js
 * - Clean unmount() cancels animation loop and removes all listeners
 */

import { giftConfig } from '../../config/giftConfig.js';
import { audioEngine } from '../../core/audioEngine.js';
import { PixelAnimator } from '../../graphics/pixelAnimator.js';
import { getHeartSprite, getOutlinedHeartSprite, getSnowflakeSprite } from '../../graphics/pixelSprites.js';
import { createCastleFinaleView } from './castleFinaleView.js';

export function createCastleGalleryUI(modalRoot) {
  let root = null;
  let sconceAnimator = null;
  let activeFinale = null;
  let currentIndex = 0;
  let visited = new Set([0]);
  let inFinale = false;
  let keyHandler = null;
  let pointerStartX = null;

  function drawSconceFlame(canvas, frame) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Wall bracket & candle body
    ctx.fillStyle = '#3D182C';
    ctx.fillRect(6, 18, 12, 4);
    ctx.fillRect(10, 22, 4, 8);
    ctx.fillStyle = '#F4D35E';
    ctx.fillRect(7, 19, 10, 2);
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(9, 10, 6, 9);
    ctx.fillStyle = '#3D182C';
    ctx.fillRect(11, 8, 2, 2);

    // Flickering 4 FPS pixel flame
    const sway = frame % 2 === 0 ? 0 : 1;
    ctx.fillStyle = '#FF9F1C';
    ctx.fillRect(9 + sway, 4, 5, 5);
    ctx.fillStyle = '#FFF2A6';
    ctx.fillRect(10, 5 + (frame % 3 === 0 ? 1 : 0), 3, 3);
    ctx.fillStyle = '#E63946';
    ctx.fillRect(11 + sway, 2, 2, 2);
  }

  function renderHallway(container) {
    if (activeFinale) {
      activeFinale.unmount();
      activeFinale = null;
    }
    inFinale = false;

    const cfg = giftConfig.castleExplore || {};
    const photos = Array.isArray(cfg.photos) ? cfg.photos : [];
    const total = photos.length;
    if (currentIndex >= total) currentIndex = Math.max(0, total - 1);

    root.innerHTML = `
      <section class="castle-hall-card anim-stage-in" aria-label="Hành lang kỷ niệm Lâu Đài Tuyết">
        <div class="castle-hall-header">
          <canvas class="castle-sconce pixel-art" width="24" height="32" data-sconce aria-hidden="true"></canvas>
          <div class="castle-hall-titles">
            <span class="pixel-badge">🏰 Lâu Đài Kỷ Niệm</span>
            <h2 class="pixel-heading castle-hall-heading">${cfg.hallTitle || 'Bên Trong Lâu Đài Tuyết'}</h2>
            <p class="pixel-subtitle" style="font-size:0.9rem;">
              ${cfg.hallSubtitle || 'Hành lang lưu giữ những khoảnh khắc thương nhất của tụi mình ✨'}
            </p>
          </div>
          <canvas class="castle-sconce pixel-art" width="24" height="32" data-sconce aria-hidden="true"></canvas>
        </div>

        <div class="castle-counter-row">
          <span class="pixel-badge" data-counter-badge>${currentIndex + 1} / ${total}</span>
          <span class="castle-swipe-hint">Vuốt trái / phải hoặc bấm mũi tên ✨</span>
        </div>

        <div class="castle-frame-stage" data-swipe-zone>
          <div class="castle-photo-mat">
            <img class="castle-photo-img" data-photo-img alt="Ảnh kỷ niệm">
            <div class="castle-polaroid-fallback is-hidden" data-photo-fallback role="img" aria-label="Khung ảnh Polaroid pixel chờ tải ảnh">
              <div class="castle-polaroid-screen">
                <canvas class="pixel-art castle-polaroid-canvas" width="128" height="86" data-polaroid-canvas></canvas>
              </div>
              <div class="castle-polaroid-meta">
                <span class="castle-polaroid-title">Kỷ niệm đang chờ cập nhật 💖</span>
                <code class="castle-polaroid-file" data-polaroid-file></code>
              </div>
            </div>
          </div>
        </div>

        <div class="castle-caption-box">
          <span class="castle-date-tag" data-photo-date></span>
          <h3 class="castle-photo-title" data-photo-title></h3>
          <p class="castle-photo-caption" data-photo-caption></p>
        </div>

        <div class="castle-nav-row">
          <button type="button" class="pixel-btn pixel-btn--cream castle-nav-btn" data-prev aria-label="Ảnh trước">
            ◀ Trước
          </button>
          <div class="castle-dots" data-dots aria-label="Chọn ảnh kỷ niệm"></div>
          <button type="button" class="pixel-btn pixel-btn--pink castle-nav-btn" data-next aria-label="Ảnh tiếp theo">
            Tiếp ▶
          </button>
        </div>

        <div class="castle-finale-cta-wrap">
          <button
            type="button"
            class="pixel-btn pixel-btn--gold castle-finale-door-btn"
            data-open-finale
          >
            ✨ Mở cánh cửa cuối lâu đài (Bí mật Tết) 🚪
          </button>
        </div>
      </section>
    `;

    // Start candle sconce pixel animation (4 FPS)
    if (sconceAnimator) sconceAnimator.stop();
    const sconces = Array.from(root.querySelectorAll('[data-sconce]'));
    sconceAnimator = new PixelAnimator(4, (frame) => {
      sconces.forEach((c) => drawSconceFlame(c, frame));
    });
    sconceAnimator.start();

    const imgEl = root.querySelector('[data-photo-img]');
    const fallbackEl = root.querySelector('[data-photo-fallback]');
    const polaroidCanvas = root.querySelector('[data-polaroid-canvas]');
    const polaroidFileEl = root.querySelector('[data-polaroid-file]');

    // Render charming 16-bit pixel Polaroid art (snowflakes & hearts on pastel winter sky)
    function drawPolaroidArt(canvas) {
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const W = canvas.width;
      const H = canvas.height;
      // Pastel pink-blue winter sky bands
      ctx.fillStyle = '#FFE4EF';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FAD2E1';
      ctx.fillRect(0, 0, W, 38);
      ctx.fillStyle = '#E8F6FF';
      ctx.fillRect(0, 62, W, 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 68, W, 18);

      // Symmetrical pixel snowflakes
      ctx.drawImage(getSnowflakeSprite('largeA', '#FFFFFF', 2), 10, 8);
      ctx.drawImage(getSnowflakeSprite('largeB', '#FFFFFF', 2), 96, 12);
      ctx.drawImage(getSnowflakeSprite('mediumA', '#FFE8F2', 2), 42, 42);
      ctx.drawImage(getSnowflakeSprite('mediumB', '#B8ECFF', 2), 82, 44);
      ctx.drawImage(getSnowflakeSprite('smallCross', '#FFFFFF', 2), 62, 10);

      // Center outlined pixel heart + floating pink mini hearts
      ctx.drawImage(getOutlinedHeartSprite(5), Math.round((W - 35) / 2), 20);
      ctx.drawImage(getHeartSprite('#FF6B7B', 2), 28, 28);
      ctx.drawImage(getHeartSprite('#FF6B7B', 2), 86, 28);
      ctx.drawImage(getHeartSprite('#FFC2D9', 2), 57, 60);
    }
    drawPolaroidArt(polaroidCanvas);

    const counterBadge = root.querySelector('[data-counter-badge]');
    const dateEl = root.querySelector('[data-photo-date]');
    const titleEl = root.querySelector('[data-photo-title]');
    const captionEl = root.querySelector('[data-photo-caption]');
    const dotsWrap = root.querySelector('[data-dots]');
    const prevBtn = root.querySelector('[data-prev]');
    const nextBtn = root.querySelector('[data-next]');
    const finaleBtn = root.querySelector('[data-open-finale]');
    const swipeZone = root.querySelector('[data-swipe-zone]');

    function renderDots() {
      dotsWrap.innerHTML = '';
      photos.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `castle-dot ${idx === currentIndex ? 'is-active' : ''} ${visited.has(idx) ? 'is-visited' : ''}`;
        dot.setAttribute('aria-label', `Xem kỷ niệm số ${idx + 1}`);
        dot.addEventListener('click', () => {
          audioEngine.playClick();
          goTo(idx);
        });
        dotsWrap.appendChild(dot);
      });
    }

    function syncSlide() {
      const photo = photos[currentIndex];
      if (!photo) return;
      visited.add(currentIndex);

      counterBadge.textContent = `${currentIndex + 1} / ${total}`;
      dateEl.textContent = photo.date || '2026';
      titleEl.textContent = photo.title || `Kỷ niệm #${currentIndex + 1}`;
      captionEl.textContent = photo.caption || '';

      fallbackEl.classList.add('is-hidden');
      imgEl.classList.remove('is-hidden');
      imgEl.alt = photo.title || `Kỷ niệm #${currentIndex + 1}`;
      imgEl.onerror = () => {
        imgEl.classList.add('is-hidden');
        const cleanHint = (photo.src || '').replace(/^\.\//, '');
        if (polaroidFileEl) {
          polaroidFileEl.textContent = `📷 ${cleanHint || 'assets/images/castle/memory.jpg'}`;
        }
        fallbackEl.classList.remove('is-hidden');
      };
      imgEl.src = photo.src;

      prevBtn.disabled = currentIndex === 0;
      nextBtn.disabled = currentIndex === total - 1;

      const onLast = currentIndex === total - 1;
      finaleBtn.classList.toggle('anim-pixel-pulse', onLast);
      finaleBtn.classList.toggle('pixel-btn--primary', onLast);
      finaleBtn.classList.toggle('pixel-btn--gold', !onLast);
      if (onLast) {
        finaleBtn.textContent = '👑 Mở căn phòng bí mật cuối lâu đài! ✨';
      } else {
        finaleBtn.textContent = '✨ Đi tới cánh cửa cuối lâu đài (Bí mật Tết) 🚪';
      }

      renderDots();
    }

    function goTo(idx) {
      if (idx < 0 || idx >= total) return;
      currentIndex = idx;
      syncSlide();
    }

    prevBtn.addEventListener('click', () => {
      audioEngine.playClick();
      goTo(currentIndex - 1);
    });
    nextBtn.addEventListener('click', () => {
      audioEngine.playClick();
      goTo(currentIndex + 1);
    });

    // Unified PointerEvent horizontal swipe support
    swipeZone.addEventListener('pointerdown', (e) => {
      pointerStartX = e.clientX;
    });
    swipeZone.addEventListener('pointerup', (e) => {
      if (pointerStartX === null) return;
      const dx = e.clientX - pointerStartX;
      pointerStartX = null;
      if (Math.abs(dx) >= 42) {
        audioEngine.playClick();
        if (dx < 0 && currentIndex < total - 1) goTo(currentIndex + 1);
        else if (dx > 0 && currentIndex > 0) goTo(currentIndex - 1);
      }
    });
    swipeZone.addEventListener('pointercancel', () => {
      pointerStartX = null;
    });

    finaleBtn.addEventListener('click', () => {
      audioEngine.playCastleDoor();
      openFinale(container);
    });

    syncSlide();

    // Update keyboard handler
    if (keyHandler) window.removeEventListener('keydown', keyHandler);
    keyHandler = (e) => {
      if (inFinale) return;
      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        audioEngine.playClick();
        goTo(currentIndex - 1);
      } else if (e.key === 'ArrowRight' && currentIndex < total - 1) {
        audioEngine.playClick();
        goTo(currentIndex + 1);
      }
    };
    window.addEventListener('keydown', keyHandler);
    void container;
  }

  function openFinale(container) {
    if (sconceAnimator) {
      sconceAnimator.stop();
      sconceAnimator = null;
    }
    inFinale = true;
    root.innerHTML = '';
    activeFinale = createCastleFinaleView({
      modalRoot,
      onBackToGallery: () => renderHallway(container),
      onGoLuckyDraw: () => {
        window.__christmasGiftApp?.navigateHub?.('luckydraw');
      },
    });
    activeFinale.mount(root);
  }

  return {
    mount(container) {
      currentIndex = 0;
      visited = new Set([0]);
      inFinale = false;

      root = document.createElement('section');
      root.className = 'stage-panel stage-panel--wide anim-stage-in';
      container.appendChild(root);
      renderHallway(container);
    },

    unmount() {
      if (sconceAnimator) {
        sconceAnimator.stop();
        sconceAnimator = null;
      }
      if (activeFinale) {
        activeFinale.unmount();
        activeFinale = null;
      }
      if (keyHandler) {
        window.removeEventListener('keydown', keyHandler);
        keyHandler = null;
      }
      if (root) {
        root.remove();
        root = null;
      }
    },
  };
}
