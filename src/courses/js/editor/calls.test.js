import { describe, expect, it } from 'vitest';
import { pickAt } from '../../../core/lib/pickCompletion';
import { tsExtensions } from '../../ts/editor/extensions';
import { jsExtensions } from './extensions';

const pick = (text, label, type = 'function') =>
  pickAt(text, { label, type }, jsExtensions()).text;

describe('() när man väljer ur förslagen i JavaScript', () => {
  it('anropar funktioner och metoder', () => {
    expect(pick('console.l|', 'log', 'method')).toBe('console.log(|)');
    expect(pick('const n = Math.rou|', 'round', 'method')).toBe(
      'const n = Math.round(|)',
    );
    expect(pick('hä|', 'hälsa')).toBe('hälsa(|)');
    expect(pick('return <p>{form|}</p>', 'formatera')).toBe(
      'return <p>{formatera(|)}</p>',
    );
  });

  it('inte där funktionen skickas vidare', () => {
    expect(pick('<button onClick={sp|}>', 'spara')).toBe(
      '<button onClick={spara|}>',
    );
    expect(pick('knapp.onclick = sp|', 'spara')).toBe('knapp.onclick = spara|');
    expect(pick("knapp.addEventListener('click', sp|", 'spara')).toBe(
      "knapp.addEventListener('click', spara|",
    );
    expect(pick('setTimeout(vi|', 'visa')).toBe('setTimeout(visa|');
    expect(pick('tal.map(dub|', 'dubbla')).toBe('tal.map(dubbla|');
    expect(pick('<Ap|', 'App')).toBe('<App|');
    expect(pick('export default Ap|', 'App')).toBe('export default App|');
  });

  it('inte objekt och egenskaper', () => {
    expect(pick('cons|', 'console', 'variable')).toBe('console|');
    expect(pick('Ma|', 'Math', 'class')).toBe('Math|');
    expect(pick('lista.len|', 'length', 'property')).toBe('lista.length|');
  });

  it('samma i TypeScript', () => {
    const ts = (text, label, type = 'function') =>
      pickAt(text, { label, type }, tsExtensions('ts')).text;
    expect(ts('console.l|', 'log', 'method')).toBe('console.log(|)');
    expect(ts('type R = ReturnType<typeof rä|', 'räkna')).toBe(
      'type R = ReturnType<typeof räkna|',
    );
  });
});
