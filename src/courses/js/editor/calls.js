// Vilka förslag som får () när man väljer dem, se core/lib/callParens.js.
// Används också av TypeScript-kursen.

// Där en funktion skickas vidare i stället för att anropas – att skriva
// () där är ett vanligt fel: onClick={spara}, knapp.onclick = spara,
// addEventListener('click', spara), setTimeout(visa, 1000), .then(visa),
// .map(dubbla), <App />, export default App och typeof visa.
const PASSED =
  /(?:=\{\s*|\bon\w+\s*=\s*|\b(?:add|remove)EventListener\([^()]*,\s*|\b(?:setTimeout|setInterval|then|catch|finally|map|filter|forEach|find|findIndex|some|every|reduce|sort|flatMap)\(\s*|<\/?\s*|\bexport\s+default\s+|\btypeof\s+)$/;

export const jsCall = (completion, before) =>
  (completion.type === 'function' || completion.type === 'method') &&
  !PASSED.test(before);
