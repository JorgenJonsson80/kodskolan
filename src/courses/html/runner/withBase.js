// En sida i srcdoc räknar relativa adresser från appens adress (/html/),
// så src="bilder/katt.svg" letade i /html/bilder/ och bilden blev trasig.
// Övningarnas bilder ligger i public/bilder, därför får sidan en <base>
// som pekar på sajtens rot – både i förhandsvisningen och i rättningen,
// så att rättningen mäter samma sida som eleven ser. Den läggs efter
// <!doctype>: ett element före den sätter sidan i quirks mode, och då ser
// CSS:en annorlunda ut.
export function withBase(page, href) {
  if (!href) return page;
  const tag = `<base href="${href}">`;
  const doctype = page.match(/<!doctype[^>]*>/i);
  if (!doctype) return tag + page;
  const end = doctype.index + doctype[0].length;
  return page.slice(0, end) + tag + page.slice(end);
}

// Sajtens rot, eller null där sidan saknar en riktig adress.
export function siteRoot() {
  try {
    return new URL(import.meta.env.BASE_URL, window.location.href).href;
  } catch {
    return null;
  }
}
