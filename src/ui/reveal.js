import { RARITIES, TIERS } from '../core/rarity.js';
import { itemIconHtml } from './pixelIcons.js';
import { sfx } from '../core/audio.js';
import { showOverlay, hideOverlay, btn } from './overlay.js';
import { atlasAnim, frameImage } from '../render/sprites.js';
import { partLines } from './tooltip.js';
// Sandık açılışı: sandık sallanır, aralığından sızan ışık nadirlik renklerinde kademe kademe yükselir ve
// gerçek nadirlikte durur; sonra kapak açılır, eşya yükselir. Sonuç bu ana kadar hiçbir yerde görünmez
// (yere düşen eşya ve bildirim, onReveal ile açılıştan SONRA gelir).
const SCALE = 9; // 16 px sandık → 144 px

function drawChest(cv, frame) {
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, cv.width, cv.height);
  if (!frame) return;
  const [sx, sy, sw, sh] = frame;
  c.drawImage(frameImage(frame), sx, sy, sw, sh, 0, 0, sw * SCALE, sh * SCALE);
}

export function revealItem(def, onReveal, opts = {}) {
  const r = RARITIES[def.rarity],
    animName = opts.cursed || def.cursed ? 'chest_mimic_open_anim' : 'chest_full_open_anim',
    frames = () => atlasAnim(animName) || []; // atlas henüz yüklenmediyse boş; çizimde tekrar bakılır
  const stage = document.createElement('div');
  stage.className = 'chestStage';
  stage.style.setProperty('--c', RARITIES.common.col);
  stage.innerHTML =
    '<div class="cs-rays"></div><div class="cs-glow"></div>' +
    '<div class="cs-box"><canvas class="cs-chest" width="' + 16 * SCALE + '" height="' + 16 * SCALE + '"></canvas>' +
    '<div class="cs-seam"></div></div><div class="cs-item">' + itemIconHtml(def) + '</div>';
  const cv = stage.querySelector('canvas');
  let shown = -1; // çizilen kare (açılınca 2)
  const paint = (i) => {
    const f = frames()[i];
    if (f) {
      drawChest(cv, f);
      shown = i;
    }
  };
  paint(0);
  let tries = 0;
  const wait = setInterval(() => {
    // atlas sonradan yüklenirse sandığı yine de göster (en fazla ~5 sn dener)
    if (shown < 0 && ++tries < 50) paint(done ? 2 : 0);
    else clearInterval(wait);
  }, 100);
  const res = document.createElement('div');
  res.className = 'chestRes';
  res.innerHTML = '<span class="dim">Sandık açılıyor…</span>';
  const ok = btn('Al', hideOverlay, true),
    skip = btn('Atla', () => finish());
  ok.classList.add('chestOk');
  let done = false;
  const timers = [];
  const later = (ms, f) => timers.push(setTimeout(f, ms));

  // nadirlik tırmanışı: Yaygın'dan gerçek kademeye; her basamakta ışık rengi değişir, sarsıntı artar
  const steps = TIERS.slice(0, r.tier + 1);
  let tAt = 350;
  steps.forEach((id, i) => {
    later(tAt, () => {
      if (done) return;
      stage.style.setProperty('--c', RARITIES[id].col);
      stage.dataset.lv = Math.min(4, i);
      stage.classList.remove('bump');
      void stage.offsetWidth; // animasyonu yeniden başlat
      stage.classList.add('bump');
      sfx('click');
    });
    tAt += 520 + i * 90; // yükseldikçe gerilim: basamaklar uzar
  });
  later(tAt, () => finish());

  function finish() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    stage.style.setProperty('--c', r.col);
    stage.dataset.lv = Math.min(4, r.tier);
    stage.classList.remove('bump');
    stage.classList.add('open', 't' + r.tier);
    // kapak açılır (3 kare)
    [0, 1, 2].forEach((i) => setTimeout(() => paint(i), i * 70));
    let stats = '';
    try {
      stats = partLines(def.build({ def, kills: 0 }));
    } catch (e) {}
    res.style.setProperty('--c', r.col);
    res.className = 'chestRes on t' + r.tier;
    res.innerHTML =
      '<small style="color:' + r.col + '">' + r.name + '</small>' +
      '<b style="color:' + r.col + '">' + def.name + '</b>' +
      (stats ? '<div class="cr-stats">' + stats + '</div>' : '') +
      (def.desc ? '<div class="dim cr-desc">' + def.desc + '</div>' : '') +
      (def.cursed ? '<div class="cr-curse">☠ Lanetli eşya!</div>' : '');
    ok.disabled = false;
    skip.style.display = 'none';
    sfx(r.tier >= 3 ? 'level' : 'item');
    for (let i = 0, n = 10 + r.tier * 6; i < n; i++) {
      const s = document.createElement('i'),
        a = Math.random() * 6.28,
        d = 70 + Math.random() * 160;
      s.className = 'spark';
      s.style.cssText =
        'left:50%;top:40%;background:' + (i % 3 ? r.col : '#fff3c4') +
        ';--x:' + Math.cos(a) * d + 'px;--y:' + (Math.sin(a) * d - 40) + 'px';
      stage.appendChild(s);
      setTimeout(() => s.remove(), 1200);
    }
    onReveal && onReveal();
  }
  showOverlay(opts.title || (def.cursed ? 'Lanetli sandık' : 'Sandık'), [stage, res, ok, skip], 'chest');
}
