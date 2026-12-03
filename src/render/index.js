// Kare çizimi: katmanları SIRAYLA çağırır (sıra görsel sonucu belirler, değiştirmeyin).
import { meta } from '../core/save.js';
import { state } from '../core/state.js';
import { g, v, circle, resetTransform, updateCamera } from './canvas.js';
const FX_ALPHA = { low: 0.4, normal: 0.7, high: 1 }; // Ayarlar → Görsel efekt yoğunluğu (meta.settings.fxi)
import { drawDecorCached } from './decor.js';
import { drawProj } from './projectiles.js';
import {
  drawFx,
  drawDeaths,
  drawRings,
  drawParticles,
  drawBeamLines,
  drawDamageTexts,
  drawBubbles,
} from './fx.js';
import { drawEntities, drawOrbits, drawBossNames, drawPlayerName } from './entities.js';
import { loadSprites, drawGhosts } from './sprites.js';
import { loadVfx, drawVfx, endProjFrame } from './vfx.js';
import {
  drawGround,
  drawMagnetRange,
  drawPickups,
  drawArenaObjects,
  drawWaypoint,
  drawObjective,
  drawPois,
  drawZones,
  drawTelegraphs,
  drawTargetMark,
} from './world.js';
import {
  drawVignette,
  drawArenaScreenLayers,
  drawDamageFlash,
  drawBossArrows,
  drawEdgeMarkers,
} from './overlays.js';

export function render() {
  loadSprites(); // ilk çağrıda atlası yüklemeye başlar; hazır olana dek şekiller çizilir
  loadVfx();
  const p = state.player;
  resetTransform();
  updateCamera(p);
  const th = state.map.theme;
  g.fillStyle = th.bg;
  g.fillRect(0, 0, v.w, v.h);
  const sh =
    state.shake *
    14 *
    { off: 0, low: 0.35, normal: 1 }[meta.settings.shake || 'low'];
  g.save();
  g.translate(
    -v.x + (Math.random() - 0.5) * sh,
    -v.y + (Math.random() - 0.5) * sh,
  );
  drawDecorCached(th);
  drawGround(th);
  drawMagnetRange(p);
  // OKUNABİLİRLİK: kendi efektlerimiz soluk (Ayarlar → Görsel efekt yoğunluğu), tehlikeler (düşman mermisi, uyarılar) en üstte ve tam parlak
  const fa = FX_ALPHA[meta.settings.fxi || 'normal'] ?? 0.7;
  g.globalAlpha = fa;
  for (const f of state.fx) drawFx(f);
  drawVfx('under'); // sprite patlamaları/büyüleri
  drawDeaths();
  drawRings();
  drawParticles();
  g.globalAlpha = 1;
  drawPickups();
  drawArenaObjects();
  drawWaypoint(p);
  const ob = state.obj;
  drawObjective(ob);
  drawPois();
  g.globalAlpha = fa;
  for (const pr of state.projs) if (pr.team !== 'e') drawProj(pr); // oyuncunun mermileri: soluk
  g.globalAlpha = 1;
  drawZones();
  drawTargetMark();
  g.globalAlpha = fa;
  drawBeamLines();
  g.globalAlpha = 1;
  drawGhosts(); // dash hayaletleri
  drawEntities(p);
  g.globalAlpha = fa;
  drawOrbits();
  drawVfx('over'); // vuruş kıvılcımları, mermi çarpmaları
  g.globalAlpha = 1;
  drawTelegraphs(); // boss/düşman uyarıları: varlıkların ve efektlerin ÜSTÜNDE
  for (const pr of state.projs)
    if (pr.team === 'e') {
      // düşman mermisi: koyu hale + ince açık kenar → her zeminde seçilir
      const s = (pr.size || 4) + 4;
      g.fillStyle = 'rgba(10,4,14,.55)';
      circle(pr.x, pr.y, s);
      g.fill();
      g.strokeStyle = 'rgba(255,240,230,.7)';
      g.lineWidth = 1.5;
      circle(pr.x, pr.y, s);
      g.stroke();
      drawProj(pr);
    }
  g.lineWidth = 1;
  endProjFrame(); // kaybolan sprite mermiler için çarpma efekti
  drawBossNames();
  drawDamageTexts();
  drawBubbles(); // bossların son sözleri
  drawPlayerName(); // en üstte: hasar yazıları oyuncunun adını örtmesin
  g.restore();

  drawVignette(p);
  drawArenaScreenLayers(p);
  drawDamageFlash();
  drawBossArrows(p);
  drawEdgeMarkers(ob);
}
