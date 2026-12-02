import { state } from '../core/state.js';
import { objectiveInfo } from '../systems/run/objectives.js';
// Sol taraftaki GÖREVLER listesi (MMO tarzı): tur hedefi, boss, mini boss, elit kampı. at: konumu olan (tıklanabilir) girdiler.
const m = (a, p) => Math.round(Math.hypot(a.x - p.x, a.y - p.y) / 10);
let seq = 0;
export function questList() {
  const p = state.player,
    L = [],
    o = objectiveInfo(),
    ob = state.obj;
  if (o)
    L.push({
      id: 'obj',
      head: o.label,
      icon: o.icon,
      title: o.title,
      sub: o.detail,
      frac: o.frac,
      status: o.status,
      at:
        ob && ob.type === 'zone' && !ob.done
          ? { x: ob.x, y: ob.y }
          : ob &&
              ob.type === 'hunt' &&
              ob.target &&
              ob.target.hp > 0 &&
              !ob.done
            ? { x: ob.target.x, y: ob.target.y }
            : null,
    });
  for (const q of state.quests) {
    if (!q.active) continue;
    L.push({
      id: q.id,
      head: q.kind === 'sword' ? 'ÖZEL GÖREV' : 'GÖREV',
      icon: q.icon,
      title: q.title,
      sub: (q.t > 0 ? Math.floor((q.t / q.need) * 100) + '% · ' : 'Yanında dur · ') + m({ x: q.x, y: q.cy }, p) + ' m · Ödül: ' + q.reward,
      frac: q.t / q.need,
      status: 'run',
      at: { x: q.x, y: q.cy },
    });
  }
  const b = state.ents.find((e) => e.boss && e.hp > 0);
  if (b)
    L.push({
      id: 'boss',
      head: 'BOSS',
      icon: '☠️',
      title: b.bossName || b.name,
      sub: m(b, p) + ' m',
      frac: 1 - Math.max(0, b.hp) / b.hpMax,
      status: 'run',
      at: { x: b.x, y: b.y },
    });
  const mi = state.ents.find((e) => e.mini && e.hp > 0);
  if (mi)
    L.push({
      id: 'mini',
      head: 'MİNİ BOSS',
      icon: '💀',
      title: mi.name,
      sub: m(mi, p) + ' m',
      frac: 1 - Math.max(0, mi.hp) / mi.hpMax,
      status: 'run',
      at: { x: mi.x, y: mi.y },
    });
  // Haritadaki keşif noktaları (sandık, sunak, tüccar…) görev DEĞİL: haritada ve ekran kenarı oklarında
  // görünürler. Listede yalnız savaş görevi olan elit kampları kalır.
  for (const q of state.pois) {
    if (q.type !== 'camp') continue;
    q.id = q.id || 'p' + ++seq;
    const alive = q.members.filter(
      (e) => e.hp > 0 && state.ents.includes(e),
    ).length;
    L.push({
      id: q.id,
      head: 'KAMP',
      icon: q.glyph,
      title: 'Elit Kampı',
      sub: alive + '/' + q.members.length + ' elit · ' + m(q, p) + ' m',
      frac: 1 - alive / q.members.length,
      status: 'run',
      at: q,
    });
  }
  return L;
}
export const setWaypoint = (at, label, qid) => {
  state.waypoint = { x: at.x, y: at.y, label, qid, t: qid ? 1e9 : 12 };
};
