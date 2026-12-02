import { describe, expect, it } from 'vitest';
import {
  decodeContent,
  encodeContent,
  hoistFiles,
  mergeById,
  restoreFiles,
  splitContent,
} from '../core/lib/contentCodec';

// Betalbygget (scripts/content.mjs) gör om varje övning till JSON: ett
// skal som följer med öppet och resten krypterat. Det som inte klarar
// vägen dit och tillbaka, som en funktion eller files som saknades i
// skalet, fanns bara när man körde lokalt. Här går alla övningar i alla
// kurser hela vägen, som om allt vore betalbanor.
const CONTENT = import.meta.glob('../courses/*/content.js');

const throughJson = value => JSON.parse(JSON.stringify(value));

function unlock(content) {
  const { open, full } = splitContent(content, () => true);
  const table = [];
  const shipped = throughJson(hoistFiles(encodeContent(open), table));
  const shells = restoreFiles(decodeContent(shipped), table);
  const secret = decodeContent(throughJson(encodeContent(full)));
  // Som useCourseContent när eleven har tillgång.
  return {
    LESSONS: mergeById(shells.LESSONS, secret.lessons),
    PROJECTS: mergeById(shells.PROJECTS, secret.projects),
    PROJECT_STEPS: mergeById(shells.PROJECT_STEPS, secret.projectSteps),
  };
}

// locked märker ett projekt som skal och läses inte av appen.
const withoutLocked = project => {
  const copy = { ...project };
  delete copy.locked;
  return copy;
};

describe.each(Object.entries(CONTENT))('%s', (path, load) => {
  it('är likadant när betalbanorna låsts upp', async () => {
    const content = await load();
    const unlocked = unlock(content);
    expect(unlocked.LESSONS).toEqual(content.LESSONS);
    expect(unlocked.PROJECT_STEPS).toEqual(content.PROJECT_STEPS);
    expect(unlocked.PROJECTS.map(withoutLocked)).toEqual(content.PROJECTS);
  });
});
