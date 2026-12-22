/* ==========================================================
   HAPPY BIRTHDAY INTERACTIVE CARD — Rich FX & MP3 Player
   - Continuous gentle falling confetti
   - Pointer-following soft glow + mini fireworks on move/click
   - Theatrical multi-stage 3D Pop-Up card opening
   - MP3 file loader (file picker + drag & drop) + Music-box fallback
   - Interactive poppable balloons, bubbles & birthday candle
   ========================================================== */

(() => {
  'use strict';

  const YOUTUBE_VIDEO_ID = 'QxXYWMIQAcQ';
  const DEFAULT_WISH = {
    to: 'Gửi Bé Yêu 💖',
    msg:
      'Chúc bé yêu có một ngày sinh nhật thiệc vui, nhăm nhăm và chinh chắn! 🫰🏻🥳\n' +
      'Chúc bé tủi mới lun chinh đẹp, chu che, ngoan ngoan, moa moa 🫶🏻🥰\n' + 'Bé chẽ học giỏi lấy lại học bổng xuất sắc nhoooo 👩🏻‍🏫✨\n' + ' Bé nghỉ ngơi nhìu hơn, vui vẻ nhìu hơn, hăm bùn, phải quan tâm sức khỏe nữa cơ 💖💝\n' + 'Bé chẽ được 6.5 IELTS nhun chong năm sau chang chủi mới nà 7.5 nhunnn 💯🌈\n' + 'Bé chẽ được tớ chương chiu nhìu aaaa 🫦👰🏻‍♀️\n',
    from: '— Moa Moa Chụt Chụt 👩🏻‍❤️‍👨🏻💕',
  };

  const CONFETTI_COLORS = [
    '#f799ac',
    '#ffe382',
    '#9ed9dc',
    '#d3bce9',
    '#fcc495',
    '#ffbed0',
    '#fff0a8',
  ];

  // DOM References
  const cursorGlow = document.getElementById('cursor-glow');
  const cardScene = document.getElementById('card-scene');
  const cardCover = document.getElementById('card-cover');
  const cardInside = document.getElementById('card-inside');
  const openCardBtn = document.getElementById('open-card-btn');

  const wishToEl = document.getElementById('wish-to');
  const wishBodyEl = document.getElementById('wish-body');
  const wishFromEl = document.getElementById('wish-from');

  const candleZone = document.getElementById('candle-zone');
  const candleFlame = document.getElementById('candle-flame');
  const candleSmoke = document.getElementById('candle-smoke');
  const candleCaption = document.getElementById('candle-caption');

  const ambientLayer = document.getElementById('ambient-layer');
  const toastEl = document.getElementById('toast');
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');

  // State
  let isOpen = false;
  let isOpening = false;
  let candleLit = true;
  let typewriterTimer = null;
  let toastTimer = null;

  // Audio state (YouTube Player + automatic Web Audio music-box fallback)
  let audioCtx = null;
  let ytPlayer = null;
  let ytReady = false;
  let ytFailed = false;
  let ytPlaying = false;
  let ytFallbackTimer = null;
  let musicPlaying = false;
  let melodyTimer = null;
  let melodyStep = 0;

  // ==========================================================
  // TOAST FEEDBACK
  // ==========================================================
  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2600);
  }

  // ==========================================================
  // WISH TEXT (Supports optional URL ?to=&msg=&from=)
  // ==========================================================
  function getInitialWish() {
    const params = new URLSearchParams(window.location.search);
    return {
      to: params.get('to') || DEFAULT_WISH.to,
      msg: params.get('msg') || DEFAULT_WISH.msg,
      from: params.get('from') || DEFAULT_WISH.from,
    };
  }

  const currentWish = getInitialWish();

  function applyWishText(animateTypewriter = false) {
    wishToEl.textContent = currentWish.to;
    wishFromEl.textContent = currentWish.from;
    clearInterval(typewriterTimer);

    if (!animateTypewriter) {
      wishBodyEl.textContent = currentWish.msg;
      return;
    }

    const full = currentWish.msg;
    let idx = 0;
    wishBodyEl.innerHTML = '<span class="cursor"></span>';

    typewriterTimer = setInterval(() => {
      idx += 1;
      wishBodyEl.textContent = full.slice(0, idx);
      if (idx < full.length) {
        const cursor = document.createElement('span');
        cursor.className = 'cursor';
        wishBodyEl.appendChild(cursor);
      } else {
        clearInterval(typewriterTimer);
        typewriterTimer = null;
      }
    }, 22);
  }

  wishBodyEl.addEventListener('click', () => {
    if (typewriterTimer) {
      clearInterval(typewriterTimer);
      typewriterTimer = null;
      wishBodyEl.textContent = currentWish.msg;
    }
  });

  // ==========================================================
  // AUDIO: MP3 LOADER + WEB AUDIO SFX & MUSIC-BOX FALLBACK
  // ==========================================================
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.22, type = 'sine', volume = 0.075, delay = 0) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playPopSound() {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function playOpenChime() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => playTone(n, 0.5, 'triangle', 0.075, i * 0.075));
  }

  function playCandleWishChime() {
    const notes = [659.25, 783.99, 987.77, 1318.5];
    notes.forEach((n, i) => playTone(n, 0.55, 'sine', 0.07, i * 0.09));
  }

  const BIRTHDAY_MELODY = [
    [261.63, 0.35], [261.63, 0.25], [293.66, 0.6], [261.63, 0.6], [349.23, 0.6], [329.63, 1.0],
    [261.63, 0.35], [261.63, 0.25], [293.66, 0.6], [261.63, 0.6], [392.0, 0.6], [349.23, 1.0],
    [261.63, 0.35], [261.63, 0.25], [523.25, 0.6], [440.0, 0.6], [349.23, 0.6], [329.63, 0.6], [293.66, 0.9],
    [466.16, 0.35], [466.16, 0.25], [440.0, 0.6], [349.23, 0.6], [392.0, 0.6], [349.23, 1.15],
  ];

  function scheduleNextNote() {
    if (!musicPlaying || ytPlaying) return;
    const [freq, dur] = BIRTHDAY_MELODY[melodyStep % BIRTHDAY_MELODY.length];
    playTone(freq, dur * 1.15, 'triangle', 0.065);
    playTone(freq * 2, dur * 0.6, 'sine', 0.025);
    melodyStep += 1;
    const pause = melodyStep % BIRTHDAY_MELODY.length === 0 ? 750 : 0;
    melodyTimer = setTimeout(scheduleNextNote, dur * 700 + pause);
  }

  function startDefaultMusic() {
    if (ytPlaying) return;
    clearTimeout(melodyTimer);
    ensureAudio();
    scheduleNextNote();
  }

  function initYouTubePlayer() {
    if (ytFailed) return;

    window.onYouTubeIframeAPIReady = () => {
      if (!window.YT || !window.YT.Player) {
        ytFailed = true;
        return;
      }
      ytPlayer = new window.YT.Player('yt-player-host', {
        videoId: YOUTUBE_VIDEO_ID,
        playerVars: {
          autoplay: 0,
          controls: 0,
          loop: 1,
          playlist: YOUTUBE_VIDEO_ID,
          playsinline: 1,
        },
        events: {
          onReady: () => {
            ytReady = true;
            if (musicPlaying && !ytPlaying && !ytFailed) {
              tryPlayYouTube();
            }
          },
          onStateChange: (event) => {
            if (window.YT && event.data === window.YT.PlayerState.PLAYING) {
              ytPlaying = true;
              clearTimeout(ytFallbackTimer);
              clearTimeout(melodyTimer);
            }
          },
          onError: () => {
            ytFailed = true;
            ytPlaying = false;
            clearTimeout(ytFallbackTimer);
            if (musicPlaying) startDefaultMusic();
          },
        },
      });
    };

    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = () => {
      ytFailed = true;
      if (musicPlaying) startDefaultMusic();
    };
    document.head.appendChild(tag);
  }

  function tryPlayYouTube() {
    if (ytFailed || !ytReady || !ytPlayer || typeof ytPlayer.playVideo !== 'function') {
      return false;
    }
    try {
      ytPlayer.setVolume(75);
      ytPlayer.playVideo();
      clearTimeout(ytFallbackTimer);
      ytFallbackTimer = setTimeout(() => {
        if (!ytPlaying) {
          ytFailed = true;
          startDefaultMusic();
        }
      }, 2600);
      return true;
    } catch (_) {
      ytFailed = true;
      return false;
    }
  }

  function startMusic() {
    if (musicPlaying) return;
    musicPlaying = true;

    if (!ytFailed && ytReady && tryPlayYouTube()) {
      return;
    }

    // If YouTube script is still loading, give it a brief moment, otherwise fallback immediately
    if (!ytFailed && !ytReady) {
      clearTimeout(ytFallbackTimer);
      ytFallbackTimer = setTimeout(() => {
        if (!ytPlaying) {
          ytFailed = true;
          startDefaultMusic();
        }
      }, 2600);
      return;
    }

    startDefaultMusic();
  }

  initYouTubePlayer();

  // ==========================================================
  // CANVAS FX ENGINE:
  // 1) Continuous Falling Pastel Confetti
  // 2) Pointer-Following Mini Fireworks + Sparkle Glow
  // 3) Celebration Firework Bursts
  // ==========================================================
  const particles = [];
  const fallingConfetti = [];
  const MAX_FALLING_CONFETTI = 48;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function createFallingPiece(randomY = false) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const shapes = ['rect', 'circle', 'star', 'ribbon'];
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -20 - Math.random() * 60,
      vx: (Math.random() - 0.5) * 0.8,
      vy: 0.75 + Math.random() * 1.25,
      swayAmp: 0.4 + Math.random() * 0.9,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.02 + Math.random() * 0.025,
      size: 4.5 + Math.random() * 5.5,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 4,
      alpha: 0.55 + Math.random() * 0.35,
      shape: shapes[Math.floor(Math.random() * shapes.length)],
    };
  }

  for (let i = 0; i < MAX_FALLING_CONFETTI; i += 1) {
    fallingConfetti.push(createFallingPiece(true));
  }

  function spawnConfettiBurst(x, y, count = 42, spread = 1) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (2.2 + Math.random() * 6.8) * spread;
      const shapes = ['rect', 'circle', 'star'];
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (2.2 + Math.random() * 2.4),
        size: 5 + Math.random() * 6,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 14,
        gravity: 0.14 + Math.random() * 0.08,
        drag: 0.984,
        life: 1,
        decay: 0.009 + Math.random() * 0.01,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        glow: false,
      });
    }
  }

  // Mini firework burst that spawns along mouse movement & clicks
  function spawnMiniFirework(x, y, count = 9, power = 1) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = (1.6 + Math.random() * 2.8) * power;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        size: 3.5 + Math.random() * 3.8,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * 180,
        vRot: (Math.random() - 0.5) * 10,
        gravity: 0.05,
        drag: 0.94,
        life: 1,
        decay: 0.026 + Math.random() * 0.015,
        shape: Math.random() > 0.35 ? 'star' : 'circle',
        glow: true,
      });
    }
  }

  function drawStar(cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i += 1) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerR);
    ctx.closePath();
    ctx.fill();
  }

  function renderFX() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // 1. Continuous Falling Confetti
    for (let i = 0; i < fallingConfetti.length; i += 1) {
      const c = fallingConfetti[i];
      c.swayPhase += c.swaySpeed;
      c.x += c.vx + Math.sin(c.swayPhase) * c.swayAmp;
      c.y += c.vy;
      c.rotation += c.vRot;

      if (c.y > h + 25) {
        fallingConfetti[i] = createFallingPiece(false);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = c.alpha;
      ctx.translate(c.x, c.y);
      ctx.rotate((c.rotation * Math.PI) / 180);
      ctx.fillStyle = c.color;
      ctx.strokeStyle = c.color;

      if (c.shape === 'rect') {
        ctx.fillRect(-c.size * 0.65, -c.size * 0.32, c.size * 1.3, c.size * 0.64);
      } else if (c.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, c.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else if (c.shape === 'ribbon') {
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-c.size * 0.7, 0);
        ctx.quadraticCurveTo(0, -c.size * 0.5, c.size * 0.7, 0);
        ctx.stroke();
      } else {
        drawStar(0, 0, 4, c.size * 0.68, c.size * 0.28);
      }
      ctx.restore();
    }

    // 2. Burst & Mouse Firework Particles
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > h + 40) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
      }

      if (p.shape === 'rect') {
        ctx.fillRect(-p.size * 0.65, -p.size * 0.35, p.size * 1.3, p.size * 0.7);
      } else if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawStar(0, 0, 4, p.size * 0.78, p.size * 0.32);
      }
      ctx.restore();
    }

    requestAnimationFrame(renderFX);
  }

  requestAnimationFrame(renderFX);

  function fireCelebrationCannon() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    spawnConfettiBurst(w * 0.18, h * 0.72, 42, 1.15);
    spawnConfettiBurst(w * 0.82, h * 0.72, 42, 1.15);
    setTimeout(() => spawnConfettiBurst(w * 0.5, h * 0.34, 52, 1.2), 140);
    setTimeout(() => {
      spawnMiniFirework(w * 0.32, h * 0.25, 16, 1.45);
      spawnMiniFirework(w * 0.68, h * 0.25, 16, 1.45);
    }, 280);
  }

  // Pointer-following soft glow + mini fireworks on move & click
  let lastFireworkTime = 0;
  let lastX = -100;
  let lastY = -100;

  window.addEventListener('pointermove', (e) => {
    cursorGlow.classList.add('active');
    cursorGlow.style.transform = `translate3d(${e.clientX - 170}px, ${e.clientY - 170}px, 0)`;

    const now = performance.now();
    const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
    if (now - lastFireworkTime > 75 && dist > 14) {
      lastFireworkTime = now;
      lastX = e.clientX;
      lastY = e.clientY;
      spawnMiniFirework(e.clientX, e.clientY, 7, 0.85);
    }
  });

  window.addEventListener('pointerleave', () => {
    cursorGlow.classList.remove('active');
  });

  window.addEventListener('pointerdown', (e) => {
    spawnMiniFirework(e.clientX, e.clientY, 14, 1.25);
    if (!musicPlaying) {
      startMusic();
    }
  });

  // ==========================================================
  // RICH AMBIENT STREAMERS, STARS & POPPABLE BUBBLES
  // ==========================================================
  function populateAmbientDecor() {
    const starPositions = [
      { top: '14%', left: '15%', size: 18, color: '#ffe17d', dur: '2.6s', delay: '-0.3s' },
      { top: '26%', left: '9%', size: 14, color: '#f9adc0', dur: '3.2s', delay: '-1.1s' },
      { top: '16%', right: '14%', size: 20, color: '#ffe17d', dur: '2.9s', delay: '-0.8s' },
      { top: '32%', right: '8%', size: 15, color: '#9ed9dc', dur: '3.5s', delay: '-1.7s' },
      { top: '52%', left: '6%', size: 16, color: '#d3bce9', dur: '3.0s', delay: '-2.1s' },
      { top: '56%', right: '7%', size: 17, color: '#ffe17d', dur: '2.7s', delay: '-0.4s' },
      { top: '76%', left: '16%', size: 15, color: '#f9adc0', dur: '3.3s', delay: '-1.3s' },
      { top: '78%', right: '17%', size: 16, color: '#9ed9dc', dur: '2.8s', delay: '-1.9s' },
      { top: '40%', left: '22%', size: 13, color: '#ffe17d', dur: '3.1s', delay: '-0.9s' },
      { top: '38%', right: '21%', size: 13, color: '#f9adc0', dur: '2.9s', delay: '-2.4s' },
    ];

    starPositions.forEach((s) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      el.setAttribute('viewBox', '0 0 32 32');
      el.classList.add('ambient-star');
      el.style.width = `${s.size}px`;
      el.style.height = `${s.size}px`;
      el.style.color = s.color;
      el.style.setProperty('--t-dur', s.dur);
      el.style.setProperty('--t-delay', s.delay);
      if (s.top) el.style.top = s.top;
      if (s.left) el.style.left = s.left;
      if (s.right) el.style.right = s.right;
      el.innerHTML = '<path d="M16 2 Q17 14 30 16 Q17 18 16 30 Q15 18 2 16 Q15 14 16 2 Z" fill="currentColor" />';
      ambientLayer.appendChild(el);
    });

    // Curly paper streamers scattered around like bìa.png & background.png
    const streamers = [
      { top: '23%', left: '18%', color: '#f598af', rot: '-18deg', dur: '6.0s', delay: '-0.4s' },
      { top: '24%', right: '19%', color: '#8ad5d9', rot: '22deg', dur: '5.5s', delay: '-1.5s' },
      { top: '66%', left: '13%', color: '#8ad5d9', rot: '14deg', dur: '6.4s', delay: '-2.2s' },
      { top: '68%', right: '14%', color: '#f598af', rot: '-24deg', dur: '5.8s', delay: '-0.9s' },
      { top: '48%', left: '16%', color: '#ffd97d', rot: '35deg', dur: '6.7s', delay: '-1.1s' },
      { top: '49%', right: '15%', color: '#c7aee6', rot: '-28deg', dur: '6.1s', delay: '-2.8s' },
    ];

    streamers.forEach((st) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      el.setAttribute('viewBox', '0 0 42 42');
      el.classList.add('ambient-streamer');
      el.style.width = '34px';
      el.style.height = '34px';
      el.style.setProperty('--s-rot', st.rot);
      el.style.setProperty('--s-dur', st.dur);
      el.style.setProperty('--s-delay', st.delay);
      if (st.top) el.style.top = st.top;
      if (st.left) el.style.left = st.left;
      if (st.right) el.style.right = st.right;
      el.innerHTML = `<path d="M6 12 Q18 4 16 18 Q14 32 32 24" stroke="${st.color}" stroke-width="4.2" stroke-linecap="round" fill="none" />`;
      ambientLayer.appendChild(el);
    });

    const bubbles = [
      { top: '38%', left: '6%', size: 32, dur: '6.8s', delay: '-0.5s' },
      { top: '44%', right: '6%', size: 36, dur: '7.4s', delay: '-2.0s' },
      { top: '74%', left: '22%', size: 24, dur: '5.9s', delay: '-1.2s' },
      { top: '20%', right: '22%', size: 22, dur: '6.4s', delay: '-3.0s' },
      { top: '78%', right: '24%', size: 24, dur: '6.2s', delay: '-1.8s' },
    ];

    bubbles.forEach((b) => {
      const el = document.createElement('div');
      el.className = 'bubble-float';
      el.style.width = `${b.size}px`;
      el.style.height = `${b.size}px`;
      el.style.setProperty('--f-dur', b.dur);
      el.style.setProperty('--f-delay', b.delay);
      if (b.top) el.style.top = b.top;
      if (b.left) el.style.left = b.left;
      if (b.right) el.style.right = b.right;
      el.title = 'Bấm nổ bong bóng xà phòng!';

      el.addEventListener('click', (e) => {
        if (el.classList.contains('popped')) return;
        playPopSound();
        el.classList.add('popped');
        spawnMiniFirework(e.clientX, e.clientY, 12, 1.1);
        setTimeout(() => el.classList.remove('popped'), 3800);
      });

      ambientLayer.appendChild(el);
    });
  }

  // ==========================================================
  // INTERACTIVE CORNER BALLOONS
  // ==========================================================
  document.querySelectorAll('.balloon').forEach((balloon) => {
    balloon.addEventListener('click', () => {
      if (balloon.classList.contains('popped')) return;
      const rect = balloon.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.35;

      playPopSound();
      balloon.classList.add('popped');
      balloon.classList.remove('respawn');
      spawnConfettiBurst(cx, cy, 28, 0.95);
      spawnMiniFirework(cx, cy, 14, 1.25);

      setTimeout(() => {
        balloon.classList.remove('popped');
        balloon.classList.add('respawn');
        setTimeout(() => balloon.classList.remove('respawn'), 750);
      }, 4200);
    });
  });

  // ==========================================================
  // THEATRICAL 3D POP-UP CARD OPENING (One-way to Wish Frame)
  // ==========================================================
  function openCard() {
    if (isOpen || isOpening) return;
    isOpening = true;

    playOpenChime();
    if (!musicPlaying) {
      startMusic();
    }

    // Stage 1: Lid pops open, characters leap, magical flash & fireworks
    cardScene.classList.add('is-opening');
    fireCelebrationCannon();

    setTimeout(() => {
      isOpen = true;
      isOpening = false;
      cardScene.classList.remove('is-opening');
      cardScene.classList.add('is-open');
      cardInside.setAttribute('aria-hidden', 'false');
      cardCover.setAttribute('aria-hidden', 'true');
      applyWishText(true);
    }, 420);
  }

  cardCover.addEventListener('click', openCard);
  cardCover.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCard();
    }
  });
  openCardBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openCard();
  });

  // ==========================================================
  // INTERACTIVE CANDLE BLOW-OUT
  // ==========================================================
  function toggleCandle() {
    const rect = candleZone.getBoundingClientRect();
    const cx = rect.left + 32;
    const cy = rect.top + 18;

    if (candleLit) {
      candleLit = false;
      candleFlame.classList.add('extinguished');
      candleSmoke.classList.remove('puff');
      void candleSmoke.offsetWidth;
      candleSmoke.classList.add('puff');
      candleCaption.innerHTML = '🌟 <strong>Điều ước đã gửi lên mây!</strong> Bấm lại để thắp nến mới nhé~';
      playCandleWishChime();
      spawnConfettiBurst(cx, cy, 32, 0.9);
      spawnMiniFirework(cx, cy, 16, 1.3);
      showToast('✨ Chúc mọi điều ước của bé đều thành sự thật!');
    } else {
      candleLit = true;
      candleFlame.classList.remove('extinguished');
      candleCaption.innerHTML = '🕯️ Chạm vào bánh để <strong>thổi nến</strong> và ước một điều nhé!';
      playTone(698.46, 0.25, 'triangle', 0.06);
      spawnMiniFirework(cx, cy, 10, 0.9);
    }
  }

  candleZone.addEventListener('click', toggleCandle);
  candleZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleCandle();
    }
  });

  // ==========================================================
  // INIT
  // ==========================================================
  populateAmbientDecor();
  applyWishText(false);
})();
