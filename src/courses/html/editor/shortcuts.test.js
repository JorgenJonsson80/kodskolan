import { CompletionContext } from '@codemirror/autocomplete';
import { ensureSyntaxTree } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { htmlExtensions } from './extensions';
import { htmlCompletion, tagExpansion } from './shortcuts';

// | är markören.
function stateFor(text) {
  const pos = text.indexOf('|');
  const state = EditorState.create({
    doc: text.replace('|', ''),
    extensions: htmlExtensions(),
  });
  ensureSyntaxTree(state, state.doc.length, 5000);
  return { state, pos };
}

// Koden efter Tab, med | där markören hamnar – eller null om Tab drar in.
function afterTab(text) {
  const { state, pos } = stateFor(text);
  const expansion = tagExpansion(state, pos);
  if (!expansion) return null;
  const doc =
    state.sliceDoc(0, expansion.from) + expansion.insert + state.sliceDoc(pos);
  return doc.slice(0, expansion.cursor) + '|' + doc.slice(expansion.cursor);
}

describe('Tab efter ett taggnamn', () => {
  it('skriver hela taggen med markören i mitten', () => {
    expect(afterTab('div|')).toBe('<div>|</div>');
    expect(afterTab('<body>\n  p|\n</body>')).toBe(
      '<body>\n  <p>|</p>\n</body>',
    );
    expect(afterTab('<ul>li|</ul>')).toBe('<ul><li>|</li></ul>');
    expect(afterTab('h1|')).toBe('<h1>|</h1>');
  });

  it('fyller i attributen taggen behöver', () => {
    expect(afterTab('img|')).toBe('<img src="|" alt="">');
    expect(afterTab('a|')).toBe('<a href="|"></a>');
    expect(afterTab('br|')).toBe('<br>|');
    expect(afterTab('link|')).toBe('<link rel="stylesheet" href="|">');
  });

  it('klass och id som i Emmet', () => {
    expect(afterTab('div.kort|')).toBe('<div class="kort">|</div>');
    expect(afterTab('p.intro.stor|')).toBe('<p class="intro stor">|</p>');
    expect(afterTab('section#om|')).toBe('<section id="om">|</section>');
  });

  it('drar in som vanligt annars', () => {
    expect(afterTab('|')).toBeNull();
    expect(afterTab('  |')).toBeNull();
    expect(afterTab('Hej|')).toBeNull();
    expect(afterTab('<p>Jag gillar katter|</p>')).toBeNull();
    // Inne i en tagg, en kommentar och CSS.
    expect(afterTab('<div title|')).toBeNull();
    expect(afterTab('<div class="a|"></div>')).toBeNull();
    expect(afterTab('<!-- div|')).toBeNull();
    expect(afterTab('<style>\n  div|\n</style>')).toBeNull();
  });
});

// Förslagen vid markören, och vad som står efter att det första med
// label valts (med | där markören hamnar).
function pick(text, label) {
  const { state, pos } = stateFor(text);
  const result = htmlCompletion(new CompletionContext(state, pos, true));
  const option = result.options.find(item => item.label === label);
  let after = null;
  const view = {
    state,
    dispatch(spec) {
      const next = state.update(spec).state;
      const cursor = next.selection.main.head;
      after =
        next.doc.toString().slice(0, cursor) +
        '|' +
        next.doc.toString().slice(cursor);
    },
  };
  if (typeof option.apply !== 'function') return null;
  // Utan autocompletion() i staten gör startCompletion ingenting.
  option.apply(view, option, result.from, result.to ?? pos);
  return after;
}

describe('attribut ur förslagen', () => {
  it('blir alt="" med markören mellan citattecknen', () => {
    expect(pick('<img al|>', 'alt')).toBe('<img alt="|">');
    expect(pick('<a hr|></a>', 'href')).toBe('<a href="|"></a>');
  });

  it('står ensamt när det inte har något värde, eller redan har =', () => {
    expect(pick('<input req|>', 'required')).toBe('<input required|>');
    expect(pick('<img al|="katt">', 'alt')).toBe('<img alt|="katt">');
  });

  it('rör inte taggarna i förslagen', () => {
    expect(pick('<di|', 'div')).toBeNull();
  });
});
