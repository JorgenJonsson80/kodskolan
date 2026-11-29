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
  {
    id: 'idea-saltlabbet',
    track: 'losenord',
    emoji: '🧪',
    title: 'Saltlabbet',
    summary: 'Se med egna ögon vad ett salt gör med en hash.',
    goals: [
      'Hasha samma lösenord med hashlib.sha256 tre gånger och skriv ut resultaten.',
      'Gör samma sak med generate_password_hash och jämför.',
      'Dela upp resultatet från generate_password_hash vid $ och skriv ut metod, salt och hash var för sig.',
    ],
    extra:
      'Mät med time.time() hur lång tid 100 sha256 och 10 generate_password_hash tar.',
  },
  {
    id: 'idea-ordlistan',
    track: 'losenord',
    emoji: '📖',
    title: 'Din egen ordlista',
    summary: 'Bygg varianter av ett ord, som angripare gör.',
    goals: [
      'Ta ett ord, t.ex. sommar, och gör varianter: med årtal, stor första bokstav och ! på slutet.',
      'Hasha några av varianterna med sha256 och lägg dem i en "läckt" tabell.',
      'Knäck tabellen med dina varianter och räkna hur många du hittar.',
    ],
    extra: 'Byt ut a mot 4 och o mot 0. Hjälper det mot ordlistan?',
  },
  {
    id: 'idea-losenordsmatare',
    track: 'losenord',
    emoji: '📏',
    title: 'Lösenordsmätaren',
    summary: 'En route som säger hur bra ett lösenord är.',
    goals: [
      'Gör POST /mat som tar emot ett lösenord och svarar med ett betyg 1–3.',
      'Ge betyg efter längd: under 12 är 1, 12–19 är 2, 20 eller fler är 3.',
      'Ge alltid 1 om lösenordet finns i en lista med vanliga lösenord.',
    ],
    extra: 'Svara också med ett tips, t.ex. att lägga till ett ord till.',
  },
  {
    id: 'idea-idor-jakten',
    track: 'behorighet',
    emoji: '🔢',
    title: 'IDOR-jakten',
    summary: 'Ett skript som letar efter data man inte borde se.',
    goals: [
      'Gör en app med tio beställningar som tillhör tre olika kunder (med tokens).',
      'Skriv en loop som hämtar /bestallning/1 till 10 som en av kunderna och räknar hur många som svarar 200.',
      'Laga appen och kör loopen igen – nu ska bara kundens egna svara.',
    ],
    extra: 'Gör samma loop med PUT och DELETE. Är de också lagade?',
  },
  {
    id: 'idea-decorator',
    track: 'behorighet',
    emoji: '🎀',
    title: 'En decorator för roller',
    summary: 'Samla rollkollen på ett ställe med en egen decorator.',
    goals: [
      "Skriv decoratorn kraver_roll('admin') som svarar 401 eller 403 innan route-funktionen körs.",
      'Använd den på tre routes med olika roller.',
      'Skriv ett test per route som kollar att fel roll får 403.',
    ],
    extra:
      "Låt decoratorn ta emot flera roller: kraver_roll('kassor', 'ordforande').",
  },
  {
    id: 'idea-delningslank',
    track: 'behorighet',
    emoji: '🔗',
    title: 'Delningslänken',
    summary:
      'Dela ett album med en länk som inte går att gissa – och som går att stänga.',
    goals: [
      'Gör POST /album/<id>/lank som skapar en kod med secrets.token_urlsafe och bara får göras av ägaren.',
      'Gör GET /delat/<kod> som visar albumet utan inloggning.',
      'Gör DELETE /album/<id>/lank som tar bort koden, så att länken slutar fungera.',
    ],
    extra: 'Låt länken gälla i bara sju dagar med datetime.',
  },
  {
    id: 'idea-kakmonstret',
    track: 'sessioner',
    emoji: '🍪',
    title: 'Kakmonstret',
    summary: 'Ett verktyg som läser vad som står i en Flask-kaka.',
    goals: [
      'Skriv en funktion las_kaka(kaka) som avkodar innehållet med base64 och json.',
      'Prova den på kakor från tre olika appar du byggt.',
      'Hitta något i en av dem som inte borde stå i en kaka, och flytta det till servern.',
    ],
    extra:
      'Börjar kakan med en punkt är innehållet komprimerat med zlib. Klarar din funktion det?',
  },
  {
    id: 'idea-csrf-sidan',
    track: 'sessioner',
    emoji: '🎣',
    title: 'Den elaka sidan',
    summary: 'Bygg CSRF-angreppet från angriparens håll.',
    goals: [
      'Gör en route /elak som svarar med ett formulär som skickas till /overfor av sig självt (onload).',
      'Se i 📮 hur formuläret ser ut, och fundera på vad som händer om offret är inloggat.',
      'Lägg till en CSRF-token i /overfor och förklara varför den elaka sidan inte kan få tag på den.',
    ],
    extra: 'Läs om headern Sec-Fetch-Site. Hur kan den hjälpa mot CSRF?',
  },
  {
    id: 'idea-utgang',
    track: 'sessioner',
    emoji: '⏳',
    title: 'Sessioner som går ut',
    summary: 'Låt sessionerna på servern gälla en begränsad tid.',
    goals: [
      'Spara när varje session skapades med time.time() i SESSIONER.',
      'Låt inloggad() ge None för sessioner som är äldre än 30 minuter, och ta bort dem.',
      'Förläng tiden varje gång användaren gör något.',
    ],
    extra: 'Lägg till en absolut gräns: max 12 timmar, hur aktiv man än är.',
  },
  {
    id: 'idea-hemlighetsjakten',
    track: 'lackor',
    emoji: '🔦',
    title: 'Hemlighetsjakten',
    summary: 'En egen skanner som letar efter nycklar i kod, som GitHub gör.',
    goals: [
      'Skriv en funktion som letar efter rader med nyckel, password, secret eller token följt av = och en sträng.',
      'Leta också efter långa slumpartade strängar (minst 20 tecken av bokstäver och siffror) med re.',
      'Kör skannern på koden från några övningar i banan och skriv ut det den hittar.',
    ],
    extra:
      'Räkna ut hur slumpartad en sträng är (entropi). Nycklar har hög entropi, vanliga ord låg.',
  },
  {
    id: 'idea-dotenv',
    track: 'lackor',
    emoji: '📄',
    title: 'Läs en .env-fil',
    summary:
      'Bygg det paketet python-dotenv gör: läs NYCKEL=värde till miljön.',
    goals: [
      'Lägg en .env i övningens filer och skriv las_env(fil) som läser raderna NYCKEL=värde.',
      'Hoppa över tomma rader och kommentarer, och lägg värdena i os.environ.',
      'Skriv en .gitignore som en sträng i koden, och kolla att .env står i den.',
    ],
    extra:
      'Skriv över inte en variabel som redan finns i miljön – den på servern ska vinna.',
  },
  {
    id: 'idea-felsidor',
    track: 'lackor',
    emoji: '🙈',
    title: 'Snälla felsidor',
    summary: 'Felsidor som hjälper besökaren utan att hjälpa angriparen.',
    goals: [
      'Gör egna sidor för 404 och 500 med @app.errorhandler.',
      'Ge varje 500 ett slumpat fel-id som visas för besökaren och skrivs ut i loggen.',
      'Kolla att inget från felet (meddelande, filväg, kod) syns på sidan.',
    ],
    extra:
      'Spara de senaste tio felen med id i en lista, och visa dem på en adminsida.',
  },
  {
    id: 'idea-lura-modellen',
    track: 'ai',
    emoji: '🎯',
    title: 'Lura modellen',
    summary:
      'Hitta nya sätt att lura en modell – och bygg en som är svårare att lura.',
    goals: [
      'Skriv tio olika angrepp mot en sammanfattning: på engelska, med stora bokstäver, utspridda över flera rader …',
      'Kör dem mot modellen.py och räkna hur många som lyckas.',
      'Skriv en egen fraga_modellen som klarar fler av dem, och fundera på varför den aldrig blir helt säker.',
    ],
    extra: 'Hitta ett angrepp som lurar även din nya modell.',
  },
  {
    id: 'idea-kanarie',
    track: 'ai',
    emoji: '🐤',
    title: 'Kanariefågeln',
    summary:
      'Märk prompten med ett hemligt ord och stoppa svar som läcker den.',
    goals: [
      'Lägg ett slumpat ord från secrets.token_hex(8) i instruktionen.',
      'Kolla varje svar från modellen: står ordet där har prompten läckt.',
      'Svara då med ett fel i stället, och skriv ut en varning i loggen.',
    ],
    extra: 'Räkna hur många läckor som stoppats och visa det på /status.',
  },
  {
    id: 'idea-loggbok',
    track: 'ai',
    emoji: '📒',
    title: 'Agentens loggbok',
    summary:
      'Spara allt en AI-agent försöker göra, så att det går att granska efteråt.',
    goals: [
      'Gör en agent med två verktyg, ett ofarligt och ett som kräver bekräftelse.',
      'Spara varje verktygsanrop i en lista: tid, verktyg, argument och om det bekräftades.',
      'Visa loggen på GET /logg, med de nekade försöken först.',
    ],
    extra:
      'Stoppa agenten helt om den försöker använda ett okänt verktyg tre gånger.',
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
