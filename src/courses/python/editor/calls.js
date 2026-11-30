// Vilka förslag som får () när man väljer dem, se core/lib/callParens.js.

// Där en funktion skickas vidare i stället för att anropas:
// sorted(ord, key=len), map(int, rader), st.button(on_click=spara) och
// en decorator som @property.
const PASSED =
  /(?:\b(?:key|on_click|on_change|default_factory|target)\s*=\s*|\b(?:map|filter)\(\s*|^\s*@)$/;

// Där en klass är en typ och inte anropas: x: int, -> str, list[int],
// class Valp(Hund), isinstance(x, int), och datetime.date.today().
const AS_TYPE =
  /(?:\w\s*:|->|\[|\||\.)\s*$|^\s*class\s+\w+\($|\b(?:isinstance|issubclass)\([^()]*,\s*$/;

const unclosedBracket = before =>
  before.split('[').length > before.split(']').length;

export function pythonCall(completion, before) {
  if (PASSED.test(before)) return false;
  // dict är en klass, fast lang-python listar den bland funktionerna.
  if (completion.type === 'class' || completion.label === 'dict') {
    return !AS_TYPE.test(before) && !unclosedBracket(before);
  }
  return completion.type === 'function' || completion.type === 'method';
}
