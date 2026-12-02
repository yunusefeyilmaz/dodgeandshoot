import { state } from '../../core/state.js';
// Uyarı alanları: boss/düşman saldırıları önce kırmızı alan/çizgi olarak görünür, süre dolunca onEnd çalışır.
// anchor: uyarı, sahibinin konumuna bağlıdır (saldırı bittiğinde sahibin O ANKİ yerinden çıkar) →
// sahibi itilir/kayarsa uyarı da onunla taşınır; eski yerinde kalmaz.
export const addTele = (t) => {
  t.max = t.t;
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
  if (t.kind === 'circle') {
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
