import { insertBracket } from '@codemirror/autocomplete';
import { describe, expect, it } from 'vitest';
import { callParens } from './callParens';
import { pickAt } from './pickCompletion';

const always = callParens(() => true);
const never = callParens(() => false);

describe('callParens', () => {
  it('skriver () med markören mellan', () => {
    expect(pickAt('pri|', { label: 'print' }, always).text).toBe('print(|)');
    expect(pickAt('x = pri| + 1', { label: 'print' }, always).text).toBe(
      'x = print(|) + 1',
    );
  });

  it('låter ) hoppa över den stängande parentesen', () => {
    const { state } = pickAt('pri|', { label: 'print' }, always);
    const typed = insertBracket(state, ')');
    expect(typed.state.doc.toString()).toBe('print()');
    expect(typed.state.selection.main.head).toBe(7);
  });

  it('lämnar förslaget som det är annars', () => {
    expect(pickAt('pri|', { label: 'print' }, never).text).toBe('print|');
    // Det står redan en parentes efter.
    expect(pickAt('pri|("hej")', { label: 'print' }, always).text).toBe(
      'print|("hej")',
    );
    // Mitt i ett ord.
    expect(pickAt('pri|nt', { label: 'print' }, always).text).toBe('print|nt');
  });
});
