import { AI } from './ai';
import { ANGRIPARE } from './angripare';
import { BEHORIGHET } from './behorighet';
import { BOSSES } from './bossar';
import { INJEKTION } from './injektion';
import { LACKOR } from './lackor';
import { LOSENORD } from './losenord';
import { SESSIONER } from './sessioner';
import { XSS } from './xss';

// Alla övningar i banornas ordning, med bossen sist i varje bana. Se
// docs/kurser/sakerhet.md för fälten och hur övningarna är uppbyggda.
export const LESSONS = [
  ...ANGRIPARE,
  BOSSES.angripare,
  ...INJEKTION,
  BOSSES.injektion,
  ...XSS,
  BOSSES.xss,
  ...LOSENORD,
  BOSSES.losenord,
  ...BEHORIGHET,
  BOSSES.behorighet,
  ...SESSIONER,
  BOSSES.sessioner,
  ...LACKOR,
  BOSSES.lackor,
  ...AI,
  BOSSES.ai,
];
