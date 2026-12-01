import { describe, expect, it } from 'vitest';
import { afterEvent, hasMessyIndent, tipFor } from './tips';

const EMPTY = { seen: [], off: false, clicks: 0 };
const check = extra => ({
  type: 'check',
  by: 'button',
  code: 'print("hej")',
  isCorrect: true,
  failedAttempts: 0,
  ...extra,
});

describe('tipFor', () => {
  it('tipsar om Cmd+Enter efter tre klick på Kolla lösning', () => {
    let state = EMPTY;
    const tips = [];
    for (let i = 0; i < 3; i += 1) {
      const result = afterEvent(state, check(), false);
      state = result.state;
      tips.push(result.tip);
    }
    expect(tips).toEqual([null, null, 'kortkommando']);
    expect(state.seen).toEqual(['kortkommando']);
  });

  it('den som tryckt Cmd+Enter får aldrig tipset', () => {
    const { state } = afterEvent(EMPTY, check({ by: 'key' }), false);
    expect(state.seen).toContain('kortkommando');
    expect(tipFor(check(), { ...state, clicks: 5 })).toBeNull();
  });

  it('föreslår Kör rad för rad, Visa skillnaden eller Fastnat? efter tre fel', () => {
    const failed = extra =>
      check({ isCorrect: false, failedAttempts: 3, ...extra });
    expect(tipFor(failed({ canStep: true }), EMPTY)).toBe('rad-for-rad');
    expect(tipFor(failed({ hasDiff: true }), EMPTY)).toBe('skillnaden');
    expect(tipFor(failed(), EMPTY)).toBe('fastnat');
    expect(tipFor(check({ isCorrect: false, failedAttempts: 2 }), EMPTY)).toBe(
      null,
    );
  });

  it('tipsar om formatering bara där kursen kan formatera', () => {
    const code = 'function a() {\nreturn 1;\n}';
    expect(tipFor(check({ code, canFormat: true }), EMPTY)).toBe('formatera');
    expect(tipFor(check({ code }), EMPTY)).toBeNull();
  });

  it('tipsar om editorns storlek när koden är lång', () => {
    const code = Array.from({ length: 16 }, () => 'x = 1').join('\n');
    expect(tipFor(check({ code }), EMPTY)).toBe('storlek');
  });

  it('pausen ger repetition, Lekplatsen och hover i tur och ordning', () => {
    const pause = {
      type: 'pause',
      dueReview: 4,
      completedTracks: 1,
      completedLessons: 5,
      canHover: true,
    };
    let state = EMPTY;
    const tips = [];
    for (let visit = 0; visit < 4; visit += 1) {
      const result = afterEvent(state, pause, false);
      state = result.state;
      tips.push(result.tip);
    }
    expect(tips).toEqual(['repetera', 'lekplatsen', 'hover', null]);
  });

  it('inget hover-tips på en pekskärm', () => {
    const pause = { type: 'pause', completedLessons: 9, canHover: false };
    expect(tipFor(pause, EMPTY)).toBeNull();
  });

  it('facit ger tipset om att skriva av', () => {
    expect(tipFor({ type: 'facit' }, EMPTY)).toBe('facit');
  });

  it('högst ett tips per besök, men klicken räknas ändå', () => {
    const state = { ...EMPTY, clicks: 2 };
    const result = afterEvent(state, check(), true);
    expect(result.tip).toBeNull();
    expect(result.state.clicks).toBe(3);
    expect(result.state.seen).toEqual([]);
  });

  it('inga tips alls när eleven stängt av dem', () => {
    const off = { ...EMPTY, off: true, clicks: 9 };
    expect(tipFor(check(), off)).toBeNull();
    expect(tipFor({ type: 'facit' }, off)).toBeNull();
  });
});

describe('hasMessyIndent', () => {
  it('hittar en rad som borde vara indragen', () => {
    expect(hasMessyIndent('if (a) {\nb();\n}')).toBe(true);
    expect(hasMessyIndent('const x = [\n1,\n];')).toBe(true);
  });

  it('godkänner snyggt indrag och tomma block', () => {
    expect(hasMessyIndent('if (a) {\n  b();\n}')).toBe(false);
    expect(hasMessyIndent('function a() {\n}')).toBe(false);
    expect(hasMessyIndent('const a = {\n\n  b: 1,\n};')).toBe(false);
    expect(hasMessyIndent('console.log(1);')).toBe(false);
  });
});
