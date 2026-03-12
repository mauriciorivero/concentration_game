// ─── CONFIG ───────────────────────────────────────────────────────────────
    const TOTAL_TIME = 180; // seconds
    const NUM_DISTRACT = 30;
    const MAX_SHAPE_RADIUS = 10; // pixels (half of max area 20x20)
    const COLORS = ['#1A73E8', '#7B1FA2', '#D93025', '#1E8E3E']; // blue, purple, red, green
    const COLOR_NAMES = ['azul', 'purpura', 'rojo', 'verde'];
    const SHAPES = ['circle', 'square', 'triangle'];
    const TARGET_COLOR = '#FDD835'; // yellow
    const TARGET_SHAPE = 'circle';

    // ─── STATE ────────────────────────────────────────────────────────────────
    let canvas, ctx, gameBox;
    let figures = [];
    let animFrame;
    let gameRunning = false;
    let startTime, elapsed, remaining;
    let attempts = 0;
    let timerInterval;
    let lastTimestamp = 0;

    // ─── INIT ─────────────────────────────────────────────────────────────────
    function init() {
      canvas = document.getElementById('gameCanvas');
      gameBox = document.getElementById('gameBox');
      resizeCanvas();

      document.getElementById('startBtn').addEventListener('click', startGame);
      document.getElementById('restartBtnSuccess').addEventListener('click', resetGame);
      document.getElementById('restartBtnFail').addEventListener('click', resetGame);
      canvas.addEventListener('click', handleClick);

      window.addEventListener('resize', () => {
        resizeCanvas();
        if (gameRunning) repositionFigures();
      });
    }

    function resizeCanvas() {
      const size = gameBox.clientWidth; // square box, width == height
      canvas.width = size;
      canvas.height = size;
    }

    function repositionFigures() {
      const size = canvas.width;
      const cx = size / 2, cy = size / 2;
      const arenaR = size / 2;
      figures.forEach(f => {
        const dx = f.x - cx, dy = f.y - cy;
        const d = Math.sqrt(dx*dx + dy*dy);
        const max = arenaR - f.radius;
        if (d > max) { f.x = cx + (dx/d)*max; f.y = cy + (dy/d)*max; }
      });
    }

    // ─── FIGURE CREATION ──────────────────────────────────────────────────────
    function randomBetween(a, b) { return a + Math.random() * (b - a); }
    function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

    function createFigure(isTarget) {
      const radius = Math.floor(randomBetween(5, 10));
      const colorIdx = Math.floor(Math.random() * COLORS.length);
      const shapeIdx = Math.floor(Math.random() * SHAPES.length);

      // Constant speed per figure; target is always the fastest
      const baseSpeed = isTarget ? 9.0 : randomBetween(2.5, 7.0);

      // Random unit direction vector
      const angle = Math.random() * Math.PI * 2;

      // Spawn within circular arena
      const size = canvas.width;
      const cx = size / 2, cy = size / 2;
      const arenaR = size / 2;
      const spawnR = Math.random() * (arenaR - radius - 10);
      const spawnAngle = Math.random() * Math.PI * 2;

      return {
        x: cx + Math.cos(spawnAngle) * spawnR,
        y: cy + Math.sin(spawnAngle) * spawnR,
        vx: Math.cos(angle),
        vy: Math.sin(angle),
        radius,
        color: isTarget ? TARGET_COLOR : COLORS[colorIdx],
        shape: isTarget ? TARGET_SHAPE : SHAPES[shapeIdx],
        isTarget,
        baseSpeed,
        currentSpeed: baseSpeed,
        phase1Applied: false,  // -20% at 45s
        phase2Applied: false,  // +40% at 2:20 (140s elapsed)
      };
    }

    function createFigures() {
      figures = [];
      // 30 distractor figures
      for (let i = 0; i < NUM_DISTRACT; i++) {
        figures.push(createFigure(false));
      }
      // 1 target
      figures.push(createFigure(true));

      // Shuffle so target isn't always on top
      figures.sort(() => Math.random() - 0.5);
    }

    // ─── GAME FLOW ────────────────────────────────────────────────────────────
    function startGame() {
      document.getElementById('startOverlay').classList.add('hidden');
      document.getElementById('speedIndicator').style.display = 'flex';
      gameBox.classList.add('active');

      attempts = 0;
      elapsed = 0;
      remaining = TOTAL_TIME;
      startTime = performance.now();
      lastTimestamp = performance.now();

      createFigures();
      gameRunning = true;

      updateStats();
      document.getElementById('statusDisplay').textContent = 'SCANNING';
      document.getElementById('statusDisplay').style.color = 'var(--cyan)';

      animFrame = requestAnimationFrame(gameLoop);

      // Timer countdown
      timerInterval = setInterval(() => {
        const now = performance.now();
        elapsed = (now - startTime) / 1000;
        remaining = Math.max(0, TOTAL_TIME - elapsed);
        updateTimer(remaining);

        if (remaining <= 0) {
          endGame(false);
        }
      }, 100);
    }

    function resetGame() {
      gameRunning = false;
      cancelAnimationFrame(animFrame);
      clearInterval(timerInterval);

      document.getElementById('successOverlay').classList.add('hidden');
      document.getElementById('failOverlay').classList.add('hidden');
      document.getElementById('startOverlay').classList.remove('hidden');
      document.getElementById('speedIndicator').style.display = 'none';
      gameBox.classList.remove('active', 'success');

      attempts = 0;
      updateStats();
      document.getElementById('timerDisplay').textContent = '3:00';
      document.getElementById('timerDisplay').className = 'stat-value timer';
      document.getElementById('statusDisplay').textContent = 'STANDBY';
      document.getElementById('statusDisplay').style.color = 'var(--text-muted)';

      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    function endGame(success) {
      gameRunning = false;
      cancelAnimationFrame(animFrame);
      clearInterval(timerInterval);
      document.getElementById('speedIndicator').style.display = 'none';

      if (success) {
        const timeUsed = TOTAL_TIME - remaining;
        const mins = Math.floor(timeUsed / 60);
        const secs = Math.floor(timeUsed % 60).toString().padStart(2, '0');
        document.getElementById('resultTime').textContent = `${mins}:${secs}`;
        document.getElementById('attemptsResult').textContent =
          `ATTEMPTS MADE: ${attempts}`;
        document.getElementById('successOverlay').classList.remove('hidden');
        gameBox.classList.add('success');
        document.getElementById('statusDisplay').textContent = 'ACQUIRED';
        document.getElementById('statusDisplay').style.color = 'var(--cyan)';

        showToast();
      } else {
        document.getElementById('failAttempts').textContent = attempts;
        document.getElementById('failOverlay').classList.remove('hidden');
        document.getElementById('statusDisplay').textContent = 'TIMEOUT';
        document.getElementById('statusDisplay').style.color = 'var(--magenta)';
      }
    }

    // ─── GAME LOOP ────────────────────────────────────────────────────────────
    function gameLoop(timestamp) {
      if (!gameRunning) return;

      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05); // seconds, capped
      lastTimestamp = timestamp;

      const W = canvas.width;
      const H = canvas.height;
      const cx = W / 2;
      const cy = H / 2;
      const arenaR = W / 2; // circle radius = half canvas (square canvas)

      // Clear with black circle
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(cx, cy, arenaR, 0, Math.PI * 2);
      ctx.fill();

      // Clip everything inside the circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, arenaR - 1, 0, Math.PI * 2);
      ctx.clip();

      // Update & draw each figure
      for (const f of figures) {
        // Apply timed speed changes to target only
        if (f.isTarget) {
          if (!f.phase1Applied && elapsed >= 45) {
            f.currentSpeed = f.baseSpeed * 0.80;
            f.phase1Applied = true;
          }
          if (!f.phase2Applied && elapsed >= 140) {
            f.currentSpeed = f.baseSpeed * 1.40;
            f.phase2Applied = true;
          }
        }

        // Move at constant speed
        f.x += f.vx * f.currentSpeed * dt * 60;
        f.y += f.vy * f.currentSpeed * dt * 60;

        // Circular boundary bounce
        const dxC = f.x - cx;
        const dyC = f.y - cy;
        const distC = Math.sqrt(dxC * dxC + dyC * dyC);
        const maxDist = arenaR - f.radius;
        if (distC > maxDist) {
          // Push back inside
          const nx = dxC / distC;
          const ny = dyC / distC;
          f.x = cx + nx * maxDist;
          f.y = cy + ny * maxDist;
          // Reflect velocity off the circle wall (normal points inward: -nx, -ny)
          const dot = f.vx * nx + f.vy * ny;
          f.vx -= 2 * dot * nx;
          f.vy -= 2 * dot * ny;
        }

        drawFigure(f);
      }

      ctx.restore();

      animFrame = requestAnimationFrame(gameLoop);
    }

    // ─── DRAWING ──────────────────────────────────────────────────────────────
    function drawFigure(f) {
      ctx.save();
      ctx.fillStyle = f.color;
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
      ctx.lineWidth = 1;

      if (f.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (f.shape === 'square') {
        const s = f.radius * 1.6;
        ctx.beginPath();
        ctx.rect(f.x - s / 2, f.y - s / 2, s, s);
        ctx.fill();
        ctx.stroke();
      } else if (f.shape === 'triangle') {
        const r = f.radius * 1.3;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y - r);
        ctx.lineTo(f.x + r * Math.cos(Math.PI / 6), f.y + r * Math.sin(Math.PI / 6));
        ctx.lineTo(f.x - r * Math.cos(Math.PI / 6), f.y + r * Math.sin(Math.PI / 6));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    // ─── CLICK HANDLING ───────────────────────────────────────────────────────
    function handleClick(e) {
      if (!gameRunning) return;

      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      attempts++;
      updateStats();

      // Check click ripple
      addRipple(e.clientX - rect.left + gameBox.getBoundingClientRect().left - gameBox.getBoundingClientRect().left,
                e.clientY - rect.top);

      // Hit test (iterate in reverse: top-most drawn last)
      for (let i = figures.length - 1; i >= 0; i--) {
        const f = figures[i];
        if (hitTest(f, mx, my)) {
          if (f.isTarget) {
            endGame(true);
          }
          // Wrong click: no feedback beyond ripple
          return;
        }
      }
    }

    function hitTest(f, mx, my) {
      const dx = mx - f.x;
      const dy = my - f.y;
      if (f.shape === 'circle') {
        return Math.sqrt(dx * dx + dy * dy) <= f.radius + 4;
      } else if (f.shape === 'square') {
        const s = f.radius * 0.8 + 4;
        return Math.abs(dx) <= s && Math.abs(dy) <= s;
      } else {
        // Triangle bounding circle approximation
        return Math.sqrt(dx * dx + dy * dy) <= f.radius * 1.3 + 4;
      }
    }

    function addRipple(x, y) {
      const ripple = document.createElement('div');
      ripple.className = 'click-ripple';
      ripple.style.left = x + 'px';
      ripple.style.top = y + 'px';
      gameBox.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    }

    // ─── UI UPDATES ───────────────────────────────────────────────────────────
    function updateStats() {
      document.getElementById('attemptsDisplay').textContent = attempts;
    }

    function updateTimer(secs) {
      const m = Math.floor(secs / 60);
      const s = Math.floor(secs % 60).toString().padStart(2, '0');
      const el = document.getElementById('timerDisplay');
      el.textContent = `${m}:${s}`;

      el.className = 'stat-value timer';
      if (secs <= 30) el.classList.add('danger');
      else if (secs <= 60) el.classList.add('warning');
    }

    function showToast() {
      const toast = document.getElementById('foundToast');
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // ─── START ────────────────────────────────────────────────────────────────
    window.addEventListener('DOMContentLoaded', () => {
      init();
      ctx = canvas.getContext('2d');
    });