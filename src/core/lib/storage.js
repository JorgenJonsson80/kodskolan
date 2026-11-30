// localStorage kan saknas (privat läge) eller innehålla skräp från en
// äldre version. Då används reservvärdet i stället.
export function readJson(key, fallback, isValid) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? 'null');
    return parsed !== null && isValid(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Fullt eller avstängt – framstegen finns kvar tills sidan laddas om.
  }
}

export const isStringList = value =>
  Array.isArray(value) && value.every(item => typeof item === 'string');

export const isStringMap = value =>
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.values(value).every(item => typeof item === 'string');

// En kurs nycklar i localStorage. Prefixet är kursens, så att kurserna inte
// skriver över varandra (och akademiernas sparade framsteg följer med).
export const progressKeys = prefix => ({
  completed: `${prefix}completed-ids`,
  drafts: `${prefix}drafts`,
  current: `${prefix}current-lesson`,
  helpSeen: `${prefix}help-seen`,
  projectModes: `${prefix}project-modes`,
  owner: `${prefix}owner`,
  // Koden som den såg ut när den senast sparades i eller hämtades från
  // kontot, så att sammanslagningen ser vad som ändrats här sedan dess.
  syncedDrafts: `${prefix}synced-drafts`,
  saveNudge: `${prefix}save-nudge-dismissed`,
  review: `${prefix}repetition`,
});

// Vems framsteg webbläsaren har för en kurs: kontots id, eller null om de
// gjorts utan inloggning. Bara framsteg utan ägare, eller med samma ägare,
// får slås ihop med ett konto. Annars skulle nästa konto som loggar in i
// samma webbläsare få med sig dem.
export const localOwner = prefix =>
  readJson(
    progressKeys(prefix).owner,
    null,
    value => typeof value === 'string',
  );

export const belongsTo = (prefix, userId) => {
  const owner = localOwner(prefix);
  return owner === null || owner === userId;
};

// Prefixen för kurserna vars framsteg hör till kontot.
function accountPrefixes(userId) {
  let keys;
  try {
    keys = Object.keys(localStorage);
  } catch {
    return [];
  }
  const suffix = progressKeys('').owner;
  return keys
    .filter(key => key.endsWith(suffix))
    .map(key => key.slice(0, -suffix.length))
    .filter(prefix => localOwner(prefix) === userId);
}

// Kod som ändrats här sedan den senast sparades i eller hämtades från
// kontot. Den finns bara i den här webbläsaren tills nästa sparning går
// igenom, t.ex. efter ett nätfel.
export function hasUnsyncedDrafts(prefix) {
  const keys = progressKeys(prefix);
  const drafts = readJson(keys.drafts, {}, isStringMap);
  const synced = readJson(keys.syncedDrafts, {}, isStringMap);
  return Object.entries(drafts).some(([id, code]) => synced[id] !== code);
}

export const unsyncedCourses = userId =>
  accountPrefixes(userId).filter(hasUnsyncedDrafts);

// Vid utloggning tas allt bort som finns i kontot (det kommer tillbaka när
// man loggar in), i alla kurser vars framsteg hör till kontot. Det som bara
// finns här – Lekplatsen, Byggstudion, framsteg utan ägare och en kurs med
// kod som inte hunnit sparas i kontot – lämnas kvar, eftersom det annars
// vore borta för gott. Det kan tömmas på /konto.
export function clearAccountProgress(userId) {
  for (const prefix of accountPrefixes(userId)) {
    if (hasUnsyncedDrafts(prefix)) continue;
    const course = progressKeys(prefix);
    for (const name of [
      'completed',
      'drafts',
      'projectModes',
      'syncedDrafts',
      'owner',
    ]) {
      try {
        localStorage.removeItem(course[name]);
      } catch {
        // Avstängt – då finns inget sparat heller.
      }
    }
  }
}

// Kursen eleven senast öppnade, så att startsidan kan säga "Fortsätt med …".
export const LAST_COURSE_KEY = 'kodskolan-senaste-kurs';
