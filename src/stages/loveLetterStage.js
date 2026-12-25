/**
 * Stage 4 — Pixel Snowflake Burst, Heartfelt Vietnamese Love Letter & Voice Note Player
 * - First entry triggers radial pixel snowflake explosion + bright 8-bit fanfare
 * - Unfolds cream pixel-bordered Love Letter decorated with Christmas pixel stickers
 * - Typewriter text reveal with "Hiện nhanh ⏩" skip button
 * - Accurate "Finished Reading" detection:
 *     (1) typing complete (or skipped via "Hiện nhanh ⏩")
 *     (2) bottom sentinel in viewport (IntersectionObserver, threshold 0.8) held for 0.8s
 * - Auto-reveals 16-bit Pixel Cassette / Voice Note Card with spinning reels,
 *   7-bar real-time pixel equalizer, glowing subtitle, floating pixel hearts,
 *   touch-friendly Pause/Replay buttons, and clean unmount() BGM restoration.
 */

import { giftConfig } from '../config/giftConfig.js';
import { eventBus } from '../core/eventBus.js';
import { audioEngine } from '../core/audioEngine.js';
import { createChristmasIconCanvas, getHeartSprite } from '../graphics/pixelSprites.js';

let hasRevealedOnce = false;
let hasAutoTriggeredVoiceInSession = false;

export function createLoveLetterStage(onNavigateHub) {
  let root = null;
  let typeTimer = null;
  let sentinelObserver = null;
  let sentinelHoldTimer = null;
  let eqRafId = null;
  let heartTimer = null;
  let unsubs = [];

  let isTypingFinished = false;
  let isBottomInView = false;
  let cardRevealed = false;
  let eqBars = [];
  let reelEls = [];
  let statusBadge = null;
  let subtitleBox = null;
  let missingHintEl = null;
  let heartsWrap = null;
  let playBtn = null;
  let pauseBtn = null;
  let voiceCardEl = null;

  const pinkHeartUrl = getHeartSprite('#FF6B7B', 2).toDataURL();
  const redHeartUrl = getHeartSprite('#FF2E63', 2).toDataURL();

  function clearSentinelHold() {
    if (sentinelHoldTimer) {
      clearTimeout(sentinelHoldTimer);
      sentinelHoldTimer = null;
    }
  }

  function stopEqualizerLoop() {
    if (eqRafId !== null) {
      cancelAnimationFrame(eqRafId);
      eqRafId = null;
    }
  }

  function stopFloatingHearts() {
    if (heartTimer) {
      clearInterval(heartTimer);
      heartTimer = null;
    }
  }

  function spawnCassetteHeart() {
    if (!heartsWrap) return;
    const img = document.createElement('img');
    img.src = Math.random() < 0.5 ? redHeartUrl : pinkHeartUrl;
    img.alt = '';
    img.className = 'pixel-art anim-note-float';
    img.style.position = 'absolute';
    img.style.width = '14px';
    img.style.height = '12px';
    img.style.left = `${14 + Math.random() * 72}%`;
    img.style.bottom = '18px';
    img.style.setProperty('--drift-x', `${Math.round((Math.random() - 0.5) * 28)}px`);
    heartsWrap.appendChild(img);
    setTimeout(() => img.remove(), 1300);
  }

  function startEqualizerLoop() {
    stopEqualizerLoop();
    const tick = () => {
      const playing = audioEngine.isVoicePlaying();
      const bars = audioEngine.getVoiceEqualizerBars(eqBars.length || 7);
      for (let i = 0; i < eqBars.length; i++) {
        const pct = Math.round(Math.max(14, Math.min(100, bars[i] * 100)));
        eqBars[i].style.height = `${pct}%`;
      }
      if (playing) {
        eqRafId = requestAnimationFrame(tick);
      } else {
        eqRafId = null;
      }
    };
    eqRafId = requestAnimationFrame(tick);
  }

  function syncPlayerUI(state = 'ready', reason = null) {
    if (!voiceCardEl) return;
    const isPlaying = state === 'playing';
    const isMissing = state === 'missing' || audioEngine.getVoiceStatus() === 'missing';
    const needsTap = state === 'blocked' || state === 'muted';

    reelEls.forEach((el) => el.classList.toggle('is-spinning', isPlaying));
    if (subtitleBox) subtitleBox.classList.toggle('is-playing', isPlaying);

    if (statusBadge) {
      statusBadge.classList.toggle('is-playing', isPlaying);
      if (isPlaying) statusBadge.textContent = 'ĐANG PHÁT ♪';
      else if (isMissing) statusBadge.textContent = 'XEM TRƯỚC PHỤ ĐỀ';
      else if (needsTap) statusBadge.textContent = 'CHẠM ĐỂ PHÁT';
      else if (state === 'paused') statusBadge.textContent = 'ĐÃ TẠM DỪNG';
      else statusBadge.textContent = 'SẴN SÀNG ♪';
    }

    if (missingHintEl) {
      missingHintEl.classList.toggle('is-hidden', !isMissing);
    }

    if (pauseBtn) {
      pauseBtn.disabled = !isPlaying;
      pauseBtn.classList.toggle('is-hidden', isMissing);
    }

    if (playBtn) {
      playBtn.classList.toggle('anim-pixel-pulse', needsTap);
      if (needsTap) {
        playBtn.textContent = '💌 Chạm để nghe lời anh nhắn nè';
      } else if (isMissing) {
        playBtn.textContent = '🎵 Thử phát lại';
      } else if (state === 'paused') {
        playBtn.textContent = '▶️ Tiếp tục nghe';
      } else {
        playBtn.textContent = '🔊 Nghe lại giọng anh';
      }
    }

    if (isPlaying) {
      startEqualizerLoop();
      if (!heartTimer) {
        spawnCassetteHeart();
        heartTimer = setInterval(spawnCassetteHeart, 520);
      }
    } else {
      stopEqualizerLoop();
      stopFloatingHearts();
      eqBars.forEach((bar) => {
        bar.style.height = '16%';
      });
    }

    // Keep unused reason lint-clean
    void reason;
  }

  function revealVoiceCard() {
    if (!voiceCardEl || cardRevealed) return;
    cardRevealed = true;
    voiceCardEl.classList.remove('is-hidden');
    voiceCardEl.classList.add('anim-stage-in');
  }

  async function triggerAutoVoiceNote() {
    revealVoiceCard();
    const audioCfg = giftConfig.audio || {};
    if (audioCfg.autoPlayVoiceOnLetterEnd === false) {
      syncPlayerUI('ready');
      return;
    }
    const res = await audioEngine.playVoiceNote({ autoTriggered: true });
    if (res.ok) {
      syncPlayerUI('playing');
    } else if (res.reason === 'missing') {
      syncPlayerUI('missing');
    } else if (res.reason === 'muted' || res.reason === 'blocked') {
      syncPlayerUI(res.reason);
    } else {
      syncPlayerUI('ready');
    }
  }

  function evaluateEndOfLetterTrigger() {
    if (hasAutoTriggeredVoiceInSession) return;
    if (!isTypingFinished || !isBottomInView) {
      clearSentinelHold();
      return;
    }
    if (sentinelHoldTimer) return;
    sentinelHoldTimer = setTimeout(() => {
      sentinelHoldTimer = null;
      if (isTypingFinished && isBottomInView && !hasAutoTriggeredVoiceInSession) {
        hasAutoTriggeredVoiceInSession = true;
        triggerAutoVoiceNote();
      }
    }, 800);
  }

  return {
    mount(container, ctx = {}) {
      const fromMelt = ctx.from === 'MELT';
      const fullText = giftConfig.letterBody.join('\n\n');
      const subtitleText = giftConfig.audio?.voiceSubtitle
        || 'Anh iu Minh Châu nhiều lắm, mãi là em bé của a ❤️';

      isTypingFinished = false;
      isBottomInView = false;
      cardRevealed = false;
      clearSentinelHold();

      if (fromMelt) {
        eventBus.emit('snow:burst', { count: 60 });
      }

      root = document.createElement('section');
      root.className = 'stage-panel anim-stage-in';
      root.innerHTML = `
        <article class="letter-card">
          <div class="letter-corner-stickers" data-top-stickers aria-hidden="true"></div>
          <h2 class="letter-title">${giftConfig.letterTitle}</h2>

          <div class="letter-body" data-letter-body></div>
          <div class="letter-signoff is-hidden" data-signoff>${giftConfig.letterSignOff}</div>
          <div class="letter-bottom-sentinel" data-bottom-sentinel aria-hidden="true"></div>

          <!-- 16-Bit Pixel Cassette / Voice Note Player -->
          <section class="voice-player-card is-hidden" data-voice-card aria-label="Lời nhắn thoại từ anh">
            <div class="voice-player-hearts" data-voice-hearts aria-hidden="true"></div>

            <div class="voice-player-header">
              <span class="voice-player-label">📼 LỜI NHẮN THOẠI CỦA ANH</span>
              <span class="voice-status-badge" data-voice-status>SẴN SÀNG ♪</span>
            </div>

            <div class="cassette-deck">
              <div class="cassette-reel" data-reel aria-hidden="true">
                <div class="cassette-reel-hub"></div>
              </div>
              <div class="voice-eq" data-voice-eq aria-hidden="true">
                <span class="voice-eq-bar"></span>
                <span class="voice-eq-bar"></span>
                <span class="voice-eq-bar"></span>
                <span class="voice-eq-bar"></span>
                <span class="voice-eq-bar"></span>
                <span class="voice-eq-bar"></span>
                <span class="voice-eq-bar"></span>
              </div>
              <div class="cassette-reel" data-reel aria-hidden="true">
                <div class="cassette-reel-hub"></div>
              </div>
            </div>

            <div class="voice-subtitle-box" data-voice-subtitle>${subtitleText}</div>

            <div class="voice-missing-hint is-hidden" data-voice-missing>
              Chưa tìm thấy file assets/audio/voice-note.mp3 — nhưng em vẫn có thể đọc lời nhắn ngọt ngào ở trên nha 💌
            </div>

            <div class="voice-player-controls">
              <button type="button" class="pixel-btn pixel-btn--primary pixel-btn--sm" data-voice-play>
                🔊 Nghe lại giọng anh
              </button>
              <button type="button" class="pixel-btn pixel-btn--cream pixel-btn--sm" data-voice-pause disabled>
                ⏸ Tạm dừng
              </button>
            </div>
          </section>

          <div style="display:flex;justify-content:center;margin-top:12px;">
            <button type="button" class="pixel-btn pixel-btn--subtle pixel-btn--sm" data-skip-btn>
              Hiện nhanh ⏩
            </button>
          </div>

          <div class="letter-actions">
            <button type="button" class="pixel-btn pixel-btn--gold" data-go-castle>
              🏰 Khám phá Lâu Đài Tuyết
            </button>
            <button type="button" class="pixel-btn pixel-btn--pink" data-go-photobooth>
              📸 Chụp Photobooth Giáng Sinh
            </button>
            <button type="button" class="pixel-btn pixel-btn--primary" data-go-lucky>
              🎁 Bốc thăm trúng thưởng
            </button>
          </div>
        </article>
      `;

      // Corner Christmas pixel stickers
      const stickerRow = root.querySelector('[data-top-stickers]');
      ['santaHat', 'candyCane', 'calendar25', 'goldenBell'].forEach((icon) => {
        stickerRow.appendChild(createChristmasIconCanvas(icon, 2));
      });

      const bodyEl = root.querySelector('[data-letter-body]');
      const signOffEl = root.querySelector('[data-signoff]');
      const skipBtn = root.querySelector('[data-skip-btn]');
      const sentinelEl = root.querySelector('[data-bottom-sentinel]');

      // Cache voice player references
      voiceCardEl = root.querySelector('[data-voice-card]');
      statusBadge = root.querySelector('[data-voice-status]');
      subtitleBox = root.querySelector('[data-voice-subtitle]');
      missingHintEl = root.querySelector('[data-voice-missing]');
      heartsWrap = root.querySelector('[data-voice-hearts]');
      playBtn = root.querySelector('[data-voice-play]');
      pauseBtn = root.querySelector('[data-voice-pause]');
      eqBars = Array.from(root.querySelectorAll('.voice-eq-bar'));
      reelEls = Array.from(root.querySelectorAll('[data-reel]'));

      // Subscribe to audio engine voice events
      unsubs.push(
        eventBus.on('voice:start', () => {
          revealVoiceCard();
          syncPlayerUI('playing');
        }),
        eventBus.on('voice:end', ({ paused, stopped } = {}) => {
          if (paused) syncPlayerUI('paused');
          else if (stopped) syncPlayerUI('ready');
          else syncPlayerUI('ready');
        })
      );

      // Voice player controls
      playBtn.addEventListener('click', async () => {
        audioEngine.unlock();
        audioEngine.primeAudioAssets();
        const isPaused = statusBadge?.textContent === 'ĐÃ TẠM DỪNG';
        const res = isPaused
          ? await audioEngine.playVoiceNote({ autoTriggered: false })
          : await audioEngine.replayVoiceNote();
        if (res.ok) {
          syncPlayerUI('playing');
        } else if (res.reason === 'missing') {
          syncPlayerUI('missing');
        } else {
          syncPlayerUI('blocked');
        }
      });

      pauseBtn.addEventListener('click', () => {
        audioEngine.playClick();
        audioEngine.pauseVoiceNote();
        syncPlayerUI('paused');
      });

      function renderFull() {
        if (typeTimer) {
          clearInterval(typeTimer);
          typeTimer = null;
        }
        hasRevealedOnce = true;
        isTypingFinished = true;
        bodyEl.innerHTML = giftConfig.letterBody
          .map((p) => `<p>${p}</p>`)
          .join('');
        signOffEl.classList.remove('is-hidden');
        skipBtn.textContent = 'Đọc lại hiệu ứng chữ ↺';
        evaluateEndOfLetterTrigger();
      }

      function startTypewriter() {
        if (typeTimer) clearInterval(typeTimer);
        isTypingFinished = false;
        clearSentinelHold();
        signOffEl.classList.add('is-hidden');
        skipBtn.textContent = 'Hiện nhanh ⏩';
        let idx = 0;
        typeTimer = setInterval(() => {
          idx += 2;
          const slice = fullText.slice(0, idx);
          bodyEl.textContent = slice;
          const cursor = document.createElement('span');
          cursor.className = 'typing-cursor';
          bodyEl.appendChild(cursor);
          if (idx >= fullText.length) {
            renderFull();
          }
        }, 28);
      }

      // If returning to Lá thư later in session after voice already triggered, keep cassette visible
      if (hasAutoTriggeredVoiceInSession) {
        revealVoiceCard();
        syncPlayerUI(audioEngine.isVoicePlaying() ? 'playing' : 'ready');
      }

      // Set up IntersectionObserver (threshold 0.8) on the bottom sentinel
      if (typeof IntersectionObserver !== 'undefined') {
        sentinelObserver = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            isBottomInView = Boolean(entry && entry.intersectionRatio >= 0.8);
            evaluateEndOfLetterTrigger();
          },
          { threshold: [0, 0.8, 1] }
        );
        sentinelObserver.observe(sentinelEl);
      } else {
        // Fallback for older browsers without IntersectionObserver
        isBottomInView = true;
      }

      if (hasRevealedOnce && !fromMelt) {
        renderFull();
      } else {
        startTypewriter();
      }

      skipBtn.addEventListener('click', () => {
        audioEngine.playClick();
        if (typeTimer) {
          renderFull();
        } else {
          startTypewriter();
        }
      });

      root.querySelector('[data-go-castle]').addEventListener('click', () => {
        audioEngine.playCastleDoor();
        if (typeof onNavigateHub === 'function') onNavigateHub('castle');
      });

      root.querySelector('[data-go-photobooth]').addEventListener('click', () => {
        audioEngine.playClick();
        if (typeof onNavigateHub === 'function') onNavigateHub('photobooth');
      });

      root.querySelector('[data-go-lucky]').addEventListener('click', () => {
        audioEngine.playClick();
        if (typeof onNavigateHub === 'function') onNavigateHub('luckydraw');
      });

      container.appendChild(root);
    },

    unmount() {
      if (typeTimer) {
        clearInterval(typeTimer);
        typeTimer = null;
      }
      clearSentinelHold();
      stopEqualizerLoop();
      stopFloatingHearts();
      if (sentinelObserver) {
        sentinelObserver.disconnect();
        sentinelObserver = null;
      }
      unsubs.forEach((u) => u());
      unsubs = [];

      // Stop voice playback & smoothly restore BGM volume when navigating away
      audioEngine.stopVoiceNote();

      eqBars = [];
      reelEls = [];
      if (root) {
        root.remove();
        root = null;
      }
    },
  };
}
