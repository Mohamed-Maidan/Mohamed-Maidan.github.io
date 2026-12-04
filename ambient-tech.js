(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQuery = matchMedia('(max-width: 768px)');
  document.getElementById('tech-ambient')?.remove();
  if (motion.matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'tech-ambient';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.tabIndex = -1;
  document.body.append(canvas);
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  if (!ctx) { canvas.remove(); return; }

  const random = (a, b) => a + Math.random() * (b - a);
  const symbols = ['01', '10', '1010', '0xFF', '{ }', '</>', 'TCP/IP', 'SSH', 'λ', '↗'];
  const iconKinds = ['server', 'network', 'shield', 'laptop'];
  let width = 0, height = 0, dpr = 1, circuits = [], nodes = [], labels = [], icons = [], blocked = [], raf = 0, last = 0;
  const mobile = () => mobileQuery.matches;

  function addCircuit(points, phase, speed, shade = 'black') {
    const segments = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
    circuits.push({ points, segments, length: segments.reduce((sum, n) => sum + n, 0), phase, speed, shade });
  }

  function updateBlockedAreas() {
    // Protect readable content on every screen size; mobile keeps its existing padding.
    const selectors = [
      'header', 'footer', 'h1', 'h2', 'h3', 'h4', 'p', 'li',
      '.eyebrow', '.actions', '.social', '.stats', '.tags', '.method',
      '.hero figure', 'figure', 'figcaption', 'img', 'a', 'button',
      'input', 'select', 'textarea', 'label'
    ].concat(mobile() ? [] : ['article', 'table', 'pre', 'blockquote', '.contact .address']).join(',');
    const rects = [];
    document.querySelectorAll(selectors).forEach(el => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < -8 || r.top > height + 8) return;
      const pad = mobile() ? 7 : 20;
      const q = { left: Math.max(0, r.left - pad), top: Math.max(0, r.top - pad), right: Math.min(width, r.right + pad), bottom: Math.min(height, r.bottom + pad) };
      if (q.right > q.left && q.bottom > q.top) rects.push(q);
    });
    // Keep separate rectangles so narrow, genuine gaps remain available.
    blocked = rects;
  }

  function pointIsClear(x, y, margin = 0) {
    return !blocked.some(r => x + margin > r.left && x - margin < r.right && y + margin > r.top && y - margin < r.bottom);
  }

  function placeMobileIcons() {
    if (!mobile()) return;
    // Deterministic candidates; never paint icons over text or controls.
    const size = width <= 430 ? 21 : 25;
    const wanted = width <= 430 ? 1 : 2;
    icons = icons.filter(icon => pointIsClear(icon.x, icon.y, icon.size * .75 + 3));
    const candidates = [];
    for (let y = 34; y < height - 25; y += 30) {
      for (const fraction of [.5, .22, .78, .1, .9]) {
        candidates.push({ x: width * fraction, y });
      }
    }
    for (const p of candidates) {
      if (icons.length >= wanted) break;
      if (!pointIsClear(p.x, p.y, size * .75 + 3)) continue;
      if (icons.some(icon => Math.hypot(icon.x - p.x, icon.y - p.y) < 90)) continue;
      icons.push({ ...p, kind: iconKinds[Math.floor(p.y / 90) % iconKinds.length], phase: p.y * .01, size });
    }
  }

  function buildDesktop() {
    const stepX = 205, stepY = 172;
    const cols = Math.max(3, Math.ceil(width / stepX)), rows = Math.max(4, Math.ceil(height / stepY));
    for (let row = 0; row <= rows; row++) {
      const y = row * stepY + random(-18, 18);
      for (let col = 0; col <= cols; col++) {
        const x = col * stepX + random(-22, 22);
        const inTextCore = x > width * .27 && x < width * .73 && y > height * .16 && y < height * .8;
        if (inTextCore && Math.random() < .66) continue;
        const direction = Math.random() < .5 ? 1 : -1;
        const run = 29 * random(1.7, 3.2), rise = 29 * random(.8, 1.5), elbow = x + direction * run * .5;
        const endX = elbow + direction * rise, endY = y + rise;
        addCircuit([[x, y], [elbow, y], [endX, endY], [endX + direction * run * .48, endY]], Math.random(), random(.045, .085), Math.random() < .08 ? 'charcoal' : 'black');
        nodes.push({ x, y, terminal: Math.random() < .33 }, { x: endX, y: endY, terminal: Math.random() < .45 });
        if (Math.random() < .62) {
          const branchX = x + direction * run * random(.28, .72), branchY = y - rise * random(.8, 1.25);
          const diag = Math.min(Math.abs(branchY - y), run * .32), signY = branchY < y ? -1 : 1;
          addCircuit([[branchX, y], [branchX, y + signY * diag], [branchX + direction * diag, y + signY * diag], [branchX + direction * diag, branchY]], Math.random(), random(.035, .07), Math.random() < .08 ? 'charcoal' : 'black');
          nodes.push({ x: branchX, y, terminal: Math.random() < .35 });
        }
      }
    }
    const count = Math.max(4, Math.min(9, Math.round(width / 145)));
    for (let i = 0; i < count; i++) {
      const x = random(width * .08, width * .92), y = random(height * .1, height * .9);
      icons.push({ x, y, kind: iconKinds[i % iconKinds.length], phase: random(0, 6.28), size: random(40, 56) });
    }
    const labelCount = Math.max(12, Math.min(28, Math.round(width / 48)));
    for (let i = 0; i < labelCount; i++) labels.push({ x: random(8, width - 8), y: random(0, height), text: symbols[i % symbols.length], phase: random(0, 6.28) });
  }

  function buildMobile() {
    // Short 45-degree traces on alternating edges plus a few gap accents.
    const spacing = width <= 430 ? 150 : 170;
    for (let row = 0; row * spacing < height + 50; row++) {
      for (let side = 0; side < 2; side++) {
        const y = 20 + row * spacing + side * spacing * .48;
        if (y > height + 12) continue;
        const x = side ? width - 2 : 2, dir = side ? -1 : 1;
        const run = row % 2 ? 9 : 13, diagonal = 8;
        const endX = x + dir * (run + diagonal + 12);
        addCircuit([[x, y], [x + dir * run, y], [x + dir * (run + diagonal), y + diagonal], [endX, y + diagonal]], (row * .31 + side * .49) % 1, .16 + row % 3 * .025);
        nodes.push({ x, y, terminal: false }, { x: endX, y: y + diagonal, terminal: true });
      }
    }
    // Interior traces can appear only in open spaces after masking.
    for (let y = 110, i = 0; y < height - 20; y += 230, i++) {
      const x = width * (i % 2 ? .58 : .22);
      addCircuit([[x, y], [x + 24, y], [x + 36, y + 12], [x + 60, y + 12]], (i * .37) % 1, .11);
      nodes.push({ x: x + 60, y: y + 12, terminal: true });
    }
    for (let i = 0; i < 5; i++) labels.push({ x: width * [.08,.30,.72,.92,.5][i], y: height * (i + .5) / 5, text: symbols[i % symbols.length], phase: i });
    updateBlockedAreas();
    placeMobileIcons();
  }

  function resize() {
    if (mobile()) {
      const r = canvas.getBoundingClientRect();
      width = r.width || innerWidth; height = r.height || innerHeight;
    } else { width = innerWidth; height = innerHeight; }
    dpr = Math.min(devicePixelRatio || 1, mobile() ? 1.25 : 1.5);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    circuits = []; nodes = []; labels = []; icons = [];
    if (mobile()) buildMobile(); else { blocked = []; buildDesktop(); }
  }

  function drawNode(node) {
    if (!pointIsClear(node.x, node.y, mobile() ? 5 : 8)) return;
    const r = mobile() ? (node.terminal ? 2.8 : 1.6) : (node.terminal ? 4.2 : 2.4);
    ctx.beginPath(); ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
    if (node.terminal) {
      ctx.fillStyle = 'rgba(250,247,240,.95)'; ctx.fill();
      ctx.lineWidth = mobile() ? 1.05 : 1.65; ctx.strokeStyle = '#111111'; ctx.stroke();
      ctx.beginPath(); ctx.arc(node.x, node.y, mobile() ? .75 : 1.15, 0, Math.PI * 2); ctx.fillStyle = '#111111'; ctx.fill();
    } else { ctx.fillStyle = '#111111'; ctx.fill(); }
  }

  function drawCircuit(path, time) {
    ctx.beginPath(); ctx.moveTo(path.points[0][0], path.points[0][1]);
    for (let i = 1; i < path.points.length; i++) ctx.lineTo(path.points[i][0], path.points[i][1]);
    ctx.strokeStyle = path.shade === 'charcoal' ? '#343434' : '#111111';
    ctx.lineWidth = mobile() ? (width <= 430 ? .85 : 1) : 1.8;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();

    const distance = ((time * path.speed + path.phase) % 1) * path.length;
    let remaining = distance, index = 0;
    while (index < path.segments.length - 1 && remaining > path.segments[index]) remaining -= path.segments[index++];
    const a = path.points[index], b = path.points[index + 1], fraction = remaining / (path.segments[index] || 1);
    const x = a[0] + (b[0] - a[0]) * fraction, y = a[1] + (b[1] - a[1]) * fraction;
    const small = mobile(), radius = small ? 5 : 9;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, small ? 'rgba(0,102,255,.26)' : 'rgba(0,102,255,.38)');
    glow.addColorStop(1, 'rgba(0,102,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.beginPath();
    ctx.moveTo(small ? -3 : -12, 0); ctx.lineTo(small ? 1.5 : 3, 0);
    ctx.strokeStyle = small ? 'rgba(0,102,255,.65)' : 'rgba(0,102,255,.72)';
    ctx.lineWidth = small ? .9 : 2.1; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(small ? 1.5 : 3, 0, small ? .8 : 1.6, 0, Math.PI * 2); ctx.fillStyle = '#0066FF'; ctx.fill(); ctx.restore();
  }

  function drawIcon(icon, time) {
    const s = icon.size, x = icon.x + Math.sin(time * .2 + icon.phase) * (mobile() ? .5 : 3);
    const y = icon.y + Math.sin(time * .35 + icon.phase) * (mobile() ? .5 : 2.5);
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#111111'; ctx.lineWidth = mobile() ? 1 : 1.9;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    if (icon.kind === 'server') {
      const left = -s * .34, top = -s * .43, boxW = s * .68, boxH = s * .86;
      if (ctx.roundRect) ctx.roundRect(left, top, boxW, boxH, 3); else ctx.rect(left, top, boxW, boxH);
      for (const yy of [-s * .2, s * .08]) { ctx.moveTo(left + 3, yy); ctx.lineTo(left + boxW - 4, yy); }
    } else if (icon.kind === 'shield') {
      ctx.moveTo(0, -s * .46); ctx.lineTo(s * .34, -s * .31); ctx.lineTo(s * .29, s * .12);
      ctx.quadraticCurveTo(s * .19, s * .36, 0, s * .47); ctx.quadraticCurveTo(-s * .19, s * .36, -s * .29, s * .12);
      ctx.lineTo(-s * .34, -s * .31); ctx.closePath(); ctx.moveTo(-s * .15, 0); ctx.lineTo(-s * .04, s * .12); ctx.lineTo(s * .18, -s * .14);
    } else if (icon.kind === 'laptop') {
      if (ctx.roundRect) ctx.roundRect(-s * .37, -s * .30, s * .74, s * .53, 2); else ctx.rect(-s * .37, -s * .30, s * .74, s * .53);
      ctx.moveTo(-s * .48, s * .34); ctx.lineTo(s * .48, s * .34); ctx.lineTo(s * .37, s * .23);
      ctx.moveTo(-s * .2, -s * .1); ctx.lineTo(-s * .08, 0); ctx.lineTo(-s * .2, s * .1); ctx.moveTo(0, s * .1); ctx.lineTo(s * .2, s * .1);
    } else {
      const r = s * .10;
      [[0, 0], [-s * .31, -s * .28], [s * .31, -s * .28], [-s * .31, s * .3], [s * .31, s * .3]].forEach(([nx, ny]) => { ctx.moveTo(nx + r, ny); ctx.arc(nx, ny, r, 0, 6.28); });
      ctx.moveTo(-s * .22, -s * .22); ctx.lineTo(-s * .07, -s * .07); ctx.moveTo(s * .22, -s * .22); ctx.lineTo(s * .07, -s * .07);
      ctx.moveTo(-s * .22, s * .22); ctx.lineTo(-s * .07, s * .07); ctx.moveTo(s * .22, s * .22); ctx.lineTo(s * .07, s * .07);
    }
    ctx.stroke(); ctx.beginPath(); ctx.arc(s * .43, -s * .4, mobile() ? .9 : 2.1, 0, Math.PI * 2); ctx.fillStyle = '#0066FF'; ctx.fill(); ctx.restore();
  }

  function draw(ms) {
    raf = 0;
    if (motion.matches || document.hidden) return;
    raf = requestAnimationFrame(draw);
    const fpsGate = mobile() ? 40 : 33;
    if (ms - last < fpsGate) return;
    last = ms; const time = ms / 1000;
    ctx.clearRect(0, 0, width, height);
    updateBlockedAreas();
    if (mobile()) placeMobileIcons();
    ctx.save();
    // Keep dark circuitry visible in open spaces, but soften desktop motion.
    if (!mobile()) ctx.globalAlpha = .76;
    circuits.forEach(path => drawCircuit(path, time));
    nodes.forEach(drawNode);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    labels.forEach(label => {
      const y = ((label.y - time * (mobile() ? 3 : 5) + height) % height + height) % height;
      if (!pointIsClear(label.x, y, mobile() ? 22 : 36)) return;
      ctx.font = `${mobile() ? 10 : 16}px ui-monospace,SFMono-Regular,Menlo,monospace`;
      ctx.fillStyle = mobile() ? 'rgba(17,17,17,.38)' : (label.x > width * .28 && label.x < width * .72 ? 'rgba(17,17,17,.22)' : 'rgba(17,17,17,.48)');
      ctx.fillText(label.text, label.x, y);
    });
    icons.forEach(icon => { if (pointIsClear(icon.x, icon.y, icon.size * .7)) drawIcon(icon, time); });
    ctx.restore();
    // Clear all pixels over protected regions, including pulse glows and icons.
    blocked.forEach(r => ctx.clearRect(r.left, r.top, r.right - r.left, r.bottom - r.top));
  }

  function sync() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (!motion.matches && !document.hidden) raf = requestAnimationFrame(draw);
    else if (width && height) ctx.clearRect(0, 0, width, height);
  }

  resize(); sync();
  addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  mobileQuery.addEventListener('change', resize);
})();