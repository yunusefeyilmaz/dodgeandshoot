import { pageTour, resetTuts } from '../tutorial.js';
import { M, $, go, back } from './helpers.js';
import { meta, save } from '../../core/save.js';
import {
  ACTIONS,
  keyOf,
  resetKeys,
  rebind,
  keyName,
} from '../../core/keymap.js';
import { sfx } from '../../core/audio.js';
import { applyLayout, toggleFullscreen } from '../touch.js';
import { mainScreen } from './home.js';
import { getLang, applyLang } from '../../i18n/index.js';
import { toggleMute } from '../../core/audio.js';

// onBack: geri düğmesi (ana menüden açılınca ana menüye; oyun içinden açılınca duraklatma menüsüne döner)
export function settingsScreen(onBack = () => go(mainScreen)) {
  // tuş atama: bir tuşa tıkla, sonra yeni tuşa bas (çakışan tuş yer değiştirir)
  M.innerHTML = `<div class="mwrap wide"><div class="mhead">${back}<h2>Ayarlar</h2></div><h3>Genel</h3><div class="keys"><div class="krow"><span>Dil</span><button id="sLang"></button></div><div class="krow"><span>Ses</span><button id="sMute"></button></div><div class="krow"><span>Öğreticiler</span><button id="sTut">Sıfırla</button></div></div><h3>Performans</h3><div class="keys"><div class="krow"><span>Dokunmatik kontroller</span><button id="sTouch"></button></div><div class="krow"><span>Tam ekran</span><button id="sFull"></button></div><div class="krow"><span>Grafik kalitesi</span><button id="sGfx"></button></div><div class="krow"><span>Yavaşlatma/sersemletme (sana)</span><button id="sCc"></button></div><div class="krow"><span>Ekran sarsıntısı</span><button id="sShk"></button></div><div class="krow"><span>Görsel efekt yoğunluğu</span><button id="sFxi"></button></div><div class="krow"><span>FPS göstergesi</span><button id="sFps"></button></div></div><h3>Ses</h3><div class="keys"><div class="krow"><span>Oyun içi ipuçları</span><button id="sTips"></button></div><div class="krow"><span>Müzik</span><button id="sMusic"></button></div><div class="krow"><span>Müzik seviyesi</span><button id="sMv"></button></div><div class="krow"><span>Efekt seviyesi</span><button id="sSv"></button></div></div><h3>Tuş atamaları</h3><div class="sub">Bir tuşa tıkla, sonra yeni tuşa bas. Ok tuşları her zaman da hareket ettirir. İptal için Esc.</div>
    <div class="keys">${ACTIONS.map(([id, name]) => `<div class="krow"><span>${name}</span><button data-a="${id}"></button></div>`).join('')}</div><div class="treehead"><span></span><button id="kReset">Varsayılana dön</button></div></div>`;
  const lv = ['0%', '25%', '50%', '75%', '100%'],
    idx = (v) => Math.round((v ?? 0.5) * 4),
    snd = () => {
      $('sMusic').textContent =
        meta.settings.music === false ? 'Pasif' : 'Aktif';
      $('sMv').textContent = lv[idx(meta.settings.mvol)];
      $('sSv').textContent = lv[idx(meta.settings.sfx ?? meta.settings.vol)];
    };
  snd();
  const TM = ['auto', 'on', 'off'],
    TN = { auto: 'Otomatik', on: 'Açık', off: 'Kapalı' },
    tm = () => ($('sTouch').textContent = TN[meta.settings.touch || 'auto']);
  tm();
  $('sTouch').onclick = () => {
    meta.settings.touch =
      TM[(TM.indexOf(meta.settings.touch || 'auto') + 1) % 3];
    save(true);
    applyLayout();
    tm();
  };
  $('sFull').textContent = 'Aç / Kapat';
  $('sFull').onclick = () => toggleFullscreen();
  const GF = ['auto', 'high', 'medium', 'low'],
    GN = { auto: 'Otomatik', high: 'Yüksek', medium: 'Orta', low: 'Düşük' },
    gf = () => {
      $('sGfx').textContent = GN[meta.settings.gfx || 'auto'];
      $('sFps').textContent = meta.settings.fps ? 'Aktif' : 'Pasif';
    };
  gf();
  $('sGfx').onclick = () => {
    meta.settings.gfx = GF[(GF.indexOf(meta.settings.gfx || 'auto') + 1) % 4];
    save(true);
    gf();
  };
  const SK = ['off', 'low', 'normal'],
    SN = { off: 'Kapalı', low: 'Az', normal: 'Normal' };
  const sk = () => ($('sShk').textContent = SN[meta.settings.shake || 'low']);
  sk();
  $('sShk').onclick = () => {
    meta.settings.shake =
      SK[(SK.indexOf(meta.settings.shake || 'low') + 1) % 3];
    save(true);
    sk();
  };
  // kendi efektlerimizin parlaklığı/parçacık sayısı; düşman mermileri ve uyarılar her zaman tam görünür (render/index.js)
  const FI = ['low', 'normal', 'high'],
    FN = { low: 'Az', normal: 'Normal', high: 'Yüksek' },
    fi = () => ($('sFxi').textContent = FN[meta.settings.fxi || 'normal']);
  fi();
  $('sFxi').onclick = () => {
    meta.settings.fxi = FI[(FI.indexOf(meta.settings.fxi || 'normal') + 1) % 3];
    save(true);
    fi();
  };
  const cc = () =>
    ($('sCc').textContent = meta.settings.cc === true ? 'Aktif' : 'Pasif');
  cc();
  $('sCc').onclick = () => {
    meta.settings.cc = meta.settings.cc !== true;
    save(true);
    cc();
  };
  $('sFps').onclick = () => {
    meta.settings.fps = !meta.settings.fps;
    save(true);
    gf();
  };
  const tp = () =>
    ($('sTips').textContent = meta.settings.tips === false ? 'Pasif' : 'Aktif');
  tp();
  $('sTut').onclick = () => {
    resetTuts();
    sfx('click');
    $('sTut').textContent = 'Sıfırlandı ✓';
  };
  $('sTips').onclick = () => {
    meta.settings.tips = meta.settings.tips === false;
    save(true);
    tp();
  };
  $('sMusic').onclick = () => {
    meta.settings.music = meta.settings.music === false;
    save(true);
    snd();
  };
  $('sMv').onclick = () => {
    meta.settings.mvol = ((idx(meta.settings.mvol) + 1) % 5) / 4;
    save(true);
    snd();
  };
  $('sSv').onclick = () => {
    meta.settings.sfx =
      ((idx(meta.settings.sfx ?? meta.settings.vol) + 1) % 5) / 4;
    save(true);
    snd();
    sfx('click');
  };
  const draw = () =>
    M.querySelectorAll('[data-a]').forEach(
      (b) => (b.textContent = keyName(keyOf(b.dataset.a))),
    );
  draw();
  $('mBack').onclick = onBack;
  // dil + ses (oyun içinden de değiştirilebilsin diye burada; ana menü altındaki kısayollar da duruyor)
  const lg = () => ($('sLang').textContent = getLang() === 'en' ? 'English' : 'Türkçe'),
    mt = () => ($('sMute').textContent = meta.settings.mute ? 'Kapalı' : 'Açık');
  lg();
  mt();
  $('sLang').onclick = () => {
    meta.settings.lang = getLang() === 'en' ? 'tr' : 'en';
    save(true);
    applyLang();
    sfx('click');
    lg();
  };
  $('sMute').onclick = () => {
    toggleMute();
    mt();
  };
  $('kReset').onclick = () => {
    resetKeys();
    save(true);
    draw();
  };
  M.querySelectorAll('[data-a]').forEach(
    (b) =>
      (b.onclick = () => {
        b.textContent = 'Bir tuşa bas...';
        const h = (e) => {
          e.preventDefault();
          e.stopPropagation();
          window.removeEventListener('keydown', h, true);
          if (e.code !== 'Escape') rebind(b.dataset.a, e.code);
          save(true);
          draw();
        };
        window.addEventListener('keydown', h, true);
      }),
  );
  pageTour('p_set');
}
