// Emoji → piksel ikon. Oyun metinleri (veri, i18n, ipuçları) emoji ile yazılmaya devam eder; burası
// 1) DOM'a eklenen her metindeki eşlenmiş emojileri <pxi-icon class="pxi"> ikonuna çevirir (i18n gibi MutationObserver),
// 2) tuvale yazılan emojiler için drawIcon() sunar.
// Eşleme ve atlas: tools/make-icons.py → src/ui/pixelIconMap.js + assets/ui/icons.png. Eşlenmeyen
// karakterler (→, ★, ✓ gibi tipografik işaretler) olduğu gibi kalır.
import { EMOJI_ICON, ITEM_ICON, ICON_COLS, ICON_ROWS } from './pixelIconMap.js';

const SRC = 'assets/ui/icons.png';
const keys = Object.keys(EMOJI_ICON).sort((a, b) => b.length - a.length);
// U+FE0F (emoji görünüm seçicisi) eşlemeden önce atılır; anahtarlarda yoktur
const RX = new RegExp('(?:' + keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'gu');
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'TITLE', 'OPTION']);

export const iconIndex = (s) => EMOJI_ICON[String(s).replace(/️/g, '')];

function iconEl(i, emoji) {
  // kendi etiketi: eski CSS'teki `button i`, `.bar i`, `.ico span` gibi kurallar bulaşmasın
  const el = document.createElement('pxi-icon');
  el.className = 'pxi';
  el.style.setProperty('--x', i % ICON_COLS); // konum CSS'te ikon boyutuyla çarpılır (5-pixel.css .pxi)
  el.style.setProperty('--y', Math.floor(i / ICON_COLS));
  // emoji ikonun içinde görünmez metin olarak kalır: textContent karşılaştırmaları (HUD'un "değiştiyse
  // yaz" kontrolleri) aynı sonucu verir, kopyalanan metin ve ekran okuyucu emojiyi görür
  el.textContent = emoji;
  return el;
}

function convert(node) {
  const s = node.nodeValue,
    par = node.parentNode;
  if (!s || !par || SKIP.has(par.nodeName) || (par.classList && par.classList.contains('pxi'))) return;
  RX.lastIndex = 0;
  if (!RX.test(s)) return;
  RX.lastIndex = 0;
  const frag = document.createDocumentFragment();
  let last = 0,
    m;
  while ((m = RX.exec(s))) {
    if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
    frag.appendChild(iconEl(iconIndex(m[0]), m[0]));
    last = m.index + m[0].length;
  }
  if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
  node.parentNode.replaceChild(frag, node);
}
function walk(root) {
  const w = document.createTreeWalker(root, 4),
    list = [];
  let n;
  while ((n = w.nextNode())) list.push(n);
  list.forEach(convert);
}

if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.body) {
  new MutationObserver((records) => {
    for (const m of records) {
      if (m.type === 'characterData') convert(m.target);
      for (const a of m.addedNodes) a.nodeType === 3 ? convert(a) : a.nodeType === 1 && walk(a);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  walk(document.body);
  document.documentElement.style.setProperty('--pxi-cols', ICON_COLS);
  document.documentElement.style.setProperty('--pxi-rows', ICON_ROWS);
}

// ---- eşyalar (data/items.js; emoji alanları yok, id ile eşlenir). Lanetli/bilinmeyen eşya: kafatası/çanta.
const itemIndex = (def) =>
  (def && ITEM_ICON[def.id]) ?? iconIndex(def && def.cursed ? '💀' : '🎒');
export const itemIconHtml = (def) => {
  const i = itemIndex(def);
  return `<pxi-icon class="pxi" style="--x:${i % ICON_COLS};--y:${Math.floor(i / ICON_COLS)}"></pxi-icon>`;
};

// ---- tuval
let img = null;
if (typeof Image !== 'undefined') {
  const i = new Image();
  i.onload = () => (img = i);
  i.src = SRC;
}
// Tuvale emoji yerine piksel ikon çizer (merkez x, taban çizgisi y — fillText gibi). Eşleme yoksa
// ya da atlas yüklenmediyse fillText'e düşer. size: piksel yüksekliği (≈ font boyutu).
export const drawItemIcon = (g, def, x, y, size) => drawIconAt(g, itemIndex(def), '', x, y, size);
export const drawIcon = (g, text, x, y, size) => drawIconAt(g, iconIndex(text), text, x, y, size);
function drawIconAt(g, i, text, x, y, size) {
  if (i === undefined || !img) return text && g.fillText(text, x, y);
  const s = Math.round(size / 16) * 16 || 16; // tam piksel katı: keskin kalsın
  const prev = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;
  g.drawImage(img, (i % ICON_COLS) * 16, Math.floor(i / ICON_COLS) * 16, 16, 16, Math.round(x - s / 2), Math.round(y - s * 0.82), s, s);
  g.imageSmoothingEnabled = prev;
}
