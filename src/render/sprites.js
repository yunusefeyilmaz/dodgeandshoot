// Sprite atlası + animasyon. Atlas yüklenene kadar (veya varlığın sprite'ı yoksa) spriteOf() null döner
// ve çağıran eski şekil çizimini kullanır. Yükleme tembel: loadSprites() ilk render'da çağrılır
// (Node'daki veri testleri bu modüle hiç dokunmaz).
import { state } from '../core/state.js';
import { g } from './canvas.js';
import { SPRITE_MAP } from './spriteMap.js';
import { spawnVfx } from './vfx.js';
// boss hazırlanırken duruşu (render/bossFx.js CAST görünümleriyle birlikte)
const CAST_POSE = {
  vesper: 1, kronos: 1, ancientSpirit: 1, ulkiora: 1, aizen: 1, frieza: 1, pain: 1, windLord: 1, itachi: 1, bloodPriest: 1, shadowWarden: 1,
  kenpachi: 2, garu: 2, raiden: 2, kakashi: 2, grimmjow: 2, ironTitan: 2, crimsonGolem: 2, sukuna: 2, itsugo: 2,
};

// İki atlas: 0x72 paketi (zorunlu; props/tiles/vfx/weapon de kullanır) ve tools/make-sprites.py'nin ürettiği
// özgün düşman/boss atlası (isteğe bağlı; adları 'x_' önekli, 0x72 adlarıyla çakışmaz).
const ATLASES = [
  { dir: 'assets/vendor/0x72/', img: 'atlas.png', list: 'tile_list.txt' },
  { dir: 'assets/sprites/', img: 'custom.png', list: 'custom_list.txt' },
];
// 'knight_m_run_anim' -> [[x,y,w,h,A], ...]; A = { img, white, blue }: karenin atlası ve onun siluetleri
const anims = {};
let atlas = null, // 0x72 atlas görseli (atlasImage() bunu döner)
  started = false;

function loadAtlas(def) {
  const img = new Image();
  const imgLoaded = new Promise((ok, fail) => {
    img.onload = ok;
    img.onerror = fail;
  });
  img.src = def.dir + def.img;
  const list = fetch(def.dir + def.list).then((r) => {
    if (!r.ok) throw new Error(def.list + ' ' + r.status);
    return r.text();
  });
  return Promise.all([list, imgLoaded]).then(([txt]) => {
    // vuruş parlaması (beyaz) ve dash hayaleti (mavi) siluetleri: atlas başına bir kez
    const A = { img, white: silhouette(img, '#fff'), blue: silhouette(img, '#6fd3ff') };
    const mine = {};
    for (const line of txt.split('\n')) {
      const [name, x, y, w, h] = line.trim().split(/\s+/);
      if (!h) continue;
      const m = name.match(/^(.*)_f(\d+)$/); // animasyon karesi: <ad>_f<n>
      ((mine[m ? m[1] : name] ??= [])[m ? +m[2] : 0] = [+x, +y, +w, +h, A]);
    }
    // boşlukları at (kaynakta 'zombie_anim_f10' gibi numara hataları var; döngü sırası yine doğru kalır).
    // Ad çakışırsa önce yüklenen (0x72) kazanır.
    for (const k in mine) anims[k] ??= mine[k].filter(Boolean);
    return img;
  });
}

export function loadSprites() {
  if (started || typeof Image === 'undefined') return;
  started = true;
  const [main, ...extra] = ATLASES;
  loadAtlas(main)
    .then((img) => {
      atlas = img;
      // özgün atlas 0x72'den sonra kaydedilir; yüklenemezse o varlıklar eski şekillere düşer
      for (const def of extra)
        loadAtlas(def).catch((err) => console.warn('Ek sprite atlası yüklenemedi:', def.img, err));
    })
    .catch((err) => console.warn('Sprite atlası yüklenemedi, şekiller kullanılacak.', err));
}

function silhouette(img, col) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = col;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

// Atlas animasyon kareleri ('coin_anim', 'chest_full_open_anim' …): [[x,y,w,h,A], …] ya da null.
export const atlasAnim = (name) => (atlas && anims[name]) || null;

// Atlas'tan tek kare (silah/eşya gibi statik sprite'lar): [x,y,w,h,A] ya da null (ilk 4 öğe kaynak dikdörtgeni).
export const atlasFrame = (name) => (atlas && anims[name] ? anims[name][0] : null);
// 0x72 atlas görseli: props/tiles/vfx/weapon 0x72 adlarıyla atlasFrame() + atlasImage() kullanır.
export const atlasImage = () => atlas;
// Bir karenin kendi atlas görseli (özgün atlastaki 'x_…' kareleri için atlasImage() yerine bu kullanılır).
export const frameImage = (f) => (f && f[4] ? f[4].img : atlas);

// HUD portresi: sınıfın kahraman sprite'ının üst gövdesi, bekleme animasyonuyla (kare değişince çizilir).
// cv: 20x20 piksellik tuval (CSS ile büyütülür). Atlas hazır değilse false.
export function drawPortrait(cv, charId) {
  const s = atlas && SPRITE_MAP['hero_' + (charId || 'warrior')],
    fr = s && pick(s.base, 'idle');
  if (!cv || !fr) return false;
  const i = Math.floor(performance.now() / 160) % fr.length,
    key = s.base + i;
  if (cv._k === key) return true;
  cv._k = key;
  const c = cv.getContext('2d'),
    [sx, sy, sw, sh, A] = fr[i];
  c.clearRect(0, 0, cv.width, cv.height);
  c.imageSmoothingEnabled = false;
  // karenin üst kısmı (baş + gövde), ortalanmış
  const top = Math.max(0, sh - 22);
  c.drawImage(A.img,sx, sy + top, sw, Math.min(20, sh), (cv.width - sw) / 2, 1, sw, Math.min(20, sh));
  return true;
}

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

// Bir kareyi ayak noktası (x, footY) altta-ortada olacak şekilde çizer. qx/qy: ezilme-uzama çarpanı.
// v: 'img' (normal) | 'white' (vuruş parlaması) | 'blue' (dash hayaleti); görsel, karenin kendi atlasından.
function blit(v, f, x, footY, k, flip, qx = 1, qy = 1) {
  const [sx, sy, sw, sh, A] = f;
  const src = A[v] || (v[0] === '#' ? (A[v] = silhouette(A.img, v)) : A.img); // '#rrggbb': o renkte siluet (faz rengi)
  const w = sw * k,
    h = sh * k;
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(x), Math.round(footY));
  g.scale(flip ? -qx : qx, qy);
  g.drawImage(src, sx, sy, sw, sh, -w / 2, -h, w, h);
  g.restore();
}

// Saldırı nabzı: herhangi bir yeteneğin bekleme süresi yeniden dolduysa (yeni atış) 0→1→0 kısa nabız.
function attackPulse(e, now) {
  const seen = (e._cdSeen ??= {});
  for (const id in e.cd) {
    const c = e.cd[id];
    if (c > (seen[id] ?? 0) + 0.05) {
      e._atkAt = now;
      e._atkId = id;
    }
    seen[id] = c;
  }
  const t = (now - (e._atkAt ?? -1e9)) / 150;
  return t < 1 ? Math.sin(t * Math.PI) : 0;
}
export const lastAttack = (e) => [e._atkAt ?? -1e9, e._atkId];

// Dash hayaletleri: atılış sırasında bırakılan, sönen mavi silüetler (varlıkların altında çizilir).
const ghosts = [];
export function drawGhosts() {
  const now = performance.now();
  let n = 0;
  for (const q of ghosts) {
    const a = 1 - (now - q.t0) / 260;
    if (a <= 0) continue;
    ghosts[n++] = q;
    g.globalAlpha = a * 0.55;
    blit('blue', q.f, q.x, q.y, q.k, q.flip);
  }
  ghosts.length = n;
  g.globalAlpha = 1;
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
  let footY = e.y + e.r * 0.9;
  // saldırırken ezilip genişler; koşarken hafif zıplar
  const atk = attackPulse(e, now),
    bob = moving ? Math.abs(Math.sin((now / 1000) * 12 + e._ph)) * 0.06 : 0,
    // hazırlanma (boss yetenek öncesi): çömelir, sonra fırlamadan önce titrer
    ch = e.chg ? Math.min(1, 1 - e.chg.t / e.chg.max) : 0,
    tr = ch > 0.7 ? Math.sin(now / 18) * 0.04 : 0,
    pose = ch ? CAST_POSE[e.spriteId] : 0;
  // bossa özel duruş: 1 = havalanır (büyücüler), 2 = gerilip büyür (dövüşçüler), yoksa çömelir
  let qx = 1 + atk * 0.16 + (pose === 2 ? -ch * 0.06 : ch * 0.1) + tr,
    qy = 1 - atk * 0.12 + bob + (pose === 2 ? ch * 0.14 : pose === 1 ? ch * 0.04 : -ch * 0.16);
  if (pose === 1) footY -= ch * 16 + Math.sin(now / 160) * 3 * ch;
  if (e._deathQ) [qx, qy] = e._deathQ; // ölüm animasyonu ezilmeyi kendisi verir
  // dash: hayalet bırak (+ başlangıçta toz)
  if (e.dashV) {
    if (!e._dashing) spawnVfx('hitFrost', e.x, footY - 4, e.r * 1.3, {});
    if (now - (e._ghostAt || 0) > 22) {
      e._ghostAt = now;
      ghosts.push({ x: e.x, y: footY, f, k, flip: e._flip, t0: now });
    }
  }
  e._dashing = !!e.dashV;
  if (e.glow) {
    // faz parıltısı (örn. Itsugo Kızıl Mod): sprite ve elindeki kılıç çevresinde nabız gibi atan ışık
    g.save();
    g.shadowColor = e.glow;
    g.shadowBlur = 14 + Math.sin(now / 120) * 6;
    blit('img', f, e.x, footY, k, e._flip, qx, qy);
    g.restore();
  } else blit('img', f, e.x, footY, k, e._flip, qx, qy);
  if (e.tint) {
    // faz rengi: sprite'ın üstüne o renkte yarı saydam siluet
    const a = g.globalAlpha;
    g.globalAlpha = a * (e.tintA ?? 0.45);
    blit(e.tint, f, e.x, footY, k, e._flip, qx, qy);
    g.globalAlpha = a;
  }
  if (ch > 0.55 && Math.sin(now / 35) > 0) {
    // hazırlanmanın sonunda beyaz yanıp söner: "şimdi geliyor"
    const a = g.globalAlpha;
    g.globalAlpha = a * 0.45 * ch;
    blit('white', f, e.x, footY, k, e._flip, qx, qy);
    g.globalAlpha = a;
  }
  if (hurt) {
    // vuruş: beyaz siluet parlaması
    const a = g.globalAlpha;
    g.globalAlpha = a * Math.min(0.85, (e.hurt / 0.12) * 0.85);
    blit('white', f, e.x, footY, k, e._flip, qx, qy);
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
    k = 1 - d.t / (d.dur || 0.4); // 0 → 1
  g.save();
  g.translate(Math.round(d.x), Math.round(d.y + d.r * 0.9));
  g.scale(1 + k * 0.8, 1 - k * 0.85);
  g.globalAlpha = 1 - k;
  blit('img', f, 0, 0, sc, d.flip);
  g.globalAlpha = (1 - k) * Math.min(1, k * 3);
  blit('white', f, 0, 0, sc, d.flip);
  g.restore();
  return true;
}
