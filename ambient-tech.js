(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches || !document.body) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'tech-ambient';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.tabIndex = -1;
  document.body.prepend(canvas);

  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  if (!ctx) { canvas.remove(); return; }

  const glyphs = ['01', '10', '001', '101', '{ }', '</>', 'λ', '∑', '↗'];
  let width = 0, height = 0, dpr = 1, frame = 0, last = 0;
  let nodes = [], motes = [], glyphMarks = [], circuits = [];
  let pointer = { x: -1000, y: -1000 };
  let running = true;

  const rand = (min, max) => min + Math.random() * (max - min);

  function makeCircuit(side, index, count) {
    const edgeBand = Math.min(150, width * 0.2);
    const startX = side === 'left' ? rand(8, edgeBand) : width - rand(8, edgeBand);
    const direction = side === 'left' ? 1 : -1;
    const y = ((index + 0.5) / count) * height + rand(-30, 30);
    const reach = rand(Math.min(140, width * 0.22), Math.min(330, width * 0.42));
    const points = [{ x: startX, y }];
    let x = startX, py = y;
    const segments = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < segments; i++) {
      x += direction * reach / segments * rand(.7, 1.3);
      points.push({ x: Math.max(4, Math.min(width - 4, x)), y: py });
      py += rand(-45, 45);
      points.push({ x: Math.max(4, Math.min(width - 4, x)), y: py });
    }
    return { points, side, phase: rand(0, Math.PI * 2), speed: rand(.045, .095), offset: rand(0, 1), width: rand(1, 1.5) };
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.max(22, Math.min(56, Math.round(width * height / 25000)));
    nodes = Array.from({ length: count }, (_, i) => ({
      x: (i / count) * width + rand(-22, 22), y: Math.random() * height,
      drift: rand(.08, .24), phase: rand(0, Math.PI * 2), size: rand(1.2, 2.1)
    }));
    motes = Array.from({ length: Math.max(24, Math.round(count * 1.1)) }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      vy: rand(.12, .38), phase: rand(0, Math.PI * 2), size: rand(.7, 1.7)
    }));
    glyphMarks = Array.from({ length: Math.max(18, Math.round(width / 52)) }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      text: glyphs[Math.floor(Math.random() * glyphs.length)],
      vy: rand(.12, .28), phase: rand(0, Math.PI * 2), alpha: rand(.30, .45),
      size: rand(15, 17), edge: Math.random()
    }));
    const pathsPerSide = Math.max(5, Math.min(11, Math.round(height / 115)));
    circuits = [];
    for (let i = 0; i < pathsPerSide; i++) {
      circuits.push(makeCircuit('left', i, pathsPerSide));
      circuits.push(makeCircuit('right', i, pathsPerSide));
    }
  }

  function drawCircuit(path, time) {
    const edgeAlpha = path.side === 'left' ? 1 : 1;
    const pulse = .25 + (Math.sin(time * .8 + path.phase) + 1) * .05;
    ctx.lineWidth = path.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(130,101,47,${pulse * edgeAlpha})`;
    ctx.beginPath();
    path.points.forEach((point, i) => i ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
    ctx.stroke();

    // Draw small junctions, plus a bright bead that travels along each segmented path.
    path.points.forEach((point, i) => {
      if (i % 2 !== 0) return;
      ctx.beginPath(); ctx.arc(point.x, point.y, 1.7, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(168,138,80,${.35 + (Math.sin(time + path.phase + i) + 1) * .08})`;
      ctx.fill();
    });
    const segmentCount = path.points.length - 1;
    const progress = (path.offset + time * path.speed) % 1;
    const scaled = progress * segmentCount;
    const segment = Math.floor(scaled);
    const fraction = scaled - segment;
    const a = path.points[segment], b = path.points[Math.min(segment + 1, segmentCount)];
    const x = a.x + (b.x - a.x) * fraction;
    const y = a.y + (b.y - a.y) * fraction;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 12);
    glow.addColorStop(0, 'rgba(196,167,101,.72)');
    glow.addColorStop(1, 'rgba(196,167,101,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 12, y - 12, 24, 24);
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(196,167,101,.8)'; ctx.fill();
  }

  function draw(time) {
    frame = 0;
    if (!running || document.hidden) return;
    if (time - last < 33) { frame = requestAnimationFrame(draw); return; }
    last = time;
    ctx.clearRect(0, 0, width, height);
    const t = time * .001;

    // Several staggered traces along both margins, with restrained network links.
    circuits.forEach(path => drawCircuit(path, t));
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i];
      p.y -= p.drift;
      if (p.y < -12) p.y = height + 12;
      const x = p.x + Math.sin(t * .22 + p.phase) * 9;
      const next = nodes[(i + 1) % nodes.length];
      const nx = next.x + Math.sin(t * .22 + next.phase) * 9;
      if (Math.abs(nx - x) < Math.max(130, width * .19) && Math.abs(next.y - p.y) < height * .25) {
        const alpha = .22 + (Math.sin(t * .8 + p.phase) + 1) * .055;
        ctx.strokeStyle = `rgba(130,101,47,${alpha})`;
        ctx.beginPath(); ctx.moveTo(x, p.y);
        const mid = (x + nx) / 2;
        ctx.lineTo(mid, p.y); ctx.lineTo(mid, next.y); ctx.lineTo(nx, next.y); ctx.stroke();
      }
      const alpha = .3 + (Math.sin(t + p.phase) + 1) * .06;
      ctx.beginPath(); ctx.arc(x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(168,138,80,${alpha})`; ctx.fill();
    }

    // Floating code is intentionally more visible near the edges; CSS fades the center.
    ctx.textBaseline = 'middle';
    glyphMarks.forEach(g => {
      g.y -= g.vy;
      if (g.y < -22) { g.y = height + 18; g.x = Math.random() * width; }
      const edgeDistance = Math.min(g.x, width - g.x) / Math.max(1, width * .35);
      const edgeBoost = 1 - Math.min(1, edgeDistance) * .28;
      const alpha = Math.min(.45, (g.alpha + (Math.sin(t * .6 + g.phase) + 1) * .025) * edgeBoost);
      ctx.font = `${g.size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillStyle = `rgba(130,101,47,${alpha})`;
      ctx.fillText(g.text, g.x, g.y);
    });

    motes.forEach(m => {
      m.y -= m.vy;
      m.x += Math.sin(t * .4 + m.phase) * .14;
      if (m.y < -8) { m.y = height + 8; m.x = Math.random() * width; }
      const alpha = .2 + (Math.sin(t + m.phase) + 1) * .09;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(196,167,101,${alpha})`; ctx.fill();
    });

    if (pointer.x >= 0) {
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 115);
      halo.addColorStop(0, 'rgba(196,167,101,.09)');
      halo.addColorStop(1, 'rgba(196,167,101,0)');
      ctx.fillStyle = halo; ctx.fillRect(pointer.x - 115, pointer.y - 115, 230, 230);
    }
    frame = requestAnimationFrame(draw);
  }

  function start() {
    if (!running && !reduceMotion.matches && !document.hidden) {
      running = true;
      last = 0;
      frame = requestAnimationFrame(draw);
    }
  }
  function stop() {
    running = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    ctx.clearRect(0, 0, width, height);
  }

  resize();
  frame = requestAnimationFrame(draw);
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  window.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1000; }, { passive: true });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  reduceMotion.addEventListener?.('change', e => e.matches ? stop() : start());
})();
