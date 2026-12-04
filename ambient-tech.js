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

  let w = 0, h = 0, paths = [], labels = [], icons = [], frame = 0, last = 0;
  const glyphs = ['01', '10', '1010', '{ }', '</>', '0xFF', 'TCP/IP', '=>', 'λ', '⌘', '◇', 'SSH'];
  const rand = (a, b) => a + Math.random() * (b - a);

  function route(points, phase, speed, opacity, edge = false) {
    const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
    paths.push({ points, lengths, total: lengths.reduce((a, b) => a + b, 0), phase, speed, opacity, edge });
  }

  function resize() {
    w = innerWidth; h = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paths = []; labels = []; icons = [];

    // Broad irregular node field reaches beneath the hero copy, portrait gap,
    // section content, and the top/bottom of each viewport during scrolling.
    const cols = w < 600 ? 5 : 8;
    const rows = Math.max(6, Math.min(10, Math.round(h / 105)));
    const grid = [];
    for (let r = 0; r < rows; r++) {
      grid[r] = [];
      for (let c = 0; c < cols; c++) {
        grid[r][c] = [Math.max(6, Math.min(w - 6, (c + .5) * w / cols + rand(-w / cols * .28, w / cols * .28))),
          Math.max(4, Math.min(h - 4, (r + .5) * h / rows + rand(-h / rows * .25, h / rows * .25)))];
      }
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const a = grid[r][c];
      if (c < cols - 1 && Math.random() > .15) connect(a, grid[r][c + 1], false);
      if (r < rows - 1 && Math.random() > .18) connect(a, grid[r + 1][c], false);
      if (r < rows - 1 && c < cols - 1 && Math.random() > .62) connect(a, grid[r + 1][c + 1], false);
    }
    // A few longer, airy traces keep the circuitry visible in the portrait gap
    // and around section edges without forming a heavy grid over the text.
    for (let i = 0; i < Math.max(4, Math.round(w / 210)); i++) {
      const x = rand(w * .12, w * .88), y = rand(12, h - 12), dx = rand(55, 150), dy = rand(-44, 44);
      route([[x, y], [x + dx * .45, y], [x + dx * .45, y + dy], [Math.min(w - 3, x + dx), y + dy]], rand(0, 1), rand(.08, .15), .22, false);
    }
    // Edge traces provide a little more contrast in the naturally open margins.
    for (const side of [0, 1]) for (let i = 0; i < Math.max(5, Math.floor(h / 115)); i++) {
      const y = (i + .4) * h / Math.max(5, Math.floor(h / 115)), sign = side ? -1 : 1;
      const x0 = side ? w : 0, depth = Math.min(92, w * .12) * rand(.55, 1);
      route([[x0, y], [x0 + sign * depth * .55, y], [x0 + sign * depth * .72, y + 13], [x0 + sign * depth, y + 13]], rand(0, 1), rand(.10, .19), .31, true);
    }

    const labelCount = Math.max(20, Math.min(42, Math.round(w / 28)));
    for (let i = 0; i < labelCount; i++) labels.push({ x: rand(8, w - 8), y: rand(0, h), text: glyphs[Math.floor(Math.random() * glyphs.length)], phase: rand(0, 6.28), edge: Math.random() < .32 });
    const iconTypes = ['server', 'shield', 'terminal', 'network'];
    for (let i = 0; i < Math.max(5, Math.min(11, Math.round(w / 115))); i++) icons.push({
      x: rand(w * .08, w * .92), y: rand(0, h), type: iconTypes[i % iconTypes.length],
      phase: rand(0, 6.28), drift: rand(1.3, 3.8), size: rand(10, 15)
    });
  }

  function connect(a, b, edge) {
    const horizontal = Math.random() > .5;
    const bx = a[0] + (b[0] - a[0]) * rand(.35, .68), by = a[1] + (b[1] - a[1]) * rand(.35, .68);
    route(horizontal ? [a, [bx, a[1]], [bx, b[1]], b] : [a, [a[0], by], [b[0], by], b], rand(0, 1), rand(.07, .15), edge ? .32 : rand(.13, .22), edge);
  }

  function drawCircuit(p, t) {
    const pulse = .9 + .1 * Math.sin(t * 1.2 + p.phase * 6.28);
    ctx.lineWidth = p.edge ? 1.05 : .85;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(27,30,35,${p.opacity * pulse})`;
    ctx.beginPath(); ctx.moveTo(...p.points[0]);
    for (let i = 1; i < p.points.length; i++) ctx.lineTo(...p.points[i]);
    ctx.stroke();
    // Electric-blue bead and soft halo: only a small fraction of the overall ink.
    const d = ((t * p.speed + p.phase) % 1) * p.total;
    let rem = d, seg = 0;
    while (seg < p.lengths.length - 1 && rem > p.lengths[seg]) rem -= p.lengths[seg++];
    const a = p.points[seg], b = p.points[seg + 1], f = rem / (p.lengths[seg] || 1);
    const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
    const radius = p.edge ? 9 : 6, glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, p.edge ? 'rgba(38,139,239,.48)' : 'rgba(38,139,239,.28)');
    glow.addColorStop(1, 'rgba(38,139,239,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.beginPath(); ctx.arc(x, y, p.edge ? 1.8 : 1.3, 0, Math.PI * 2);
    ctx.fillStyle = p.edge ? 'rgba(35,128,222,.78)' : 'rgba(35,128,222,.52)'; ctx.fill();
  }

  function drawIcon(icon, t) {
    const y = ((icon.y - (t * icon.drift) % h) + h) % h;
    const x = icon.x + Math.sin(t * .22 + icon.phase) * 4, s = icon.size;
    const alpha = .20 + (Math.sin(t * .7 + icon.phase) + 1) * .035;
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = `rgba(34,38,44,${alpha})`; ctx.lineWidth = 1.15;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    if (icon.type === 'server') {
      ctx.rect(-s * .65, -s * .8, s * 1.3, s * 1.6); ctx.moveTo(-s * .45, -s * .28); ctx.lineTo(s * .45, -s * .28);
      ctx.moveTo(-s * .45, s * .18); ctx.lineTo(s * .45, s * .18); ctx.moveTo(s * .36, -s * .52); ctx.arc(s * .36, -s * .52, 1, 0, 6.28);
      ctx.moveTo(s * .36, -s * .05); ctx.arc(s * .36, -s * .05, 1, 0, 6.28);
    } else if (icon.type === 'shield') {
      ctx.moveTo(0, -s * .82); ctx.lineTo(s * .65, -s * .52); ctx.lineTo(s * .54, s * .22); ctx.quadraticCurveTo(s * .36, s * .65, 0, s * .82); ctx.quadraticCurveTo(-s * .36, s * .65, -s * .54, s * .22); ctx.lineTo(-s * .65, -s * .52); ctx.closePath();
      ctx.moveTo(-s * .25, 0); ctx.lineTo(-s * .05, s * .2); ctx.lineTo(s * .31, -s * .22);
    } else if (icon.type === 'terminal') {
      ctx.rect(-s * .75, -s * .55, s * 1.5, s * 1.1); ctx.moveTo(-s * .47, -s * .16); ctx.lineTo(-s * .22, 0); ctx.lineTo(-s * .47, s * .16); ctx.moveTo(-s * .08, s * .18); ctx.lineTo(s * .39, s * .18);
    } else {
      ctx.arc(0, 0, s * .18, 0, 6.28); ctx.moveTo(-s * .55, -s * .48); ctx.arc(-s * .55, -s * .48, s * .17, 0, 6.28); ctx.moveTo(s * .55, -s * .48); ctxarc(s * .55, -s * .48, s * .17); ctx.moveTo(0, s * .58); ctx.arc(0, s * .58, s * .17, 0, 6.28);
      ctx.moveTo(-s * .42, -s * .35); ctx.lineTo(-s * .12, -.08 * s); ctx.moveTo(s * .42, -s * .35); ctx.lineTo(s * .12, -.08 * s); ctx.moveTo(0, s * .18); ctx.lineTo(0, s * .4);
    }
    ctx.stroke(); ctx.restore();
  }

  function ctxarc(x, y, r) { ctx.arc(x, y, r, 0, Math.PI * 2); }

  function draw(ms) {
    frame = 0;
    if (preference.matches || document.hidden) return;
    frame = requestAnimationFrame(draw);
    if (ms - last < 33) return;
    last = ms; const t = ms / 1000;
    ctx.clearRect(0, 0, w, h);
    for (const p of paths) drawCircuit(p, t);
    ctx.textBaseline = 'middle';
    for (const g of labels) {
      const y = ((g.y - t * (g.edge ? 7 : 4) + h) % h + h) % h;
      ctx.font = `${g.edge ? 12 : 10}px ui-monospace,SFMono-Regular,Menlo,monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = g.edge ? `rgba(31,35,41,${.30 + .05 * Math.sin(t + g.phase)})` : `rgba(36,40,46,${.10 + .025 * Math.sin(t * .6 + g.phase)})`;
      ctx.fillText(g.text, g.x, y);
    }
    for (const icon of icons) drawIcon(icon, t);
  }

  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (!preference.matches && !document.hidden) frame = requestAnimationFrame(draw);
    else if (w && h) ctx.clearRect(0, 0, w, h);
  }
  resize(); sync();
  addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', sync);
  preference.addEventListener('change', sync);
})();
