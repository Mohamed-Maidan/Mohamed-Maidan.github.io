(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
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
  let width = 0, height = 0, dpr = 1, circuits = [], nodes = [], labels = [], icons = [], raf = 0, last = 0;

  function addCircuit(points, phase, speed, shade = 'black', pulse = true) {
    const segments = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
    circuits.push({ points, segments, length: segments.reduce((sum, n) => sum + n, 0), phase, speed, shade, pulse });
  }

  // Deliberately orthogonal horizontal traces, with clean 45-degree branches.
  function buildCircuit(x, y, direction, scale, phase) {
    const sign = direction < 0 ? -1 : 1;
    const run = scale * random(1.7, 3.2);
    const rise = scale * random(.8, 1.5);
    const elbow = x + sign * run * .5;
    const diagonalEndX = elbow + sign * rise;
    const diagonalEndY = y + rise;
    addCircuit([[x, y], [elbow, y], [diagonalEndX, diagonalEndY], [diagonalEndX + sign * run * .48, diagonalEndY]], phase, random(.045, .085), Math.random() < .08 ? 'charcoal' : 'black');
    nodes.push({ x, y, terminal: Math.random() < .33 });
    nodes.push({ x: diagonalEndX, y: diagonalEndY, terminal: Math.random() < .45 });
    if (Math.random() < .62) {
      const branchX = x + sign * run * random(.28, .72);
      const branchY = y - rise * random(.8, 1.25);
      // All branch diagonals are true 45-degree segments.
      const diag = Math.min(Math.abs(branchY - y), run * .32);
      const dir = branchY < y ? -1 : 1;
      addCircuit([[branchX, y], [branchX, y + dir * diag], [branchX + sign * diag, y + dir * diag], [branchX + sign * diag, branchY]], phase + random(.15, .8), random(.035, .07), Math.random() < .08 ? 'charcoal' : 'black');
      nodes.push({ x: branchX, y, terminal: Math.random() < .35 });
    }
  }

  function resize() {
    width = innerWidth; height = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    circuits = []; nodes = []; labels = []; icons = [];

    const stepX = width < 600 ? 155 : 205;
    const stepY = width < 600 ? 145 : 172;
    const cols = Math.max(3, Math.ceil(width / stepX));
    const rows = Math.max(4, Math.ceil(height / stepY));
    for (let row = 0; row <= rows; row++) {
      const y = row * stepY + random(-18, 18);
      // Keep center clear-ish while retaining a few discreet paths beneath hero copy.
      for (let col = 0; col <= cols; col++) {
        const x = col * stepX + random(-22, 22);
        const inTextCore = x > width * .27 && x < width * .73 && y > height * .16 && y < height * .8;
        if (inTextCore && Math.random() < .66) continue;
        buildCircuit(x, y, Math.random() < .5 ? 1 : -1, width < 600 ? 22 : 29, Math.random());
      }
    }

    // Bold, readable iconography placed across the full viewport, with more
    // placements in the portrait gap and open margins than directly over copy.
    const iconCount = Math.max(4, Math.min(9, Math.round(width / 145)));
    for (let i = 0; i < iconCount; i++) {
      const zones = [
        [width * .08, height * .12, width * .92, height * .88],
        [width * .56, height * .1, width * .92, height * .9],
        [width * .08, height * .12, width * .46, height * .9]
      ];
      const zone = zones[i % zones.length];
      icons.push({ x: random(zone[0], zone[2]), y: random(zone[1], zone[3]), kind: iconKinds[i % iconKinds.length], phase: random(0, 6.28), size: width < 600 ? 30 : random(40, 56) });
    }
    const count = Math.max(12, Math.min(28, Math.round(width / 48)));
    for (let i = 0; i < count; i++) labels.push({ x: random(8, width - 8), y: random(0, height), text: symbols[i % symbols.length], phase: random(0, 6.28) });
  }

  function drawNode(node, t) {
    const r = node.terminal ? 4.2 : 2.4;
    ctx.beginPath(); ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
    if (node.terminal) {
      ctx.fillStyle = 'rgba(250,247,240,.92)'; ctx.fill();
      ctx.lineWidth = 1.65; ctx.strokeStyle = '#111111'; ctx.stroke();
      ctx.beginPath(); ctx.arc(node.x, node.y, 1.15, 0, Math.PI * 2); ctx.fillStyle = '#111111'; ctx.fill();
    } else {
      ctx.fillStyle = '#111111'; ctx.fill();
    }
  }

  function drawCircuit(path, t) {
    const color = path.shade === 'charcoal' ? '#343434' : '#111111';
    ctx.beginPath(); ctx.moveTo(path.points[0][0], path.points[0][1]);
    for (let i = 1; i < path.points.length; i++) ctx.lineTo(path.points[i][0], path.points[i][1]);
    ctx.strokeStyle = color; ctx.lineWidth = width < 600 ? 1.5 : 1.8;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();

    // Short, bright blue dash with a soft trailing glow follows each trace.
    const distance = ((t * path.speed + path.phase) % 1) * path.length;
    let rem = distance, index = 0;
    while (index < path.segments.length - 1 && rem > path.segments[index]) rem -= path.segments[index++];
    const a = path.points[index], b = path.points[index + 1];
    const fraction = rem / (path.segments[index] || 1);
    const x = a[0] + (b[0] - a[0]) * fraction, y = a[1] + (b[1] - a[1]) * fraction;
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 13);
    glow.addColorStop(0, 'rgba(0,102,255,.55)'); glow.addColorStop(1, 'rgba(0,102,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 14, y - 14, 28, 28);
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(3, 0);
    ctx.strokeStyle = 'rgba(0,102,255,.9)'; ctx.lineWidth = 2.1; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(3, 0, 1.6, 0, Math.PI * 2); ctx.fillStyle = '#0066FF'; ctx.fill(); ctx.restore();
  }

  function drawIcon(icon, t) {
    const bob = Math.sin(t * .35 + icon.phase) * 2.5;
    const s = icon.size, x = icon.x + Math.sin(t * .2 + icon.phase) * 3, y = icon.y + bob;
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#111111'; ctx.lineWidth = width < 600 ? 1.6 : 1.9;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    if (icon.kind === 'server') {
      const left = -s * .34, top = -s * .43, boxW = s * .68, boxH = s * .86;
      ctx.roundRect(left, top, boxW, boxH, 3);
      for (const yy of [-s * .2, s * .08]) { ctx.moveTo(left + 5, yy); ctx.lineTo(left + boxW - 5, yy); ctx.moveTo(left + boxW - 8, yy - 3); ctx.arc(left + boxW - 8, yy - 3, 1.3, 0, 6.28); }
    } else if (icon.kind === 'shield') {
      ctx.moveTo(0, -s * .46); ctx.lineTo(s * .34, -s * .31); ctx.lineTo(s * .29, s * .12);
      ctx.quadraticCurveTo(s * .19, s * .36, 0, s * .47); ctx.quadraticCurveTo(-s * .19, s * .36, -s * .29, s * .12);
      ctx.lineTo(-s * .34, -s * .31); ctx.closePath();
      ctx.moveTo(-s * .15, 0); ctx.lineTo(-s * .04, s * .12); ctx.lineTo(s * .18, -s * .14);
    } else if (icon.kind === 'laptop') {
      ctx.roundRect(-s * .37, -s * .30, s * .74, s * .53, 3);
      ctx.moveTo(-s * .48, s * .34); ctx.lineTo(s * .48, s * .34); ctx.lineTo(s * .37, s * .23); ctx.moveTo(-s * .2, -s * .1); ctx.lineTo(-s * .08, 0); ctx.lineTo(-s * .2, s * .1);
      ctx.moveTo(0, s * .1); ctx.lineTo(s * .2, s * .1);
    } else {
      const r = s * .10;
      [[0, 0], [-s * .31, -s * .28], [s * .31, -s * .28], [-s * .31, s * .3], [s * .31, s * .3]].forEach(([nx, ny]) => { ctx.moveTo(nx + r, ny); ctx.arc(nx, ny, r, 0, 6.28); });
      ctx.moveTo(-s * .22, -s * .22); ctx.lineTo(-s * .07, -s * .07); ctx.moveTo(s * .22, -s * .22); ctx.lineTo(s * .07, -s * .07);
      ctx.moveTo(-s * .22, s * .22); ctx.lineTo(-s * .07, s * .07); ctx.moveTo(s * .22, s * .22); ctx.lineTo(s * .07, s * .07);
    }
    ctx.stroke();
    // Small blue status LED, consistent with the restrained 5% accent palette.
    ctx.beginPath(); ctx.arc(s * .43, -s * .4, 2.1, 0, Math.PI * 2); ctx.fillStyle = '#0066FF'; ctx.fill();
    ctx.restore();
  }

  function draw(ms) {
    raf = 0;
    if (motion.matches || document.hidden) return;
    raf = requestAnimationFrame(draw);
    if (ms - last < 33) return;
    last = ms; const time = ms / 1000;
    ctx.clearRect(0, 0, width, height);
    circuits.forEach(path => drawCircuit(path, time));
    nodes.forEach(node => drawNode(node, time));
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    labels.forEach(label => {
      const y = ((label.y - time * 5 + height) % height + height) % height;
      const center = label.x > width * .28 && label.x < width * .72;
      ctx.font = `${width < 600 ? 13 : 16}px ui-monospace,SFMono-Regular,Menlo,monospace`;
      ctx.fillStyle = center ? 'rgba(17,17,17,.22)' : 'rgba(17,17,17,.48)';
      ctx.fillText(label.text, label.x, y);
    });
    icons.forEach(icon => drawIcon(icon, time));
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
})();
