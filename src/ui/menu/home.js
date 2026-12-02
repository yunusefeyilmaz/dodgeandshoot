import { SPLASHES } from '../../data/splashes.js';
import { pageTour } from '../tutorial.js';
import { M, $, hov, go } from './helpers.js';
import { meta, wipe, save } from '../../core/save.js';
import { getLang, applyLang } from '../../i18n/index.js';
import { toggleMute } from '../../core/audio.js';
import { points } from '../../systems/meta/bossTree.js';
import { tipOf } from '../../data/tips.js';
import { acc } from '../../systems/meta/progress.js';
import {
  REWARDS,
  accNeed,
  titleOf,
  MAX_ACC,
  accountBonus,
  rwText,
} from '../../data/account.js';
import { starPoints } from '../../systems/meta/campaign.js';
import { weaponScreen } from './play.js';
import { charsScreen } from './characters.js';
import { starsScreen } from './stars.js';
import { codexScreen } from './codex.js';
import { guideScreen } from './guide.js';
import { achScreen } from './achievements.js';
import { statScreen } from './stats.js';
import { settingsScreen } from './settings.js';
import { nameScreen } from './name.js';
import { savedRun, resumeRun } from '../../systems/run/runSave.js';
import { WEAPONS } from '../../data/weapons.js';

// [id, yazı, gereken koşu sayısı, ekran]
const FEATS = [
  ['mChars', 'Karakterler', 1, charsScreen],
  ['mStars', 'Yıldız Yetenekleri', 2, starsScreen],
  ['mCodex', 'Kodeks', 2, codexScreen],
  ['mAch', 'Başarılar', 1, achScreen],
  ['mGuide', 'Rehber', 0, guideScreen],
  ['mStat', 'İstatistikler', 2, statScreen],
  ['mSet', 'Ayarlar', 0, settingsScreen],
];
export function mainScreen() {
  const a = acc(),
    al = a.lvl,
    need = accNeed(al),
    pct = al >= MAX_ACC ? 100 : (100 * a.xp) / need,
    nxt = REWARDS[al + 1],
    bn = accountBonus(al);
  // aktif bonuslar: ikon yığını yerine kısa metin
  const act = [
    bn.gold && 'Altın +' + bn.gold,
    bn.hp && 'Can +' + bn.hp,
    bn.dmg && 'Hasar +%' + Math.round(bn.dmg * 100),
    bn.luck && 'Şans +' + bn.luck,
    bn.reroll && 'Yenile +' + bn.reroll,
    bn.ban && 'Yasakla +' + bn.ban,
    bn.card && 'Kart ×' + bn.card,
  ].filter(Boolean);
  const sv = savedRun(); // yarıda kalan koşu (tur arası otomatik kayıt)
  // KADEMELİ AÇILIŞ: yeni oyuncu ilk koşuda boğulmasın. Menü bölümleri oynanan koşu sayısıyla açılır,
  // yeni açılan bölümde bir kez "YENİ" etiketi çıkar. Eski kayıtlar (3+ koşu) her şeyi açık ve görülmüş bulur.
  const runs = meta.stats.runs || 0;
  if (!meta.settings.seenFeat)
    meta.settings.seenFeat = runs >= 3 ? Object.fromEntries(FEATS.map((f) => [f[0], 1])) : {};
  const seen = meta.settings.seenFeat,
    feats = FEATS.filter((f) => runs >= f[2]),
    hidden = FEATS.length - feats.length;
  M.innerHTML = `<div class="mm"><div class="logo"><h1>DODGE<br>AND SHOOT</h1><span class="splash" id="mSplash"></span></div>
    <div class="mm-grid"><div class="mm-left">${
      sv
        ? `<button class="big go" id="mResume">▶ DEVAM ET<small>${sv.mapName} · Tur ${sv.n + 1} · ${WEAPONS[sv.weapon]?.name || ''}</small></button><button class="newrun" id="mNew">Yeni oyun</button>`
        : '<button class="big go" id="mPlay">▶ OYNA</button>'
    }
      <div class="mm-btns">${feats
        .map(
          ([id, label, need]) =>
            `<button id="${id}">${label}${id === 'mStars' ? ` <i>${starPoints() ? '●' : ''}</i>` : ''}${need && !seen[id] ? '<em class="newtag">YENİ</em>' : ''}</button>`,
        )
        .join('')}</div>${hidden ? `<div class="dim mm-more">Koşu oynadıkça yeni bölümler açılır (${hidden} kilitli)</div>` : ''}</div>
      <aside class="rank"><div class="rk-top"><div class="rk-badge" style="--xp:${pct}"><b>${al}</b></div><div><small>HESAP RÜTBESİ</small><h3>${titleOf(al)}</h3><small>${al >= MAX_ACC ? 'MAKS.' : a.xp + ' / ' + need + ' Deneyim'}</small></div></div>
        <div class="rk-bar"><i style="width:${pct}%"></i></div>
        ${nxt ? `<div class="rk-next"><small>SIRADAKİ ÖDÜL · Sv ${al + 1}</small><b>${nxt.icon} ${rwText(nxt)}</b></div>` : '<div class="rk-next"><b>Tüm ödüller açık!</b></div>'}
        ${act.length ? '<div class="rk-act"><small>AKTİF BONUSLAR</small><span>' + act.join(' · ') + '</span></div>' : ''}
        <div class="rk-res"><span title="Ruh: karakter açar">👻 <b>${meta.souls || 0}</b></span><span title="Boss Puanı: silah ağacı">🏆 <b>${points()}</b></span><span title="Yıldız Puanı: yıldız yetenekleri">⭐ <b>${starPoints()}</b></span></div></aside></div>
    <div class="dim tipline">${tipOf((Math.random() * 99) | 0)}</div>
    <div class="mfoot"><button id="mName">👤 <span class="nmv"></span></button><button id="mMute"></button><button id="mWipe">Kaydı sil</button><button id="mLang"></button></div></div>`;
  const mute = () =>
    ($('mMute').textContent =
      'Ses: ' + (meta.settings.mute ? 'kapalı' : 'açık') + ' (M)');
  mute();
  M.querySelector('.nmv').textContent = meta.name || '';
  $('mName').onclick = () => go(() => nameScreen(mainScreen));
  hov($('mName'), 'Adını değiştir (oyunda karakterinin üstünde görünür)');
  const playBtn = $(sv ? 'mNew' : 'mPlay');
  playBtn.onclick = () => go(weaponScreen);
  if (sv) {
    $('mResume').onclick = () => {
      M.style.display = 'none';
      resumeRun();
    };
    hov($('mResume'), 'Yarıda kalan koşuna, son tur arasından devam et');
  }
  for (const [id, , , screen] of feats)
    $(id).onclick = () => {
      if (!seen[id]) {
        seen[id] = 1;
        save(true);
      }
      go(screen);
    };
  const lg = () =>
    ($('mLang').textContent =
      'Dil: ' + (getLang() === 'en' ? 'English' : 'Türkçe'));
  lg();
  $('mLang').onclick = () => {
    meta.settings.lang = getLang() === 'en' ? 'tr' : 'en';
    save(true);
    applyLang();
    mainScreen();
  };
  $('mMute').onclick = () => {
    toggleMute();
    mute();
  };
  $('mWipe').onclick = () =>
    confirm('Tüm ilerleme (açılanlar, istatistikler, puanlar) silinsin mi?') &&
    wipe();
  hov(playBtn, sv ? 'Yeni oyuna başla (yarıda kalan koşu silinir)' : 'Silah seç ve yeni oyuna başla');
  hov($('mWipe'), 'Tarayıcıdaki kayıtlı ilerlemeyi siler');
  if ($('mCodex'))
    hov(
    $('mCodex'),
    'Keşfettiğin kartlar, sınıflar, eşyalar ve bosslar. Keşfedilmemişler gizemli kalır.',
  );
  splash();
  pageTour('p_main');
}

// logonun yanındaki eğik şaka yazısı: her açılışta rastgele, tıklayınca yenisi
let lastSplash = -1;
function splash() {
  const el = document.getElementById('mSplash');
  if (!el) return;
  let i;
  do i = Math.floor(Math.random() * SPLASHES.length);
  while (i === lastSplash && SPLASHES.length > 1);
  lastSplash = i;
  el.textContent = SPLASHES[i][0]; // tam cümle: EN çevirisi i18n gözlemcisiyle
  el.onclick = splash;
}
