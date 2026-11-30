import { pickedCompletion, startCompletion } from '@codemirror/autocomplete';
import { htmlCompletionSource, htmlLanguage } from '@codemirror/lang-html';

// Attribut som står ensamma, utan ="…": <input required>.
const BOOLEAN_ATTRIBUTES = new Set(
  'allowfullscreen async autofocus autoplay checked controls default defer disabled formnovalidate hidden inert ismap loop multiple muted novalidate open playsinline readonly required reversed selected'.split(
    ' ',
  ),
);

// Ett attribut ur förslagen blir alt="" med markören mellan citattecknen,
// och förslagen på värden (type="…") visas direkt. Står det redan ett =
// efter, eller är attributet ett som står ensamt, blir det bara namnet.
function applyAttribute(view, completion, from, to) {
  const name = completion.label;
  const hasValue = view.state.sliceDoc(to, to + 1) === '=';
  const text = hasValue || BOOLEAN_ATTRIBUTES.has(name) ? name : `${name}=""`;
  view.dispatch({
    changes: { from, to, insert: text },
    selection: {
      anchor: text === name ? from + name.length : from + text.length - 1,
    },
    annotations: pickedCompletion.of(completion),
    userEvent: 'input.complete',
  });
  if (text !== name) startCompletion(view);
}

// html():s egna förslag, med attributen ändrade enligt ovan.
export function htmlCompletion(context) {
  const result = htmlCompletionSource(context);
  if (!result) return result;
  return {
    ...result,
    options: result.options.map(option =>
      option.type === 'property'
        ? { ...option, apply: applyAttribute }
        : option,
    ),
  };
}

// Taggarna som Tab gör om, som Emmet i VS Code. Bara riktiga taggar, så
// att ett vanligt ord i texten får vara ifred.
const TAGS = new Set(
  'a abbr address article aside audio b blockquote body br button canvas caption cite code dd details dialog div dl dt em fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hr html i iframe img input label legend li link main mark meta nav ol option p pre q section select small source span strong style sub summary sup table tbody td textarea tfoot th thead time title tr u ul video'.split(
    ' ',
  ),
);

// Taggar utan sluttagg.
const VOID_TAGS = new Set('br hr img input link meta source'.split(' '));

// Attribut som taggen nästan alltid behöver. Markören hamnar i det första.
const REQUIRED = {
  a: ['href'],
  img: ['src', 'alt'],
  link: ['rel="stylesheet" href'],
  input: ['type'],
  label: ['for'],
  source: ['src'],
};

// div, div.kort, div.kort.stor eller section#om precis före markören,
// efter radens början, ett blanksteg eller en >.
const ABBREVIATION = /(?:^|[\s>])([a-z][a-z0-9]*)((?:[.#][\w-]+)*)$/;

// Vad Tab ska göra vid pos: { from, insert, cursor } eller null, så att Tab
// drar in som vanligt.
export function tagExpansion(state, pos) {
  if (!htmlLanguage.isActiveAt(state, pos, -1)) return null;
  const line = state.doc.lineAt(pos);
  const match = ABBREVIATION.exec(state.sliceDoc(line.from, pos));
  if (!match || !TAGS.has(match[1])) return null;
  // Inne i en tagg (<div titl) eller en kommentar ska Tab inte göra om
  // något.
  const before = state.sliceDoc(0, pos - match[1].length - match[2].length);
  if (before.lastIndexOf('<') > before.lastIndexOf('>')) return null;

  const [, tag, rest] = match;
  const classes = [...rest.matchAll(/\.([\w-]+)/g)].map(found => found[1]);
  const id = /#([\w-]+)/.exec(rest)?.[1];
  const attributes = [
    ...(REQUIRED[tag] ?? []).map(name => `${name}=""`),
    ...(id ? [`id="${id}"`] : []),
    ...(classes.length ? [`class="${classes.join(' ')}"`] : []),
  ];
  const open = `<${[tag, ...attributes].join(' ')}>`;
  const insert = VOID_TAGS.has(tag) ? open : `${open}</${tag}>`;
  // I första tomma attributet, annars mellan taggarna (eller efter <br>).
  const empty = insert.indexOf('""');
  const cursor = empty !== -1 ? empty + 1 : open.length;
  const from = pos - tag.length - rest.length;
  return { from, insert, cursor: from + cursor };
}

export function expandTag(view) {
  const { state } = view;
  const range = state.selection.main;
  if (!range.empty || state.selection.ranges.length > 1) return false;
  const expansion = tagExpansion(state, range.head);
  if (!expansion) return false;
  view.dispatch({
    changes: { from: expansion.from, to: range.head, insert: expansion.insert },
    selection: { anchor: expansion.cursor },
    userEvent: 'input.complete',
  });
  return true;
}
