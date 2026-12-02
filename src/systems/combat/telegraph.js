import { state } from '../../core/state.js';
import { smashCircle, smashLine } from '../run/obstacles.js';
// Uyarı alanları: boss/düşman saldırıları önce kırmızı alan/çizgi olarak görünür, süre dolunca onEnd çalışır.
// anchor: uyarı, sahibinin konumuna bağlıdır (saldırı bittiğinde sahibin O ANKİ yerinden çıkar) →
// sahibi itilir/kayarsa uyarı da onunla taşınır; eski yerinde kalmaz.
// Şu an saldırı üreten varlık (update.js / arena.js ayarlar). Boss/mini boss bir uyarı alanı açınca
// uyarı süresi boyunca "hazırlanır" (render/bossFx.js drawCharge + sprites.js çömelme).
let caster = null;
export const setCaster = (e) => (caster = e);
export function charge(e, d, col) {
  if (!e || !(e.boss || e.mini) || !(d > 0.12)) return;
  d = Math.min(d, 1.6);
  if (!e.chg || e.chg.t < d) e.chg = { t: d, max: d, col: col || e.col };
}
export const addTele = (t) => {
  t.max = t.t;
  if (caster && t.team !== 'p') charge(caster, t.t);
  if (caster && caster.boss && t.team !== 'p') {
    // boss alan saldırısı bitince altındaki engelleri de vurur (ağaç, taş, yıkıntı kırılabilir)
    const end = t.onEnd;
    t.onEnd = () => {
      if (end) end();
      if (t.kind === 'circle') smashCircle(t.x, t.y, t.r);
      else if (t.kind === 'line') smashLine(t.x1, t.y1, t.x2, t.y2, t.w || 40);
    };
  }
  if (t.anchor) {
    t._ax = t.anchor.x;
    t._ay = t.anchor.y;
  }
  state.teles.push(t);
};
function follow(t) {
  const a = t.anchor,
    dx = a.x - t._ax,
    dy = a.y - t._ay;
  if (!dx && !dy) return;
  t._ax = a.x;
  t._ay = a.y;
  if (t.kind === 'circle' || t.kind === 'cone') {
    t.x += dx;
    t.y += dy;
  } else {
    t.x1 += dx;
    t.y1 += dy;
    t.x2 += dx;
    t.y2 += dy;
  }
}
export function updateTele(dt) {
  for (const t of state.teles) {
    t.t -= dt;
    if (t.anchor) follow(t);
    if (t.follow && t.follow.hp <= 0) t.cancel = true;
    if (t.t <= 0 && !t.cancel) t.onEnd && t.onEnd();
  }
  state.teles = state.teles.filter((t) => t.t > 0 && !t.cancel);
}
