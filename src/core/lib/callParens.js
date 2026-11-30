import { insertBracket, pickedCompletion } from '@codemirror/autocomplete';
import { EditorState, StateEffect } from '@codemirror/state';

// Väljer man en funktion ur förslagen skrivs parenteserna också: print
// blir print() med markören mellan, som i VS Code. ) hoppar sedan över den
// stängande parentesen, eftersom den läggs in som när man själv skriver (.
// Kursen säger vilka förslag som anropas med shouldCall(completion,
// before), där before är raden före ordet. Så får onClick={spara} och
// sorted(ord, key=len) vara kvar utan parenteser.
export const callParens = shouldCall =>
  EditorState.transactionFilter.of(tr => {
    const completion = tr.annotation(pickedCompletion);
    // Förslag med en egen apply (snippets som for och def) sköter sig
    // själva.
    if (!completion || typeof completion.apply === 'function') return tr;
    const { state } = tr;
    const range = state.selection.main;
    if (!range.empty || state.selection.ranges.length > 1) return tr;
    if (state.sliceDoc(range.head, range.head + 1) === '(') return tr;
    const word = completion.apply ?? completion.label;
    const line = state.doc.lineAt(range.head);
    const before = state.sliceDoc(
      line.from,
      Math.max(line.from, range.head - word.length),
    );
    if (!shouldCall(completion, before)) return tr;
    const paren = insertBracket(state, '(');
    if (!paren) return tr;
    // En enda ändring, så att ett ångra tar bort både ordet och (). Med
    // sequential flyttar CodeMirror effekterna fel, så vi slår ihop själva.
    return {
      changes: tr.changes.compose(paren.changes),
      selection: paren.selection,
      effects: [
        ...StateEffect.mapEffects(tr.effects, paren.changes),
        ...paren.effects,
      ],
      annotations: tr.annotations,
      scrollIntoView: tr.scrollIntoView,
    };
  });
