// ÖĞRETİCİ MOTORU: tek seferlik, adım adım anlatımlar (karartma + hedefe ışık + konuşma kutusu).
// - Anlatımlar veri olarak tutorialData.js'de: TOURS[id] = () => [{sel, title, text, demo, keys}].
// - Her anlatım bir kez otomatik gösterilir (meta.settings.tut); "?" düğmeleri force ile yeniden oynatır.
// - Açıkken oyun duraklar (önceki paused değeri geri yüklenir; hideOverlay ÇAĞRILMAZ: mağaza/kart ekranı bozulmasın).
// - Açıkken klavye yutulur (Space turu başlatmasın, Shift atılmasın…): Enter/Space/→ ileri, ← geri, Esc atla.
// - Kart/sınıf seçimi gibi bir ekran açıkken gelen anlatım sıraya alınır, ekran kapanınca gösterilir.
import { state } from '../core/state.js';
import { meta, save } from '../core/save.js';
import { sfx } from '../core/audio.js';
import { is } from '../core/keymap.js';
import { overlayKind } from './overlay.js';
import { setTip } from './tooltip.js';
import { TOURS, TOUR_IDS } from './tutorialData.js';
import { demoHtml } from './tutorialDemo.js';

const veteran = (meta.stats.runs || 0) >= 3; // eski kayıtlar: her şey görülmüş sayılır (Ayarlar'dan sıfırlanabilir)
if (!meta.settings.tut) meta.settings.tut = veteran ? Object.fromEntries(TOUR_IDS.map((k) => [k, 1])) : {};
export const seenTut = (id) => !!meta.settings.tut[id];
export function markTut(id) {
  if (seenTut(id)) return;
  meta.settings.tut[id] = 1;
  save(true);
}
// Ayarlar > "Öğreticileri sıfırla": tüm anlatımlar, gizli HUD düğmeleri ve menüdeki YENİ etiketleri baştan
export function resetTuts() {
  meta.settings.tut = {};
  meta.settings.hudSeen = {};
  meta.settings.seenFeat = {};
  save(true);
}

let cur = null; // {id, steps, i, prevPaused, opts}
const queue = [];
export const tutOpen = () => !!cur;
export const tutId = () => cur && cur.id;
// Hedef ekranın görünen kısmına kırpılır (küçük ekranda kaydırılabilir listeler); hiç görünmüyorsa null → kutu ortada
function visRect(sel) {
  const r = rectOf(sel);
  if (!r) return null;
  const left = Math.max(0, r.left),
    top = Math.max(0, r.top),
    right = Math.min(innerWidth, r.right),
    bottom = Math.min(innerHeight, r.bottom);
  if (right - left < 8 || bottom - top < 8) return null;
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

const root = document.createElement('div');
root.id = 'tut';
root.innerHTML = '<div class="tut-hole"></div><div class="tut-box"></div>';
document.body.appendChild(root); // #ui dışında: .ovopen kuralı (overlay açıkken #ui çocuklarını soldurur) etkilemesin
const hole = root.firstChild,
  box = root.lastChild;

// Hedef: seçici, eleman, eleman döndüren fonksiyon veya {left,top,width,height} dikdörtgeni döndüren fonksiyon
function elOf(sel) {
  if (!sel) return null;
  const t = typeof sel === 'function' ? sel() : sel;
  return typeof t === 'string' ? document.querySelector(t) : t;
}
function rectOf(sel) {
  const t = elOf(sel);
  if (!t) return null;
  const r = t.getBoundingClientRect ? t.getBoundingClientRect() : t;
  if (!(r.width > 2 && r.height > 2)) return null; // gizli / boş hedef: adım atlanır
  if (t.getBoundingClientRect && getComputedStyle(t).visibility === 'hidden') return null;
  return r;
}
const usable = (s) => !s.sel || s.optional === false || rectOf(s.sel);

export function runTour(id, opts = {}) {
  if (state.replaying) return false;
  if (!opts.force && seenTut(id)) return false;
  if (!TOURS[id]) return false;
  if (cur) {
    if (cur.id !== id && !queue.some((q) => q.id === id)) queue.push({ id, opts });
    return true;
  }
  // kart / sınıf seçimi gibi bir ekran açıksa (ve anlatım o ekran için değilse) sonra göster
  if (!opts.now && state.mode === 'run' && overlayKind()) {
    if (!queue.some((q) => q.id === id)) queue.push({ id, opts });
    return true;
  }
  const steps = TOURS[id](opts).filter(usable);
  if (!steps.length) {
    markTut(id);
    return false;
  }
  setTip(null);
  cur = { id, steps, i: 0, prevPaused: state.paused, opts };
  state.paused = true;
  root.style.display = 'block';
  addEventListener('keydown', onKey, true);
  addEventListener('resize', place);
  show();
  sfx('click');
  return true;
}

// HUD her güncellemede (ui/hud/index.js): sıradaki anlatımı uygun olunca aç, açıkken konumu tazele
export function tickTut() {
  if (cur) {
    place();
    return;
  }
  if (!queue.length) return;
  if (state.mode === 'run' && overlayKind() && !queue[0].opts.now) return;
  const q = queue.shift();
  runTour(q.id, q.opts);
}

function close(skipped) {
  if (!cur) return;
  const c = cur;
  cur = null;
  markTut(c.id);
  root.style.display = 'none';
  box.innerHTML = '';
  removeEventListener('keydown', onKey, true);
  removeEventListener('resize', place);
  state.paused = c.prevPaused || (state.mode === 'run' && !!overlayKind()); // arada kart ekranı açıldıysa duraklı kalsın
  if (c.opts.onClose) c.opts.onClose(skipped);
}
function go(d) {
  if (!cur) return;
  const n = cur.i + d;
  if (n < 0) return;
  if (n >= cur.steps.length) return close(false);
  cur.i = n;
  sfx('click');
  show();
}

function show() {
  const s = cur.steps[cur.i],
    n = cur.steps.length,
    last = cur.i === n - 1;
  box.className = 'tut-box' + (s.demo ? ' wide' : '');
  box.innerHTML =
    (n > 1 ? `<div class="tut-n">${cur.i + 1} / ${n}</div>` : '') +
    `<h5></h5><p></p>` +
    (s.keys
      ? '<div class="tut-keys">' + s.keys.map(([k, v]) => `<span><kbd>${v}</kbd><i></i></span>`).join('') + '</div>'
      : '') +
    (s.demo ? demoHtml(s.demo) : '') +
    '<div class="tut-btns"><button class="tut-skip">Atla</button><span></span>' +
    (cur.i > 0 ? '<button class="tut-prev">← Geri</button>' : '') +
    `<button class="tut-next go"></button></div>`;
  // metinler textContent ile: çeviri (i18n MutationObserver) tam cümleyi eşleyebilsin
  box.querySelector('h5').textContent = s.title;
  box.querySelector('p').textContent = s.text;
  if (s.keys) box.querySelectorAll('.tut-keys i').forEach((el, i) => (el.textContent = s.keys[i][0]));
  const nx = box.querySelector('.tut-next');
  nx.textContent = s.action ? s.action : last ? 'Anladım ✓' : 'İleri →';
  nx.onclick = () => (s.onAction ? doAction(s) : go(1));
  box.querySelector('.tut-skip').onclick = () => {
    sfx('click');
    close(true);
  };
  const pv = box.querySelector('.tut-prev');
  if (pv) pv.onclick = () => go(-1);
  // küçük ekran: hedef kaydırılabilir bir alanın dışında kalmışsa görünür yere getir (anlatım açıkken oyuncu kaydıramaz)
  const t = elOf(s.sel);
  if (t && t.scrollIntoView) {
    const r = t.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth)
      t.scrollIntoView({ block: r.height > innerHeight * 0.6 ? 'start' : 'center', inline: 'nearest' });
  }
  place();
  setTimeout(place, 60); // kaydırma / yerleşim oturduktan sonra yeniden ölç
}
function doAction(s) {
  const f = s.onAction;
  close(false);
  f();
}

function place() {
  if (!cur) return;
  const s = cur.steps[cur.i],
    r = visRect(s.sel),
    vw = innerWidth,
    vh = innerHeight,
    pad = s.pad ?? 6;
  root.classList.toggle('dim', !r);
  if (r) {
    hole.style.display = 'block';
    hole.style.left = r.left - pad + 'px';
    hole.style.top = r.top - pad + 'px';
    hole.style.width = r.width + pad * 2 + 'px';
    hole.style.height = r.height + pad * 2 + 'px';
  } else hole.style.display = 'none';
  const bw = box.offsetWidth,
    bh = box.offsetHeight,
    m = 12;
  let x, y;
  if (!r) {
    x = (vw - bw) / 2;
    y = (vh - bh) / 2;
  } else {
    const below = vh - r.bottom - pad - m,
      above = r.top - pad - m,
      right = vw - r.right - pad - m,
      left = r.left - pad - m;
    if (below >= bh) {
      y = r.bottom + pad + m;
      x = r.left + r.width / 2 - bw / 2;
    } else if (above >= bh) {
      y = r.top - pad - m - bh;
      x = r.left + r.width / 2 - bw / 2;
    } else if (right >= bw) {
      x = r.right + pad + m;
      y = r.top + r.height / 2 - bh / 2;
    } else if (left >= bw) {
      x = r.left - pad - m - bw;
      y = r.top + r.height / 2 - bh / 2;
    } else {
      // hedef ekranın çoğunu kaplıyor: kutu alta yapışık
      x = (vw - bw) / 2;
      y = vh - bh - m;
    }
  }
  box.style.left = Math.max(m, Math.min(vw - bw - m, x)) + 'px';
  box.style.top = Math.max(m, Math.min(vh - bh - m, y)) + 'px';
}

function onKey(e) {
  if (!cur) return;
  e.stopImmediatePropagation();
  e.preventDefault();
  if (e.repeat) return;
  const s = cur.steps[cur.i];
  if (s.onAction && s.actionKey && is(e, s.actionKey)) return doAction(s);
  if (e.code === 'Escape') {
    sfx('click');
    return close(true);
  }
  if (e.code === 'ArrowLeft') return go(-1);
  if (e.code === 'Enter' || e.code === 'Space' || e.code === 'ArrowRight' || e.code === 'NumpadEnter')
    return s.onAction ? doAction(s) : go(1);
}

// "?" düğmesi: verilen anlatımı baştan oynatır
export function helpBtn(id, cls = 'tutq') {
  const b = document.createElement('button');
  b.className = cls;
  b.textContent = '?';
  b.title = 'Anlatımı yeniden göster';
  b.onclick = (e) => {
    e.stopPropagation();
    runTour(id, { force: true, now: true });
  };
  return b;
}
// Menü sayfaları: sayfa başlığına "?" ekler ve ilk girişte anlatımı açar
export function pageTour(id) {
  const M = document.getElementById('menu'),
    head = M.querySelector('.mhead') || M.querySelector('.mfoot');
  if (head && !head.querySelector('.tutq')) head.appendChild(helpBtn(id));
  setTimeout(() => runTour(id), 30); // yerleşim oturunca ölç
}
