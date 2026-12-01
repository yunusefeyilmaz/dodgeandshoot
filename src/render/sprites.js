// Sprite atlası + animasyon. Atlas yüklenene kadar (veya varlığın sprite'ı yoksa) spriteOf() null döner
// ve çağıran eski şekil çizimini kullanır. Yükleme tembel: loadSprites() ilk render'da çağrılır
// (Node'daki veri testleri bu modüle hiç dokunmaz).
import { state } from '../core/state.js';
import { g } from './canvas.js';
import { SPRITE_MAP } from './spriteMap.js';

const DIR = 'assets/vendor/0x72/';
const anims = {}; // 'knight_m_run_anim' -> [[x,y,w,h], ...]
let atlas = null, // yüklenmiş atlas görseli
  white = null, // aynı atlasın beyaz silueti (vuruş parlaması)
  started = false;

export function loadSprites() {
  if (started || typeof Image === 'undefined') return;
  started = true;
  const img = new Image();
  const imgLoaded = new Promise((ok, fail) => {
    img.onload = ok;
    img.onerror = fail;
  });
  img.src = DIR + 'atlas.png';
  Promise.all([fetch(DIR + 'tile_list.txt').then((r) => r.text()), imgLoaded])
    .then(([txt]) => {
      for (const line of txt.split('\n')) {
        const [name, x, y, w, h] = line.trim().split(/\s+/);
        if (!h) continue;
        const m = name.match(/^(.*)_f(\d+)$/); // animasyon karesi: <ad>_f<n>
        ((anims[m ? m[1] : name] ??= [])[m ? +m[2] : 0] = [+x, +y, +w, +h]);
      }
      // boşlukları at (kaynakta 'zombie_anim_f10' gibi numara hataları var; döngü sırası yine doğru kalır)
      for (const k in anims) anims[k] = anims[k].filter(Boolean);
      white = silhouette(img);
      atlas = img;
    })
    .catch((err) => console.warn('Sprite atlası yüklenemedi, şekiller kullanılacak.', err));
}

function silhouette(img) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

// Atlas'tan tek kare (silah/eşya gibi statik sprite'lar): [x,y,w,h] ya da null.
export const atlasFrame = (name) => (atlas && anims[name] ? anims[name][0] : null);
export const atlasImage = () => atlas;

// Taban addan animasyon seçer: istenen tür → idle → tek '_anim' şeridi.
function pick(base, kind) {
  return anims[`${base}_${kind}_anim`] || anims[`${base}_idle_anim`] || anims[`${base}_anim`];
}

// Varlığın sprite tanımı (atlas hazır değilse ya da eşlenmemişse null).
export function spriteOf(e) {
  if (!atlas) return null;
  const id = e === state.player ? 'hero_' + (state.charId || 'warrior') : e.spriteId;
  const s = id && SPRITE_MAP[id];
  return s && pick(s.base, 'idle') ? s : null;
}

// Hareket/yön, konum farkından (render tarafında, oyun mantığına dokunmadan) çıkarılır.
function track(e, now) {
  const dx = e.x - (e._sx ?? e.x),
    dy = e.y - (e._sy ?? e.y);
  e._sx = e.x;
  e._sy = e.y;
  if (Math.abs(dx) > 0.15) e._flip = dx < 0;
  if (Math.abs(dx) + Math.abs(dy) > 0.25) e._movedAt = now;
  e._ph ??= Math.random() * 10; // sürüler aynı karede oynamasın
  return now - (e._movedAt || 0) < 120;
}

// Bir kareyi ayak noktası (x, footY) altta-ortada olacak şekilde çizer.
function blit(src, f, x, footY, k, flip) {
  const [sx, sy, sw, sh] = f;
  const w = sw * k,
    h = sh * k;
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(x), Math.round(footY));
  if (flip) g.scale(-1, 1);
  g.drawImage(src, sx, sy, sw, sh, -w / 2, -h, w, h);
  g.restore();
}

// Ölçek: sprite karesinin içeriği genişliğin ~%70'i; bu, çarpışma çapına (2r) oturacak şekilde büyütülür.
const scaleFor = (e, s, f) => ((2 * e.r * 1.45) / f[2]) * (s.k || 1);

// Varlığın gövdesini çizer. Çağrıdan önce g.globalAlpha ayarlıdır (yenilmezlik saydamlığı).
export function drawSprite(e, s) {
  const now = performance.now();
  const moving = track(e, now);
  const hurt = e.hurt > 0;
  const frames = (hurt && anims[`${s.base}_hit_anim`]) || pick(s.base, moving ? 'run' : 'idle');
  const fps = moving ? 12 : 7;
  const f = frames[Math.floor(now / (1000 / fps) + e._ph) % frames.length];
  const k = scaleFor(e, s, f);
  const footY = e.y + e.r * 0.9;
  blit(atlas, f, e.x, footY, k, e._flip);
  if (hurt) {
    // vuruş: beyaz siluet parlaması
    const a = g.globalAlpha;
    g.globalAlpha = a * Math.min(0.85, (e.hurt / 0.12) * 0.85);
    blit(white, f, e.x, footY, k, e._flip);
    g.globalAlpha = a;
  }
}

// Ölüm efekti: sprite yassılıp yayılır, beyaza döner ve kaybolur. d: state.deaths öğesi
// ({x, y, r, t, spriteId, flip}). Sprite yoksa false döner (çağıran eski daire efektini çizer).
export function drawDeathSprite(d) {
  const s = atlas && d.spriteId && SPRITE_MAP[d.spriteId];
  const frames = s && pick(s.base, 'idle');
  if (!frames) return false;
  const f = frames[0],
    sc = scaleFor(d, s, f),
    k = 1 - d.t / 0.4; // 0 → 1
  g.save();
  g.translate(Math.round(d.x), Math.round(d.y + d.r * 0.9));
  g.scale(1 + k * 0.8, 1 - k * 0.85);
  g.globalAlpha = 1 - k;
  blit(atlas, f, 0, 0, sc, d.flip);
  g.globalAlpha = (1 - k) * Math.min(1, k * 3);
  blit(white, f, 0, 0, sc, d.flip);
  g.restore();
  return true;
}
