// Harita objeleri sprite olarak: keşif noktaları (POI), altın ve eşya düşüşleri, arena sütunları.
// Kaynak: 0x72 atlası (sandık, mimik, çeşme, sancak, sütun, altın), Kenney Tiny Dungeon (tüccar),
// Foozle (portal). Görsel yüklenmemişse her çizici false döner → çağıran eski şekil/ikon çizimini yapar.
import { RARITIES } from '../core/rarity.js';
import { g, circle } from './canvas.js';
import { atlasAnim, atlasFrame, atlasImage } from './sprites.js';
import { sheetTile } from './tiles.js';
import { vfxFrames } from './vfx.js';
import { drawIcon } from '../ui/pixelIcons.js';

const S = 2; // 16 px kaynak → 32 dünya birimi (karakterlerle aynı piksel yoğunluğu)
const now = () => performance.now();

// (x, y) ayak noktası olacak şekilde atlas karesi çizer
function atlasAt(f, x, y, k = S) {
  const [sx, sy, w, h] = f;
  g.drawImage(atlasImage(), sx, sy, w, h, Math.round(x - (w * k) / 2), Math.round(y - h * k), w * k, h * k);
}
function shadow(x, y, rx) {
  g.fillStyle = '#0008';
  g.beginPath();
  g.ellipse(x, y, rx, rx * 0.35, 0, 0, 7);
  g.fill();
}
// zemin halkası: objenin türünü renkle belli eder (POI rengi)
function aura(x, y, col, r) {
  g.globalAlpha = 0.18 + 0.06 * Math.sin(now() / 300 + x);
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, r, r * 0.45, 0, 0, 7);
  g.fill();
  g.globalAlpha = 1;
}
const frameOf = (fr, fps, ph = 0) => fr[Math.floor((now() / 1000) * fps + ph) % fr.length];

// POI glifi → çizici. (q.x, q.y) objenin merkezi; ayak noktası biraz aşağıda.
const POI = {
  '🎁': (q) => box(q, 'chest_full_open_anim'),
  '💀': (q) => box(q, 'chest_mimic_open_anim'),
  '⛲': (q) => {
    const top = atlasAnim('wall_fountain_mid_blue_anim'),
      bas = atlasAnim('wall_fountain_basin_blue_anim');
    if (!top || !bas) return false;
    const y = q.y + 18;
    aura(q.x, y, q.col, 30);
    shadow(q.x, y, 18);
    atlasAt(frameOf(bas, 6), q.x, y);
    atlasAt(frameOf(top, 6), q.x, y - 32);
    return true;
  },
  '🌀': (q) => {
    const fr = vfxFrames('portal');
    if (!fr) return false;
    const f = fr[Math.floor((now() / 1000) * 10) % 5]; // tam açık girdap kareleri
    aura(q.x, q.y + 20, q.col, 34);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.drawImage(f.img, f.sx, f.sy, f.w, f.h, q.x - 40, q.y - 40, 80, 80);
    g.restore();
    return true;
  },
  '🧙': (q) => {
    const t = sheetTile('dungeon', 111);
    if (!t) return false;
    const y = q.y + 16,
      bob = Math.round(Math.abs(Math.sin(now() / 260)) * 2);
    aura(q.x, y, q.col, 26);
    shadow(q.x, y, 14);
    g.drawImage(t.img, t.sx, t.sy, 16, 16, q.x - 16, y - 32 - bob, 32, 32);
    return true;
  },
  '🗿': (q) => {
    const f = atlasFrame('column');
    if (!f) return false;
    const y = q.y + 22;
    aura(q.x, y, q.col, 30);
    shadow(q.x, y, 16);
    atlasAt(f, q.x, y, 1.4);
    // sunak ateşi: sütun tepesinde titreyen kor
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = q.col;
    g.globalAlpha = 0.6 + 0.3 * Math.sin(now() / 90);
    circle(q.x, y - 48 * 1.4 - 4, 6 + Math.sin(now() / 120) * 1.5);
    g.fill();
    g.restore();
    return true;
  },
  '⚔️': (q) => {
    const f = atlasFrame('wall_banner_red');
    if (!f) return false;
    const y = q.y + 16;
    shadow(q.x, y, 12);
    g.fillStyle = '#3a2a1a'; // direk
    g.fillRect(q.x - 2, y - 52, 4, 52);
    atlasAt(f, q.x, y - 18);
    return true;
  },
};
POI['⚔'] = POI['⚔️'];

function box(q, anim) {
  const fr = atlasAnim(anim);
  if (!fr) return false;
  const y = q.y + 14;
  aura(q.x, y, q.col, 28);
  shadow(q.x, y, 16);
  // yaklaşınca kapak aralanır (etkileşim yazısı çıktığında)
  atlasAt(fr[q._near ? 1 : 0], q.x, y);
  return true;
}

export function drawPoiSprite(q, near) {
  g.imageSmoothingEnabled = false;
  const f = POI[q.glyph];
  q._near = near;
  return f ? f(q) : false;
}

// Altın: dönen 0x72 altını (kendi animasyon fazıyla)
export function drawCoin(k) {
  g.imageSmoothingEnabled = false;
  const fr = atlasAnim('coin_anim');
  if (!fr) return false;
  k._ph ??= Math.random() * 4;
  atlasAt(frameOf(fr, 10, k._ph), k.x, k.y + 7);
  return true;
}

// Eşya düşüşü: nadirlik renginde parıltı + eşyanın piksel ikonu (hafif süzülür)
export function drawItemDrop(k) {
  g.imageSmoothingEnabled = false;
  const c = RARITIES[k.def.rarity].col,
    y = k.y + Math.sin(now() / 250 + k.x) * 2;
  shadow(k.x, k.y + 12, 9);
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.35;
  g.fillStyle = c;
  circle(k.x, y, 14);
  g.fill();
  g.restore();
  g.fillStyle = '#fff';
  drawIcon(g, k.def.icon || '🎒', k.x, y + 13, 32);
  return true;
}

// Arena sütunu: 0x72 sütunu (+ can şeridi çağıranda)
export function drawPillar(q) {
  g.imageSmoothingEnabled = false;
  const f = atlasFrame('column');
  if (!f) return false;
  shadow(q.x, q.y + q.r * 0.6, q.r);
  atlasAt(f, q.x, q.y + q.r * 0.6, (q.r * 2) / 16);
  return true;
}
