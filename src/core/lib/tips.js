import { readJson, writeJson } from './storage';

// "💡 Visste du att …?" Tipsen bygger på vad eleven gör, inte på slump.
// Varje tips visas en gång, högst ett per besök, och bara i en paus: efter
// Kolla lösning, när facit visas eller när en övning öppnas – aldrig medan
// eleven skriver. Sparas i webbläsaren och gäller alla kurser, så att den
// som sett tipset om Cmd+Enter i Python slipper det i JavaScript.
export const TIPS_KEY = 'kodskolan-tips';
export const CLICKS_BEFORE_SHORTCUT = 3;
export const FAILS_BEFORE_HELP = 3;
export const LONG_CODE_LINES = 15;
export const LESSONS_BEFORE_HOVER = 5;

const EMPTY = { seen: [], off: false, clicks: 0 };

const isTipsState = value =>
  value !== null &&
  typeof value === 'object' &&
  Array.isArray(value.seen) &&
  value.seen.every(id => typeof id === 'string') &&
  typeof value.off === 'boolean' &&
  Number.isInteger(value.clicks);

export const readTips = () => readJson(TIPS_KEY, EMPTY, isTipsState);
export const writeTips = state => writeJson(TIPS_KEY, state);

const markSeen = (state, id) =>
  state.seen.includes(id) ? state : { ...state, seen: [...state.seen, id] };

const indentOf = line => line.match(/^\s*/)[0].length;

// Det vanligaste stöket: raden efter en { ( eller [ som öppnar ett block
// står inte längre in. En rad som stänger blocket räknas inte.
export function hasMessyIndent(code) {
  const lines = code.split('\n');
  return lines.some((line, index) => {
    if (!/[{([]\s*$/.test(line)) return false;
    const next = lines.slice(index + 1).find(row => row.trim());
    if (!next || /^\s*[})\]]/.test(next)) return false;
    return indentOf(next) <= indentOf(line);
  });
}

// Räknar klicken på Kolla lösning. Den som tryckt Cmd+Enter kan redan
// kortkommandot och behöver aldrig tipset om det.
export function countCheck(state, by) {
  return by === 'key'
    ? markSeen(state, 'kortkommando')
    : { ...state, clicks: state.clicks + 1 };
}

// Tipset som en händelse ger, eller null. Passar flera vinner det första
// eleven inte sett.
//   check: { by: 'button' | 'key', code, isCorrect, failedAttempts,
//            canStep, canFormat, hasDiff }
//   facit: {}
//   pause: { dueReview, completedTracks, completedLessons, canHover }
export function tipFor(event, state) {
  if (state.off) return null;
  const candidates = [];
  if (event.type === 'check') {
    if (event.by === 'button' && state.clicks >= CLICKS_BEFORE_SHORTCUT) {
      candidates.push('kortkommando');
    }
    if (!event.isCorrect && event.failedAttempts >= FAILS_BEFORE_HELP) {
      candidates.push(
        event.canStep
          ? 'rad-for-rad'
          : event.hasDiff
            ? 'skillnaden'
            : 'fastnat',
      );
    }
    if (event.canFormat && hasMessyIndent(event.code)) {
      candidates.push('formatera');
    }
    if (event.code.split('\n').length > LONG_CODE_LINES) {
      candidates.push('storlek');
    }
  }
  if (event.type === 'facit') candidates.push('facit');
  if (event.type === 'pause') {
    if (event.dueReview > 0) candidates.push('repetera');
    if (event.completedTracks > 0) candidates.push('lekplatsen');
    // En pekskärm har ingen mus att hålla över koden.
    if (event.completedLessons >= LESSONS_BEFORE_HOVER && event.canHover) {
      candidates.push('hover');
    }
  }
  return candidates.find(id => !state.seen.includes(id)) ?? null;
}

// Nästa läge efter en händelse, och tipset som ska visas. shown säger om
// ett tips redan visats under besöket – då blir det inget mer.
export function afterEvent(state, event, shown) {
  const counted = event.type === 'check' ? countCheck(state, event.by) : state;
  const tip = shown ? null : tipFor(event, counted);
  return { state: tip ? markSeen(counted, tip) : counted, tip };
}
