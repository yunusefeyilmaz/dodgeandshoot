// STAT_GLYPHS[anahtar] her erişimde statGlyph(anahtar) çağırır (Proxy; eski adı SGL)
import { statGlyph } from '../icons.js';
export const STAT_GLYPHS = new Proxy({}, { get: (_, k) => statGlyph(k) });
