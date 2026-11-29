// Gratisbanor och betalbanor (etapp 5). Låsningen är av tills
// VITE_PAYWALL=on, så att inget ändras för eleverna innan priset är
// bestämt. Innehållet ligger kvar i appen: låset finns i gränssnittet, och
// betalbanorna flyttar till databasen (lesson_content) i ett senare steg.
export const PAYWALL = import.meta.env.VITE_PAYWALL === 'on';

// Priset för full tillgång, t.ex. "990 kr" (engångsköp för allt, för
// alltid). Utan det visas ingen köpknapp – bara tillgångskoder.
export const PRICE_TEXT = import.meta.env.VITE_PRICE_TEXT || null;

// Så många banor i början av varje kurs är gratis, om kursen inte säger
// något annat med freeTracks i index.jsx.
export const FREE_TRACKS = 2;

// Ett formulär på /konto?kod=TESTA fylls i med koden. Den sparas här tills
// man loggat in, eftersom inloggningen leder tillbaka utan ?kod.
export const CODE_PARAM = 'kod';
export const PENDING_CODE_KEY = 'kodskolan-kod';

// access är raderna från my_access(): { course_id, valid_until, source,
// code }, där course_id '*' betyder alla kurser.
export function hasAccess(access, courseId, now = new Date()) {
  return access.some(
    row =>
      (row.course_id === '*' || row.course_id === courseId) &&
      (row.valid_until === null || new Date(row.valid_until) > now),
  );
}

// Är banan på plats index låst bakom betalning? paywall kan stängas av i
// testerna.
export function isPaidTrack(
  index,
  { freeTracks = FREE_TRACKS, access, courseId, paywall = PAYWALL },
) {
  return paywall && index >= freeTracks && !hasAccess(access, courseId);
}

// Hur länge tillgången gäller och varifrån den kommer, för Mitt konto. Den
// som räcker längst per kurs. until null betyder för alltid. source är
// 'code' (med code), 'stripe', 'manual' eller 'admin' – eller null från en
// databas där migrationen _access_source.sql inte körts än.
export function accessSummary(access) {
  const byCourse = new Map();
  for (const row of access) {
    const previous = byCourse.get(row.course_id);
    if (previous && previous.until === null) continue;
    const until = row.valid_until ? new Date(row.valid_until) : null;
    if (!until || !previous || until > previous.until) {
      byCourse.set(row.course_id, {
        courseId: row.course_id,
        until,
        source: row.source ?? null,
        code: row.code ?? null,
      });
    }
  }
  return [...byCourse.values()];
}

// Ikonen för varifrån tillgången kommer, på Mitt konto och i kontorutan.
export const SOURCE_ICON = { code: '🎟️', stripe: '💳', admin: '🔑' };

export const accessDateText = date =>
  date.toLocaleDateString('sv-SE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

// En rad om den fulla tillgången till kontorutan, eller null utan någon.
// Tillgång till alla kurser går före en enskild kurs.
export function accessLine(access) {
  if (!access?.length) return null;
  const summary = accessSummary(access);
  const all = summary.find(item => item.courseId === '*');
  if (!all) {
    const count = summary.length;
    return {
      icon: SOURCE_ICON[summary[0].source] ?? '✓',
      text: `Full tillgång i ${count} ${count === 1 ? 'kurs' : 'kurser'}`,
      code: null,
    };
  }
  return {
    icon: SOURCE_ICON[all.source] ?? '✓',
    text: all.until
      ? `Full tillgång till och med ${accessDateText(all.until)}`
      : 'Full tillgång, för alltid',
    code: all.source === 'code' ? all.code : null,
  };
}
