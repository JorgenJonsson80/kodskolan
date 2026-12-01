# Kodskolan (arbetsnamn)

En plattform för interaktiva kodkurser på svenska för den som aldrig
kodat. Python Academy, HTML & CSS Academy och JS Academy flyttar in hit
som kurser, och en ny kurs ska bara vara en ny mapp.

Varje kurs har kvar sina egna regler i `docs/kurser/<kurs>.md` (banor,
övningar, vad som får användas före vilken bana). Den här filen handlar
om det som är gemensamt.

## Mål

- **En ny kurs = en ny mapp.** Kärnan ska inte behöva ändras för att
  lägga till ett språk. Behöver den det är det ett fel i plattformen,
  och då lagas kärnan så att nästa kurs slipper.
- **Ett fel lagas en gång.** Allt som inte bryr sig om språket finns
  bara i kärnan.
- **Ett konto** för alla kurser, och framstegen följer med.
- **Säljbart:** gratisbanor, låsta betalbanor och skollicenser (etapp
  5–6). Fram till dess är allt öppet som i dag.
- **Elevens upplevelse ändras inte** när en kurs flyttar in. Samma
  övningar, samma sparade framsteg (samma localStorage-nycklar och
  samma tabell tills etapp 3).

## Struktur

En app och ett npm-paket (inte npm workspaces: det behövs inte så
länge allt byggs ihop). Mapparna håller isär kärna och kurser, och
ESLint stoppar import från en kurs i kärnan.

```
src/
  app/                sajten: startsidan, kurslistan och adresserna
    main.jsx
    courses.js        alla kurser, laddas först när de öppnas
  core/               det alla kurser delar
    CourseApp.jsx     en kurs: banor, övning, Lekplatsen, quiz, firande
    course.js         CourseContext och useCourse()
    components/       övningen, feedback, ledtrådar, Fastnat?, samlingen …
    lib/              lagring, synk, framsteg, AI-frågan, Lekplatsen
    runner/           diff och compare (Visa skillnaden, facit-längd)
    projects.js quiz.js stages.js …  hjälpfunktionerna kurserna delar
  courses/
    python/
      meta.js         det startsidan visar, utan att ladda kursen
      index.jsx       kursen: det kärnan frågar efter (se Kontraktet)
      useWorkbench.jsx
      runner/ editor/ components/ lib/ data/ test/
docs/
  NY-KURS.md          checklistan för en ny kurs
  kurser/python.md    kursens egen SPEC
```

## Kontraktet: en kurs

`courses/<id>/index.jsx` exporterar ett objekt. Allt kärnan behöver veta
om ett språk står här, och inget annat.

```js
export default {
  ...meta, // id (adressen /python och course_id i kontot), name,
  // icon, tagline, storagePrefix (localStorage)
  // plannedTracks?: så många banor kursen ska ha. Medan den byggs bana
  // för bana kan ingen bli klar eller få diplom (core/lib/completion.js)

  content: {
    tracks, lessons, projects, projectSteps, ideas, quiz, resources,
    ideaStarterCode, // Lekplatsens startkod i kursens språk
    lock,          // CONTENT_LOCK från kursens content.js: null, eller
                   // { courseId, url } i bygget med betalvägg (se nedan)
  },
  // freeTracks?: 2 står i meta.js: så många banor är gratis när låsningen
  // är på. Övningarna och projekten laddas bara via kursens content.js, som
  // bygget byter ut (scripts/content.mjs, docs/TILLGANG.md).
  progress?: {    // bara om kursen sparade på annat sätt förut (JS)
    legacyCompleted, // () => klara id:n från gamla nycklar
  },

  runtime: {
    run,          // ({ code, tests, inputs, files, ...runOptions }) => svar
    evaluate,     // (lesson, code, svar) => feedback
    hasResult?,   // run => true när Lekplatsen visar något annat än
                  // utskriften (Streamlit-appen, en React-komponent)
    warmUp, onStatus, statusText, timeoutMs, // valfria: bara det som
  },                                         // behöver startas (Python)
  editor: {
    extensions,   // context => CodeMirror-tillägg: språk, indrag, förslag
    describeAt,   // hover: (state, pos, side) => { from, to, title, body }
                  // eller ett Promise med det (TypeScript)
    comment,      // text => en kommentar i språket (projektsteg, Lekplatsen)
    codeFence,    // språket i AI-frågans kodblock (eller en funktion)
    normalize?,   // kod => kod utan det som bara är stil (jämförs med facit)
    format?,      // (kod, markör) => { formatted, cursorOffset } (JS: Prettier)
    tips,         // raden under editorn
  },
  errors: { errorTitle, explainError, icon },
  useWorkbench,   // hook: Kör rad för rad, förhandsvisning m.m. (nedan)
  ResultPreview?, // det körningen ritade (Streamlit-appen, React …)
  playground: {
    runs,         // false = ingen Kör-knapp, sidan syns direkt (HTML)
    intro,
    slots?,       // egna platser i listan: [{ key, label, starter }]
  },
  texts: {        // det i gränssnittet som säger något om språket
    failedToStart, running, starting?, nothingPrinted?, warningsTitle?,
    outputLabel?, // "Utskrift" (standard) eller "Konsol"
    docs: track => …, readGuide, copyNote,
    learning,     // språket i AI-frågan (eller en funktion av banorna)
    encouragement?: { syntax?, crash?, tests? },
  },
  help: {         // kursens delar av Hjälp-rutan och Fastnat?
    intro, checkResult, playground?, editor, firstTips, laterTips,
    stuckTips,
  },
};
```

`run` svarar som i dag:

```js
{
  syntaxError: null | { type, message, line },
  error: null | { type, message, line },
  tests: [{ passed, actual, repr } | { passed: false, error }],
  output: [...], console: [...],
  warnings?: [...], // visas i en gul ruta under feedbacken
  app?: [...],      // det ResultPreview ritar
}
```

`useWorkbench({ code, lesson, idea, busy })` är kursens egna verktyg
runt editorn. `lesson` är null på Lekplatsen. Den svarar `{ runOptions,
editor, beforeEditor, afterEditor, actions, panels }`: `runOptions`
skickas med till `run` (t.ex. svaren till input() på Lekplatsen),
`editor` går till CodeEditor (markerad rad och lapp), `actions` är
knappar bredvid Kolla lösning och `panels` visas under knapparna.
`canStep` är sant när övningen har 👣 Kör rad för rad, så att tipsen
kan föreslå den.
`editor` kan också ha `fileName`, som visas i editorns rubrik, och
`context`, som skickas till `editor.extensions(context)`. Ändras
`context` byts språket ut i editorn (SQL: övningens tabeller, till
förslagen och hovern). `beforeEditor` visas ovanför editorn både i
övningarna och på Lekplatsen. Python har Kör rad för rad, svaren till
input() och Streamlit där, HTML förhandsvisningen, JS filerna, Kör rad
för rad och vad som ska förhandsvisas, och SQL databasen (📋 Tabellerna
och databasvalet på Lekplatsen).

## Data och konton

| Tabell             | Etapp | Innehåll                                         |
| ------------------ | ----- | ------------------------------------------------ |
| `py_progress` m.fl.| 1–2   | akademiernas egna, används inte längre           |
| `course_progress`  | 3     | user_id, course_id, klara id:n, utkast, lägen    |
| `diplomas`         | –     | kod, user_id, kurs eller spår, namn, innehåll    |
| `entitlements`     | 5     | user_id, course_id ('*' alla), giltig till, källa |
| `access_codes` …   | 5     | tillgångskoder och vem som löst in dem           |
| `admins`           | 5     | user_id, tillgång till allt                      |
| `lesson_content`   | 5     | betalbanornas övningar, läses bara med tillgång  |
| `schools` …        | 6     | skolor, klasser, medlemmar                       |

Facit kostar en 🔑 nyckel (`core/lib/keys.js`): 3 från början och en
ny per tre övningar klarade utan facit. Ett använt facit sparas som
`<id>-facit` bland de klara id:na, så nycklarna räknas fram och följer
med kontot. Bossar har inget facit, och fel körningar räknas bara när
koden ändrats.

`course_progress` har en rad per användare och kurs (`course_id` är
kursens `id`), så en ny kurs behöver ingen ny tabell. Migrationen
kopierade över akademiernas tabeller, som ligger kvar orörda.
`supabase/migrations.test.js` kör alla migrationer i PGlite (Postgres i
Node) och kollar flytten och RLS. Användaren kör SQL:en själv i Supabase.

Diplomen (`diplomas`) skapas med funktionen `issue_diploma` och läses av
vem som helst med koden via `diploma(kod)`. Ingen kan lista andras
diplom. Appen kollar att kursen är klar innan diplomet skapas, men
databasen kan inte göra det förrän innehållet finns där (etapp 5).

Gratisbanorna ligger kvar i appen. Betalbanorna hämtas från
`lesson_content`, och RLS bestämmer vem som får läsa dem.

### Tillgång (etapp 5, första steget ✅)

Migrationen `_access.sql`. `my_access()` ger den inloggades kurser
(`'*'` för alla) med slutdatum, och en admin får `'*'`.
`redeem_access_code(kod)` löser in en kod och ger tillgång i kodens
`days` dagar (null: för alltid). Koderna (`access_codes`), admins och
inlösningarna går bara att ändra i Supabase, se `docs/TILLGANG.md`.
`has_access(kurs)` är till RLS på `lesson_content`.

I appen: `core/lib/access.js` (reglerna) och `useAccess.js`. Banorna
efter `freeTracks` (2 om kursen inget säger) är låsta utan tillgång,
men bara när `VITE_PAYWALL=on`, så att inget ändras innan priset är
bestämt. En betalbana visar 💎 och går att öppna: då visas
`PaywallCard` i stället för övningen. Koden skrivs in på
`/konto#tillgang`, och `/konto?kod=TESTA` fyller i den (den sparas
under inloggningen). Låset finns än så länge bara i gränssnittet:
innehållet ligger kvar i appen tills det flyttar till `lesson_content`.

Kvar i etapp 5: Stripe (Checkout och en webhook i en Edge Function som
skriver `entitlements` med `source = 'stripe'`), priset och vad som är
gratis, och betalbanorna i `lesson_content`.

## Adresser

Startsidan berättar för nya besökare vad Kodskolan är (Så funkar det,
För vem, Vanliga frågor i `src/app/Landing.jsx`), och korten går till
`/kurser/<id>/`: sidan om kursen (`CoursePage.jsx`, texterna i
`courseInfo.js`). Den som redan börjat ser Mina kurser som förut.

`/diplom/<kod>` visar ett diplom, `/spar` spåren och `/konto` Mitt konto
och data: vad som sparas, ladda ner det och radera kontot
(`delete_my_account`) eller webbläsarens framsteg (`src/app/Page.jsx`).
Sidfoten (`SiteFooter`) har felrapport och kontakt när
`VITE_SUPPORT_EMAIL` finns, se `docs/MEJL.md`.

GitHub Pages under `/kodskolan/`. `/` är startsidan med kurserna,
`/python` en kurs. Bygget kopierar `index.html` till `404.html` så att
en adress som `/kodskolan/python` fungerar även när man laddar om.
De gamla sajterna (py-academy, html-academy, js-academy) skickar vidare
till sin kurs här. Deras repon publicerar bara mappen `redirect/`.

## Etapper

Användaren testar efter varje etapp.

1. ✅ **Kärnan och Python.** Kärnan bryts ut ur Python Academy, Python
   blir första kursen, startsidan visar den. Alla tester gröna och
   eleven märker ingen skillnad.
2. **HTML och JS flyttar in.** Det som skiljer sig mellan de tre
   versionerna av kärnan slås ihop. Gamla adresser skickar vidare.
   HTML ✅ (kontraktet fick `playground`, fler `help`-delar och
   `warnings`). JS ✅ (kontraktet fick `progress`, `editor.format`,
   `normalize`, `playground.slots`, `hasResult` och `outputLabel`).
   De gamla sajterna skickar vidare hit ✅.
3. **Ett konto, Mina kurser.** En tabell `course_progress` (namnet
   `progress` är upptaget av JS Academy), och de gamla tabellerna
   flyttas över. Startsidan visar inloggningen och kurserna man börjat
   på under Mina kurser.
4. **Språkfil.** All text i kärnan i `sv.js`, så att engelska blir en
   ny fil.
5. **Låst innehåll och Stripe.** Tillgång och koder ✅. Gratisbanor, köp och betalbanor från
   databasen. Stripe via Supabase Edge Functions, testkort först.
   Admin: en tabell `admins` (user_id) som bara går att ändra i
   Supabase. En admin har tillgång till allt, som om allt vore köpt.
6. **Lärarvyn.** Klasser, inbjudningslänk, elevernas framsteg.
7. ✅ **TypeScript som ny kurs.** Bevisar att en ny kurs bara är en ny
   mapp (`src/courses/ts`, SPEC i `docs/kurser/typescript.md`). Kärnan
   behövde bara en sak: `describeAt` får svara med ett Promise.

Flask kom efter TypeScript som sjätte kurs (`src/courses/flask`, SPEC i
`docs/kurser/flask.md`). Kärnan behövde ingenting nytt.

Fullstack är den sjunde kursen och sist i spåret Fullstack
(`src/courses/fullstack`, SPEC i `docs/kurser/fullstack.md`). Den
återanvänder Flask- och TypeScript-kursernas körning, och React-sidans
fetch går till Flask-appen på riktigt. Kärnan behövde ingenting nytt.

SQL kom före etapp 4–7 som fjärde kurs (`src/courses/sql`, SPEC i
`docs/kurser/sql.md`). Kärnan behövde bara två saker: `editor.context`
och `beforeEditor` på Lekplatsen.
