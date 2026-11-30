import { closeBrackets, pickedCompletion } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';

// Bara för testerna: väljer completion vid | och ger koden efteråt, med |
// där markören är.
export function pickAt(text, completion, extensions) {
  const pos = text.indexOf('|');
  const state = EditorState.create({
    doc: text.replace('|', ''),
    selection: { anchor: pos },
    extensions: [closeBrackets(), extensions],
  });
  const from = pos - /[\p{L}\p{N}_$]*$/u.exec(state.sliceDoc(0, pos))[0].length;
  const insert = completion.apply ?? completion.label;
  const next = state.update({
    changes: { from, to: pos, insert },
    selection: { anchor: from + insert.length },
    annotations: pickedCompletion.of(completion),
    userEvent: 'input.complete',
  }).state;
  const doc = next.doc.toString();
  const head = next.selection.main.head;
  return { text: doc.slice(0, head) + '|' + doc.slice(head), state: next };
}
