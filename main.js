// main.js —— 入口模块：显式 import parser 与 renderer
import { parseTxt } from './parser.js';
import { createRenderer } from './renderer.js';

const DEFAULT_TXT = `# 平面直角坐标系，无网格无坐标轴
# circle(x,y,r,color,stroke_display,stroke_color,stroke_width);
# ring(x,y,r1,r2,color,stroke_display,stroke_color,stroke_width);  r1 < r2
# clr: none 或 不带#的3/6位十六进制RGB
circle(0,0,40,3a86ff,true,ffffff,2);
circle(60,30,25,none,true,ff006e,4);
circle(-60,-20,18,ffbe0b,false,none,1);
ring(0,0,50,70,00ffaa,true,ffffff,2);
ring(90,-40,10,20,none,true,ff006e,3);
`;

const canvas = document.getElementById('stage');
const fileInput = document.getElementById('file');
const hint = document.getElementById('hint');
const renderer = createRenderer(canvas);

function loadText(text, name) {
  const shapes = parseTxt(text);
  renderer.setShapes(shapes);
  hint.textContent = `${name || '内置示例'} · ${shapes.length} 个图元 · 滚轮缩放 / 拖拽平移`;
}

function readFile(f) {
  if (!f) return;
  f.text().then(t => loadText(t, f.name)).catch(err => {
    hint.textContent = '读取失败：' + err.message;
  });
}

// 滚轮以鼠标为中心缩放
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  renderer.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
}, { passive: false });

// 拖拽平移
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

document.body.addEventListener('dragover', e => e.preventDefault());
document.body.addEventListener('drop', e => {
  e.preventDefault();
  readFile(e.dataTransfer.files?.[0]);
});
hint.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => readFile(fileInput.files?.[0]));
window.addEventListener('resize', () => renderer.resize());

// 打开后自动渲染同目录 data.txt
fetch('./data.txt')
  .then(r => r.ok ? r.text() : Promise.reject())
  .then(t => loadText(t, 'data.txt'))
  .catch(() => loadText(DEFAULT_TXT, '内置示例'));

renderer.resize();
