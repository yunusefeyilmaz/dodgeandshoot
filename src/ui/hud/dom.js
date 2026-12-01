// DOM yardımcıları ve panel referansları (modül yüklenirken bir kez alınır)
export const $ = (id) => document.getElementById(id);
export const panels = {
  inv: $('invP'),
  stat: $('statP'),
  cls: $('clsP'),
  pet: $('petP'),
};
export const open = (k) => panels[k].style.display === 'block';
export const anyOpen = () => Object.keys(panels).some(open);
