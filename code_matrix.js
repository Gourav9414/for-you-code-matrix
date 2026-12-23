[Reading 150 lines from start (total: 150 lines, 0 remaining)]

const canvas = document.getElementById("codeCanvas");
const ctx = canvas.getContext("2d");

const sets = {
  code: " .:;=+*#%@<>[]{}()/\\|!?01",
  ascii: " .:-=+*#%@",
  matrix: " .ｦｱｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ012345789",
  hearts: " .·∘+*♡♥✦"
};

const charsetSelect = document.getElementById("charsetSelect");
const colorSelect = document.getElementById("colorSelect");
const colsRange = document.getElementById("colsRange");
const replayBtn = document.getElementById("replayBtn");
const songBtn = document.getElementById("songBtn");
const photoInput = document.getElementById("photoInput");
const bgAudio = document.getElementById("bgAudio");

const offCanvas = document.createElement("canvas");
const offCtx = offCanvas.getContext("2d", { willReadFrequently: true });

let grid = [];
let cols = Number(colsRange.value);
let rows = 100;
let startTime = performance.now();
let imgEl = new Image();
let isPlaying = false;

function buildGrid() {
  if (!imgEl.complete || !imgEl.naturalWidth) return;
  cols = Number(colsRange.value);
  const aspect = imgEl.naturalHeight / imgEl.naturalWidth;
  rows = Math.max(40, Math.round(cols * aspect * 0.56));

  offCanvas.width = cols;
  offCanvas.height = rows;
  offCtx.clearRect(0, 0, cols, rows);
  offCtx.drawImage(imgEl, 0, 0, cols, rows);
  const data = offCtx.getImageData(0, 0, cols, rows).data;

  const chars = sets[charsetSelect.value] || sets.code;
  grid = [];
  let minL = 255, maxL = 0;
  const lumas = new Float32Array(cols * rows);

  for (let i = 0; i < cols * rows; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    lumas[i] = l;
    if (l < minL) minL = l;
    if (l > maxL) maxL = l;
  }
  const span = Math.max(1, maxL - minL);

  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const norm = Math.min(1, Math.max(0, (lumas[i] - minL) / span));
      const ci = Math.min(chars.length - 1, Math.floor(norm * chars.length));
      const pr = data[i * 4], pg = data[i * 4 + 1], pb = data[i * 4 + 2];
      const hash = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
      const delay = Math.min(0.99, (hash - Math.floor(hash)) * 0.72 + (r / rows) * 0.28);
      row.push({ ch: chars[ci], norm, r: pr, g: pg, b: pb, delay });
    }
    grid.push(row);
  }

  const fontSize = Math.max(6, Math.floor(960 / cols / 0.62));
  canvas.width = 960;
  canvas.height = Math.min(1680, Math.max(540, Math.round(rows * fontSize * 1.05)));
}

function cellColor(cell, t) {
  const mode = colorSelect.value;
  const flicker = 0.92 + 0.08 * Math.sin(t * 2.2 + cell.delay * 18);
  const v = Math.min(1, (0.18 + cell.norm * 0.88) * flicker);
  if (mode === "cyan") return `rgba(${Math.round(60 * v)}, ${Math.round(235 * v)}, ${Math.round(255 * v)}, ${0.25 + v * 0.75})`;
  if (mode === "mono") { const g = Math.round(235 * v); return `rgba(${g}, ${g}, ${g}, ${0.25 + v * 0.75})`; }
  if (mode === "truecolor") {
    return `rgba(${Math.min(255, Math.round(cell.r * 1.18))}, ${Math.min(255, Math.round(cell.g * 1.18))}, ${Math.min(255, Math.round(cell.b * 1.18))}, ${0.3 + v * 0.7})`;
  }
  const rr = Math.min(255, Math.round((255 * 0.65 + cell.norm * 95) * flicker));
  const gg = Math.min(255, Math.round((140 + cell.norm * 105) * flicker));
  const bb = Math.min(255, Math.round((175 + cell.norm * 65) * flicker));
  return `rgba(${rr}, ${gg}, ${bb}, ${0.2 + v * 0.8})`;
}

function render(now) {
  const elapsed = (now - startTime) / 1000;
  const reveal = Math.min(1, elapsed / 4.2);

  ctx.fillStyle = "#03050a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (grid.length) {
    const cellW = canvas.width / cols;
    const cellH = canvas.height / rows;
    const fontSize = Math.max(6, Math.floor(cellH * 0.96));
    ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textBaseline = "top";
    const chars = sets[charsetSelect.value] || sets.code;

    for (let r = 0; r < rows; r++) {
      const y = r * cellH;
      const row = grid[r];
      for (let c = 0; c < cols; c++) {
        const cell = row[c];
        if (cell.norm < 0.05) continue;
        if (reveal < cell.delay) {
          if (reveal > cell.delay - 0.14 && ((r + c) % 7 === 0)) {
            ctx.fillStyle = "rgba(255, 92, 168, 0.45)";
            ctx.fillText(chars[(r * 13 + c + Math.floor(elapsed * 24)) % chars.length], c * cellW, y);
          }
          continue;
        }
        ctx.fillStyle = cellColor(cell, elapsed);
        ctx.fillText(cell.ch, c * cellW, y);
      }
    }
  }
  requestAnimationFrame(render);
}

charsetSelect.addEventListener("change", buildGrid);
colorSelect.addEventListener("change", () => {});
colsRange.addEventListener("input", buildGrid);
replayBtn.addEventListener("click", () => { startTime = performance.now(); });
songBtn.addEventListener("click", async () => {
  if (!isPlaying) {
    try { await bgAudio.play(); isPlaying = true; songBtn.textContent = "Pause Song"; } catch {}
  } else {
    bgAudio.pause(); isPlaying = false; songBtn.textContent = "Play Song";
  }
});
photoInput.addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    imgEl = new Image();
    imgEl.onload = () => { buildGrid(); startTime = performance.now(); };
    imgEl.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

imgEl.onload = () => { buildGrid(); startTime = performance.now(); };
imgEl.src = "./crush.jpg";
requestAnimationFrame(render);