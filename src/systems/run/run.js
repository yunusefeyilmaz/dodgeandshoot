import { state, toast } from '../../core/state.js';
import { addPart } from '../../core/entity.js';
import { WEAPONS } from '../../data/weapons.js';
import { meta, discover, save } from '../../core/save.js';
import { treeMods, treeParts } from '../meta/bossTree.js';
import { initPois } from './pois.js';
import { initObstacles } from './obstacles.js';
import { pickMutators, MUTATORS } from '../../data/mutators.js';
import { MAPS } from '../../data/maps.js';
import { starPerkMods, hasPerk, STAR_PERKS } from '../meta/campaign.js';
import { applyChar, isCharUnlocked } from '../player/characters.js';
import { installSynergy } from '../player/synergy.js';
import { applyAccount, rollGoals } from '../meta/progress.js';
// Menüden silah seçilince koşu başlar: silah skilli + kalıcı ağaç bonusları oyuncuya eklenir
export function startRun(id, opts = {}) {
  const w = WEAPONS[id];
  state.weapon = id;
  state.map = MAPS[opts.map] || MAPS.forest;
  state.mapId = MAPS[opts.map] ? opts.map : 'forest';
  state.runCleared = false; // yeni koşu: otomatik kayıt yeniden açık (runSave.js)
  state.runLog = []; // sunak anlaşması gibi tek seferlik kalıcı modlar (koşu kaydı için: runSave.js)
  state.won = false;
  state.victory = null;
  state.winAt = 0; // son tur bitti → zafer bu ana kadar bekler (waves.js)
  state.bubbles = [];
  addPart(state.player, { mods: starPerkMods(), src: 'Yıldız ödülleri (menü)' });
  state.revive = hasPerk('sp_rev') ? 1 : 0;
  state.paid = 0;
  state.adapt = 1;
  state.adaptD = 1;
  state.adaptLast = null;
  state.adaptR = null;
  state.adaptHold = 0;
  state.waveKillsA = 0;
  state.waveOne = 0;
  state.waveHurt = 0;
  state.charId = isCharUnlocked(opts.char) ? opts.char : 'warrior';
  applyChar(state.player, state.charId);
  installSynergy(state.player);
  applyAccount(state.player);
  rollGoals();
  state.bestPower = 0;
  state.pwMs = {};
  state.pwReady = false;
  for (const p of STAR_PERKS)
    if (p.coins && hasPerk(p.id)) state.coins += p.coins;
  addPart(state.player, { ability: w.ability });
  addPart(state.player, { mods: treeMods(id).map((x) => ({ ...x })), src: 'Silah ağacı (menü)' });
  for (const pt of treeParts(id))
    addPart(state.player, { orbit: { ...pt.orbit } });
  discover('weapons', id, w.name, 'Silah');
  if (!opts.resume) meta.stats.runs++; // kayıttan devam yeni koşu sayılmaz
  save(true);
  state.heat = meta.settings.heat || 0;
  state.mutators = opts.mutators
    ? MUTATORS.filter((x) => opts.mutators.includes(x.id))
    : pickMutators(state.heat);
  for (const mu of state.mutators) {
    if (mu.mods.length)
      addPart(state.player, { mods: mu.mods.map((x) => ({ ...x })), src: 'Mutatör: ' + mu.name });
    for (const [k, v] of Object.entries(mu.flags))
      state.mut[k] = typeof v === 'boolean' ? v : state.mut[k] * v;
  }
  initObstacles(); // haritaya göre rastgele engeller (önce: olaylar bunların dışına yerleşir)
  initPois();
  toast(
    document.body.classList.contains('touch')
      ? 'ATIL düğmesi: saldırı değmeden hemen önce atıl!'
      : 'Shift: ATILMA — saldırı değmeden hemen önce atıl!',
  );
  state.mode = 'run';
  state.paused = false;
  document.getElementById('menu').style.display = 'none';
}
