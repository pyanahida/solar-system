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
  hint.textContent = `${name || 'built-in sample'} · ${shapes.length} shapes · Wheel to zoom / Drag to pan`;
}

// Wheel zoom centered at cursor
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  renderer.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
}, { passive: false });

// Drag to pan
let dragging = false, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', e => {
  dragging = true; lastX = e.clientX; lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  renderer.panBy(e.clientX - lastX, e.clientY - lastY);
  lastX = e.clientX; lastY = e.clientY;
});
canvas.addEventListener('pointerup', () => dragging = false);
canvas.addEventListener('pointercancel', () => dragging = false);

window.addEventListener('resize', () => renderer.resize());

// Auto-render ./data.txt on load
fetch('./data.txt')
  .then(r => r.ok ? r.text() : Promise.reject())
  .then(t => loadText(t, 'data.txt'))
  .catch(() => loadText(DEFAULT_TXT, 'built-in sample'));

renderer.resize();
