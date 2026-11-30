import { describe, expect, it } from 'vitest';
import { pickAt } from '../../../core/lib/pickCompletion';
import { pythonExtensions } from './extensions';

const pick = (text, label, type = 'function') =>
  pickAt(text, { label, type }, pythonExtensions()).text;

describe('() när man väljer ur förslagen i Python', () => {
  it('anropar funktioner, metoder och klasser', () => {
    expect(pick('pri|', 'print')).toBe('print(|)');
    expect(pick('namn = in|', 'input')).toBe('namn = input(|)');
    expect(pick('lista.app|', 'append', 'method')).toBe('lista.append(|)');
    expect(pick('for i in ran|', 'range', 'class')).toBe('for i in range(|)');
    expect(pick('ålder = in|', 'int', 'class')).toBe('ålder = int(|)');
    expect(pick('d = {"ålder": in|', 'int', 'class')).toBe(
      'd = {"ålder": int(|)',
    );
    expect(pick('rex = Hu|', 'Hund', 'class')).toBe('rex = Hund(|)');
    expect(pick('@app.ro|', 'route')).toBe('@app.route(|)');
  });

  it('inte där funktionen skickas vidare', () => {
    expect(pick('sorted(ord, key=le|', 'len')).toBe('sorted(ord, key=len|');
    expect(pick('map(in|', 'int', 'class')).toBe('map(int|');
    expect(pick('st.button("Spara", on_click=sp|', 'spara')).toBe(
      'st.button("Spara", on_click=spara|',
    );
    expect(pick('@prop|', 'property')).toBe('@property|');
  });

  it('inte där en klass är en typ', () => {
    expect(pick('def läs(id: in|', 'int', 'class')).toBe('def läs(id: int|');
    expect(pick('def läs() -> di|', 'dict')).toBe('def läs() -> dict|');
    expect(pick('namn: list[st|', 'str', 'class')).toBe('namn: list[str|');
    expect(pick('x: dict[str, in|', 'int', 'class')).toBe('x: dict[str, int|');
    expect(pick('class Valp(Hu|', 'Hund', 'class')).toBe('class Valp(Hund|');
    expect(pick('isinstance(x, in|', 'int', 'class')).toBe(
      'isinstance(x, int|',
    );
    expect(pick('datetime.da|', 'date', 'class')).toBe('datetime.date|');
  });

  it('inte variabler och nyckelord', () => {
    expect(pick('print(nam|', 'namn', 'variable')).toBe('print(namn|');
    expect(pick('math.p|', 'pi', 'constant')).toBe('math.pi|');
  });
});
