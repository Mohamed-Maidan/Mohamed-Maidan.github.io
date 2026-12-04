(() => {
  'use strict';
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  document.getElementById('tech-ambient')?.remove();
  const canvas = document.createElement('canvas');
  canvas.id = 'tech-ambient';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }
  let w, h, tracks = [], marks = [], raf = 0, last = 0;
  const code = ['01', '10', '{ }', '</>', '1010', '0xFF', 'TCP/IP'];
  function resize() {
    w = innerWidth; h = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const reach = Math.min(w * (w < 650 ? .085 : .13), 175);
    const count = Math.max(6, Math.min(12, Math.floor(h / 75)));
    tracks = []; marks = [];
    for (let side = 0; side < 2; side++) {
      const X = x => side ? w - x : x;
      for (let i = 0; i < count; i++) {
        const y = (i + .35) * h / count;
        const depth = reach * (.45 + (i % 4) * .16);
        const bend = Math.min(22, depth * .35);
        const points = [[X(0),y],[X(depth*.35),y],[X(depth*.35+bend),y+bend],[X(depth),y+bend]];
        const lengths = points.slice(1).map((p,j)=>Math.hypot(p[0]-points[j][0],p[1]-points[j][1]));
        tracks.push({points,lengths,total:lengths.reduce((a,b)=>a+b,0),phase:(i*.271+side*.43)%1});
      }
      for(let i=0;i<5;i++) marks.push({x:X(reach*.62),y:i*h/5,side,text:code[(i+side*3)%code.length]});
    }
  }
  function draw(ms) {
    raf = 0;
    if (preference.matches || document.hidden) return;
    raf = requestAnimationFrame(draw);
    if(ms-last < 30) return;
    last=ms;
    const t=ms/1000;
    ctx.clearRect(0,0,w,h);
    for(const tr of tracks){
      const p=tr.points;
      ctx.lineWidth= w<650 ? 1 : 1.4;
      ctx.strokeStyle='rgba(151,111,39,0.47)';
      ctx.beginPath();ctx.moveTo(...p[0]);p.slice(1).forEach(pt=>ctx.lineTo(...pt));ctx.stroke();
      const end=p[p.length-1];
      ctx.beginPath();ctx.arc(...end,2.6,0,Math.PI*2);ctx.stroke();
      let distance=((t*.19+tr.phase)%1)*tr.total;
      let j=0;
      while(j<tr.lengths.length-1 && distance>tr.lengths[j]){distance-=tr.lengths[j];j++;}
      const f=distance/(tr.lengths[j]||1);
      const x=p[j][0]+(p[j+1][0]-p[j][0])*f,y=p[j][1]+(p[j+1][1]-p[j][1])*f;
      const glow=ctx.createRadialGradient(x,y,0,x,y,9);
      glow.addColorStop(0,'rgba(192,139,34,.55)');glow.addColorStop(1,'rgba(192,139,34,0)');
      ctx.fillStyle=glow;ctx.fillRect(x-9,y-9,18,18);
      ctx.fillStyle='#a47725';ctx.beginPath();ctx.arc(x,y,2.3,0,Math.PI*2);ctx.fill();
    }
    ctx.font=`${w<650?11:15}px ui-monospace, monospace`;
    for(const g of marks){
      ctx.textAlign=g.side?'right':'left';
      ctx.fillStyle=`rgba(135,97,31,${.44+.13*Math.sin(t*.8+g.y)})`;
      ctx.fillText(g.text,g.x,((g.y-t*8)%h+h)%h);
    }
  }
  function sync(){
    if(raf)cancelAnimationFrame(raf);raf=0;
    if(!preference.matches&&!document.hidden)raf=requestAnimationFrame(draw);
    else ctx.clearRect(0,0,w,h);
  }
  resize();sync();
  addEventListener('resize',resize,{passive:true});
  document.addEventListener('visibilitychange',sync);
  preference.addEventListener('change',sync);
})();
