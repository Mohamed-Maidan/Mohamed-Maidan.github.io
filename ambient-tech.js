(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'tech-ambient';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.tabIndex = -1;
  document.body.prepend(canvas);

  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  if (!ctx) { canvas.remove(); return; }

  const palette = ['#82652f', '#a88a50', '#c4a765'];
  const glyphs = ['01', '10', '{ }', '</>', 'λ', '∑', '↗'];
  let width = 0, height = 0, dpr = 1, frame = 0, last = 0;
  let nodes = [], motes = [], glyphMarks = [];
  let pointer = { x: -1000, y: -1000 };
  let running = true;

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = w; height = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(12, Math.min(34, Math.round(w * h / 42000)));
    nodes = Array.from({ length: count }, (_, i) => ({
      x: (i / count) * w + (Math.random() - .5) * 70,
      y: Math.random() * h,
      drift: .08 + Math.random() * .18,
      phase: Math.random() * Math.PI * 2,
      size: 1.1 + Math.random() * 1.2
    }));
    motes = Array.from({ length: Math.max(10, Math.round(count * .65)) }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vy: .12 + Math.random() * .32, phase: Math.random() * 6.28,
      size: .6 + Math.random() * 1.3
    }));
    glyphMarks = Array.from({ length: Math.max(6, Math.round(w / 180)) }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      text: glyphs[Math.floor(Math.random() * glyphs.length)],
      vy: .12 + Math.random() * .22, phase: Math.random() * 6.28,
      alpha: .09 + Math.random() * .08
    }));
  }

  function draw(time) {
    frame = 0;
    if (!running || document.hidden) return;
    if (time - last < 45) { frame = requestAnimationFrame(draw); return; }
    last = time;
    ctx.clearRect(0, 0, width, height);
    const t = time * .001;

    // Fine, broken circuit paths drift slowly across the paper.
    ctx.lineWidth = 1;
    nodes.forEach((p, i) => {
      p.y -= p.drift;
      if (p.y < -20) p.y = height + 20;
      const x = p.x + Math.sin(t * .22 + p.phase) * 8;
      const pulse = .07 + (Math.sin(t * .8 + p.phase) + 1) * .035;
      const next = nodes[(i + 1) % nodes.length];
      const nx = next.x + Math.sin(t * .22 + next.phase) * 8;
      const ny = next.y;
      if (Math.abs(nx - x) < Math.max(180, width * .23) && Math.abs(ny - p.y) < height * .32) {
        ctx.strokeStyle = `rgba(130,101,47,${pulse * .46})`;
        ctx.beginPath(); ctx.moveTo(x, p.y);
        const mid = (x + nx) / 2;
        ctx.lineTo(mid, p.y); ctx.lineTo(mid, ny); ctx.lineTo(nx, ny); ctx.stroke();
      }
      ctx.fillStyle = `rgba(168,138,80,${pulse + .05})`;
      ctx.beginPath(); ctx.arc(x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, p.y, p.size * 3.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(196,167,101,${pulse * .12})`; ctx.fill();
    });

    // Quiet binary/code marks and fine floating lights.
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    glyphMarks.forEach(g => {
      g.y -= g.vy;
      if (g.y < -24) { g.y = height + 20; g.x = Math.random() * width; }
      const glow = g.alpha + (Math.sin(t * .55 + g.phase) + 1) * .025;
      ctx.fillStyle = `rgba(130,101,47,${glow})`;
      ctx.fillText(g.text, g.x, g.y);
    });
    motes.forEach(m => {
      m.y -= m.vy;
      m.x += Math.sin(t * .4 + m.phase) * .12;
      if (m.y < -8) { m.y = height + 8; m.x = Math.random() * width; }
      const glow = .12 + (Math.sin(t + m.phase) + 1) * .08;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(196,167,101,${glow})`; ctx.fill();
    });

    // Pointer proximity adds a restrained warm glimmer without capturing input.
    if (pointer.x >= 0) {
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 115);
      halo.addColorStop(0, 'rgba(196,167,101,.065)');
      halo.addColorStop(1, 'rgba(196,167,101,0)');
      ctx.fillStyle = halo; ctx.fillRect(pointer.x - 115, pointer.y - 115, 230, 230);
    }
    frame = requestAnimationFrame(draw);
  }

  function start() { if (!running && !reduceMotion.matches) { running = true; frame = requestAnimationFrame(draw); } }
  function stop() { running = false; if (frame) cancelAnimationFrame(frame); frame = 0; }
  resize();
  frame = requestAnimationFrame(draw);
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  window.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1000; }, { passive: true });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  reduceMotion.addEventListener?.('change', e => e.matches ? stop() : start());
})();
