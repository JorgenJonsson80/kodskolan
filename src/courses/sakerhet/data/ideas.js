// Egna appar att hacka och laga på Lekplatsen när ett projekt på banan är
// klart. Här finns inga tester – eleven bestämmer själv när det är klart.
// goals: vad eleven ska göra. extra: för den som vill ha mer.
export const IDEAS = [
  {
    id: 'idea-adressjakten',
    track: 'angripare',
    emoji: '🔎',
    title: 'Adressjakten',
    summary:
      'Bygg en butik med gömda produkter, och ett skript som hittar dem.',
    goals: [
      'Gör en app med tio produkter där tre inte är släppta.',
      'Skriv en loop som anropar /produkt?id=1 till 20 och skriver ut allt som inte ger 404.',
      'Laga appen och kör loopen igen.',
    ],
    extra:
      'Byt löpnumren mot slumpade id:n med secrets.token_hex(8). Hur många anrop skulle loopen behöva nu?',
  },
  {
    id: 'idea-gransfallen',
    track: 'angripare',
    emoji: '🧪',
    title: 'Testa gränserna',
    summary:
      'Skicka konstiga värden till ett formulär tills inget får appen att krascha.',
    goals: [
      'Gör en route som tar emot ålder och postnummer.',
      'Skicka en lista med konstiga värden i en loop: -1, 0, 1000, abc, ett tomt fält och 12 34.',
      'Se till att alla ger 400 och inget ger 500.',
    ],
    extra:
      'Lägg till ett fält för mejladress. Vad räknas som en giltig adress?',
  },
  {
    id: 'idea-ekot',
    track: 'angripare',
    emoji: '📨',
    title: 'Vad skickar du?',
    summary: 'En route som visar exakt vad ett anrop innehåller.',
    goals: [
      'Gör /eko som svarar med request.args, request.form och request.headers som en dictionary.',
      'Anropa den med egna parametrar, formulärfält och headers.',
      'Skicka en User-Agent som säger att du är en mobil från år 2050.',
    ],
    extra: 'Visa också request.method och request.path.',
  },
  {
    id: 'idea-injektionslabbet',
    track: 'injektion',
    emoji: '🧫',
    title: 'Injektionslabbet',
    summary:
      'Bygg en egen sårbar sökning och angrip den på så många sätt du kan.',
    goals: [
      'Gör en tabell med elever och betyg, och en sökning med en f-sträng.',
      'Hitta tre olika angrepp som fungerar, t.ex. OR 1=1, UNION och ett som räknar raderna.',
      'Laga sökningen och kör alla tre igen.',
    ],
    extra:
      'Prova UNION SELECT name, sql FROM sqlite_master. Vad får du veta om databasen?',
  },
  {
    id: 'idea-tyst-fel',
    track: 'injektion',
    emoji: '🙊',
    title: 'Tysta felet',
    summary:
      'Ett felmeddelande som avslöjar för mycket, och ett som inte gör det.',
    goals: [
      'Gör en route där ett databasfel visas för den som anropar.',
      'Ändra så att anroparen bara får "Något gick fel" med 500.',
      'Skriv ut det riktiga felet med print, som en logg bara du ser.',
    ],
    extra:
      'Ge varje fel ett nummer som visas för användaren och står i loggen.',
  },
  {
    id: 'idea-fusklappen',
    track: 'injektion',
    emoji: '📝',
    title: 'Fusklappen',
    summary: 'En lista med angrepp som du kör mot två versioner av samma app.',
    goals: [
      'Skriv en lista med fem angrepp mot en sökning.',
      'Gör en sårbar och en lagad version av sökningen i samma app (/sok1 och /sok2).',
      'Kör alla angrepp mot båda i en loop och skriv ut vilka som lyckas.',
    ],
    extra: 'Gör om loopen till en test_-funktion med assert.',
  },
  {
    id: 'idea-payloadgalleriet',
    track: 'xss',
    emoji: '🎭',
    title: 'Payload-galleriet',
    summary: 'Samla XSS-angrepp och se vilka som tar sig förbi olika skydd.',
    goals: [
      'Skriv en lista med fem angrepp: script, img med onerror, svg med onload, stora bokstäver och en javascript:-länk.',
      'Gör tre versioner av en sökning: utan skydd, med en blocklist och med escape.',
      'Kör alla angrepp mot alla tre i en loop och skriv ut vilka som lyckas.',
    ],
    extra: 'Prova sökningen med 📮 och se angreppen köras i förhandsvisningen.',
  },
  {
    id: 'idea-fetstil',
    track: 'xss',
    emoji: '✍️',
    title: 'Fet stil, säkert',
    summary: 'Låt besökarna skriva *fet* text utan att släppa in HTML.',
    goals: [
      'Gör en gästbok där inläggen visas med en mall.',
      'Escapa inlägget först, och gör sedan om *ord* till <b>ord</b>.',
      'Kolla att <script> fortfarande blir text.',
    ],
    extra: 'Lägg till _kursiv_ också. Varför måste escape komma först?',
  },
  {
    id: 'idea-headers',
    track: 'xss',
    emoji: '🧱',
    title: 'Säkerhetsheaders',
    summary: 'Ett skyddsnät av headers på varje svar.',
    goals: [
      "Sätt Content-Security-Policy till script-src 'self' med @app.after_request.",
      'Lägg till X-Content-Type-Options: nosniff och Referrer-Policy: no-referrer.',
      'Skriv ett test som kollar att alla tre finns på två olika sidor.',
    ],
    extra: 'Läs om CSP på MDN. Vad gör default-src och img-src?',
  },
];

const goalLines = idea =>
  idea.goals
    .map((goal, index) => `# ${index + 1}. ${goal.replace(/`/g, '')}`)
    .join('\n');

export function ideaStarterCode(idea) {
  if (!idea) {
    return "from flask import Flask, request\n\napp = Flask(__name__)\n\n\n@app.get('/')\ndef start():\n    return 'Hej från Lekplatsen!'\n\n\n# --- Ditt angrepp ---\nklient = app.test_client()\nsvar = klient.get('/')\nprint(svar.status_code, svar.text)\n";
  }
  return `# ${idea.emoji} ${idea.title}\n${goalLines(idea)}\n\nfrom flask import Flask, request\n\napp = Flask(__name__)\n`;
}
