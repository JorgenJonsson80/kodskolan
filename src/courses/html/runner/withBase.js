// En sida i srcdoc räknar relativa adresser från appens adress (/html/),
// så src="bilder/katt.svg" letade i /html/bilder/ och bilden blev trasig.
// Övningarnas bilder ligger i public/bilder, därför får sidan en <base>
// som pekar på sajtens rot. Den läggs efter <!doctype>: ett element före
// den sätter sidan i quirks mode, och då ser CSS:en annorlunda ut.
export function withBase(page, href) {
  const tag = `<base href="${href}">`;
  const doctype = page.match(/<!doctype[^>]*>/i);
  if (!doctype) return tag + page;
  const end = doctype.index + doctype[0].length;
  return page.slice(0, end) + tag + page.slice(end);
}
