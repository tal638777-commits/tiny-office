const fs = require('fs');
const path = require('path');
const { createCanvas } = require('canvas');

const sizes = [16, 24, 32, 48, 64, 128, 256];
const outputDir = path.join(__dirname, 'frontend', 'assets');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

function drawIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#6366f1');
  gradient.addColorStop(1, '#8b5cf6');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const buildingWidth = size * 0.6;
  const buildingHeight = size * 0.7;
  const x = (size - buildingWidth) / 2;
  const y = (size - buildingHeight) / 2 + size * 0.1;
  
  ctx.fillRect(x, y, buildingWidth, buildingHeight);
  
  ctx.fillStyle = '#6366f1';
  const windowSize = size * 0.08;
  const gap = size * 0.03;
  const cols = 3;
  const rows = 4;
  const startX = x + (buildingWidth - (cols * windowSize + (cols - 1) * gap)) / 2;
  const startY = y + (buildingHeight - (rows * windowSize + (rows - 1) * gap)) / 2;
  
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillRect(
        startX + col * (windowSize + gap),
        startY + row * (windowSize + gap),
        windowSize,
        windowSize
      );
    }
  }
  
  return canvas;
}

sizes.forEach(size => {
  const canvas = drawIcon(size);
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(outputDir, `icon-${size}.png`), buffer);
  console.log(`Generated icon-${size}.png`);
});

const icoCanvas = drawIcon(256);
const icoBuffer = icoCanvas.toBuffer('image/png');
fs.writeFileSync(path.join(outputDir, 'icon.png'), icoBuffer);
console.log('Generated icon.png');

console.log('All icons generated!');
