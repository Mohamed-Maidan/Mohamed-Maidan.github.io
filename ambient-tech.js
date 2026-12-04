(() => {
  'use strict';
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  document.getElementById('tech-ambient')?.remove();
  if (preference.matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'tech-ambient';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.tabIndex = -1;
  document.body.append(canvas);
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  if (!ctx) { canvas.remove(); return; }

  let w = 0, h = 0, tracks = [], network = [], marks = [], raf = 0, last = 0;
  const code = ['01', '10', '{ }', '</>', '1010', '0xFF', 'TCP/IP', '=>', 'λ'];
  const rand = (min, max) => min + Math.random() * (max - min);

  function makePath(points, phase, speed, opacity) {
    const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
    return { points, lengths, total: lengths.reduce((a, b) => a + b, 0), phase, speed, opacity };
  }

  function resize() {
    w = innerWidth;
    h = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Preserve the bold perimeter traces and their original rhythm.
    const reach = Math.min(w * (w < 650 ? .085 : .13), 175);
    const count = Math.max(6, Math.min(12, Math.floor(h / 75)));
    tracks = [];
    marks = [];
    for (let side = 0; side < 2; side++) {
      const X = x => side ? w - x : x;
      for (let i = 0; i < count; i++) {
        const y = (i + .35) * h / count;
        const depth = reach * (.45 + (i % 4) * .16);
        const bend = Math.min(22, depth * .35);
        const points = [[X(0), y], [X(depth * .35), y], [X(depth * .35 + bend), y + bend], [X(depth), y + bend]];
        tracks.push(makePath(points, (i * .271 + side * .43) % 1, .19, .47));
      }
      for (let i = 0; i < 5; i++) {
        marks.push({ x: X(reach * .62), y: i * h / 5, side, text: code[(i + side * 3) % code.length], edge: true, phase: rand(0, 6.28) });
      }
    }

    // A loose, irregular web of traces spreads into open paper, including the
    // intro/portrait gap and upper/lower viewport areas. Avoid rigid repeats.
    network = [];
    const cols = w < 650 ? 3 : 5;
    const rows = Math.max(3, Math.min(5, Math.round(h / 210)));
    const grid = [];
    for (let row = 0; row < rows; row++) {
      grid[row] = [];
      for (let col = 0; col < cols; col++) {
        const x = w * (.18 + col * (.64 / Math.max(1, cols - 1))) + rand(-30, 30);
        const y = h * (.10 + row * (.80 / Math.max(1, rows - 1))) + rand(-28, 28);
        grid[row][col] = [Math.max(8, Math.min(w - 8, x)), Math.max(8, Math.min(h - 8, y))];
      }
    }
    const connect = (a, b, horizontalFirst = Math.random() > .5) => {
      const bendX = a[0] + (b[0] - a[0]) * rand(.35, .68);
      const bendY = a[1] + (b[1] - a[1]) * rand(.35, .68);
      const points = horizontalFirst
        ? [a, [bendX, a[1]], [bendX, b[1]], b]
        : [a, [a[0], bendY], [b[0], bendY], b];
      network.push(makePath(points, rand(0, 1), rand(.09, .16), rand(.12, .19)));
    };
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (col < cols - 1 && Math.random() > .16) connect(grid[row][col], grid[row][col + 1]);
        if (row < rows - 1 && Math.random() > .24) connect(grid[row][col], grid[row + 1][col]);
        if (row < rows - 1 && col < cols - 1 && Math.random() > .68) connect(grid[row][col], grid[row + 1][col + 1]);
      }
    }
    // Feed several edge traces inward so the network feels connected, not framed.
    for (let row = 0; row < rows; row++) {
      const y = grid[row][Math.floor(cols / 2)][1];
      const left = grid[row][0], right = grid[row][cols - 1];
      connect([0, y + rand(-24, 24)], left, true);
      connect([w, y + rand(-24, 24)], right, true);
    }

    // Floating symbols are denser in open spaces; central ink stays faint.
    const markCount = Math.max(12, Math.min(24, Math.round(w / 55)));
    for (let i = 0; i < markCount; i++) {
      const x = rand(w * .19, w * .81);
      marks.push({ x, y: rand(0, h), side: false, text: code[Math.floor(Math.random() * code.length)], edge: false, phase: rand(0, 6.28) });
    }
  }

  function drawPath(path, t, isCenter) {
    const points = path.points;
    const pulse = .9 + .1 * Math.sin(t * 1.4 + path.phase * 6.28);
    ctx.lineWidth = isCenter ? (w < 650 ? .9 : 1.1) : (w < 650 ? 1 : 1.4);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(151,111,39,${path.opacity * pulse})`;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();

    // A bright electrical bead travels along every route, branching at nodes.
    const distance = ((t * path.speed + path.phase) % 1) * path.total;
    let remaining = distance, segment = 0;
    while (segment < path.lengths.length - 1 && remaining > path.lengths[segment]) {
      remaining -= path.lengths[segment++];
    }
    const a = points[segment], b = points[segment + 1];
    const f = remaining / (path.lengths[segment] || 1);
    const x = a[0] + (b[0] - a[0]) * f;
    const y = a[1] + (b[1] - a[1]) * f;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, isCenter ? 8 : 10);
    glow.addColorStop(0, `rgba(192,139,34,${isCenter ? .30 : .62})`);
    glow.addColorStop(1, 'rgba(192,139,34,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 10, y - 10, 20, 20);
    ctx.beginPath(); ctx.arc(x, y, isCenter ? 1.8 : 2.4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(164,119,37,${isCenter ? .48 : .86})`;
    ctx.fill();
  }

  function draw(ms) {
    raf = 0;
    if (preference.matches || document.hidden) return;
    raf = requestAnimationFrame(draw);
    if (ms - last < 30) return;
    last = ms;
    const t = ms / 1000;
    ctx.clearRect(0, 0, w, h);

    // Central paths are softer than the perimeter to preserve legibility.
    for (const path of network) drawPath(path, t, true);
    for (const path of tracks) drawPath(path, t, false);

    ctx.textBaseline = 'middle';
    for (const g of marks) {
      const floatY = ((g.y - t * (g.edge ? 8 : 5) + h) % h + h) % h;
      ctx.font = `${g.edge ? (w < 650 ? 11 : 15) : (w < 650 ? 10 : 13)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      if (g.edge) {
        ctx.textAlign = g.side ? 'right' : 'left';
        ctx.fillStyle = `rgba(135,97,31,${.44 + .13 * Math.sin(t * .8 + g.phase)})`;
      } else {
        ctx.textAlign = 'center';
        const xFade = Math.max(.45, 1 - Math.abs(g.x - w / 2) / (w * .7));
        ctx.fillStyle = `rgba(135,97,31,${(.17 + .045 * Math.sin(t * .65 + g.phase)) * xFade})`;
      }
      ctx.fillText(g.text, g.x, floatY);
    }
  }

  function sync() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (!preference.matches && !document.hidden) raf = requestAnimationFrame(draw);
    else if (w && h) ctx.clearRect(0, 0, w, h);
  }

  resize();
  sync();
  addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', sync);
  preference.addEventListener('change', sync);
})();
