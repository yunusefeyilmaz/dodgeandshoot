// Kare çizimi: katmanları SIRAYLA çağırır (sıra görsel sonucu belirler, değiştirmeyin).
import { meta } from '../core/save.js';
import { state } from '../core/state.js';
import { g, v, resetTransform, updateCamera } from './canvas.js';
import { drawDecorCached } from './decor.js';
import { drawProj } from './projectiles.js';
import {
  drawFx,
  drawDeaths,
  drawRings,
  drawParticles,
  drawBeamLines,
  drawDamageTexts,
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
  for (const f of state.fx) drawFx(f);
  drawVfx('under'); // sprite patlamaları/büyüleri
  drawDeaths();
  drawRings();
  drawParticles();
  drawPickups();
  drawArenaObjects();
  drawWaypoint(p);
  const ob = state.obj;
  drawObjective(ob);
  drawPois();
  for (const pr of state.projs) drawProj(pr);
  endProjFrame(); // kaybolan sprite mermiler için çarpma efekti
  drawZones();
  drawTelegraphs();
  drawTargetMark();
  drawBeamLines();
  drawGhosts(); // dash hayaletleri
  drawEntities(p);
  drawOrbits();
  drawVfx('over'); // vuruş kıvılcımları, mermi çarpmaları
  drawBossNames();
  drawDamageTexts();
  drawPlayerName(); // en üstte: hasar yazıları oyuncunun adını örtmesin
  g.restore();

  drawVignette(p);
  drawArenaScreenLayers(p);
  drawDamageFlash();
  drawBossArrows(p);
  drawEdgeMarkers(ob);
}
