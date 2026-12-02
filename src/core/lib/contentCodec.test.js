import { describe, expect, it } from 'vitest';
import {
  decodeContent,
  encodeContent,
  hoistFiles,
  LESSON_STUB,
  mergeById,
  pick,
  restoreFiles,
  STEP_STUB,
  withoutFiles,
} from './contentCodec';

describe('kursinnehållet som JSON', () => {
  it('behåller reguljära uttryck', () => {
    const lesson = {
      id: 'a',
      sourceChecks: [{ pattern: /def \w+\(/gm }],
      x: undefined,
    };
    const back = decodeContent(
      JSON.parse(JSON.stringify(encodeContent(lesson))),
    );
    expect(back.sourceChecks[0].pattern).toEqual(/def \w+\(/gm);
    expect(back.sourceChecks[0].pattern.test('def f(')).toBe(true);
    expect('x' in back).toBe(false);
  });

  it('byter skal mot hela övningar i samma ordning', () => {
    const items = [{ id: 'a' }, { id: 'b', title: 'B' }, { id: 'c' }];
    expect(
      mergeById(items, { b: { id: 'b', title: 'B', tests: [1] } }),
    ).toEqual([{ id: 'a' }, { id: 'b', title: 'B', tests: [1] }, { id: 'c' }]);
  });

  // Som i scripts/content.mjs: filerna ligger i skalet, resten krypteras.
  // Förut tappade betalövningarna sina filer ("Hittar ingen fil som heter
  // './config.js'" i JS-kursens modulboss).
  it.each([
    ['övning', LESSON_STUB],
    ['projektsteg', STEP_STUB],
  ])('en betald %s behåller sina filer när den låses upp', (_, stub) => {
    const lesson = {
      id: 'boss',
      track: 'modules',
      title: 'Boss',
      xp: 30,
      tests: [{ code: "__require('./app.js').x", expected: 1 }],
      files: { 'config.js': 'export const MAX_TODOS = 3;' },
    };
    const table = [];
    const shipped = JSON.parse(
      JSON.stringify(hoistFiles(encodeContent([pick(lesson, stub)]), table)),
    );
    const shells = restoreFiles(decodeContent(shipped), table);
    const full = decodeContent(
      JSON.parse(JSON.stringify(encodeContent(withoutFiles(lesson)))),
    );
    const [unlocked] = mergeById(shells, { boss: full });
    expect(shells[0].tests).toBeUndefined();
    expect(unlocked).toEqual(lesson);
  });
});
