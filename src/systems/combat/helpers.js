import { state, W, H } from '../../core/state.js';
import { meta } from '../../core/save.js';
import { stat } from '../../core/stats.js';

// Oyuncuya uygulanan yavaşlatma/sersemletme (debuff) ayarı: varsayılan KAPALI (oyun yavaşlıyormuş hissi vermesin). Ayarlar → Performans'tan açılır.
export const ccOn = (t) => t !== state.player || meta.settings.cc === true;

export const clampX = (v) => Math.min(W, Math.max(0, v));
export const clampY = (v) => Math.min(H, Math.max(0, v));
// Oyuncunun t saniye sonraki tahmini yeri (state.pv: enemyAI.trackPlayer ölçer; arena sınırında kırpılır)
export function predict(p, t) {
  const v = state.pv || { x: 0, y: 0 };
  return { x: clampX(p.x + v.x * t), y: clampY(p.y + v.y * t) };
}
export const reach = (x, y, e, ex) =>
  (x - e.x) ** 2 + (y - e.y) ** 2 < (ex + e.r) ** 2; // gövde parçalı bosslar (Hulud)
export const resistFactor = (x, key, rp) =>
  1 - Math.max(0, Math.min(0.95, ((x.res || {})[key] || 0) - rp)); // efekt direnci (resPen ile düşer)

export const power = (c, fx, ab) =>
  (fx.damage +
    stat(c, ab.dmgType === 'magic' ? 'ap' : 'ad') * (fx.ratio ?? 1)) *
  stat(c, 'damage', ab.tags) *
  (c.pw || 1) *
  (c.surging ? 1 + 0.5 * c.surging : 1);

export const fxStyle = (ab) => {
  const t = ab.tags;
  return t.includes('Lightning')
    ? 'bolt'
    : t.includes('Fire')
      ? 'fire'
      : t.includes('Ice')
        ? 'ice'
        : t.includes('Poison')
          ? 'poison'
          : t.includes('Sword')
            ? 'slash'
            : t.includes('Earth')
              ? 'quake'
              : t.includes('Dark')
                ? 'dark'
                : t.includes('Heal')
                  ? 'heal'
                  : 'ring';
};
