// HUD'un modül düzeyi değişken durumu: dosyalar arası paylaşılır, tek örnek
// (import edilen bağlamalar salt okunur olduğu için nesne olarak tutulur)
export const hudState = {
  shopBtn: undefined,
  pipSig: '',
  sel: -1,
  clsSel: null,
  petSel: null,
  invSig: '',
  clsSig: '',
  petSig: '',
  frame: 0,
  overShown: false,
  wonShown: false,
  lastTipW: 0,
  trailW: 100,
  lastPw: 0,
  lastSyn: '',
  lastGoals: '',
  qSig: '',
  qEls: {},
  qNow: {},
};
