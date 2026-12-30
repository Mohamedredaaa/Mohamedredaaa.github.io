(function () {
  'use strict';

  /* =========================================================
   * 1. LIVE BURAYDAH, QASSIM CLOCK (GMT+3) & REAL WEATHER
   * ========================================================= */
  const clockWeatherEl = document.getElementById('live-clock-weather');
  let cachedTemp = null;

  function renderClockWeather() {
    if (!clockWeatherEl) return;
    const now = new Date();
    const ksaTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Riyadh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(now);
    const tempPart = cachedTemp !== null ? ` · ${cachedTemp}°C` : '';
    clockWeatherEl.textContent = `${ksaTime} GMT+3${tempPart}`;
  }

  renderClockWeather();
  setInterval(renderClockWeather, 15000);

  fetch('https://api.open-meteo.com/v1/forecast?latitude=26.3260&longitude=43.9750&current=temperature_2m')
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      if (data && data.current && typeof data.current.temperature_2m === 'number') {
        cachedTemp = Math.round(data.current.temperature_2m);
        renderClockWeather();
      }
    })
    .catch(() => {});

  /* =========================================================
   * 2. HEADER SCROLL GLASS + EXPERIENCE TIMELINE FILL + RING
   * ========================================================= */
  const header = document.getElementById('site-header');
  const backTopBtn = document.getElementById('back-to-top');
  const progressRing = document.getElementById('progress-ring');
  const ringCircumference = 2 * Math.PI * 25;
  const expTimeline = document.getElementById('experience-timeline');
  const expLineFill = document.getElementById('timeline-line-fill');
  const expRows = expTimeline ? Array.from(expTimeline.querySelectorAll('.tl-row')) : [];

  if (progressRing) {
    progressRing.style.strokeDasharray = `${ringCircumference}`;
    progressRing.style.strokeDashoffset = `${ringCircumference}`;
  }

  function updateExperienceTimeline() {
    if (!expTimeline || !expLineFill) return;
    const rect = expTimeline.getBoundingClientRect();
    const triggerY = window.innerHeight * 0.56;
    const progress = Math.max(0.14, Math.min(1, (triggerY - rect.top) / Math.max(1, rect.height)));
    expLineFill.style.transform = `scaleY(${progress.toFixed(4)})`;

    expRows.forEach((row, idx) => {
      const r = row.getBoundingClientRect();
      const rowMid = r.top + r.height * 0.45;
      row.classList.toggle('is-active', idx === 0 || rowMid <= triggerY + 24);
    });
  }

  function onScrollUpdate() {
    const y = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', y > 24);

    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(1, y / docH));
    if (progressRing) {
      progressRing.style.strokeDashoffset = `${ringCircumference * (1 - pct)}`;
    }
    if (backTopBtn) {
      backTopBtn.classList.toggle('is-visible', y > 240);
    }

    updateExperienceTimeline();
    updateFloatingPlayerVisibility();
  }

  window.addEventListener('scroll', onScrollUpdate, { passive: true });

  if (backTopBtn) {
    backTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* =========================================================
   * 3. BENTO SLOT 2: INTERACTIVE HTML5 SKETCHPAD
   * ========================================================= */
  const sketchStage = document.getElementById('sketch-stage');
  const sketchCanvas = document.getElementById('sketch-canvas');
  const brushCursor = document.getElementById('brush-cursor');
  const sketchClear = document.getElementById('sketch-clear');

  if (sketchStage && sketchCanvas) {
    const ctx = sketchCanvas.getContext('2d');
    let drawing = false;
    let lastPt = null;

    function resizeSketch() {
      const rect = sketchStage.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      sketchCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      sketchCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    }

    function drawStarterHint() {
      const rect = sketchStage.getBoundingClientRect();
      if (!rect.width) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(222, 94, 145, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rect.width * 0.22, rect.height * 0.62);
      ctx.bezierCurveTo(
        rect.width * 0.36, rect.height * 0.22,
        rect.width * 0.56, rect.height * 0.78,
        rect.width * 0.74, rect.height * 0.36
      );
      ctx.stroke();
      ctx.restore();
    }

    resizeSketch();
    drawStarterHint();
    window.addEventListener('resize', resizeSketch);

    function getLocalPos(e) {
      const rect = sketchStage.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: clientX - rect.left, y: clientY - rect.top };
    }

    sketchStage.addEventListener('pointerenter', () => {
      if (brushCursor) brushCursor.style.opacity = '1';
    });
    sketchStage.addEventListener('pointerleave', () => {
      drawing = false;
      lastPt = null;
      if (brushCursor) brushCursor.style.opacity = '0';
    });
    sketchStage.addEventListener('pointerdown', e => {
      if (e.target === sketchClear) return;
      drawing = true;
      lastPt = getLocalPos(e);
    });
    sketchStage.addEventListener('pointermove', e => {
      const pt = getLocalPos(e);
      if (brushCursor) {
        brushCursor.style.left = `${pt.x}px`;
        brushCursor.style.top = `${pt.y}px`;
      }
      if (!drawing || !lastPt) return;
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      lastPt = pt;
    });
    window.addEventListener('pointerup', () => {
      drawing = false;
      lastPt = null;
    });

    if (sketchClear) {
      sketchClear.addEventListener('click', e => {
        e.stopPropagation();
        ctx.clearRect(0, 0, sketchCanvas.width, sketchCanvas.height);
      });
    }
  }

  /* =========================================================
   * 4. BENTO SLOT 3: LIVE TYPING TERMINAL
   * ========================================================= */
  const termBody = document.getElementById('terminal-body');
  if (termBody) {
    const lines = [
      { cls: 'term-cmd', text: '> npx mohamed@stack init' },
      { cls: 'term-ok', text: '✓ Kotlin Compose & SwiftUI' },
      { cls: 'term-ok', text: '✓ Rust & Tauri v2' },
      { cls: 'term-ok', text: '✓ Samsung Tizen TV' },
      { cls: 'term-ok', text: '✓ Kafka · Spark · AI' },
      { cls: 'term-accent', text: 'Ready. 7 products live.' }
    ];

    function renderAllInstant() {
      termBody.innerHTML = '';
      lines.forEach(item => {
        const div = document.createElement('div');
        div.className = item.cls;
        div.textContent = item.text;
        termBody.appendChild(div);
      });
    }

    function replayTerminal() {
      termBody.innerHTML = '';
      let step = 0;
      const timer = setInterval(() => {
        if (step >= lines.length) {
          clearInterval(timer);
          setTimeout(replayTerminal, 6500);
          return;
        }
        const div = document.createElement('div');
        div.className = lines[step].cls;
        div.textContent = lines[step].text;
        termBody.appendChild(div);
        step++;
      }, 360);
    }

    renderAllInstant();
    setTimeout(replayTerminal, 4500);
  }

  /* =========================================================
   * 5. BENTO SLOT 5: PROCEDURAL AMBIENT FOCUS AUDIO PLAYER
   * ========================================================= */
  const playBtn = document.getElementById('audio-play-btn');
  const iconPlay = document.getElementById('audio-icon-play');
  const iconPause = document.getElementById('audio-icon-pause');
  const audioTimeEl = document.getElementById('audio-time');
  const audioProgressEl = document.getElementById('audio-progress');
  const floatingPlayer = document.getElementById('floating-player');
  const fpToggle = document.getElementById('fp-toggle');
  const fpClose = document.getElementById('fp-close');
  const fpProgressEl = document.getElementById('fp-progress');
  const fpTimeEl = document.getElementById('fp-time');
  const fpIconPlay = document.getElementById('fp-icon-play');
  const fpIconPause = document.getElementById('fp-icon-pause');
  const slot5 = document.querySelector('.slot-5');

  let audioCtx = null;
  let audioNodes = null;
  let isPlaying = false;
  let hasPlayedOnce = false;
  let pillDismissed = false;
  let elapsedSec = 0;
  let audioTimer = null;

  function updateFloatingPlayerVisibility() {
    if (!floatingPlayer || !slot5) return;
    if (!hasPlayedOnce || pillDismissed) {
      floatingPlayer.hidden = true;
      return;
    }
    const r = slot5.getBoundingClientRect();
    const outOfView = r.bottom < 40 || r.top > window.innerHeight - 40;
    floatingPlayer.hidden = !outOfView;
  }

  function startAmbientAudio() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const master = audioCtx.createGain();
    master.gain.setValueAtTime(0.001, audioCtx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.075, audioCtx.currentTime + 1.1);
    master.connect(audioCtx.destination);

    // Warm minimal ambient chord (D minor 9 drone)
    const freqs = [146.83, 220.0, 261.63, 329.63];
    const oscs = freqs.map((f, idx) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      g.gain.value = idx === 0 ? 0.42 : 0.16;
      osc.connect(g);
      g.connect(master);
      osc.start();
      return osc;
    });

    audioNodes = { master, oscs };
  }

  function stopAmbientAudio() {
    if (!audioNodes || !audioCtx) return;
    const { master, oscs } = audioNodes;
    try {
      master.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.35);
      setTimeout(() => {
        oscs.forEach(o => {
          try { o.stop(); } catch (_) {}
        });
      }, 380);
    } catch (_) {}
    audioNodes = null;
  }

  function syncAudioUI() {
    if (iconPlay) iconPlay.hidden = isPlaying;
    if (iconPause) iconPause.hidden = !isPlaying;
    if (fpIconPlay) fpIconPlay.hidden = isPlaying;
    if (fpIconPause) fpIconPause.hidden = !isPlaying;
    const m = Math.floor(elapsedSec / 60);
    const s = String(elapsedSec % 60).padStart(2, '0');
    const timeStr = `${m}:${s}`;
    const pctStr = `${(elapsedSec / 180) * 100}%`;
    if (audioTimeEl) audioTimeEl.textContent = timeStr;
    if (audioProgressEl) audioProgressEl.style.width = pctStr;
    if (fpTimeEl) fpTimeEl.textContent = timeStr;
    if (fpProgressEl) fpProgressEl.style.width = pctStr;
  }

  function toggleAudio() {
    isPlaying = !isPlaying;
    if (isPlaying) {
      hasPlayedOnce = true;
      pillDismissed = false;
      startAmbientAudio();
      audioTimer = setInterval(() => {
        elapsedSec = (elapsedSec + 1) % 180;
        syncAudioUI();
      }, 1000);
    } else {
      stopAmbientAudio();
      clearInterval(audioTimer);
    }
    syncAudioUI();
    updateFloatingPlayerVisibility();
  }

  function bindScrubber(barEl) {
    if (!barEl) return;
    barEl.addEventListener('click', (e) => {
      const rect = barEl.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      elapsedSec = Math.round(frac * 180);
      syncAudioUI();
    });
  }

  bindScrubber(document.querySelector('.audio-bar-wrap'));
  bindScrubber(document.querySelector('.fp-bar'));

  if (playBtn) playBtn.addEventListener('click', toggleAudio);
  if (fpToggle) fpToggle.addEventListener('click', toggleAudio);
  if (fpClose) {
    fpClose.addEventListener('click', () => {
      if (isPlaying) toggleAudio();
      pillDismissed = true;
      updateFloatingPlayerVisibility();
    });
  }

  /* =========================================================
   * 6. BENTO SLOT 7: INTERACTIVE FIGMA-STYLE SHAPE PLAYGROUND
   *    (Mohamed's pink cursor grabs any Guest-placed shape and
   *     drags it upward or downward right out of the frame!)
   * ========================================================= */
  const pgStage = document.getElementById('playground-stage');
  const pgLayer = document.getElementById('pg-shapes-layer');
  const pgGuest = document.getElementById('pg-guest-cursor');
  const pgBot = document.getElementById('pg-bot-cursor');

  if (pgStage && pgLayer) {
    const SHAPE_SVGS = {
      square: '<svg viewBox="0 0 54 54" width="54" height="54" fill="none"><rect x="4" y="4" width="46" height="46" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/><rect x="1" y="1" width="6" height="6" fill="#DE5E91"/><rect x="47" y="47" width="6" height="6" fill="#DE5E91"/></svg>',
      circle: '<svg viewBox="0 0 54 54" width="54" height="54" fill="none"><circle cx="27" cy="27" r="22" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/><circle cx="27" cy="5" r="3" fill="#DE5E91"/></svg>',
      triangle: '<svg viewBox="0 0 54 54" width="54" height="54" fill="none"><polygon points="27,5 50,48 4,48" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/><rect x="24" y="2" width="6" height="6" fill="#DE5E91"/></svg>',
      star: '<svg viewBox="0 0 54 54" width="54" height="54" fill="none"><polygon points="27,4 33.5,19.5 50,21 37.5,32 41.2,48.5 27,39.8 12.8,48.5 16.5,32 4,21 20.5,19.5" stroke="#DE5E91" stroke-width="1.2"/></svg>'
    };

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stealQueue = [];
    let selectedKind = 'square';
    let botX = 0;
    let botY = 0;
    let botBusy = false;
    let idleTimer = null;
    let activeRaf = null;

    function getStageSize() {
      const r = pgStage.getBoundingClientRect();
      return { w: Math.max(240, r.width), h: Math.max(180, r.height) };
    }

    function setBotPos(x, y) {
      botX = x;
      botY = y;
      if (pgBot) {
        pgBot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
    }

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function animateBotTo(targetX, targetY, duration, easeFn, carryShape, onDone) {
      if (activeRaf) cancelAnimationFrame(activeRaf);
      const startX = botX;
      const startY = botY;
      const startTime = performance.now();

      function tick(now) {
        const rawT = Math.min(1, (now - startTime) / Math.max(1, duration));
        const t = easeFn(rawT);
        const curX = startX + (targetX - startX) * t;
        const curY = startY + (targetY - startY) * t;
        setBotPos(curX, curY);
        if (carryShape && carryShape.el.isConnected) {
          carryShape.x = curX;
          carryShape.y = curY;
          carryShape.el.style.left = `${curX.toFixed(1)}px`;
          carryShape.el.style.top = `${curY.toFixed(1)}px`;
        }
        if (rawT < 1) {
          activeRaf = requestAnimationFrame(tick);
        } else {
          activeRaf = null;
          if (onDone) onDone();
        }
      }
      activeRaf = requestAnimationFrame(tick);
    }

    function scheduleIdlePatrol() {
      if (reducedMotion || botBusy || stealQueue.length > 0) return;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        if (botBusy || stealQueue.length > 0) return;
        const { w, h } = getStageSize();
        const tx = w * (0.42 + Math.random() * 0.42);
        const ty = h * (0.28 + Math.random() * 0.48);
        animateBotTo(tx, ty, 1900, easeInOutCubic, null, scheduleIdlePatrol);
      }, 1200 + Math.random() * 1400);
    }

    function processStealQueue() {
      if (reducedMotion || botBusy || stealQueue.length === 0) return;
      const target = stealQueue.shift();
      if (!target || !target.el.isConnected) {
        processStealQueue();
        return;
      }

      botBusy = true;
      clearTimeout(idleTimer);

      // Pause briefly so Guest sees the shape pop in before Mohamed swoops in
      setTimeout(() => {
        if (!target.el.isConnected) {
          botBusy = false;
          processStealQueue();
          return;
        }
        const { w, h } = getStageSize();
        const dist = Math.hypot(target.x - botX, target.y - botY);
        const approachDur = Math.max(300, Math.min(540, dist * 1.15));

        // 1. Swoop straight onto the Guest's shape
        animateBotTo(target.x, target.y, approachDur, easeOutCubic, null, () => {
          if (!target.el.isConnected) {
            botBusy = false;
            processStealQueue();
            return;
          }
          // 2. Grab it with pink Figma selection outline
          target.el.classList.add('is-grabbed');
          if (pgBot) pgBot.classList.add('is-grabbing');

          setTimeout(() => {
            // 3. Drag it cleanly UP or DOWN out of the frame
            const goUp = Math.random() < 0.5;
            const exitY = goUp ? -74 : h + 74;
            const driftX = (Math.random() - 0.5) * 90;
            const exitX = Math.max(44, Math.min(w - 84, target.x + driftX));

            animateBotTo(exitX, exitY, 640, easeInOutCubic, target, () => {
              // 4. Toss it out of the DOM once past the frame edge
              if (target.el.isConnected) target.el.remove();
              if (pgBot) pgBot.classList.remove('is-grabbing');

              if (stealQueue.length > 0) {
                botBusy = false;
                processStealQueue();
              } else {
                // Return smoothly inside the visible frame ready for the next shape
                const restX = Math.max(64, Math.min(w - 108, exitX + (Math.random() - 0.5) * 80));
                const restY = goUp ? h * 0.34 : h * 0.64;
                animateBotTo(restX, restY, 560, easeOutCubic, null, () => {
                  botBusy = false;
                  if (stealQueue.length > 0) {
                    processStealQueue();
                  } else {
                    scheduleIdlePatrol();
                  }
                });
              }
            });
          }, 140);
        });
      }, 280);
    }

    function spawnShapePx(kind, xPx, yPx, isGuestShape) {
      if (pgLayer.children.length >= 16) {
        const removable = Array.from(pgLayer.children).find(n => !n.classList.contains('is-grabbed'));
        if (removable) removable.remove();
      }
      const el = document.createElement('div');
      el.className = 'pg-shape';
      el.style.left = `${xPx.toFixed(1)}px`;
      el.style.top = `${yPx.toFixed(1)}px`;
      el.innerHTML = SHAPE_SVGS[kind] || SHAPE_SVGS.square;
      pgLayer.appendChild(el);

      if (isGuestShape && !reducedMotion) {
        stealQueue.push({ el, x: xPx, y: yPx });
        processStealQueue();
      }
    }

    // Initialize Mohamed's cursor and two responsive starter wireframe shapes
    const initSize = getStageSize();
    const starter1 = document.createElement('div');
    starter1.className = 'pg-shape';
    starter1.style.left = '36%';
    starter1.style.top = '56%';
    starter1.innerHTML = SHAPE_SVGS.square;
    pgLayer.appendChild(starter1);

    const starter2 = document.createElement('div');
    starter2.className = 'pg-shape';
    starter2.style.left = '60%';
    starter2.style.top = '44%';
    starter2.innerHTML = SHAPE_SVGS.circle;
    pgLayer.appendChild(starter2);

    setBotPos(initSize.w * 0.72, initSize.h * 0.64);
    scheduleIdlePatrol();

    window.addEventListener('resize', () => {
      if (botBusy) return;
      const { w, h } = getStageSize();
      setBotPos(Math.min(botX, w - 88), Math.min(botY, h - 36));
    });

    // Toolbar buttons spawn shapes that Mohamed immediately comes to grab & drag out
    const toolBtns = Array.from(pgStage.querySelectorAll('.pg-tool'));
    toolBtns.forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const kind = btn.dataset.shape || 'square';
        selectedKind = kind;
        toolBtns.forEach(b => b.classList.toggle('is-active', b === btn));
        const { w, h } = getStageSize();
        const x = w * (0.20 + Math.random() * 0.62);
        const y = h * (0.30 + Math.random() * 0.48);
        spawnShapePx(kind, x, y, true);
      });
    });

    // Clicking anywhere directly on the canvas also drops a shape for Mohamed to steal
    pgStage.addEventListener('click', e => {
      if (e.target.closest('.pg-toolbar')) return;
      const r = pgStage.getBoundingClientRect();
      const x = Math.max(34, Math.min(r.width - 34, e.clientX - r.left));
      const y = Math.max(34, Math.min(r.height - 34, e.clientY - r.top));
      spawnShapePx(selectedKind, x, y, true);
    });

    pgStage.addEventListener('pointerenter', () => {
      if (pgGuest) pgGuest.style.opacity = '1';
    });
    pgStage.addEventListener('pointerleave', () => {
      if (pgGuest) pgGuest.style.opacity = '0';
    });
    pgStage.addEventListener('pointermove', e => {
      if (!pgGuest) return;
      const r = pgStage.getBoundingClientRect();
      pgGuest.style.left = `${e.clientX - r.left}px`;
      pgGuest.style.top = `${e.clientY - r.top}px`;
    });
  }

  /* =========================================================
   * 7. FOOTER PLAYABLE TIC-TAC-TOE (SMART AI)
   * ========================================================= */
  const tttBoard = document.getElementById('ttt-board');
  const tttOverlay = document.getElementById('ttt-overlay');
  const tttResult = document.getElementById('ttt-result');
  const tttReplay = document.getElementById('ttt-replay');
  const tttStatus = document.getElementById('ttt-status');

  if (tttBoard) {
    const WINS = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    let state = Array(9).fill('');
    let locked = false;

    const cells = Array.from(tttBoard.querySelectorAll('.ttt-cell'));

    function checkWinner(b) {
      for (const [a, c, d] of WINS) {
        if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
      }
      return b.every(Boolean) ? 'DRAW' : null;
    }

    function pickAiMove() {
      // 1. Win if possible
      for (let i = 0; i < 9; i++) {
        if (!state[i]) {
          state[i] = 'O';
          if (checkWinner(state) === 'O') { state[i] = ''; return i; }
          state[i] = '';
        }
      }
      // 2. Block player win
      for (let i = 0; i < 9; i++) {
        if (!state[i]) {
          state[i] = 'X';
          if (checkWinner(state) === 'X') { state[i] = ''; return i; }
          state[i] = '';
        }
      }
      // 3. Center or corner
      if (!state[4]) return 4;
      const open = [0, 2, 6, 8, 1, 3, 5, 7].filter(i => !state[i]);
      return open[Math.floor(Math.random() * Math.min(4, open.length))];
    }

    function finishGame(outcome) {
      locked = true;
      const msg = outcome === 'X' ? 'You beat me!' : outcome === 'O' ? 'I win :)' : 'Draw!';
      if (tttResult) tttResult.textContent = msg;
      if (tttStatus) tttStatus.textContent = msg;
      if (tttOverlay) tttOverlay.hidden = false;
    }

    function renderBoard() {
      cells.forEach((btn, i) => {
        btn.textContent = state[i];
        btn.disabled = Boolean(state[i]) || locked;
        btn.classList.toggle('is-ai', state[i] === 'O');
      });
    }

    cells.forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cell);
        if (locked || state[idx]) return;
        state[idx] = 'X';
        renderBoard();

        const res = checkWinner(state);
        if (res) return finishGame(res);

        locked = true;
        setTimeout(() => {
          const aiIdx = pickAiMove();
          if (typeof aiIdx === 'number') state[aiIdx] = 'O';
          locked = false;
          renderBoard();
          const aiRes = checkWinner(state);
          if (aiRes) finishGame(aiRes);
        }, 280);
      });
    });

    if (tttReplay) {
      tttReplay.addEventListener('click', () => {
        state = Array(9).fill('');
        locked = false;
        if (tttOverlay) tttOverlay.hidden = true;
        if (tttStatus) tttStatus.textContent = 'By the way, can you beat me? :)';
        renderBoard();
      });
    }
  }

  /* =========================================================
   * 8. MINIMALIST PHOTO LIGHTBOX (AWARDS GALLERY)
   * ========================================================= */
  const lightbox = document.getElementById('photo-lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCaption = document.getElementById('lb-caption');
  const lbClose = document.getElementById('lb-close');

  if (lightbox && lbImg && lbCaption) {
    document.querySelectorAll('[data-lightbox-src]').forEach(btn => {
      btn.addEventListener('click', () => {
        lbImg.src = btn.getAttribute('data-lightbox-src') || '';
        const cap = btn.getAttribute('data-lightbox-caption') || '';
        lbImg.alt = cap;
        lbCaption.textContent = cap;
        if (typeof lightbox.showModal === 'function') lightbox.showModal();
        else lightbox.setAttribute('open', '');
      });
    });

    if (lbClose) {
      lbClose.addEventListener('click', () => {
        if (typeof lightbox.close === 'function') lightbox.close();
        else lightbox.removeAttribute('open');
      });
    }
  }

  // Initial scroll sync after all section bindings are initialized
  onScrollUpdate();
})();
