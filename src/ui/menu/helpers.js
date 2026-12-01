import { sfx } from '../../core/audio.js';
import { setTip } from '../tooltip.js';

export const M = document.getElementById('menu'),
  $ = (id) => document.getElementById(id);
export const stars = (n) =>
  '<span class="stars">' +
  '★'.repeat(n) +
  '<span class="off">' +
  '★'.repeat(3 - n) +
  '</span></span>';
export const hov = (el, html) => {
  el.onmouseenter = () => setTip(() => html);
  el.onmouseleave = () => setTip(null);
};
export const fmtT = (s) =>
  Math.floor(s / 3600) + 's ' + Math.floor((s % 3600) / 60) + 'dk';
export const go = (fn) => {
  setTip(null);
  sfx('click');
  fn();
};
export const back = '<button id="mBack">← Geri</button>';
