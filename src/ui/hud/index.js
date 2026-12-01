import { state, toast } from '../../core/state.js';
import { meta } from '../../core/save.js';
import { sfx } from '../../core/audio.js';
import { stat } from '../../core/stats.js';
import { LABELS, fmtStat } from '../../core/labels.js';
import { RARITIES } from '../../core/rarity.js';
import { CLASSES } from '../../data/classes.js';
import { PETS } from '../../data/pets.js';
import { xpNeed } from '../../systems/run/rewards.js';
import { affordable } from '../../systems/player/upgrades.js';
import { finishRun } from '../../systems/run/tracking.js';
import { powerRating, fmtPower } from '../../systems/meta/progress.js';
import { SYN, AT } from '../../systems/player/synergy.js';
import { CHARS } from '../../data/characters.js';
import { tipOf } from '../../data/tips.js';
import { BASE } from '../../core/entity.js';
import { updateCharHud } from '../charhud.js';
import { buildSummary } from '../summary.js';
import { showOverlay, hideOverlay, overlayKind, btn } from '../overlay.js';
import { setTip, refreshTip, partLines } from '../tooltip.js';
import { syncIcons, glyphOf, abDesc, abTip, CLASS_GLYPH } from '../icons.js';
import { $, open } from './dom.js';
import { hudState } from './hudState.js';
import { STAT_GLYPHS } from './statGlyphs.js';
import { STAT_KEYS, statusItems, updateStatIcons, dashItem } from './status.js';
import { updateTarget } from './target.js';
import { renderQuests } from './objectives.js';
import { showBanners } from './banners.js';
import { buildInv, buildCls, buildPet } from './slots.js';
import { refreshKbd } from './init.js';

export function updateHud() {
  const p = state.player,
    w = state.wave,
    mh = stat(p, 'maxHp');
  hudState.frame++;
  const hpPct = (100 * Math.max(0, p.hp)) / mh;
  $('hpf').style.width = hpPct + '%';
  $('hpt').textContent = Math.ceil(Math.max(0, p.hp)) + ' / ' + Math.ceil(mh);
  hudState.trailW = hpPct >= hudState.trailW ? hpPct : hudState.trailW + (hpPct - hudState.trailW) * 0.22;
  $('hpl').style.width = hudState.trailW + '%';
  $('hpf').parentElement.classList.toggle('low', hpPct < 30); // hasar izi: beyaz şerit yavaşça kapanır
  const need = xpNeed(),
    xpPct = Math.min(100, (100 * state.xp) / need);
  $('xpf').style.width = xpPct + '%';
  $('xpt').textContent = Math.floor(state.xp) + ' / ' + need;
  $('badge').style.setProperty('--xp', xpPct);
  if ($('bLv').textContent !== String(state.level)) {
    $('bLv').textContent = state.level;
    $('bLv').classList.remove('pop');
    void $('bLv').offsetWidth;
    $('bLv').classList.add('pop');
  }
  const ci = (CHARS[state.charId] || {}).icon || '🛡️';
  if ($('bIco').textContent !== ci) $('bIco').textContent = ci;
  $('coins').textContent = '🪙 ' + state.coins;
  if (hudState.frame % 2 === 0) {
    const pw = powerRating(p);
    if (pw !== hudState.lastPw) {
      const d = pw - hudState.lastPw;
      if (hudState.lastPw && Math.abs(d) >= Math.max(1, hudState.lastPw * 0.005)) {
        const el = $('pwrD');
        el.textContent = (d > 0 ? '▲ +' : '▼ ') + fmtPower(Math.abs(d));
        el.className = d > 0 ? 'up' : 'down';
        void el.offsetWidth;
        el.classList.add('show');
      }
      hudState.lastPw = pw;
      state.power = pw;
      state.bestPower = Math.max(state.bestPower || 0, pw);
      $('pwrN').textContent = fmtPower(pw);
    }
  }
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
  $('startBtn').style.display = w.phase === 'active' ? 'none' : 'block';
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
  renderQuests();
  showBanners();
  const aff = state.mode === 'run' && !overlayKind() && affordable();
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

  // buff / debuff barı (HP'nin altı)
  syncIcons($('buffs'), [
    ...p.buffs.map((b) => ({
      id: 'b_' + b.id,
      glyph: b.glyph,
      col: '#6fd36f',
      frac: b.t / b.max,
      text: Math.ceil(b.t),
      tip: () =>
        '<b style="color:#6fd36f">' +
        b.name +
        '</b><div class="dim">' +
        b.desc +
        '</div><div>' +
        Math.max(0, b.t).toFixed(1) +
        ' sn kaldı</div>',
    })),
    ...statusItems(p),
    ...(state.curse && state.curse.waves > 0
      ? [
          {
            id: 'curse',
            glyph: '😈',
            col: '#e05a5a',
            frac: 0,
            text: state.curse.waves,
            tip: () =>
              '<b style="color:#e05a5a">Lanet</b><div class="dim">Düşman canı +%25. ' +
              state.curse.waves +
              ' tur kaldı. (Karşılığında kalıcı hasar bonusu aldın)</div>',
          },
        ]
      : []),
  ]);
  // skill barı (ekranın alt ortası): ikon + dönen cooldown taraması
  syncIcons($('skills'), [
    dashItem(p),
    ...p.abilities.map((ab) => {
      const cd = Math.max(0, p.cd[ab.id] || 0),
        mx = p.cdMax[ab.id] || ab.cooldown,
        as = ab.tags.includes('Weapon') ? stat(p, 'attackSpeed', ab.tags) : 1;
      return {
        id: ab.id,
        glyph: glyphOf(ab),
        col: ab.dmgType === 'magic' ? '#6fb4ff' : '#e8e6df',
        frac: cd / mx,
        text: cd > 0.05 ? cd.toFixed(cd < 10 ? 1 : 0) : '',
        tip: () =>
          abTip(ab, p) +
          '<div class="dim">Tıkla: ' +
          (p.off && p.off[ab.id] ? 'AÇ (şu an KAPALI)' : 'kapat') +
          '</div>',
        off: !!(p.off && p.off[ab.id]),
        click: () => {
          p.off = p.off || {};
          p.off[ab.id] = !p.off[ab.id];
          sfx('click');
        },
      };
    }),
  ]);
  // sol alt: sınıflar, kombolar, petler (hover'da açıklama)
  syncIcons($('clsRow'), [
    ...state.mutators.map((mu) => ({
      id: 'm_' + mu.id,
      glyph: '🎲',
      col: '#ff8a3d',
      frac: 0,
      text: '',
      tip: () =>
        '<b style="color:#ff8a3d">Mutatör: ' +
        mu.name +
        '</b><div class="dim">' +
        mu.desc +
        '</div>' +
        (state.heat ? '<div>Zorluk ' + state.heat + '</div>' : ''),
    })),
    ...p.classes.map((id) => {
      const c = CLASSES[id];
      return {
        id: 'c_' + id,
        glyph: CLASS_GLYPH[id] || '✦',
        col: RARITIES[c.rarity].col,
        frac: 0,
        text: '',
        tip: () =>
          '<b style="color:' +
          RARITIES[c.rarity].col +
          '">' +
          c.name +
          '</b> <small>' +
          RARITIES[c.rarity].name +
          '</small><div class="dim">' +
          c.desc +
          '</div>' +
          partLines(c.part),
      };
    }),
    ...(p.extras || []).map((x) => ({
      id: 'x_' + x.name,
      glyph: x.kind === 'synergy' ? '⚔️' : '✦',
      col: '#e0b040',
      frac: 0,
      text: '',
      tip: () =>
        '<b style="color:#e0b040">' +
        x.name +
        '</b> <small>' +
        (x.kind === 'synergy' ? 'Silah sinerjisi' : 'Kombo') +
        '</small><div class="dim">' +
        x.desc +
        '</div>',
    })),
  ]);
  syncIcons(
    $('petRow'),
    state.pets.map((pt) => {
      const d = PETS[pt.petId],
        a0 = pt.abilities[0],
        cd = Math.max(0, pt.cd[a0.id] || 0),
        mx = pt.cdMax[a0.id] || a0.cooldown;
      return {
        id: 'p_' + pt.petId,
        glyph: d.icon,
        col: d.col,
        frac: cd / mx,
        text: cd > 0.05 ? cd.toFixed(0) : '',
        tip: () =>
          '<b style="color:' +
          d.col +
          '">' +
          d.name +
          '</b> <small>' +
          RARITIES[d.rarity].name +
          '</small><div class="dim">' +
          d.desc +
          '</div>' +
          pt.abilities
            .map(
              (a) =>
                '<div>' +
                glyphOf(a) +
                ' ' +
                a.name +
                ' · ' +
                a.cooldown +
                ' sn<br><small>' +
                abDesc(a, pt) +
                '</small></div>',
            )
            .join(''),
      };
    }),
  );
  updateTarget();

  const sig =
    state.inventory.map((i) => (i ? i.def.id : '-')).join() + hudState.sel;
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
  if (hudState.frame % 10 === 0 && open('stat')) {
    const G = [
      [
        '⚔️',
        'SALDIRI',
        [
          'ad',
          'ap',
          'attackSpeed',
          'haste',
          'critChance',
          'critDmg',
          'damage',
          'backstab',
          'armorPen',
          'lethality',
          'magicPen',
          'magicFlat',
        ],
      ],
      [
        '🛡️',
        'SAVUNMA',
        ['maxHp', 'armor', 'mr', 'regen', 'lifesteal', 'omnivamp'],
      ],
      [
        '💨',
        'HAREKET & ŞANS',
        ['speed', 'magnet', 'luck', 'knockback', 'dashCharges'],
      ],
      [
        '✨',
        'EFEKTLER',
        STAT_KEYS.filter((k) =>
          [
            'poison',
            'chain',
            'slow',
            'voidShred',
            'effPower',
            'resPen',
            'blast',
            'blastPower',
            'blastRadius',
            'blastCount',
          ].includes(k),
        ),
      ],
    ];
    const sec = ([ic, nm, ks]) =>
      '<div class="sgrp"><h5>' +
      ic +
      ' ' +
      nm +
      '</h5>' +
      ks
        .filter((k) => LABELS[k])
        .map((k) => {
          const v = stat(p, k),
            ch = Math.abs(v - BASE[k]) > 1e-9;
          return (
            '<div class="srow' +
            (ch ? ' up' : '') +
            '" data-k="' +
            k +
            '"><span data-k="' +
            k +
            '">' +
            (STAT_GLYPHS[k] || '') +
            ' ' +
            LABELS[k] +
            '</span><b data-k="' +
            k +
            '">' +
            fmtStat(k, v) +
            '</b></div>'
          );
        })
        .join('') +
      '</div>';
    $('statGrid').innerHTML =
      '<div class="pwrcard"><em>⚡</em><div><small>GÜÇ PUANI</small><b>' +
      fmtPower(powerRating(p)) +
      '</b></div><div class="r"><small>BU KOŞUDA EN YÜKSEK</small><b>' +
      fmtPower(state.bestPower || 0) +
      '</b></div></div>' +
      G.map(sec).join('');
  }
  if (open('stat')) updateStatIcons();
  if (hudState.frame % 6 === 0) refreshTip();
  if (hudState.frame % 60 === 1) refreshKbd();
  updateCharHud();
  {
    const ac = $('adaptChip'),
      th =
        Math.round(
          (state.adapt || 1) * (1 + ((state.adaptD || 1) - 1) * 0.5) * 100,
        ) / 100;
    if (ac._v !== th) {
      ac._v = th;
      ac.style.display = th >= 1.05 ? 'inline-flex' : 'none';
      ac.textContent = '☠ Tehdit ×' + th.toFixed(1);
      ac.className = 'chip' + (th >= 2.5 ? ' hot' : '');
    }
    if (!ac._b) {
      ac._b = 1;
      ac.onmouseenter = () =>
        setTip(
          () =>
            '<b>☠ Tehdit çarpanı</b><div class="dim">Turları çok hızlı geçtikçe ve az hasar aldıkça düşmanlar güçlenir. Güçlü bir build oyunu kolaylaştıramaz: oyun seninle birlikte zorlaşır.</div>',
        );
      ac.onmouseleave = () => setTip(null);
    }
  }
  {
    const tl = $('tl'),
      q = $('quests');
    if (tl && q) {
      const y = Math.round(tl.getBoundingClientRect().bottom + 12);
      if (q._y !== y) {
        q._y = y;
        q.style.top = y + 'px';
      }
    }
  } // görev listesi kahraman bloğunun altında akar
  {
    const gs = state.goals || [],
      sg = gs.map((g) => g.cur + (g.done ? 'd' : '')).join(',');
    if (sg !== hudState.lastGoals) {
      hudState.lastGoals = sg;
      $('goals').innerHTML = gs.length
        ? '<h6>🎯 HEDEFLER</h6>' +
          gs
            .map(
              (g) =>
                '<div class="goal t' +
                g.tier +
                (g.done ? ' done' : '') +
                '"><span>' +
                (g.done ? '✔ ' : '') +
                g.text +
                '</span><b>' +
                (g.done
                  ? '+' + g.reward + ' Ruh'
                  : Math.floor(g.cur) + '/' + g.t) +
                '</b><i><u style="width:' +
                (100 * g.cur) / g.t +
                '%"></u></i></div>',
            )
            .join('')
        : '';
    }
  }
  {
    const pw = $('pwr');
    if (!pw._b) {
      pw._b = 1;
      pw.onmouseenter = () =>
        setTip(
          () =>
            '<b>⚡ Güç Puanı</b><div class="dim">Saldırı gücünün ve dayanıklılığının tek sayıda özeti. Her kart, eşya ve yükseltme bunu artırır. Rakam yükseldikçe güçleniyorsun!</div>',
        );
      pw.onmouseleave = () => setTip(null);
    }
  }
  if (state.synSig !== hudState.lastSyn) {
    hudState.lastSyn = state.synSig;
    const sb = $('syn');
    if (!sb._b) {
      sb._b = 1;
      sb.onmouseover = (e) => {
        const c = e.target.closest('[data-t]');
        setTip(
          c
            ? () => {
                const t = c.dataset.t,
                  S = SYN[t],
                  s = (state.syn || {})[t] || { n: 0, tier: 0 };
                return (
                  '<b style="color:' +
                  S.col +
                  '">' +
                  S.icon +
                  ' ' +
                  S.name +
                  ' bağı</b> <small>' +
                  s.n +
                  ' kart</small>' +
                  S.txt
                    .map(
                      (x, k) =>
                        '<div style="margin-top:3px;color:' +
                        (s.tier > k ? '#9be7a0' : '#8a8498') +
                        '">' +
                        (s.tier > k ? '✔' : '○') +
                        ' <b>' +
                        AT[k] +
                        ' kart:</b> ' +
                        x +
                        '</div>',
                    )
                    .join('')
                );
              }
            : null,
        );
      };
      sb.onmouseleave = () => setTip(null);
    }
    sb.innerHTML = Object.entries(state.syn || {})
      .sort((a, b) => b[1].n - a[1].n)
      .map(
        ([t, s]) =>
          '<span class="synchip" data-t="' +
          t +
          '" style="--tc:' +
          SYN[t].col +
          '"><em>' +
          SYN[t].icon +
          '</em><b>' +
          s.n +
          '</b><i>' +
          AT.map(
            (a, k) => '<u class="' + (s.tier > k ? 'on' : '') + '"></u>',
          ).join('') +
          '</i></span>',
      )
      .join('');
  }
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
            btn('Menüye dön', () => location.reload()),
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
