// YAN GÖREVLER: tur hedefinden ayrı, haritadaki nesnelerle etkileşim görevleri.
// - Kılıç görevi: Itsugo ölürken kılıcını yere saplar (deathFx.js). 2 tur sonra "Kılıcı al" görevi gelir;
//   kılıcın yanında durunca çekip çıkarır → özel eşya yuvasına (state.relic) eklenir, satılamaz.
// - Çevre görevleri: bazı turlarda haritadaki bir yıkıntı/ağaç/sütun/kristal işaretlenir; yanında kısa süre
//   durunca (kanal) ödül verir. Hasar alınca ilerleme yarıya düşer. 2 tur içinde yapılmazsa kaybolur.
// Çizim: render/bossFx.js (drawSwordProp, drawQuestMark). Görev listesi: ui/quests.js.
import { state, toast, rnd } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { sfx } from '../../core/audio.js';
import { addPart } from '../../core/entity.js';
import { burst, ring, shake } from '../fx.js';
import { rollItem } from './rewards.js';
import { revealItem } from '../../ui/reveal.js';
import { specialGet } from '../../ui/specialGet.js';
import { RELICS } from '../../data/relics.js';

const coins = (x, y, total, n = 8) => {
  for (let i = 0; i < n; i++)
    state.pickups.push({ type: 'coin', v: Math.max(1, Math.round(total / n)), x: x + rnd(-40, 40), y: y + rnd(-30, 30) });
};
const heal = (f) => {
  const p = state.player;
  p.hp = Math.min(stat(p, 'maxHp'), p.hp + stat(p, 'maxHp') * f);
};
const itemDrop = (tier, luck, x, y, title) => {
  const def = rollItem(tier, luck);
  revealItem(def, () => state.pickups.push({ type: 'item', def, x, y }), { title });
};

// engel türü → görev. h: işaretin çizileceği yükseklik (sprite boyu, ölçek 1)
const ENV = {
  ruin: { title: 'Yıkıntıyı ara', icon: '💰', need: 2.5, col: '#ffd84f', h: 54, reward: 'altın + eşya şansı',
    give: (q, n) => { coins(q.x, q.cy, 25 + n * 4); if (Math.random() < 0.15) itemDrop(2, 1, q.x, q.cy, 'Yıkıntı zulası'); } },
  tree: { title: 'Ağaç kovuğundaki zulayı al', icon: '🌳', need: 2, col: '#7ed07e', h: 76, reward: 'altın + can',
    give: (q, n) => { coins(q.x, q.cy, 18 + n * 3); heal(0.3); } },
  stump: { title: 'Kütüğün içini ara', icon: '🌳', need: 1.8, col: '#7ed07e', h: 28, reward: 'altın + can',
    give: (q, n) => { coins(q.x, q.cy, 15 + n * 3); heal(0.25); } },
  rock: { title: 'Taşın altını kaz', icon: '🪨', need: 2.2, col: '#c8905a', h: 38, reward: 'bol altın',
    give: (q, n) => coins(q.x, q.cy, 35 + n * 5, 10) },
  cactus: { title: 'Kaktüs çiçeğini topla', icon: '🍀', need: 1.8, col: '#ff5fd2', h: 56, reward: 'can + altın',
    give: (q, n) => { heal(0.45); coins(q.x, q.cy, 12 + n * 2, 5); } },
  pillar: { title: 'Eski sunağı uyandır', icon: '🗿', need: 3, col: '#6fd3ff', h: 64, reward: 'eşya şansı / altın',
    give: (q, n) => { if (Math.random() < 0.4) itemDrop(3, 1, q.x, q.cy, 'Sunak armağanı'); else { coins(q.x, q.cy, 30 + n * 5); state.rerolls++; } } },
  crystal: { title: 'Kristali uyumla', icon: '💎', need: 3, col: '#b86bff', h: 60, reward: 'tam can + kart yenileme',
    give: () => { heal(1); state.rerolls++; } },
};

// Itsugo diz çöküp kılıcını sapladığında (deathFx.js). Koşu başına tek kılıç.
export function onItsugoFall(d) {
  if (state.relic || state.props.some((o) => o.kind === 'sword')) return;
  const o = { kind: 'sword', x: d.x + (d.flip ? -1 : 1) * d.r * 1.1, y: d.y + d.r * 0.9 };
  state.props.push(o);
  state.quests.push({
    id: 'q_sword', kind: 'sword', wave: state.wave.n + 2, active: false,
    x: o.x, y: o.y - 20, cy: o.y, r: 50, h: 80, need: 2.4, t: 0,
    title: 'Itsugo’nun kılıcını al', icon: '⚔', col: '#ff7a5a', reward: 'özel eşya', prop: o,
  });
  toast('Itsugo kılıcını yere sapladı ve öldü...');
}

// Tur başında (waves.js): bekleyen görevleri aç, süresi geçenleri kaldır, yeni çevre görevi ver.
export function waveQuests(n) {
  for (const q of state.quests) {
    if (q.kind === 'sword' && !q.active && n >= q.wave) {
      q.active = true;
      toast('Yeni görev: Itsugo’nun kılıcını yerden çek!');
      sfx('level');
    }
    if (q.until && n > q.until && !q.done) {
      q.gone = true;
      toast('Görev kaçırıldı: ' + q.title);
    }
  }
  state.quests = state.quests.filter((q) => !q.gone);
  if (n < 2 || n % 5 === 0 || state.quests.some((q) => q.env) || Math.random() > 0.5) return;
  const p = state.player,
    cand = state.obstacles.filter((o) => ENV[o.kind] && !o.quest && Math.hypot(o.x - p.x, o.y - p.y) > 300);
  if (!cand.length) return;
  cand.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  const o = cand[Math.floor(Math.random() * Math.min(5, cand.length))], // yakın 5 nesneden biri
    E = ENV[o.kind],
    q = {
      id: 'q' + Math.floor(Math.random() * 1e9), kind: o.kind, env: true, active: true, until: n + 1,
      x: o.x, y: o.y, cy: o.y + 30 * o.s, r: 48, h: E.h * o.s * 1.1, need: E.need, t: 0,
      title: E.title, icon: E.icon, col: E.col, reward: E.reward, obst: o,
    };
  o.quest = q;
  state.quests.push(q);
  toast('Yeni görev: ' + E.title);
}

// Her kare (objectives.js updateObjective sonunda)
export function updateSideQuests(dt) {
  const p = state.player;
  for (const o of state.props)
    if (o.pull && (o.pull.t += dt) >= 1.25 && !o.gone) {
      // kılıç havalandı ve oyuncunun eline geçti
      o.gone = true;
      giveRelic('itsugo_blade');
      ring(p.x, p.y, 140, '#ffd0a0');
      burst(p.x, p.y, '#ffd0a0', 30, 280, 0.7);
      shake(0.4);
    }
  state.props = state.props.filter((o) => !o.gone);
  for (const q of state.quests) {
    if (!q.active || q.done) continue;
    const inside = Math.hypot(p.x - q.x, p.y - q.cy) < q.r + p.r;
    if (q.hits === undefined) q.hits = state.hitsTaken;
    if (state.hitsTaken > q.hits) {
      if (inside && q.t > 0) q.t *= 0.5; // vurulunca kanal bölünür
      q.hits = state.hitsTaken;
    }
    q.t = inside ? q.t + dt : Math.max(0, q.t - dt * 0.6);
    if (q.t >= q.need) complete(q);
  }
  state.quests = state.quests.filter((q) => !q.done && !q.gone); // gone: hedef nesne boss saldırısıyla kırıldı
}

function complete(q) {
  q.done = true;
  sfx('level');
  ring(q.x, q.cy, 110, q.col);
  burst(q.x, q.cy - 20, q.col, 24, 240, 0.6);
  if (q.kind === 'sword') {
    q.prop.pull = { t: 0 }; // çekip çıkarma animasyonu (bossFx.drawSwordProp)
    toast('Kılıcı yerden çekiyorsun...');
    return;
  }
  if (q.obst) q.obst.quest = null;
  ENV[q.kind].give(q, state.wave.n);
  toast('Görev tamam: ' + q.title);
}

// Özel eşya yuvası: envanterden ayrı, satılamaz. Statları normal eşya gibi oyuncuya eklenir.
export function giveRelic(id, quiet) {
  const def = RELICS[id];
  if (!def || state.relic) return;
  const inst = { def, kills: 0 };
  inst.part = def.build(inst);
  state.relic = inst;
  addPart(state.player, inst.part);
  toast('Özel eşya: ' + def.name);
  if (!quiet) specialGet(def, { glyph: '⚔' }); // kayıttan yüklerken gösteri yok
}
