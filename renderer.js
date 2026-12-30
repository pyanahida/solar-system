// renderer.js — view transform and drawing module (exported for main.js import)

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let shapes = [];
  let view = { scale: 1, ox: 0, oy: 0 }; // world -> screen: sx = x*scale + ox, sy = -y*scale + oy
  let dpr = window.devicePixelRatio || 1;

  const sx = x => x * view.scale + view.ox;
  const sy = y => -y * view.scale + view.oy;

  function resize() {
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
    render();
  }

  function fitView() {
    if (!shapes.length) {
      view = { scale: 1, ox: innerWidth / 2, oy: innerHeight / 2 };
      return;
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const acc = (x, y) => {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    };
    for (const s of shapes) {
      if (s.type === 'circle') {
        const r = Math.abs(s.r);
        acc(s.cx - r, s.cy - r);
        acc(s.cx + r, s.cy + r);
      } else if (s.type === 'ring') {
        acc(s.cx - s.r2, s.cy - s.r2);
        acc(s.cx + s.r2, s.cy + s.r2);
      }
    }
    const w = Math.max(maxX - minX, 1e-6);
    const h = Math.max(maxY - minY, 1e-6);
    const pad = 40;
    const scale = Math.min((innerWidth - pad * 2) / w, (innerHeight - pad * 2) / h);
    view.scale = scale > 0 && isFinite(scale) ? scale : 1;
    view.ox = innerWidth / 2 - ((minX + maxX) / 2) * view.scale;
    view.oy = innerHeight / 2 + ((minY + maxY) / 2) * view.scale;
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const s of shapes) {
      const cx = sx(s.cx), cy = sy(s.cy);
      ctx.beginPath();
      if (s.type === 'circle') {
        const r = Math.abs(s.r) * view.scale;
        ctx.moveTo(cx + r, cy);
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
      } else if (s.type === 'ring') {
        const r1 = s.r1 * view.scale;
        const r2 = s.r2 * view.scale;
        ctx.moveTo(cx + r1, cy);
        ctx.arc(cx, cy, r1, 0, Math.PI * 2);
        ctx.moveTo(cx + r2, cy);
        ctx.arc(cx, cy, r2, 0, Math.PI * 2);
      } else {
        continue;
      }
      if (s.fill) {
        ctx.fillStyle = s.fill;
        ctx.fill(s.type === 'ring' ? 'evenodd' : 'nonzero');
      }
      if (s.strokeDisplay && s.strokeColor && s.strokeWidth > 0) {
        ctx.strokeStyle = s.strokeColor;
        // strokeWidth is in screen pixels, independent of view.scale
        ctx.lineWidth = s.strokeWidth;
        ctx.stroke();
      }
    }
  }

  function zoomAt(mx, my, factor) {
    const wx = (mx - view.ox) / view.scale;
    const wy = (view.oy - my) / view.scale;
    view.scale *= factor;
    view.ox = mx - wx * view.scale;
    view.oy = my + wy * view.scale;
    render();
  }

  function panBy(dx, dy) {
    view.ox += dx;
    view.oy += dy;
    render();
  }

  return {
    setShapes(list) { shapes = list; fitView(); render(); },
    resize, fitView, render, zoomAt, panBy,
    get view() { return view; },
  };
}
