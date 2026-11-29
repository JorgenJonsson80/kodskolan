import { TRACKS } from '../data/tracks';

// Begrepp som facit inte får använda före sin bana. Kommentarer och text
// inom citattecken tas bort först. En regel för en bana som inte finns än
// gäller inte. Python och Flask kan eleven redan, så bara det kursen lär ut
// räknas – appen i startkoden får använda det som behövs för hålet.
const RULES = [
  {
    track: 'injektion',
    name: 'SQL-frågor med ?',
    pattern: /execute\(\s*(''|"")\s*,/,
  },
  { track: 'xss', name: 'Markup och escape', pattern: /\bMarkup\(|escape\(/ },
  {
    track: 'losenord',
    name: 'hashade lösenord',
    pattern: /password_hash|hashlib/,
  },
  {
    track: 'sessioner',
    name: 'session och cookies',
    pattern: /\bsession\b|set_cookie|secret_key/,
  },
];

const trackIndex = id => TRACKS.findIndex(track => track.id === id);

const withoutTextAndComments = code =>
  code
    .replace(/#.*$/gm, '')
    .replace(/'''[^]*?'''|"""[^]*?"""/g, "''")
    .replace(/'(?:[^'\\\n]|\\.)*'/g, "''")
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '""');

export function conceptsTooEarly(code, trackId) {
  const source = withoutTextAndComments(code);
  return RULES.filter(
    rule =>
      trackIndex(rule.track) !== -1 &&
      trackIndex(trackId) < trackIndex(rule.track) &&
      rule.pattern.test(source),
  ).map(rule => rule.name);
}
