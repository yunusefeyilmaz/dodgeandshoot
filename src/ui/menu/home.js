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
  M.innerHTML = `<div class="mm"><h1>DODGE<br>AND SHOOT</h1>
    <div class="mm-grid"><div class="mm-left"><button class="big go" id="mPlay">▶ OYNA</button>
      <div class="mm-btns"><button id="mChars">Karakterler</button><button id="mStars">Yıldız Yetenekleri <i>${starPoints() ? '●' : ''}</i></button><button id="mCodex">Kodeks</button><button id="mAch">Başarılar</button><button id="mGuide">Rehber</button><button id="mStat">İstatistikler</button><button id="mSet">Ayarlar</button></div></div>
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
