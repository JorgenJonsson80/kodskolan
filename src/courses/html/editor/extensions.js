import { css } from '@codemirror/lang-css';
import { autoCloseTags, htmlLanguage } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { indentUnit, LanguageSupport, syntaxTree } from '@codemirror/language';
import { EditorState, Prec } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { describeAt } from './codeInfo';
import { expandTag, htmlCompletion } from './shortcuts';

// Som html() från @codemirror/lang-html, men med våra förslag: ett attribut
// blir alt="" med markören mellan citattecknen. Taggar stängs av sig
// själva, och CSS i <style> får sina egna förslag.
const htmlSupport = () =>
  new LanguageSupport(htmlLanguage, [
    htmlLanguage.data.of({ autocomplete: htmlCompletion }),
    autoCloseTags,
    javascript().support,
    css().support,
  ]);

// Två mellanslag per nivå, som de flesta skriver HTML och CSS. Tab efter
// ett taggnamn (div, img, p.intro) skriver hela taggen, som Emmet – annars
// drar Tab in som vanligt.
export const htmlExtensions = () => [
  indentUnit.of('  '),
  EditorState.tabSize.of(2),
  htmlSupport(),
  Prec.high(keymap.of([{ key: 'Tab', run: expandTag }])),
];

// Hovern: taggar, attribut, CSS och Tailwind-klasser.
export const htmlHover = (state, pos, side) =>
  describeAt(syntaxTree(state), state.doc.toString(), pos, side);
