import { state, toast } from '../../core/state.js';
import { meta } from '../../core/save.js';
import { sfx } from '../../core/audio.js';
import { questList, setWaypoint } from '../quests.js';
import { objectiveInfo } from '../../systems/run/objectives.js';
import { $ } from './dom.js';
import { hudState } from './hudState.js';

export function renderObj() {
  // tur hedefi kutusu: ikon, başlık, ilerleme çubuğu, ödül
  const o = objectiveInfo(),
    box = $('obj');
  if (!o) {
    box.style.display = 'none';
    box._k = '';
    return;
  }
  box.style.display = 'block';
  box.className = o.status + (o.flash > 0 ? ' new' : '');
  const k = o.icon + o.label + o.title + o.detail;
  if (k !== box._k) {
    box._k = k;
    box.innerHTML =
      '<div class="ol">' +
      o.label +
      '</div><div class="ot">' +
      o.icon +
      ' ' +
      o.title +
      '</div><div class="od">' +
      o.detail +
      '</div><div class="ob"><i></i></div>';
  }
  box.querySelector('.ob i').style.width = 100 * o.frac + '%';
}
export function renderQuests() {
  // sol görev listesi; tıklanabilirler haritada 📍 gösterir
  const L = questList(),
    box = $('quests'),
    list = $('qlist'),
    sig = L.map((q) => q.id).join('|'),
    closed = !!meta.settings.questsClosed;
  box.style.display = L.length ? 'block' : 'none';
  box.classList.toggle('collapsed', closed);
  const ttl =
    (closed ? '▸ ' : '▾ ') + 'GÖREVLER' + (closed ? ' (' + L.length + ')' : '');
  if (box._t !== ttl) {
    box._t = ttl;
    box.querySelector('.qtitle').textContent = ttl; // (firstChild boşluk metniydi: başlık iki kez görünüyordu)
  }
  const wp = state.waypoint;
  if (wp && wp.qid) {
    const q = L.find((x) => x.id === wp.qid);
    if (q && q.at) {
      wp.x = q.at.x;
      wp.y = q.at.y;
    } else state.waypoint = null;
  } // takip edilen görev: yol işareti hedefi canlı izler
  if (sig !== hudState.qSig) {
    hudState.qSig = sig;
    hudState.qEls = {};
    list.innerHTML = '';
    for (const q of L) {
      const d = document.createElement('div');
      d.innerHTML =
        '<div class="qh"></div><div class="qt"></div><div class="qs"></div><div class="qb"><i></i></div>';
      d.onclick = () => {
        const c = hudState.qNow[q.id];
        if (!c || !c.at) return;
        sfx('click');
        if (state.waypoint && state.waypoint.qid === q.id) {
          state.waypoint = null;
          toast('Yol işareti kaldırıldı');
        } else {
          setWaypoint(c.at, c.title, q.id);
          toast('📍 Yol gösteriliyor: ' + c.title);
        }
      };
      list.appendChild(d);
      hudState.qEls[q.id] = d;
    }
  }
  hudState.qNow = {};
  for (const q of L) {
    hudState.qNow[q.id] = q;
    const d = hudState.qEls[q.id],
      k =
        q.head +
        q.icon +
        q.title +
        q.sub +
        q.status +
        !!q.at +
        (state.waypoint && state.waypoint.qid === q.id);
    if (d._k !== k) {
      d._k = k;
      d.className =
        'q ' +
        (q.status || '') +
        (q.at ? ' go' : '') +
        (state.waypoint && state.waypoint.qid === q.id ? ' tracked' : '');
      const c = d.children;
      c[0].textContent = q.head;
      c[1].textContent = q.icon + ' ' + q.title + (q.at ? '  📍' : '');
      c[2].textContent = q.sub || '';
      c[3].style.display = q.frac == null ? 'none' : 'block';
    }
    d.children[3].firstChild.style.width = 100 * (q.frac || 0) + '%';
  }
}
