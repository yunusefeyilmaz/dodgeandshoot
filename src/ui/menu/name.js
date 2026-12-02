// Oyuncu adı: ilk açılışta (kayıtta ad yoksa) sorulur; ana menüden değiştirilebilir. En çok 16 karakter.
// Ad oyunda karakterin başının üstünde yazar (render/entities.js drawPlayerName).
import { M, $ } from './helpers.js';
import { meta, save } from '../../core/save.js';
import { sfx } from '../../core/audio.js';
import { getLang } from '../../i18n/index.js';

export const NAME_MAX = 16;
// Boşlukları sadeleştirir, kontrol karakterlerini atar, 16 karaktere (emoji/çok baytlı harf güvenli) kırpar.
export const cleanName = (s) =>
  [...String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()]
    .slice(0, NAME_MAX)
    .join('');

export function nameScreen(done) {
  const first = !meta.name;
  M.innerHTML = `<div class="mm nmwrap"><h1>DODGE<br>AND SHOOT</h1>
    <div class="nmbox">
      <h3>${first ? 'Hoş geldin, savaşçı!' : 'Adını değiştir'}</h3>
      <p class="dim">${first ? 'Başlamadan önce adını yaz. Oyunda karakterinin üstünde görünecek.' : 'Yeni adın oyunda karakterinin üstünde görünecek.'}</p>
      <div class="nmrow"><input id="nmIn" type="text" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" placeholder="${getLang() === 'en' ? 'Your name' : 'Adın'}"><small id="nmCnt"></small></div>
      <div class="nmerr" id="nmErr"></div>
      <div class="nmbtns">${first ? '' : '<button id="nmBack">← Geri</button>'}<button class="big go" id="nmOk">Devam ▶</button></div>
    </div></div>`;
  const inp = $('nmIn'),
    cnt = () => ($('nmCnt').textContent = [...inp.value].length + ' / ' + NAME_MAX);
  inp.value = meta.name || '';
  cnt();
  inp.oninput = () => {
    if ([...inp.value].length > NAME_MAX) inp.value = [...inp.value].slice(0, NAME_MAX).join('');
    $('nmErr').textContent = '';
    cnt();
  };
  const ok = () => {
    const n = cleanName(inp.value);
    if (!n) {
      $('nmErr').textContent = 'Bir ad yazmalısın.';
      inp.focus();
      return;
    }
    meta.name = n;
    save(true);
    sfx('click');
    done();
  };
  $('nmOk').onclick = ok;
  inp.onkeydown = (e) => {
    e.stopPropagation(); // oyun kısayolları (M, I, Space...) yazarken tetiklenmesin
    if (e.key === 'Enter') ok();
  };
  inp.onkeyup = (e) => e.stopPropagation();
  if (!first) $('nmBack').onclick = done;
  setTimeout(() => inp.focus(), 30);
}
