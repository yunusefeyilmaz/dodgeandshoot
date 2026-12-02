// Harita engelleri: haritaya göre taş, yıkık duvar, ağaç kümesi, kaktüs, kristal. Her koşuda yerleri rastgele.
// Katıdırlar: oyuncu ve düşmanlar içinden geçemez. Sıradan düşman mermileri çarpıp söner (siper);
// oyuncu mermileri ve boss saldırıları geçer.
// Çarpışma şekli: nesnenin ayak noktasına göre 1-3 daire (c: [dx, dy, r]). Çizim: src/render/obstacles.js.
import { state, W, H, rnd } from '../../core/state.js';

// harita → [tür, ağırlık]
const KINDS = {
  forest: [['tree', 6], ['rock', 3], ['ruin', 2], ['stump', 1.5]],
  desert: [['rock', 4], ['cactus', 3], ['ruin', 3], ['pillar', 2]],
  void: [['crystal', 4], ['pillar', 3], ['ruin', 2.5], ['rock', 1.5]],
};
// tür → çarpışma daireleri (dünya birimi, ölçek 1)
const SHAPE = {
  tree: [[0, -6, 15]],
  rock: [[0, -8, 19]],
  stump: [[0, -4, 11]],
  cactus: [[0, -6, 10]],
  crystal: [[0, -8, 16]],
  pillar: [[0, -6, 13]],
  ruin: [[-26, -8, 13], [0, -8, 13], [26, -8, 13]],
};

const pick = (list) => {
  let x = Math.random() * list.reduce((s, r) => s + r[1], 0);
  for (const [k, w] of list) if ((x -= w) < 0) return k;
  return list[0][0];
};
const EDGE = 150, // kenardan uzaklık
  SAFE = 280, // başlangıç noktası çevresi boş kalır
  GAP = 80; // nesneler arası en az boşluk (geçit kalsın)

function make(kind, x, y, s) {
  const c = SHAPE[kind].map(([dx, dy, r]) => [dx * s, dy * s, r * s]);
  // kaba sınır (hızlı ön eleme)
  let R = 0;
  for (const [dx, dy, r] of c) R = Math.max(R, Math.hypot(dx, dy) + r);
  return { kind, x, y, s, c, R, flip: Math.random() < 0.5, v: Math.floor(Math.random() * 4) };
}
// Yer boş mu? (diğer nesnelere en az `gap` uzaklıkta)
function fits(o, gap) {
  if (o.x < EDGE || o.x > W - EDGE || o.y < EDGE || o.y > H - EDGE) return false;
  if (Math.hypot(o.x - W / 2, o.y - H / 2) < SAFE + o.R) return false;
  for (const q of state.obstacles) if (Math.hypot(o.x - q.x, o.y - q.y) < o.R + q.R + gap) return false;
  return true;
}

export function initObstacles() {
  state.obstacles = [];
  const list = KINDS[state.map && state.map.id] || KINDS.forest,
    n = 16 + Math.floor(Math.random() * 7);
  for (let i = 0; i < n; i++) {
    const kind = pick(list);
    let o = null;
    for (let t = 0; t < 30 && !o; t++) {
      const c = make(kind, rnd(EDGE, W - EDGE), rnd(EDGE, H - EDGE), rnd(0.85, 1.25));
      if (fits(c, GAP)) o = c;
    }
    if (!o) continue;
    state.obstacles.push(o);
    // ağaçlar küme halinde (küçük korular): yanına 1-3 ağaç daha, aralarında geçit yok
    if (kind === 'tree' && Math.random() < 0.5)
      for (let k = 0, m = 1 + Math.floor(Math.random() * 2); k < m; k++) {
        const a = rnd(0, 6.28),
          d = rnd(34, 48) * o.s,
          t2 = make('tree', o.x + Math.cos(a) * d, o.y + Math.sin(a) * d * 0.7, rnd(0.8, 1.15));
        if (fits(t2, -t2.R * 0.9)) state.obstacles.push(t2);
      }
  }
}

// Nokta bir engelin içinde mi kalıyor? (r: nesnenin yarıçapı)
export function blocked(x, y, r = 0) {
  for (const o of state.obstacles) {
    if (Math.abs(x - o.x) > o.R + r || Math.abs(y - o.y) > o.R + r) continue;
    for (const [dx, dy, cr] of o.c) if (Math.hypot(x - o.x - dx, y - o.y - dy) < cr + r) return true;
  }
  return false;
}
// Engel içine düşen bir konumu en yakın boş yere iter (olay/sandık yerleşimi için).
export function freeSpot(x, y, r = 40) {
  for (let i = 0; i < 24 && blocked(x, y, r); i++) {
    const a = i * 2.4,
      d = 30 + i * 18;
    const nx = x + Math.cos(a) * d,
      ny = y + Math.sin(a) * d;
    if (!blocked(nx, ny, r)) return { x: nx, y: ny };
  }
  return { x, y };
}

// Varlığı engellerin dışına iter. Düşmanlar takılmasın diye oyuncu yönüne doğru yana da kayar.
// Kayma yönü (sağ/sol) engele değdiği sürece sabit kalır: ağaç kümelerinde iki daire arasında gidip gelmez.
// Yine de takılırsa (1.2 sn boyunca oyuncuya yaklaşamazsa) kısa süre engellerin içinden geçer (e.ghostT).
const DT = 1 / 60;
export function pushOut(e, p) {
  const obs = state.obstacles;
  if (!obs.length) return;
  const foe = e !== p && p;
  if (foe && e.ghostT > 0) {
    e.ghostT -= DT;
    if (e.ghostT <= 0 && blocked(e.x, e.y, e.r)) e.ghostT = 0.2; // içindeyken bitmesin; dışarı çıkınca biter
    return;
  }
  let touched = false;
  for (const o of obs) {
    if (Math.abs(e.x - o.x) > o.R + e.r || Math.abs(e.y - o.y) > o.R + e.r) continue;
    for (const [dx, dy, cr] of o.c) {
      const cx = o.x + dx,
        cy = o.y + dy;
      let nx = e.x - cx,
        ny = e.y - cy;
      const min = cr + e.r,
        d2 = nx * nx + ny * ny;
      if (d2 >= min * min) continue;
      let d = Math.sqrt(d2);
      if (d < 0.001) {
        nx = 1;
        ny = 0;
        d = 1;
      }
      nx /= d;
      ny /= d;
      const ov = min - d;
      e.x += nx * ov;
      e.y += ny * ov;
      touched = true;
      if (foe) {
        // yana kayma: engelin etrafından dolanıp oyuncuya ulaşsın
        const tx = -ny,
          ty = nx;
        if (!e._side) e._side = Math.sign(tx * (p.x - e.x) + ty * (p.y - e.y)) || 1;
        const s = Math.min(ov + 1.5, 4);
        e.x += tx * e._side * s;
        e.y += ty * e._side * s;
      }
    }
  }
  if (!foe) return;
  if (!touched) {
    if ((e._free = (e._free || 0) + DT) > 0.5) e._side = 0; // engelden uzaklaştı: yön seçimi sıfırlanır
    e._obT = 0;
    return;
  }
  e._free = 0;
  const d = Math.hypot(p.x - e.x, p.y - e.y);
  if (!e._obT) e._obD = d;
  e._obT = (e._obT || 0) + DT;
  if (d < e._obD - 25) {
    e._obT = DT; // ilerliyor
    e._obD = d;
    e._flipped = false;
  } else if (e._obT > 0.6 && !e._flipped) {
    e._side = -e._side; // bu yön işe yaramadı: öbür taraftan dene
    e._flipped = true;
  }
  if (e._obT > 1.2) {
    e.ghostT = 2.5; // hâlâ takılı: engelin içinden geçer
    e._obT = 0;
    e._side = 0;
    e._flipped = false;
  }
}
