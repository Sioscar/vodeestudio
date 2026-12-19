const ASCII_CHARS = " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";

export function createAsciiAtlas(THREE) {
  const chars = ASCII_CHARS;
  const cols = 16;
  const rows = Math.ceil(chars.length / cols);
  const cell = 64;
  const canvas = document.createElement("canvas");
  canvas.width = cols * cell;
  canvas.height = rows * cell;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.font = `700 ${Math.floor(cell * 0.78)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < chars.length; i++) {
    const x = (i % cols) * cell + cell * 0.5;
    const y = Math.floor(i / cols) * cell + cell * 0.54;
    ctx.fillText(chars[i], x, y);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  texture.userData = { cols, rows, count: chars.length, cell };
  return texture;
}

function drawWindow(ctx, x, y, w, h, title) {
  ctx.fillStyle = "#c0c0c0";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#000080";
  ctx.fillRect(x + 3, y + 3, w - 6, 22);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 13px Tahoma, sans-serif";
  ctx.fillText(title, x + 10, y + 19);
  ctx.fillStyle = "#c0c0c0";
  ctx.fillRect(x + w - 22, y + 6, 16, 14);
  ctx.strokeStyle = "#fff";
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = "#808080";
  ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
}

function drawChecker(ctx, x, y, size, n, a, b) {
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = (i + j) % 2 === 0 ? a : b;
      ctx.fillRect(x + i * size, y + j * size, size, size);
    }
  }
}

function drawHalftone(ctx, x, y, w, h) {
  ctx.fillStyle = "#111";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#f2f2f2";
  for (let j = 0; j < h; j += 8) {
    for (let i = 0; i < w; i += 8) {
      const r = 1.2 + 2.4 * (0.5 + 0.5 * Math.sin(i * 0.08) * Math.cos(j * 0.07));
      ctx.beginPath();
      ctx.arc(x + i + 4, y + j + 4, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCursor(ctx, x, y, s) {
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 22 * s);
  ctx.lineTo(x + 6 * s, y + 16 * s);
  ctx.lineTo(x + 11 * s, y + 26 * s);
  ctx.lineTo(x + 15 * s, y + 24 * s);
  ctx.lineTo(x + 10 * s, y + 14 * s);
  ctx.lineTo(x + 18 * s, y + 14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawCard(ctx, x, y, w, h) {
  ctx.fillStyle = "#f7f1d8";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#222";
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = "#9b1c1c";
  ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
  ctx.strokeStyle = "#f0d36a";
  ctx.strokeRect(x + 10.5, y + 10.5, w - 21, h - 21);
}

export function createCollageTexture(THREE) {
  const size = 2048;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#1a1030";
  ctx.fillRect(0, 0, size, size);

  // Teal desktop field.
  ctx.fillStyle = "#008080";
  ctx.fillRect(0, 0, size, size);

  drawChecker(ctx, 40, 40, 28, 18, "#d8d8d8", "#2a2a2a");
  drawHalftone(ctx, 620, 80, 420, 280);

  // Wire grid.
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 16; i++) {
    ctx.beginPath();
    ctx.moveTo(1120 + i * 28, 60);
    ctx.lineTo(1120 + i * 28 - 80, 420);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1120, 60 + i * 22);
    ctx.lineTo(1568, 60 + i * 22);
    ctx.stroke();
  }

  drawWindow(ctx, 80, 620, 420, 260, "Display Properties");
  ctx.fillStyle = "#000";
  ctx.font = "14px Tahoma, sans-serif";
  ctx.fillText("Background  Screen Saver  Appearance", 100, 680);
  ctx.fillStyle = "#fff";
  ctx.fillRect(110, 710, 220, 120);
  drawChecker(ctx, 118, 718, 16, 8, "#000080", "#00ffff");

  drawWindow(ctx, 560, 520, 380, 220, "Error");
  ctx.fillStyle = "#000";
  ctx.font = "14px Tahoma, sans-serif";
  ctx.fillText("A problem has been detected.", 590, 590);
  ctx.fillStyle = "#c0c0c0";
  ctx.fillRect(700, 680, 90, 28);
  ctx.strokeStyle = "#000";
  ctx.strokeRect(700.5, 680.5, 90, 28);
  ctx.fillStyle = "#000";
  ctx.fillText("OK", 732, 699);

  drawWindow(ctx, 1020, 500, 460, 300, "Solitaire");
  ctx.fillStyle = "#076b07";
  ctx.fillRect(1032, 534, 436, 252);
  drawCard(ctx, 1060, 560, 70, 98);
  drawCard(ctx, 1150, 560, 70, 98);
  drawCard(ctx, 1240, 560, 70, 98);
  ctx.fillStyle = "#f7f1d8";
  ctx.fillRect(1360, 620, 70, 98);
  ctx.fillStyle = "#9b1c1c";
  ctx.font = "bold 22px Times New Roman, serif";
  ctx.fillText("A♥", 1374, 668);

  drawWindow(ctx, 120, 980, 520, 180, "Run");
  ctx.fillStyle = "#fff";
  ctx.fillRect(150, 1040, 360, 28);
  ctx.fillStyle = "#000";
  ctx.font = "14px Tahoma, sans-serif";
  ctx.fillText("C:\\WINDOWS\\SYSTEM\\vodee.exe", 158, 1059);

  // Pixel bars / UI chrome fragments.
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 ? "#ff00aa" : "#00e5ff";
    ctx.fillRect(720 + i * 18, 980, 12, 80 + (i % 5) * 16);
  }

  drawChecker(ctx, 1280, 900, 22, 14, "#f4f4f4", "#111");
  drawHalftone(ctx, 80, 1280, 500, 320);

  ctx.strokeStyle = "#ffe66d";
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    ctx.strokeRect(640 + i * 8, 1280 + i * 8, 280, 180);
  }

  drawWindow(ctx, 1040, 1180, 420, 240, "My Computer");
  ctx.fillStyle = "#c0c0c0";
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = "#d4d0c8";
    ctx.fillRect(1070 + (i % 3) * 120, 1230 + Math.floor(i / 3) * 80, 48, 40);
    ctx.fillStyle = "#000";
    ctx.font = "12px Tahoma, sans-serif";
    ctx.fillText(["C:", "D:", "A:", "Net", "Bin", "Web"][i], 1074 + (i % 3) * 120, 1290 + Math.floor(i / 3) * 80);
  }

  // Scan of a progress bar and start button.
  ctx.fillStyle = "#c0c0c0";
  ctx.fillRect(0, size - 48, size, 48);
  ctx.fillStyle = "#c0c0c0";
  ctx.fillRect(8, size - 40, 90, 32);
  ctx.fillStyle = "#000";
  ctx.font = "bold 16px Tahoma, sans-serif";
  ctx.fillText("Start", 28, size - 18);
  ctx.fillStyle = "#000080";
  ctx.fillRect(140, size - 36, 420, 24);
  ctx.fillStyle = "#fff";
  ctx.fillRect(144, size - 32, 180, 16);

  drawCursor(ctx, 1480, 240, 2.2);
  drawCursor(ctx, 420, 1480, 1.6);
  drawCursor(ctx, 900, 1500, 1.8);

  // Extra collage tiles to keep the wrap dense.
  drawWindow(ctx, 1540, 1480, 420, 260, "Paint");
  ctx.fillStyle = "#fff";
  ctx.fillRect(1560, 1520, 380, 190);
  ctx.strokeStyle = "#ff0000";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1580, 1680);
  ctx.bezierCurveTo(1680, 1540, 1800, 1700, 1900, 1560);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
