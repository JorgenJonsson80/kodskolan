import { describe, expect, it } from 'vitest';
import { withBase } from './withBase';

const BASE = '<base href="https://kodskolan.nu/">';

describe('withBase', () => {
  it('lägger <base> efter doctype', () => {
    expect(
      withBase('<!DOCTYPE html>\n<p>Hej</p>', 'https://kodskolan.nu/'),
    ).toBe(`<!DOCTYPE html>${BASE}\n<p>Hej</p>`);
  });

  it('även när en kommentar står före doctype', () => {
    expect(
      withBase(
        '<!-- min sida -->\n<!doctype html><p>Hej</p>',
        'https://kodskolan.nu/',
      ),
    ).toBe(`<!-- min sida -->\n<!doctype html>${BASE}<p>Hej</p>`);
  });

  it('först i en sida utan doctype', () => {
    expect(withBase('<h1>Hej</h1>', 'https://kodskolan.nu/')).toBe(
      `${BASE}<h1>Hej</h1>`,
    );
  });

  it('lämnar sidan orörd utan adress', () => {
    expect(withBase('<h1>Hej</h1>', null)).toBe('<h1>Hej</h1>');
  });
});
