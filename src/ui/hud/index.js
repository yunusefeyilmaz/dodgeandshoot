import { state, toast } from '../../core/state.js';
import { meta } from '../../core/save.js';
import { affordable } from '../../systems/player/upgrades.js';
import { finishRun, abandonRun } from '../../systems/run/tracking.js';
import { tipOf } from '../../data/tips.js';
import { updateCharHud } from '../charhud.js';
import { buildSummary } from '../summary.js';
import { showOverlay, hideOverlay, overlayKind, btn } from '../overlay.js';
import { refreshTip } from '../tooltip.js';
import { $ } from './dom.js';
import { hudState } from './hudState.js';
import { updateTarget } from './target.js';
import { renderQuests } from './objectives.js';
import { showBanners } from './banners.js';
import { buildInv, buildCls, buildPet } from './slots.js';
import { refreshKbd } from './init.js';
import { updateVitals, updatePower } from './vitals.js';
import {
  updateBuffBar,
  updateSkillBar,
  updateClassRow,
  updatePetRow,
} from './iconRows.js';
import { updateStatPanel } from './statPanel.js';
import { tickTut } from '../tutorial.js';
import { updateReveal, hudRevealed } from '../tutorialHooks.js';
import {
  updateAdaptChip,
  positionQuests,
  updateGoals,
  bindPowerTip,
  updateSynergies,
} from './chips.js';

// tur yazısı, başlat düğmesi, tur baloncukları, boss barı
function updateWaveBar(w) {
  const left =
    state.ents.filter((e) => e.team === 'e').length +
    w.toSpawn +
    (w.bossPending ? 1 : 0);
  $('wave').textContent =
    w.n === 0
      ? 'Hazır'
      : 'Tur ' +
        w.n +
        '/' +
        state.map.rounds +
        (w.phase === 'active' ? ' · kalan ' + left : ' · bitti');
  // telefonda otomatik tur açıkken düğme gizlenir (tur kendisi başlar, üst kutu küçük kalır)
  const smAuto = w.auto && document.body.classList.contains('sm');
  $('startBtn').style.display = w.phase === 'active' || smAuto ? 'none' : 'block';
  $('startBtn').disabled = state.over || !state.weapon;
  const done = w.phase === 'active' ? w.n - 1 : w.n,
    blk = Math.floor(done / 5),
    psig = blk + ',' + done + ',' + w.phase; // 5 baloncuk, 5. = boss
  if (psig !== hudState.pipSig) {
    hudState.pipSig = psig;
    $('pips').innerHTML = [0, 1, 2, 3, 4]
      .map((i) => {
        const n = blk * 5 + i + 1;
        return (
          '<div class="pip' +
          (n <= done ? ' done' : '') +
          (w.phase === 'active' && n === w.n ? ' cur' : '') +
          (i === 4 ? ' boss' : '') +
          (n % 3 === 0 ? ' swarm' : '') +
          '" title="Tur ' +
          n +
          (i === 4 ? ' · BOSS' : '') +
          (n % 3 === 0 ? ' · SÜRÜ' : '') +
          '">' +
          (n <= done ? '✓' : i === 4 ? '☠' : n) +
          '</div>'
        );
      })
      .join('');
  }
  const bs = state.ents.filter((e) => e.boss),
    bb = $('bossbar'); // grup bosslarda toplam can
  bb.style.display = bs.length ? 'block' : 'none';
  if (bs.length) {
    bb.firstChild.style.width =
      (100 *
        Math.max(
          0,
          bs.reduce((a, b) => a + b.hp, 0),
        )) /
        bs.reduce((a, b) => a + b.hpMax, 0) +
      '%';
    bb.lastChild.textContent =
      (bs[0].bossName || bs.map((b) => b.name).join(' · ')) +
      (bs[0].phase > 1 ? ' · Faz ' + bs[0].phase : '') +
      (bs[0].exposed > 0 ? ' · BİTKİN! ×1.6' : '');
  }
}

// mağaza düğmesi vurgusu, altın hatırlatması ve toast metni
function updateShopAndToast(w) {
  const aff = state.mode === 'run' && !overlayKind() && hudRevealed('shop') && affordable();
  hudState.shopBtn.classList.toggle('pulse', aff); // yükseltme alacak kadar altın varsa buton yanıp söner
  if (
    aff &&
    w.phase === 'idle' &&
    (state.remindT = (state.remindT ?? 10) - (state.hudDt || 1 / 60)) <= 0
  ) {
    toast('💰 Yükseltme alacak kadar altının var! (B)');
    state.remindT = 30;
  }
  const t = $('toast');
  t.textContent = state.msg;
  t.style.opacity = state.msgT > 0 ? 1 : 0;
  if (state.msgT > 0) state.msgT -= state.hudDt || 1 / 60;
}

// envanter / sınıf / pet slotları: imza değişince yeniden kurulur
function updateSlots(p) {
  const sig =
    state.inventory.map((i) => (i ? i.def.id : '-')).join() +
    hudState.sel +
    (state.relic ? state.relic.def.id : '');
  if (sig !== hudState.invSig) {
    hudState.invSig = sig;
    buildInv();
  }
  const cs =
    p.classes.join() +
    state.classSlots +
    (p.extras || []).map((x) => x.name).join() +
    hudState.clsSel;
  if (cs !== hudState.clsSig) {
    hudState.clsSig = cs;
    buildCls();
  }
  const ps =
    state.pets.map((x) => x.petId + x.abilities.length).join() +
    state.petSlots +
    (hudState.petSel && hudState.petSel.petId) +
    state.petSkillSlots;
  if (ps !== hudState.petSig) {
    hudState.petSig = ps;
    buildPet();
  }
}

// ipucu toast'ı (tur başına bir kez)
function maybeShowWaveTip(w) {
  if (w.phase === 'active' && w.n !== hudState.lastTipW) {
    hudState.lastTipW = w.n;
    if (meta.settings.tips !== false && w.n % 3 === 1 && w.n < 40)
      toast(
        '💡 ' +
          tipOf((meta.settings.tipI = (meta.settings.tipI || 0) + 1)).replace(
            /<[^>]+>/g,
            '',
          ),
      );
  }
}

// zafer / koşu bitti ekranları
function updateEndOverlays() {
  if (state.victory && !hudState.wonShown) {
    hudState.wonShown = true;
    hideOverlay();
    showOverlay(
      '<span class="vic">HARİTA TAMAMLANDI</span>',
      [
        buildSummary('win'),
        (() => {
          const c = document.createElement('div');
          c.className = 'c2-ctl';
          c.append(
            btn('Sonsuz modda devam et', () => hideOverlay()),
            btn('Menüye dön', () => {
              abandonRun(); // zaferden sonra çıkış: kayıt silinir, kazanç hesaplanır
              location.reload();
            }),
          );
          return c;
        })(),
      ],
      'over',
      state.map.name,
    );
  }
  if (state.over && !hudState.overShown) {
    hudState.overShown = true;
    finishRun();
    hideOverlay();
    showOverlay(
      'Koşu bitti',
      [
        buildSummary('over'),
        (() => {
          const c = document.createElement('div');
          c.className = 'c2-ctl';
          const b = btn('Menüye dön', () => location.reload());
          b.classList.add('go');
          c.append(b);
          return c;
        })(),
      ],
      'over',
      '',
    );
  }
}

export function updateHud() {
  const p = state.player,
    w = state.wave;
  hudState.frame++;
  updateVitals(p);
  updatePower(p);
  updateWaveBar(w);
  renderQuests();
  showBanners();
  updateShopAndToast(w);
  updateBuffBar(p);
  updateSkillBar(p);
  updateClassRow(p);
  updatePetRow();
  updateTarget();
  updateSlots(p);
  updateStatPanel(p);
  if (hudState.frame % 6 === 0) refreshTip();
  if (hudState.frame % 60 === 1) refreshKbd();
  updateCharHud();
  updateAdaptChip();
  positionQuests();
  updateGoals();
  bindPowerTip();
  updateSynergies();
  maybeShowWaveTip(w);
  updateEndOverlays();
  updateReveal();
  tickTut();
}
