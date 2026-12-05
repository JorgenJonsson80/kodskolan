# Kodskolan (arbetsnamn)

En plattform för interaktiva kodkurser på svenska för den som aldrig
kodat. Eleven skriver riktig kod i webbläsaren och koden rättas med
tester. Planen och etapperna står i `SPEC.md` – läs den först.
`docs/NY-KURS.md` är checklistan för en ny kurs. Varje kurs har sin egen
`CLAUDE.md` i sin mapp och sin SPEC i `docs/kurser/`.

Byggs i etapper enligt `SPEC.md`; användaren testar efter varje. Python,
HTML & CSS och JavaScript har flyttat in (`src/courses/python`, `html`,
`js`), och SQL, TypeScript, Flask, Fullstack, FastAPI, AI, Dataanalys, Git och
Säker kod är nya kurser (`src/courses/sql`, `ts`, `flask`, `fullstack`,
`fastapi`, `ai`, `data`, `git`, `sakerhet`). Säker kod använder
Flask-kursens körning. Git-kursen har en egen låtsasterminal och en
förenklad Git i `src/courses/git/runner`. De gamla repona (`../python från S`, `../html från S`,
`../React från S`) publicerar bara en sida som skickar vidare hit.

Live: https://jorgenjonsson80.github.io/kodskolan/

Vite + React 19 (JavaScript, inte TypeScript), CodeMirror 6. Ingen egen
server. Supabase för inloggning och synkade framsteg (valfritt – utan
nycklar i `.env.local` sparas allt bara i localStorage). Samma
Supabase-projekt som de gamla akademierna. Framstegen ligger i
`course_progress`, en rad per användare och kurs. Ny SQL i
`supabase/migrations/` testas i `supabase/migrations.test.js` (PGlite)
och körs sedan av användaren i Supabase innan koden som behöver den
pushas.

Diplom och spår: `src/app/paths.js` (spåren), `PathsPage.jsx` (`/spar`),
`DiplomaPage.jsx` (`/diplom/<kod>`), `core/lib/completion.js` (om en kurs
är klar), `core/lib/diplomas.js` och `core/components/DiplomaDialog.jsx`.
Varje kurs har `summary.js` med bara banorna och övningarna, så att
spåren kan räkna utan att ladda kurserna.

Lathunden är Hjälp-rutan (`core/components/HelpDialog.jsx`), med fyra
flikar: Kom igång, Träna smart, Verktyg och Kortkommandon. Tipsen som
dyker upp ("Visste du det här?") styrs av vad eleven gör
(`core/lib/tips.js`, `useTips.js`, `TipToast.jsx`, nyckeln
`kodskolan-tips`): ett tips en gång, högst ett per besök, bara i en paus.
Ny funktion: lägg den i lathunden, och ett tips om den behövs.

Engagemang: streak och dagens mål (`core/lib/activity.js`,
`useActivity.js`, `DailyGoal.jsx`, tabellen `daily_activity`), repetition
av quizfrågor från klara banor (`core/lib/review.js`, `ReviewDialog.jsx`,
bara i localStorage), publik profil `/profil/<namn>` (`src/app/profile.js`,
`ProfilePage.jsx`, `ProfileSection.jsx` på /konto) och lärarvyn `/larare`
med `/klass/<kod>` (`src/app/classes.js`, `TeacherPage.jsx`,
`JoinClassPage.jsx`, `JoinClassForm.jsx`, `MyClasses.jsx`;
`/konto?kod=…&klass=…` löser in en kod och går med i klassen på samma
sida). Läraren läser framstegen med
`class_progress()`, aldrig `course_progress` direkt – där ligger elevens kod.

Säkerhet: JS-kursens förhandsvisning körs i en sandlåda utan origin
(`public/sandbox/preview.html`, skriptet byggs av `npm run build:sandbox`
från `src/courses/js/sandbox/main.js`) och pratar med appen via
`postMessage`. Python-kursens Streamlit-iframe och Säker kods förhandsvisning
(`allow-scripts`, för att visa XSS) har också `sandbox` utan
`allow-same-origin`. Elevkod får aldrig köras i appens fönster.
Diplom kräver alla bossar i kontots `course_progress`
(`diploma_requirements`, fylls av `supabase/diploma_requirements.sql`, som
genereras av `src/app/diplomaRequirements.test.js` – kör om när en kurs
får nya bossar).

Betalinnehållet: varje kurs laddar övningar och projekt bara via
`content.js`. Med `VITE_PAYWALL=on` och `CONTENT_KEY` byter bygget ut den
(`scripts/content.mjs`, pluginen i `vite.config.js`): betalbanorna blir
skal och resten krypteras till `public/content`. `core/lib/useCourseContent.js`
hämtar nyckeln (`content_key`) och packar upp. Importera aldrig
`data/lessons` eller `data/projects` någon annanstans än i `content.js`.

Byggstudion (`/bygg`, prototyp): `src/app/StudioPage.jsx` och
`src/app/studio/` – mallar som bygger hela appar utan AI, och AI-delen via
`supabase/functions/app-builder`. Se `docs/BYGGSTUDION.md`.

Tillgång (etapp 5): `core/lib/access.js` och `useAccess.js`, tabellerna
`entitlements`, `access_codes` och `admins`. Banorna efter de gratis
låses bara när `VITE_PAYWALL=on`. Koder och admins skapas i Supabase,
se `docs/TILLGANG.md`.

## Kommandon

- `npm run dev` – utvecklingsserver
- `npx vitest run` – alla tester, även kursernas: i Node (Python körs på
  riktigt via `pyodide` från npm, SQL med `sql.js`, TypeScript med
  `typescript`, Flask med wheel-filerna i `public/wheels`, HTML med jsdom) och `*.browser.test.js`
  i riktig Chrome (`npx playwright install chromium` första gången)
- `npm run lint` och `npx prettier --check src`
- `npm run build` – byggs med `base: /kodskolan/` (`VITE_BASE`), och
  sedan skriver `scripts/prerender.mjs` en färdig `index.html` per adress
  (startsidan, `/kurser/<id>/`, kurserna, `/spar`, `/konto`) med titel,
  beskrivning och delningsbild, plus `404.html`, `sitemap.xml` och
  `robots.txt`. Sidorna ritas med samma komponenter
  (`src/app/prerender.jsx`). Egen domän: `docs/DOMAN.md`

Push till `main` kör testerna och publicerar via
`.github/workflows/deploy.yml`.

- `npm run live-check` – öppnar den publicerade sajten i Chrome: alla
  sidor i `sitemap.xml`, och i varje kurs löses gratisbanornas första
  övning, bossar och första projektsteg med facit, plus tre som byts varje
  natt (`scripts/live-check.mjs`). Fångar fel som bara finns i bygget.
  `.github/workflows/live-check.yml` kör den varje natt; går något fel
  mejlar GitHub, och skärmbilderna finns i körningen.

## Arkitektur

- `src/app/` – sajten. `main.jsx` läser adressen (`courseFromPath` i
  `courses.js`) och visar startsidan (`Home.jsx`) eller en kurs.
  Kursen och kärnan laddas med `import()` först när en kurs öppnas.
  `courses.js` har alla kurser i ordning; en kurs med `href` i stället
  för `load` öppnas på en annan sajt.
- `src/core/` – det alla kurser delar. **Får aldrig importera från en
  kurs** (ESLint stoppar det). Det som beror på språket hämtas med
  `useCourse()` från `core/course.js`.
  - `CourseApp.jsx` en kurs: progress, utkast, låsning av banor och
    projekt, firande, quiz. Nycklarna i localStorage börjar med kursens
    `storagePrefix`
  - `components/` gränssnittet: `LessonPanel.jsx` en övning (byts ut med
    `key` per övning), `Playground.jsx`, `CodeEditor.jsx` (språket och
    hovern från kursen), `Quiz.jsx`, `Collection.jsx`, `StuckPanel.jsx` …
  - `lib/` lagring (`storage.js`, localStorage i try/catch som tål
    skräpdata), inloggning (`useAccount.js`, samma i alla kurser och på
    startsidan), synk (`useCloudProgress.js`, `progress.js` slår ihop: kod som inte ändrats här sedan senaste synken, `synced-drafts`, får inte skriva över kontots), utloggning (`useAccount.signOut` → `clearAccountProgress` i `storage.js`, samma på alla sidor; Lekplatsen, Byggstudion och kod som inte hunnit sparas i kontot lämnas kvar, och kursens utloggning frågar först om sparandet misslyckas). Sparningarna köas (`createSaveQueue`), så att en äldre aldrig skriver över en nyare, `aiPrompt.js`, `playground.js`
  (`src/app/LegalPage.jsx` och `legal.js`: /integritet och /villkor. Ändra
  dem när något nytt sparas eller en ny tjänst används.)
  - `lib/analytics.js` statistik och fel till PostHog (EU), bara i bygget
    och med `VITE_POSTHOG_KEY`. Cookieless: inget sparas i webbläsaren.
    `trackEvent(namn, props)` för egna händelser (`ovning_klar`,
    `bana_klar`, `kurs_klar`, `facit_anvant`, `test_klarat`). Skicka
    aldrig elevens kod eller mejladress, och ändra texten på `/konto`
    (`AccountPage.jsx`) om något nytt skickas
  - `projects.js`, `quiz.js`, `resources.js`, `stages.js` (figuren som
    växer en ålder per klar bana), `encouragement.js`
  - `runner/diff.js` och `compare.js` – Visa skillnaden och facit-längd
- `src/courses/<id>/` – en kurs. `meta.js` är det startsidan visar,
  `index.jsx` kursen enligt Kontraktet i `SPEC.md`, `useWorkbench.jsx`
  kursens verktyg runt editorn. Resten är kursens egen sak, se kursens
  `CLAUDE.md`.

## Kod

- Prettier: `singleQuote`, `arrowParens: avoid`. Kommentarer på svenska
  och förklarar varför, inte vad.
- Två syskon får aldrig samma `key` – använd prefix.
- Kortkommandon: läs `event.code`, inte tecknet.
- Behöver kärnan veta något nytt om ett språk: lägg till det i
  kontraktet (`SPEC.md`, alla kursers `index.jsx`), aldrig `if (course.id
  === …)`.
- Testa i en riktig webbläsare (Playwright mot `npx vite`) innan commit.
  Selektorer: `button:has-text(…)`, inte `text=…`.
- Svara användaren på svenska. Föreslå nytt innehåll innan det byggs.
- Fackord i kurserna: använd ordet man googlar på och hör på jobbet.
  Engelska där utvecklare säger engelska (arrow function, Promise,
  exception, decorator, callback, dictionary) – förklara det på svenska
  första gången. Svenska där svenskan är etablerad (funktion, variabel,
  lista, loop, metod, modul, egenskap, nyckelord). Översätt aldrig ett
  fackord som inte används på svenska – inga halvöversättningar som
  pilfunktion, avsmalning, fönsterfunktion, kantfall eller "ritas om"
  (skriv narrowing, window function, edge case, renderas om). Ingen
  svensk ändelse på engelska uttryck i flera ord: "en arrow function"
  och "funktionen", inte "arrow functionen".
