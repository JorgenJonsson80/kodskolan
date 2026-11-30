import { beforeEach, describe, expect, it } from 'vitest';
import {
  belongsTo,
  clearAccountProgress,
  hasUnsyncedDrafts,
  isStringList,
  isStringMap,
  localOwner,
  progressKeys,
  readJson,
  writeJson,
} from './storage';

const store = new Map();
beforeEach(() => {
  store.clear();
  globalThis.localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
  };
});

describe('readJson', () => {
  it('läser det som sparats', () => {
    writeJson('a', ['x']);
    expect(readJson('a', [], isStringList)).toEqual(['x']);
  });

  it('tål skräp, fel typ och att nyckeln saknas', () => {
    store.set('trasig', '{inte json');
    store.set('fel', '{"a": 1}');
    expect(readJson('trasig', [], isStringList)).toEqual([]);
    expect(readJson('fel', {}, isStringMap)).toEqual({});
    expect(readJson('saknas', [], isStringList)).toEqual([]);
  });

  it('tål att localStorage kastar fel', () => {
    globalThis.localStorage = {
      getItem: () => {
        throw new Error('blockerad');
      },
      setItem: () => {
        throw new Error('blockerad');
      },
    };
    expect(readJson('a', [], isStringList)).toEqual([]);
    expect(() => writeJson('a', [])).not.toThrow();
  });
});

describe('belongsTo', () => {
  it('framsteg utan ägare hör till den som loggar in', () => {
    expect(belongsTo('x-', 'anna')).toBe(true);
  });

  it('framsteg med en annan ägare hör inte till nästa konto', () => {
    writeJson(progressKeys('x-').owner, 'anna');
    expect(belongsTo('x-', 'anna')).toBe(true);
    expect(belongsTo('x-', 'bo')).toBe(false);
    expect(localOwner('x-')).toBe('anna');
  });
});

describe('clearAccountProgress', () => {
  // Som riktiga localStorage: nycklarna syns med Object.keys.
  function fakeStorage(items) {
    const storage = { ...items };
    Object.defineProperties(storage, {
      getItem: { value: key => storage[key] ?? null },
      setItem: { value: (key, value) => (storage[key] = String(value)) },
      removeItem: { value: key => delete storage[key] },
    });
    return storage;
  }

  it('tar bort kontots framsteg men lämnar Lekplatsen och andras', () => {
    globalThis.localStorage = fakeStorage({
      'a-owner': '"anna"',
      'a-completed-ids': '["x"]',
      'a-drafts': '{"x":"kod"}',
      'a-synced-drafts': '{"x":"kod"}',
      'a-playground': '{"fritt":"lek"}',
      'b-owner': '"bo"',
      'b-completed-ids': '["y"]',
      'c-completed-ids': '["z"]',
      'kodskolan-bygg-projekt': '[]',
    });
    clearAccountProgress('anna');
    expect(Object.keys(localStorage).sort()).toEqual([
      'a-playground',
      'b-completed-ids',
      'b-owner',
      'c-completed-ids',
      'kodskolan-bygg-projekt',
    ]);
  });

  it('lämnar en kurs med kod som inte hunnit sparas i kontot', () => {
    globalThis.localStorage = fakeStorage({
      'a-owner': '"anna"',
      'a-completed-ids': '["x"]',
      'a-drafts': '{"x":"ny kod","y":"kod"}',
      'a-synced-drafts': '{"x":"gammal kod","y":"kod"}',
      'b-owner': '"anna"',
      'b-drafts': '{"z":"kod"}',
      'b-synced-drafts': '{"z":"kod"}',
    });
    expect(hasUnsyncedDrafts('a-')).toBe(true);
    expect(hasUnsyncedDrafts('b-')).toBe(false);
    clearAccountProgress('anna');
    expect(Object.keys(localStorage).sort()).toEqual([
      'a-completed-ids',
      'a-drafts',
      'a-owner',
      'a-synced-drafts',
    ]);
  });
});
