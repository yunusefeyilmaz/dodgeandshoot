// Varlık çizimi: oyuncu, düşmanlar, bosslar, petler.
// Tek giriş noktası: drawEntity(e, p). Gövde şekli drawEntityBody'de çizilir.
import { state } from '../core/state.js';
import { T } from '../i18n/index.js';
import { g, v, circle, UI_FONT } from './canvas.js';
import { drawIcon } from '../ui/pixelIcons.js';
import { spriteOf, drawSprite, atlasAnim } from './sprites.js';
import { trackHit } from './vfx.js';
import { drawHeldWeapon, drawEnemyWeapon } from './weapon.js';
import { drawScythe, drawOrb, scytheKind } from './pixelArt.js';
import { drawObstacle, obstacleTop, drawRubble } from './obstacles.js';
import { meta } from '../core/save.js';
import { drawCharge, drawSwordProp, drawQuestMark } from './bossFx.js';

// Şekil gövdesi: sprite'ı olmayan (ya da atlas henüz yüklenmemiş) varlıklar için yedek çizim.
// Sprite eşlemesi: src/render/spriteMap.js. Çağrıdan önce g.fillStyle/globalAlpha ayarlanmış olur.
function drawEntityBody(e) {
  // düşman şekilleri
  const r = e.r,
    s = e.shape,
    f = e.face || 0;
  g.beginPath();
  if (s === 'square') g.rect(e.x - r, e.y - r, r * 2, r * 2);
  else if (s === 'tri') {
    g.moveTo(e.x + Math.cos(f) * r * 1.3, e.y + Math.sin(f) * r * 1.3);
    g.lineTo(
      e.x + Math.cos(f + 2.5) * r * 1.2,
      e.y + Math.sin(f + 2.5) * r * 1.2,
    );
    g.lineTo(
      e.x + Math.cos(f - 2.5) * r * 1.2,
      e.y + Math.sin(f - 2.5) * r * 1.2,
    );
    g.closePath();
  } else if (s === 'diamond') {
    g.moveTo(e.x, e.y - r * 1.2);
    g.lineTo(e.x + r * 1.2, e.y);
    g.lineTo(e.x, e.y + r * 1.2);
    g.lineTo(e.x - r * 1.2, e.y);
    g.closePath();
  } else g.arc(e.x, e.y, r, 0, 7);
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = '#000a';
  g.stroke(); // koyu kontur
  if (s !== 'square' && s !== 'tri') {
    g.fillStyle = '#ffffff38';
    g.beginPath();
    g.arc(e.x - r * 0.3, e.y - r * 0.35, r * 0.42, 0, 7);
    g.fill();
  } // üst-sol ışık vurgusu: düz daire yerine hacimli görünüm
}

// Durum halkaları (zehir, yavaşlama, parçalama, elit, açık zayıf nokta) + yılan zayıf noktası
function drawStatusRings(e) {
  g.lineWidth = 2; // durum halkaları
  if (e.segs) {
    g.fillStyle = '#ffd84f';
    circle(
      e.x + Math.cos(e.face) * e.r * 0.45,
      e.y + Math.sin(e.face) * e.r * 0.45,
      7,
    );
    g.fill();
  } // parlayan zayıf nokta
  if (e.guard > 0) {
    // boss kalkanı: dokunulmaz (patterns.js guard)
    const k = performance.now() / 120;
    g.globalAlpha = 0.25;
    g.fillStyle = '#ffe680';
    circle(e.x, e.y, e.r + 16);
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = '#ffd84f';
    g.lineWidth = 4;
    g.setLineDash([12, 6]);
    g.lineDashOffset = -k * 4;
    circle(e.x, e.y, e.r + 16 + Math.sin(k) * 2);
    g.stroke();
    g.setLineDash([]);
    g.lineWidth = 2;
  }
  if (e.exposed > 0) {
    g.strokeStyle = '#ffd84f';
    g.lineWidth = 4;
    circle(e.x, e.y, e.r + 8 + Math.sin(performance.now() / 90) * 3);
    g.stroke();
    g.lineWidth = 2;
  }
  if (e.elite) {
    g.strokeStyle = '#ffd84f';
    g.lineWidth = 3;
    circle(e.x, e.y, e.r + 4);
    g.stroke();
    g.lineWidth = 2;
  }
  if (e.poison) {
    g.strokeStyle = '#6be04a';
    circle(e.x, e.y, e.r + 3);
    g.stroke();
  }
  if (e.slow) {
    g.strokeStyle = '#6fd3ff';
    circle(e.x, e.y, e.r + 6);
    g.stroke();
  }
  if (e.shred) {
    g.strokeStyle = '#c05bff';
    circle(e.x, e.y, e.r + 9);
    g.stroke();
  }
}

function drawHpBar(e, p) {
  if (e !== p && !e.boss && (e.barT > 0 || e.mini)) {
    // can barı: hasar alınca görünür, 2.5 sn sonra kaybolur
    const w = e.r * 2 + 8,
      x = e.x - w / 2,
      y = e.y - e.r - 12;
    g.globalAlpha = e.mini ? 1 : Math.min(1, e.barT * 2);
    g.fillStyle = '#000b';
    g.fillRect(x, y, w, 5);
    g.fillStyle = '#e05a5a';
    g.fillRect(x, y, (w * Math.max(0, e.hp)) / e.hpMax, 5);
    g.globalAlpha = 1;
  }
}

// Sprite'lı varlık: yön çizgisi, kırmızı daire kızarması ve emoji ikon yerine sprite animasyonu.
// Ayak altındaki renkli halka, aynı sprite'ı paylaşan farklı düşman türlerini ayırt ettirir.
function drawSpriteEntity(e, p, s) {
  const me = e === p;
  g.fillStyle = '#0008';
  g.beginPath();
  g.ellipse(e.x, e.y + e.r * 0.8, e.r * 0.95, e.r * 0.38, 0, 0, 7);
  g.fill(); // yer gölgesi
  g.strokeStyle = me ? '#5cc8ff' : e.col;
  g.globalAlpha = me ? 0.8 : 0.55;
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(e.x, e.y + e.r * 0.8, e.r * 1.05, e.r * 0.45, 0, 0, 7);
  g.stroke(); // tür/takım rengi halkası
  g.globalAlpha = 1;
  if (e.boss || e.mini) {
    g.globalAlpha = 0.22 + 0.08 * Math.sin(performance.now() / 220);
    g.fillStyle = e.col;
    circle(e.x, e.y, e.r + 8);
    g.fill();
    g.globalAlpha = 1;
  } // boss/elit hâlesi
  if (e.chg) drawCharge(e);
  g.globalAlpha = me && p.invuln > 0 ? 0.45 : 1;
  drawSprite(e, s);
  if (me) drawHeldWeapon(p);
  else if (s.w && !e.under) drawEnemyWeapon(e, s.w, p);
  g.globalAlpha = 1;
  drawStatusRings(e);
  drawHpBar(e, p);
}

// Hulud (parçalı solucan): baş / gövde halkası / kuyruk sprite'ları (tools/make-sprites.py) her parça
// bir öncekine dönük çizilir. Sprite'lar sağa bakar; sola giderken dikey aynalanır (ışık hep üstte kalsın).
// Atlas yoksa false döner ve eski şekil çizimine düşülür.
function wormPart(name, x, y, ang, size, hurt, f) {
  const fr = atlasAnim(name);
  if (!fr) return false;
  const [sx, sy, w, h, A] = fr[f % fr.length],
    k = size / w;
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  if (Math.cos(ang) < 0) g.scale(1, -1);
  g.imageSmoothingEnabled = false;
  g.drawImage(A.img, sx, sy, w, h, -w * k / 2, -h * k / 2, w * k, h * k);
  if (hurt > 0) {
    g.globalAlpha = Math.min(0.85, hurt / 0.12);
    g.drawImage(A.white, sx, sy, w, h, -w * k / 2, -h * k / 2, w * k, h * k);
  }
  g.restore();
  return true;
}
function drawWorm(e) {
  if (!atlasAnim('x_huludHead_run_anim')) return false;
  const f = Math.floor(performance.now() / 140),
    n = e.segs.length,
    hurt = e.hurt || 0;
  g.fillStyle = '#0007'; // kum üstünde gölge
  for (let i = n - 1; i >= 0; i -= 2) {
    const q = e.segs[i];
    g.beginPath();
    g.ellipse(q.x, q.y + q.r * 0.7, q.r, q.r * 0.45, 0, 0, 7);
    g.fill();
  }
  for (let i = n - 1; i >= 0; i--) {
    const q = e.segs[i],
      to = i ? e.segs[i - 1] : e,
      ang = Math.atan2(to.y - q.y, to.x - q.x),
      r = q.r * (1 - i / 40);
    wormPart(i === n - 1 ? 'x_huludTail_idle_anim' : 'x_huludBody_idle_anim', q.x, q.y, ang, r * 2.3, hurt, f + i);
  }
  if (e.boss) {
    g.globalAlpha = 0.18 + 0.08 * Math.sin(performance.now() / 220);
    g.fillStyle = e.col;
    circle(e.x, e.y, e.r + 8);
    g.fill();
    g.globalAlpha = 1;
  } // boss hâlesi
  wormPart(e.exposed > 0 ? 'x_huludHead_idle_anim' : 'x_huludHead_run_anim', e.x, e.y, e.face || 0, e.r * 2.4, hurt, e.exposed > 0 ? 0 : f);
  return true;
}

// Tek varlığı çizer (ekran dışı/under kontrolü çağıranda). p: oyuncu.
export function drawEntity(e, p) {
  trackHit(e); // yeni vuruşta kıvılcım efekti
  const s = !e.segs && spriteOf(e);
  if (s) return drawSpriteEntity(e, p, s);
  if (e.segs && drawWorm(e)) {
    drawStatusRings(e);
    drawHpBar(e, p);
    return;
  }
  if (e.segs) {
    g.fillStyle = '#8a7430';
    for (let i = e.segs.length - 1; i >= 0; i--) {
      const s = e.segs[i];
      g.globalAlpha = 0.9;
      circle(s.x, s.y, s.r * (1 - i / 40));
      g.fill();
    }
    g.globalAlpha = 1;
  }
  if (e.face !== undefined) {
    g.strokeStyle = '#fff8';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(e.x, e.y);
    g.lineTo(
      e.x + Math.cos(e.face) * (e.r + 6),
      e.y + Math.sin(e.face) * (e.r + 6),
    );
    g.stroke();
  }
  if (!e.segs && !e.isPet) {
    g.fillStyle = '#0007';
    g.beginPath();
    g.ellipse(e.x, e.y + e.r * 0.8, e.r * 0.95, e.r * 0.38, 0, 0, 7);
    g.fill();
  } // yer gölgesi
  if ((e.boss || e.mini) && !e.segs) {
    g.globalAlpha = 0.22 + 0.08 * Math.sin(performance.now() / 220);
    g.fillStyle = e.col;
    circle(e.x, e.y, e.r + 8);
    g.fill();
    g.globalAlpha = 1;
  } // boss/elit hâlesi
  if (e.chg) drawCharge(e);
  g.globalAlpha = e === p && p.invuln > 0 ? 0.45 : 1;
  g.fillStyle = e === p ? '#5cc8ff' : e.col;
  if (e === p) {
    g.globalAlpha = 0.22;
    circle(e.x, e.y, e.r + 7);
    g.fill();
    g.globalAlpha = p.invuln > 0 ? 0.45 : 1;
  }
  drawEntityBody(e);
  g.globalAlpha = 1;
  if (e.icon) {
    g.font = '16px system-ui';
    g.textAlign = 'center';
    drawIcon(g, e.icon, e.x, e.y + 6, 16);
    g.textAlign = 'left';
  }
  if (e.hurt > 0) {
    g.globalAlpha = Math.min(0.8, (e.hurt / 0.12) * 0.8);
    g.fillStyle = '#ff2a2a';
    circle(e.x, e.y, e.r);
    g.fill();
    g.globalAlpha = 1;
  } // hasar alınca kızarma
  drawStatusRings(e);
  drawHpBar(e, p);
}

// Tüm görünür varlıkları çizer (ekran dışı olanlar atlanır). Ayak hizasına (y) göre sıralı:
// uzun sprite'lar önde/arkada doğru üst üste biner.
const visible = [];
export function drawEntities(p) {
  visible.length = 0;
  for (const e of state.ents) {
    if (e.under) continue;
    if (
      !e.segs &&
      (e.x < v.x - 90 ||
        e.x > v.x + v.w + 90 ||
        e.y < v.y - 90 ||
        e.y > v.y + v.h + 90)
    )
      continue; // ekran dışı düşman çizilmez
    if (e !== p) visible.push(e); // oyuncu en son çizilir (kalabalıkta kaybolmasın)
  }
  for (const o of state.obstacles) {
    if (o.x < v.x - 120 || o.x > v.x + v.w + 120 || o.y < v.y - 30 || o.y - obstacleTop(o) > v.y + v.h) continue;
    o.obst = true;
    o.r = 0;
    visible.push(o);
  }
  for (const o of state.props) {
    if (o.x < v.x - 80 || o.x > v.x + v.w + 80 || o.y < v.y - 20 || o.y - 120 > v.y + v.h) continue;
    o.prop = true;
    o.r = 0;
    visible.push(o);
  } // yere saplı kılıç vb. // engeller varlıklarla y'ye göre sıralanır (ağacın arkasındaki düşman ağacın arkasında kalır)
  visible.sort((a, b) => a.y + a.r - (b.y + b.r));
  for (const o of state.rubble || []) if (o.x > v.x - 80 && o.x < v.x + v.w + 80 && o.y > v.y - 40 && o.y < v.y + v.h + 40) drawRubble(o);
  if (p && !p.under && p.hp > 0) drawPlayerMark(p);
  for (const e of visible) e.obst ? drawObstacle(e, p) : e.prop ? drawSwordProp(e) : drawEntity(e, p);
  if (p && !p.under) drawEntity(p, p);
  for (const q of state.quests) if (q.active && !q.done) drawQuestMark(q);
}

// Oyuncu işareti: ayak altında dönen parlak halka + yönü gösteren çentikler. Kalabalıkta oyuncu hemen bulunur.
function drawPlayerMark(p) {
  const now = performance.now() / 1000,
    rx = p.r * 2.2,
    ry = p.r * 0.95,
    cy = p.y + p.r * 0.8;
  g.save();
  g.globalAlpha = 0.9;
  g.strokeStyle = '#000';
  g.lineWidth = 5.5;
  g.beginPath();
  g.ellipse(p.x, cy, rx, ry, 0, 0, 7);
  g.stroke(); // koyu alt çizgi: kalabalıkta da halka seçilir
  g.strokeStyle = '#5ff2ff';
  g.lineWidth = 2.5;
  g.setLineDash([7, 5]);
  g.lineDashOffset = -now * 18;
  g.beginPath();
  g.ellipse(p.x, cy, rx, ry, 0, 0, 7);
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 0.18 + 0.08 * Math.sin(now * 4);
  g.fillStyle = '#5ff2ff';
  g.beginPath();
  g.ellipse(p.x, cy, rx, ry, 0, 0, 7);
  g.fill();
  g.restore();
}

// Oyuncunun adı (başının üstünde). Boss isimleriyle aynı katmanda, varlıkların üstünde çizilir.
export function drawPlayerName() {
  const p = state.player,
    name = meta.name;
  if (!p || !name || p.under || p.hp <= 0) return;
  const y = p.y - p.r - 30;
  g.textAlign = 'center';
  g.font = 'bold 14px ' + UI_FONT;
  const tw = g.measureText(name).width;
  g.fillStyle = '#000a';
  g.fillRect(p.x - tw / 2 - 5, y - 13, tw + 10, 17); // koyu zemin: hasar yazıları arasında okunur
  g.lineWidth = 4;
  g.strokeStyle = '#000c';
  g.strokeText(name, p.x, y);
  g.fillStyle = '#5ff2ff';
  g.fillText(name, p.x, y);
  g.fillStyle = '#5ff2ff';
  g.beginPath();
  g.moveTo(p.x - 5, y + 5);
  g.lineTo(p.x + 5, y + 5);
  g.lineTo(p.x, y + 10);
  g.fill(); // küçük aşağı ok
  g.textAlign = 'left';
}

// Dönen silahlar: büyü yörüngesi (asa ağacı, type 'magic') küre, diğerleri tırpan olarak çizilir.
export function drawOrbits() {
  for (const e of state.ents)
    for (const o of e.orbits) {
      const magic = o.type === 'magic',
        kind = magic ? null : scytheKind(o, e);
      for (const b of o.pos)
        if (b) magic ? drawOrb(b.x, b.y, o.size * 0.8, o.col || '#c9a8ff') : drawScythe(b.x, b.y, b.a, o.size, kind);
    }
}

export function drawBossNames() {
  g.shadowBlur = 0;
  g.textAlign = 'center';
  g.font = 'bold 15px ' + UI_FONT;
  g.lineWidth = 3;
  g.strokeStyle = '#000b';
  for (const e of state.ents)
    if ((e.boss || e.mini || e.objTarget) && !e.under) {
      g.fillStyle = '#fff';
      g.strokeText(T(e.name), e.x, e.y - e.r - 14);
      g.fillText(T(e.name), e.x, e.y - e.r - 14);
    } // boss isimleri
}
