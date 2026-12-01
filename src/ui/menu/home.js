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

export function mainScreen() {
  const a = acc(),
    al = a.lvl,
    need = accNeed(al),
    pct = al >= MAX_ACC ? 100 : (100 * a.xp) / need,
    nxt = REWARDS[al + 1],
    bn = accountBonus(al);
  const track = [];
  for (let lv = Math.max(2, al - 1); lv <= Math.min(MAX_ACC, al + 5); lv++)
    track.push(
      `<div class="trk ${lv <= al ? 'got' : lv === al + 1 ? 'next' : ''}" title="Sv ${lv}: ${rwText(REWARDS[lv])}"><em>${REWARDS[lv].icon}</em><small>Sv ${lv}</small></div>`,
    );
  const act = [
    bn.gold && '🪙 +' + bn.gold,
    bn.hp && '❤️ +' + bn.hp,
    bn.dmg && '💥 +%' + Math.round(bn.dmg * 100),
    bn.luck && '🍀 +' + bn.luck,
    bn.reroll && '🔄 +' + bn.reroll,
    bn.ban && '🚫 +' + bn.ban,
    bn.card && '🎴 ×' + bn.card,
  ].filter(Boolean);
  M.innerHTML = `<div class="mm"><h1>DODGE<br>AND SHOOT</h1>
    <div class="mm-grid"><div class="mm-left"><button class="big go" id="mPlay">▶ OYNA</button>
      <div class="mm-btns"><button id="mChars"><b>🎭</b>Karakterler</button><button id="mStars"><b>⭐</b>Yıldız Yetenekleri <i>${starPoints() ? '●' : ''}</i></button><button id="mCodex"><b>📖</b>Kodeks</button><button id="mAch"><b>🏆</b>Başarılar</button><button id="mGuide"><b>❓</b>Rehber</button><button id="mStat"><b>📊</b>İstatistikler</button><button id="mSet"><b>⚙️</b>Ayarlar</button></div></div>
      <aside class="rank"><div class="rk-top"><div class="rk-badge" style="--xp:${pct}"><b>${al}</b></div><div><small>HESAP RÜTBESİ</small><h3>${titleOf(al)}</h3><small>${al >= MAX_ACC ? 'MAX' : a.xp + ' / ' + need + ' XP'}</small></div></div>
        <div class="rk-bar"><i style="width:${pct}%"></i></div>
        ${nxt ? `<div class="rk-next"><small>SIRADAKİ ÖDÜL · Sv ${al + 1}</small><b>${nxt.icon} ${rwText(nxt)}</b></div>` : '<div class="rk-next"><b>Tüm ödüller açık!</b></div>'}
        <div class="rk-track">${track.join('')}</div>
        ${act.length ? '<div class="rk-act"><small>AKTİF BONUSLAR</small><span>' + act.join(' · ') + '</span></div>' : ''}
        <div class="rk-res"><span title="Ruh: karakter açar">👻 <b>${meta.souls || 0}</b></span><span title="Boss Puanı: silah ağacı">🏆 <b>${points()}</b></span><span title="Yıldız Puanı: yıldız yetenekleri">⭐ <b>${starPoints()}</b></span></div></aside></div>
    <div class="dim tipline">💡 ${tipOf((Math.random() * 99) | 0)}</div>
    <div class="mfoot"><button id="mMute"></button><button id="mWipe">Kaydı sil</button><button id="mLang"></button></div></div>`;
  const mute = () =>
    ($('mMute').textContent =
      'Ses: ' + (meta.settings.mute ? 'kapalı' : 'açık') + ' (M)');
  mute();
  $('mPlay').onclick = () => go(weaponScreen);
  $('mChars').onclick = () => go(charsScreen);
  $('mStars').onclick = () => go(starsScreen);
  $('mCodex').onclick = () => go(codexScreen);
  $('mGuide').onclick = () => go(guideScreen);
  $('mAch').onclick = () => go(achScreen);
  $('mStat').onclick = () => go(statScreen);
  $('mSet').onclick = () => go(settingsScreen);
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
  hov($('mPlay'), 'Silah seç ve yeni oyuna başla');
  hov($('mWipe'), 'Tarayıcıdaki kayıtlı ilerlemeyi siler');
  hov(
    $('mCodex'),
    'Keşfettiğin kartlar, sınıflar, eşyalar ve bosslar. Keşfedilmemişler gizemli kalır.',
  );
}
