// Sprite efektleri: alan efektleri (patlama/büyü), vuruş kıvılcımları, mermi sprite'ları ve mermi çarpma efektleri.
// Kaynak (CC0): assets/vendor/cs5475-effects (şerit PNG'ler), assets/vendor/foozle-magic (kare kare PNG'ler),
// 0x72 atlası (ok, bıçak, balta). Görseller yüklenene kadar her şey eski vektör çizime düşer.
// Efektler oyun mantığına dokunmaz: state.fx / state.projs / e.hurt render tarafında izlenir.
import { state } from '../core/state.js';
import { g, v } from './canvas.js';
import { atlasFrame, atlasImage } from './sprites.js';

const CS = 'assets/vendor/cs5475-effects/',
  FZ = 'assets/vendor/foozle-magic/';

// Animasyon tanımları. strip: tek satır şerit (kare = yükseklik x yükseklik). seq: klasördeki 001.png… kareleri.
// fps: oynatma hızı; add: ışık (additive) karışımı; fill: kare içeriğinin çapa oranı (ölçek için).
const DEFS = {
  fire: { strip: CS + 'explosions/explosion-fire-48-a.png', fps: 26, fill: 0.8 },
  poison: { strip: CS + 'explosions/explosion-toxic-48.png', fps: 26, fill: 0.8 },
  blast: { strip: CS + 'explosions/explosion-gold-48.png', fps: 26, fill: 0.8 },
  ice: { strip: CS + 'magic/magic-ice-48.png', fps: 24, add: true, fill: 0.9 },
  dark: { strip: CS + 'magic/magic-arcane-48.png', fps: 24, add: true, fill: 0.9 },
  heal: { strip: CS + 'magic/magic-holy-48.png', fps: 22, add: true, fill: 0.9 },
  gust: { strip: CS + 'explosions/explosion-frost-48.png', fps: 24, add: true, fill: 0.85 },
  bolt: { strip: CS + 'hit-sparks/hit-spark-48.png', fps: 24, add: true, fill: 0.9 },
  quake: { seq: FZ + 'Earth_Spike/', n: 9, fps: 22, fill: 0.8 },
  hit: { strip: CS + 'hit-sparks/hit-spark-24.png', fps: 32, add: true, fill: 1 },
  hitFire: { strip: CS + 'hit-sparks/hit-spark-fire-24.png', fps: 32, add: true, fill: 1 },
  hitFrost: { strip: CS + 'hit-sparks/hit-spark-frost-32.png', fps: 32, add: true, fill: 1 },
  hitArcane: { strip: CS + 'hit-sparks/hit-spark-arcane-32.png', fps: 32, add: true, fill: 1 },
  fireball: { seq: FZ + 'Fire_Ball/', n: 10, fps: 14 }, // 0-4 uçuş döngüsü, 5-9 çarpma
  wind: { seq: FZ + 'Wind/', n: 10, fps: 14 },
  water: { seq: FZ + 'Water/', n: 10, fps: 14 },
  portal: { seq: FZ + 'Portal/', n: 10, fps: 10 }, // harita objesi: Risk Portalı (0-4 döngü)
};
// Yüklenmiş efekt kareleri (harita objeleri için): [{img,sx,sy,w,h}] ya da undefined.
export const vfxFrames = (name) => anims[name];
// state.fx 's' türü → efekt (slash vektör kalır: kılıç savurması kendi çizimiyle daha okunur)
const FX_KIND = { fire: 'fire', poison: 'poison', ice: 'ice', dark: 'dark', heal: 'heal', bolt: 'bolt', quake: 'quake', gust: 'gust' };

const anims = {}; // ad → [{img, sx, sy, w, h}]
let started = false;

export function loadVfx() {
  if (started || typeof Image === 'undefined') return;
  started = true;
  const img = (src) =>
    new Promise((ok, fail) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = fail;
      i.src = src;
    });
  for (const [name, d] of Object.entries(DEFS)) {
    const p = d.strip
      ? img(d.strip).then((i) =>
          Array.from({ length: Math.floor(i.width / i.height) }, (_, k) => ({
            img: i,
            sx: k * i.height,
            sy: 0,
            w: i.height,
            h: i.height,
          })),
        )
      : Promise.all(
          Array.from({ length: d.n }, (_, k) => img(d.seq + String(k + 1).padStart(3, '0') + '.png')),
        ).then((is) => is.map((i) => ({ img: i, sx: 0, sy: 0, w: i.width, h: i.height })));
    p.then((fr) => (anims[name] = fr)).catch((e) => console.warn('Efekt yüklenemedi:', name, e));
  }
}

// ---- renk tonlama (aynı sprite'ı farklı renklerde kullanmak için; kare+renk başına bir kez üretilir)
const tints = new Map();
function tinted(f, col) {
  const key = f.img.src + f.sx + col;
  let c = tints.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = f.w;
    c.height = f.h;
    const x = c.getContext('2d');
    x.drawImage(f.img, f.sx, f.sy, f.w, f.h, 0, 0, f.w, f.h);
    x.globalCompositeOperation = 'source-atop';
    x.globalAlpha = 0.7;
    x.fillStyle = col;
    x.fillRect(0, 0, f.w, f.h);
    tints.set(key, (c = { img: c, sx: 0, sy: 0, w: f.w, h: f.h }));
  }
  return c;
}

function blit(f, x, y, scale, rot = 0, alpha = 1, add = false) {
  const w = f.w * scale,
    h = f.h * scale;
  g.save();
  g.imageSmoothingEnabled = false;
  g.globalAlpha = alpha;
  if (add) g.globalCompositeOperation = 'lighter';
  g.translate(x, y);
  if (rot) g.rotate(rot);
  g.drawImage(f.img, f.sx, f.sy, f.w, f.h, -w / 2, -h / 2, w, h);
  g.restore();
}

// ---- tek seferlik efektler
const live = { under: [], over: [] }; // under: varlıkların altında (patlamalar), over: üstünde (vuruş kıvılcımları)
const LIMIT = { under: 60, over: 50 };

// kind: DEFS anahtarı; r: efektin kaplayacağı yarıçap (dünya birimi). Görüş dışındakiler hiç eklenmez.
export function spawnVfx(kind, x, y, r, o = {}) {
  const fr = anims[kind];
  if (!fr) return false;
  if (x < v.x - r - 40 || x > v.x + v.w + r + 40 || y < v.y - r - 40 || y > v.y + v.h + r + 40) return true;
  const layer = o.over ? live.over : live.under;
  if (layer.length >= LIMIT[o.over ? 'over' : 'under']) layer.shift();
  layer.push({ kind, x, y, r, t0: performance.now(), from: o.from || 0, to: o.to ?? fr.length, rot: o.rot || 0, col: o.col });
  return true;
}

export function drawVfx(layerName) {
  const layer = live[layerName],
    now = performance.now();
  let n = 0;
  for (const e of layer) {
    const d = DEFS[e.kind],
      fr = anims[e.kind],
      i = e.from + Math.floor(((now - e.t0) / 1000) * d.fps);
    if (i >= e.to) continue; // bitti
    layer[n++] = e;
    let f = fr[i];
    if (e.col) f = tinted(f, e.col);
    blit(f, e.x, e.y, (2 * e.r) / (f.w * (d.fill || 1)), e.rot, 1, d.add);
  }
  layer.length = n;
}

// ---- state.fx (alan efektleri): ilk görüldüğünde sprite efekti başlatılır; true → vektör çizim atlanır
export function fxSprite(f) {
  if (f._vfx !== undefined) return f._vfx;
  const kind = f.s ? FX_KIND[f.s] : 'blast';
  return (f._vfx = !!kind && spawnVfx(kind, f.x, f.y, f.r));
}

// ---- vuruş kıvılcımı: e.hurt yeniden dolduğunda (yeni vuruş) küçük kıvılcım
export function trackHit(e) {
  const h = e.hurt || 0;
  if (h > (e._hurtSeen ?? 0) + 0.02 && e !== state.player) {
    const kind = e.slow ? 'hitFrost' : e.shred ? 'hitArcane' : Math.random() < 0.5 ? 'hit' : 'hitFire';
    spawnVfx(kind, e.x + (Math.random() - 0.5) * e.r, e.y + (Math.random() - 0.5) * e.r, Math.max(10, e.r * 0.9), {
      over: true,
    });
  }
  e._hurtSeen = h;
}

// ---- mermiler
// Mermi şekli → sprite. seq: Foozle uçuş döngüsü (0-4) + çarpma (5-9); atlas: 0x72 statik sprite (dik çizilmiş).
const PROJ = {
  fire: { seq: 'fireball', len: 4.6 }, // len: görüntü uzunluğu / mermi boyu (size)
  crescent: { seq: 'wind', len: 5 },
  glob: { seq: 'water', len: 5, tint: true },
  arrow: { atlas: 'weapon_arrow', len: 6 },
  dagger: { atlas: 'weapon_knife', len: 5, spin: 22 },
  blade: { atlas: 'weapon_throwing_axe', len: 5, spin: 18 },
};
let frame = 0;
const seen = [];

// true → sprite çizildi (vektör çizim atlanır)
export function drawProjSprite(pr) {
  const m = PROJ[pr.shape];
  if (!m) return false;
  const s = pr.size || 4,
    a = Math.atan2(pr.vy, pr.vx),
    now = performance.now();
  if (m.seq) {
    const fr = anims[m.seq];
    if (!fr) return false;
    pr._ph ??= Math.random() * 5;
    let f = fr[Math.floor((now / 1000) * DEFS[m.seq].fps + pr._ph) % 5];
    if (m.tint && pr.col) f = tinted(f, pr.col);
    blit(f, pr.x, pr.y, (s * m.len) / 40, a, 1, false);
  } else {
    const f = atlasFrame(m.atlas);
    if (!f) return false;
    const [sx, sy, w, h] = f,
      k = (s * m.len) / h;
    if (pr.col && pr.col !== '#fff') {
      // renkli iz: ok/bıçağın elementini gösterir
      g.save();
      g.globalAlpha = 0.45;
      g.strokeStyle = pr.col;
      g.lineWidth = Math.max(2, s * 0.6);
      g.beginPath();
      g.moveTo(pr.x, pr.y);
      g.lineTo(pr.x - Math.cos(a) * s * 4, pr.y - Math.sin(a) * s * 4);
      g.stroke();
      g.restore();
    }
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(pr.x, pr.y);
    g.rotate(m.spin ? (pr.age || 0) * m.spin : a + Math.PI / 2); // atlas sprite'ları yukarı bakar
    g.drawImage(atlasImage(), sx, sy, w, h, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
    g.restore();
  }
  if (pr._fr === undefined) seen.push(pr);
  pr._fr = frame;
  return true;
}

// Tüm mermiler çizildikten sonra çağrılır: bu karede artık olmayan sprite'lı mermiler için çarpma efekti.
export function endProjFrame() {
  let n = 0;
  for (const pr of seen) {
    if (pr._fr === frame) {
      seen[n++] = pr;
      continue;
    }
    const m = PROJ[pr.shape],
      s = pr.size || 4;
    if (m.seq) spawnVfx(m.seq, pr.x, pr.y, s * 3, { from: 5, to: 10, rot: Math.atan2(pr.vy, pr.vx), col: m.tint ? pr.col : null, over: true });
    else spawnVfx('hit', pr.x, pr.y, s * 2, { over: true });
  }
  seen.length = n;
  frame++;
}
