import { state, toast } from '../../core/state.js';
import { meta, save } from '../../core/save.js';
import { toggleMute, sfx } from '../../core/audio.js';
import { is, keyOf, keyName } from '../../core/keymap.js';
import { LABELS, DESCS } from '../../core/labels.js';
import { startWave } from '../../systems/run/waves.js';
import { abandonRun } from '../../systems/run/tracking.js';
import { openShop } from '../shop.js';
import { hideOverlay, overlayKind, confirmBox, showOverlay } from '../overlay.js';
import { settingsScreen } from '../menu/settings.js';
import { setTip, tipOn } from '../tooltip.js';
import { $, panels, open, anyOpen } from './dom.js';
import { hudState } from './hudState.js';
import { runTour, helpBtn } from '../tutorial.js';
import { hudRevealed, featureTour } from '../tutorialHooks.js';

export function toggleQuests() {
  meta.settings.questsClosed = !meta.settings.questsClosed;
  save(true);
  sfx('click');
}
export function refreshKbd() {
  document.querySelectorAll('[data-p]').forEach((b) => {
    const k = b.querySelector('kbd');
    if (k) k.textContent = keyName(keyOf(b.dataset.p));
  });
  const sk = $('startBtn').querySelector('kbd');
  if (sk) sk.textContent = keyName(keyOf('wave'));
}
function leaveRun() {
  // oyun içinden ana menüye dönüş (onaylı)
  if (state.mode !== 'run' || state.over) return;
  confirmBox(
    'Emin misin? Turu bitirip ana menüye dönmek istiyor musun?',
    () => {
      abandonRun();
      location.reload();
    },
  );
}
// Oyun içi duraklatma menüsü (Esc / ☰): devam, ayarlar (dil, ses, grafik, tuşlar…), ana menüye dön
const M = document.getElementById('menu');
const settingsOpen = () => M.classList.contains('ingame');
export function openPause() {
  if (state.mode !== 'run' || state.over) return;
  const b = (html, f) => {
    const x = document.createElement('button');
    x.innerHTML = html;
    x.onclick = () => {
      sfx('click');
      f();
    };
    return x;
  };
  showOverlay(
    'Duraklatıldı',
    [
      b('▶ Devam', hideOverlay),
      b('⚙️ Ayarlar', openIngameSettings),
      b('📖 Öğretici', () => {
        hideOverlay();
        runTour('run', { force: true });
      }),
      b('Ana menüye dön', () => {
        hideOverlay();
        leaveRun();
      }),
    ],
    'pause',
  );
}
function openIngameSettings() {
  hideOverlay();
  state.paused = true;
  M.classList.add('ingame');
  M.style.display = 'flex';
  settingsScreen(closeIngameSettings);
}
function closeIngameSettings() {
  M.classList.remove('ingame');
  M.style.display = 'none';
  M.innerHTML = '';
  setTip(null);
  refreshKbd(); // tuşlar değişmiş olabilir
  openPause();
}
function toggle(p) {
  if (!hudRevealed(p)) return; // kademeli açılış: henüz belirmemiş menü
  if (p === 'shop') {
    if (overlayKind() === 'shop') hideOverlay();
    else if (!overlayKind() && state.weapon) {
      openShop();
      featureTour('shop');
    }
    return;
  }
  if (p === 'menu') {
    if (overlayKind() === 'pause') hideOverlay();
    else if (!overlayKind()) openPause();
    return;
  }
  panels[p].style.display = open(p) ? 'none' : 'block';
  if (open(p)) featureTour(p);
}
export function initHud() {
  $('startBtn').onclick = startWave;
  $('hHelp').onclick = () => state.mode === 'run' && runTour('run', { force: true, now: !overlayKind() });
  for (const [pid, id] of [['invP', 'inv'], ['clsP', 'cls'], ['petP', 'pet']]) $(pid).querySelector('h4').appendChild(helpBtn(id));
  hudState.shopBtn = document.querySelector('[data-p=shop]');
  $('auto').onchange = (e) => (state.wave.auto = e.target.checked);
  document
    .querySelectorAll('[data-p]')
    .forEach(
      (b) => (b.onclick = () => state.mode === 'run' && toggle(b.dataset.p)),
    );
  const tipHtml = (t, d) => () =>
    '<b>' + t + '</b><div class="dim">' + d + '</div>';
  tipOn(
    $('hpf').parentElement,
    tipHtml('Can', '0 olursa oyun biter. Tur bitince %25 yenilenir.'),
  );
  tipOn(
    $('xpf').parentElement,
    tipHtml('Deneyim', 'Dolunca seviye atlarsın ve bir kart seçersin.'),
  );
  tipOn(
    $('coins'),
    tipHtml('Seviye · Altın', 'Altın ile Yükseltmeler (B) ekranından nitelik alınır.'),
  );
  tipOn(
    $('startBtn'),
    tipHtml(
      'Turu başlat',
      'Sıradaki turu başlatır. Otomatik tur açıksa kendisi başlar.',
    ),
  );
  tipOn(
    $('auto').parentElement,
    tipHtml('Otomatik tur', 'Tur bitince 2 sn sonra yeni tur kendiliğinden başlar.'),
  );
  const BUTTON_TIPS = {
    inv: ['Envanter (I)', 'Eşyalar burada. Tıklayıp satabilirsin.'],
    stat: ['Nitelikler (C)', 'Tüm niteliklerini ve kartlarını gör.'],
    cls: ['Sınıflar (K)', 'Sınıf yuvaların, kombolar. Sınıfı bırakabilirsin.'],
    pet: ['Yoldaşlar (P)', 'Yoldaşlarını ve yeteneklerini yönet, bırak.'],
    shop: ['Yükseltmeler (B)', 'Altın ile yetenek ağacından nitelik al.'],
    hHelp: ['Öğretici', 'Arayüz anlatımını yeniden göster.'],
    menu: ['Menü (Esc)', 'Oyunu duraklatır: ayarlar, dil, ses ve ana menüye dönüş.'],
  };
  for (const k in BUTTON_TIPS)
    tipOn(document.querySelector(k === 'hHelp' ? '#hHelp' : '[data-p=' + k + ']'), tipHtml(...BUTTON_TIPS[k]));
  $('statGrid').onmouseover = (e) => {
    const k = e.target.dataset && e.target.dataset.k;
    setTip(
      k
        ? () =>
            '<b>' + LABELS[k] + '</b><div class="dim">' + DESCS[k] + '</div>'
        : null,
    );
  };
  $('statGrid').onmouseleave = () => setTip(null);
  $('ts').onmouseover = $('statGrid').onmouseover;
  $('ts').onmouseleave = () => setTip(null);
  addEventListener('keydown', (e) => {
    if (is(e, 'mute')) {
      toggleMute();
      toast(meta.settings.mute ? 'Ses kapalı' : 'Ses açık');
    }
    if (state.mode !== 'run') return;
    if (is(e, 'inv')) toggle('inv');
    else if (is(e, 'stat')) toggle('stat');
    else if (is(e, 'cls')) toggle('cls');
    else if (is(e, 'pet')) toggle('pet');
    else if (is(e, 'shop')) toggle('shop');
    else if (is(e, 'quests')) toggleQuests();
    else if (is(e, 'wave')) {
      e.preventDefault();
      if (!overlayKind()) startWave();
    } else if (is(e, 'menu')) {
      if (settingsOpen()) closeIngameSettings();
      else if (anyOpen())
        Object.values(panels).forEach((p) => (p.style.display = 'none'));
      else if (['shop', 'confirm', 'poi', 'pause', 'altar', 'merchant', 'chest'].includes(overlayKind()))
        hideOverlay();
      else if (!overlayKind()) openPause();
    }
  });
  document.querySelector('.qtitle').onclick = () => toggleQuests();
  $('c').addEventListener('mousedown', (ev) => {
    // düşmana tıkla: hedef kartı
    if (state.mode !== 'run') return;
    const x = state.view.x + ev.clientX,
      y = state.view.y + ev.clientY;
    let best = null,
      bd = 1e9;
    for (const e of state.ents)
      if (e.team === 'e' && e.hp > 0 && !e.under) {
        const d = Math.hypot(e.x - x, e.y - y) - e.r;
        if (d < 14 && d < bd) {
          bd = d;
          best = e;
        }
      }
    state.target = best;
  });
}
