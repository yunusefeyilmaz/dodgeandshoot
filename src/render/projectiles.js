// Mermi çizimi: her mermi türü kendine özgü şekilde.
import { g } from './canvas.js';
import { drawProjSprite } from './vfx.js';
import { drawPixelProj } from './pixelArt.js';

export function drawProj(pr) {
  if (drawProjSprite(pr)) return; // ateş topu, rüzgâr hilali, sıvı, ok, bıçak, balta: sprite (vfx.js)
  if (drawPixelProj(pr)) return; // küre, buz kıymığı, yıldırım, yaprak: piksel sprite (pixelArt.js)
  // her mermi türü kendine özgü şekilde çizilir
  const a = Math.atan2(pr.vy, pr.vx),
    s = pr.size || 4,
    c = pr.col || '#fff';
  g.save();
  g.translate(pr.x, pr.y);
  g.rotate(a);
  g.fillStyle = c;
  g.strokeStyle = c;
  switch (pr.shape) {
    case 'arrow':
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(-s * 3, 0);
      g.lineTo(s * 2, 0);
      g.stroke();
      g.beginPath();
      g.moveTo(s * 3, 0);
      g.lineTo(s * 1.2, -s * 0.9);
      g.lineTo(s * 1.2, s * 0.9);
      g.closePath();
      g.fill();
      g.strokeStyle = '#fff8';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(-s * 3, 0);
      g.lineTo(-s * 3.8, -s * 0.8);
      g.moveTo(-s * 3, 0);
      g.lineTo(-s * 3.8, s * 0.8);
      g.stroke();
      break;
    case 'fire': {
      const fl = 1 + Math.sin((pr.age || 0) * 30) * 0.15;
      g.fillStyle = '#ff5a1a';
      g.beginPath();
      g.ellipse(0, 0, s * 1.8 * fl, s, 0, 0, 7);
      g.fill();
      g.fillStyle = '#ffd36a';
      g.beginPath();
      g.ellipse(s * 0.3, 0, s, s * 0.55, 0, 0, 7);
      g.fill();
      g.fillStyle = '#ff8a3d99';
      g.beginPath();
      g.moveTo(-s * 1.5, 0);
      g.lineTo(-s * 4 * fl, -s * 0.5);
      g.lineTo(-s * 4 * fl, s * 0.5);
      g.closePath();
      g.fill();
      break;
    }
    case 'shard':
      g.beginPath();
      g.moveTo(s * 3, 0);
      g.lineTo(0, -s * 0.9);
      g.lineTo(-s * 2.2, 0);
      g.lineTo(0, s * 0.9);
      g.closePath();
      g.fill();
      g.fillStyle = '#ffffffaa';
      g.beginPath();
      g.moveTo(s * 2.4, 0);
      g.lineTo(0, -s * 0.3);
      g.lineTo(-s, 0);
      g.closePath();
      g.fill();
      break;
    case 'dagger':
      g.rotate((pr.age || 0) * 22);
      g.beginPath();
      g.moveTo(s * 2.4, 0);
      g.lineTo(-s, -s * 0.7);
      g.lineTo(-s * 0.5, 0);
      g.lineTo(-s, s * 0.7);
      g.closePath();
      g.fill();
      g.fillStyle = '#4a3f6a';
      g.fillRect(-s * 1.8, -s * 0.35, s, s * 0.7);
      break;
    case 'blade':
      g.rotate((pr.age || 0) * 18);
      for (let i = 0; i < 2; i++) {
        g.rotate(1.5708);
        g.beginPath();
        g.moveTo(s * 2, 0);
        g.lineTo(0, -s * 0.5);
        g.lineTo(0, s * 0.5);
        g.closePath();
        g.fill();
      }
      break;
    case 'bolt':
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(-s * 3, 0);
      g.lineTo(-s, -s * 0.9);
      g.lineTo(0, s * 0.6);
      g.lineTo(s * 2, -s * 0.4);
      g.lineTo(s * 3, 0);
      g.stroke();
      break;
    case 'glob': {
      const w = 1 + Math.sin((pr.age || 0) * 20) * 0.18;
      g.beginPath();
      g.ellipse(0, 0, s * 1.4 * w, s / w, 0, 0, 7);
      g.fill();
      g.fillStyle = '#ffffff55';
      g.beginPath();
      g.arc(-s * 0.3, -s * 0.3, s * 0.4, 0, 7);
      g.fill();
      break;
    }
    case 'petal':
      g.beginPath();
      g.ellipse(0, 0, s * 2, s * 0.8, 0, 0, 7);
      g.fill();
      break;
    case 'crescent':
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(-s * 0.6, 0, s * 1.6, -1.1, 1.1);
      g.stroke();
      break;
    default:
      g.beginPath();
      g.arc(0, 0, s, 0, 7);
      g.fill();
      g.fillStyle = '#ffffff88';
      g.beginPath();
      g.arc(-s * 0.25, -s * 0.25, s * 0.45, 0, 7);
      g.fill();
  }
  g.restore();
}
