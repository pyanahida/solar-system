// main.js — entry module: imports parser and renderer explicitly
import { parseTxt } from './parser.js';
import { createRenderer } from './renderer.js';

const DEFAULT_TXT = `# Cartesian plane, no grid, no axes
# circle(x,y,r,color,stroke_display,stroke_color,stroke_width);
# ring(x,y,r1,r2,color,stroke_display,stroke_color,stroke_width);  r1 < r2
# clr: none or 3/6-digit hex RGB without #
circle(0,0,40,3a86ff,true,ffffff,2);
circle(60,30,25,none,true,ff006e,4);
circle(-60,-20,18,ffbe0b,false,none,1);
ring(0,0,50,70,00ffaa,true,ffffff,2);
ring(90,-40,10,20,none,true,ff006e,3);
`;

const canvas = document.getElementById('stage');
const hint = document.getElementById('hint');
const renderer = createRenderer(canvas);

function loadText(text, name) {
  const shapes = parseTxt(text);
  renderer.setShapes(shapes);
  hint.textContent = `${name || 'built-in sample'} · ${shapes.length} shapes · Wheel / pinch / +/- to zoom · Drag to pan`;
}

fetch('./data.txt')
  .then(r => r.ok ? r.text() : Promise.reject())
  .then(t => loadText(t, 'data.txt'))
  .catch(() => loadText(DEFAULT_TXT, 'built-in sample'));

// Wheel zoom centered at cursor
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  renderer.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
}, { passive: false });

// +/- buttons: zoom around viewport center
document.getElementById('zoom-in').addEventListener('click', () => {
  renderer.zoomAt(innerWidth / 2, innerHeight / 2, 1.25);
});
document.getElementById('zoom-out').addEventListener('click', () => {
  renderer.zoomAt(innerWidth / 2, innerHeight / 2, 0.8);
});

// Pointer: single drag pan, two-finger pinch zoom + pan
let dragging = false, lastX = 0, lastY = 0;
const activePointers = new Map();
let pinchDist = 0, pinchMidX = 0, pinchMidY = 0;

function twoFingerState() {
  const [a, b] = [...activePointers.values()];
  return {
    dist: Math.hypot(a.x - b.x, a.y - b.y),
    mx: (a.x + b.x) / 2,
    my: (a.y + b.y) / 2,
  };
}

canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 1) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  } else if (activePointers.size === 2) {
    dragging = false;
    const s = twoFingerState();
    pinchDist = s.dist;
    pinchMidX = s.mx;
    pinchMidY = s.my;
  }
});

canvas.addEventListener('pointermove', e => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size >= 2) {
    const s = twoFingerState();
    if (pinchDist > 0 && s.dist > 0) {
      renderer.panBy(s.mx - pinchMidX, s.my - pinchMidY);
      renderer.zoomAt(s.mx, s.my, s.dist / pinchDist);
    }
    pinchDist = s.dist;
    pinchMidX = s.mx;
    pinchMidY = s.my;
    return;
  }
  if (dragging) {
    renderer.panBy(e.clientX - lastX, e.clientY - lastY);
    lastX = e.clientX;
    lastY = e.clientY;
  }
});

function endPointer(e) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) pinchDist = 0;
  if (activePointers.size === 1) {
    const [p] = [...activePointers.values()];
    dragging = true;
    lastX = p.x;
    lastY = p.y;
  } else {
    dragging = false;
  }
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

window.addEventListener('resize', () => renderer.resize());
renderer.resize();
