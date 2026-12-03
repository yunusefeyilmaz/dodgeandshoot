// Ölüm kayıtları (state.deaths): sıradan düşman 0.4 sn ezilip söner; boss ve mini bosslar uzun animasyonla ölür.
// Animasyonun önemli anları (patlama, kılıcın saplanması) burada, oyun döngüsünde tetiklenir; çizim: render/bossFx.js.
import { state } from '../../core/state.js';
import { burst, shake, ring } from '../fx.js';
import { onItsugoFall } from '../run/sideQuests.js';
import { lastWords } from '../../data/bossQuotes.js';

const DUR = { itsugo: 2.2, boss: 1.6, mini: 0.9 };

export function pushDeath(e) {
  const kind = e.script === 'itsugo' ? 'itsugo' : e.boss ? 'boss' : e.mini ? 'mini' : null,
    dur = DUR[kind] || 0.4;
  state.deaths.push({
    x: e.x,
    y: e.y,
    r: e.r,
    col: e.col,
    t: dur,
    dur,
    kind,
    spriteId: e.spriteId,
    flip: e._flip,
  });
  if (kind) shake(kind === 'mini' ? 0.25 : 0.45); // ilk sarsıntı; asıl patlama animasyonun ortasında
  // SON SÖZ: boss (ve mini boss) ölürken başının üstünde konuşma balonu (kopyalar/yemler konuşmaz)
  if (kind && kind !== 'mini' && !e.decoy && e.team === 'e')
    state.bubbles.push({ x: e.x, y: e.y - e.r - 26, text: lastWords(e.spriteId), t: 4, max: 4 });
}

export function updateDeaths(dt) {
  for (const d of state.deaths) {
    d.t -= dt;
    if (!d.kind) continue;
    const k = 1 - d.t / d.dur;
    if (d.kind === 'itsugo' && !d.done && k >= 0.32) {
      // diz çöktü: kılıcını yere saplar
      d.done = true;
      onItsugoFall(d);
      burst(d.x + (d.flip ? -1 : 1) * d.r * 1.1, d.y + d.r * 0.9, '#d8e0f0', 22, 220, 0.5);
      shake(0.6);
    } else if (d.kind !== 'itsugo' && !d.done && k >= (d.kind === 'boss' ? 0.62 : 0.5)) {
      // parçalanma anı
      d.done = true;
      const big = d.kind === 'boss';
      burst(d.x, d.y, d.col, big ? 50 : 20, big ? 360 : 220, 0.8);
      burst(d.x, d.y, '#ffffff', big ? 16 : 6, big ? 260 : 160, 0.5);
      ring(d.x, d.y, big ? 220 : 110, d.col);
      shake(big ? 0.9 : 0.35);
    }
  }
  state.deaths = state.deaths.filter((d) => d.t > 0);
  for (const b of state.bubbles) b.t -= dt;
  state.bubbles = state.bubbles.filter((b) => b.t > 0);
}
