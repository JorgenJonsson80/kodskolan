import { describe, expect, it } from 'vitest';
import { mergeCompleted, mergeDrafts } from './progress';

describe('mergeCompleted', () => {
  it('behåller övningar från båda ställena, utan dubbletter', () => {
    expect(mergeCompleted(['a', 'b'], ['b', 'c'])).toEqual(['b', 'c', 'a']);
  });

  it('klarar att inget är sparat i kontot', () => {
    expect(mergeCompleted(['a'], null)).toEqual(['a']);
  });
});

describe('mergeDrafts', () => {
  it('låter koden i webbläsaren vinna för samma övning', () => {
    expect(mergeDrafts({ a: 'ny' }, { a: 'gammal', b: 'sparad' })).toEqual({
      a: 'ny',
      b: 'sparad',
    });
  });

  it('ignorerar konstiga värden från kontot', () => {
    expect(mergeDrafts({ a: 'x' }, null)).toEqual({ a: 'x' });
    expect(mergeDrafts({ a: 'x' }, ['fel'])).toEqual({ a: 'x' });
  });
});

describe('mergeDrafts med senaste synken', () => {
  it('låter kontot vinna när koden här inte ändrats sedan synken', () => {
    // Dator A synkade 'gammal', sedan skrev dator B 'ny' i kontot.
    expect(mergeDrafts({ a: 'gammal' }, { a: 'ny' }, { a: 'gammal' })).toEqual({
      a: 'ny',
    });
  });

  it('låter koden här vinna när den ändrats sedan synken', () => {
    expect(
      mergeDrafts({ a: 'ändrad här' }, { a: 'ny' }, { a: 'gammal' }),
    ).toEqual({ a: 'ändrad här' });
  });

  it('behåller ny kod här som kontot inte har', () => {
    expect(mergeDrafts({ b: 'ny övning' }, { a: 'x' }, { a: 'x' })).toEqual({
      a: 'x',
      b: 'ny övning',
    });
  });

  it('släpper kod som tagits bort i kontot och inte ändrats här', () => {
    expect(mergeDrafts({ a: 'x' }, {}, { a: 'x' })).toEqual({});
  });
});
