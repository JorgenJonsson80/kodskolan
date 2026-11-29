# Säker kod

Kursens SPEC (banorna, upplägget och reglerna för innehållet) finns i
`docs/kurser/sakerhet.md`. Sökvägarna nedan utgår från den här mappen,
`src/courses/sakerhet/`.

Kursen har ingen egen körning. Den använder Flask-kursens worker,
rättning, 📮 Anropa och svaret (`../flask/runner`, `../flask/useWorkbench`,
`../flask/components`), så ändringar där påverkar båda. `__app_fran(kod)`
i `../flask/runner/flask_harness.py` finns för den här kursen: den kör en
annan version av appen (den sårbara), så att ett test kan visa att
elevens säkerhetstest upptäcker hålet.

## Arkitektur

- `data/lessons/` – en fil per bana, `bossar.js` och `index.js`. Appen
  står överst i startkoden. Angreppet skrivs under `# --- Ditt angrepp ---`
  med `app.test_client()`, och ett `sourceChecks` kollar att appen är
  orörd. Säkerhetstest skrivs under `# --- Ditt test ---` som
  `def test_…(client):`.
- `data/projects.js`, `ideas.js`, `quiz.js`, `resources.js`, `tracks.js` –
  som i Flask-kursen.
- `data/modellen.js` – låtsasmodellen i bana 8, som `modellen.py` i
  övningarnas `files`. Den måste vara likadan överallt (Python cachar
  modulen mellan körningarna).
- `components/ResponseWithScripts.jsx` – Flask-kursens svar med
  `allow-scripts` i sandlådan (aldrig `allow-same-origin`), så att XSS syns.
- `test/nodeCheck.js` rättar en övning med Flask-kursens körning i Node.
  `test/concepts.js` – vad facit inte får använda före sin bana.

## Regler för innehållet

- Angrepp bara mot appar i övningen. Varje bana påminner om att
  dataintrång är ett brott.
- JSON-svar läses med `svar.json`, inte `svar.text`: Flask skriver å, ä
  och ö som `\u00e5` i JSON.
- Från bana 5 är inloggningen en token i `Authorization` (`inloggad()`),
  bana 6 använder `session`. 📮 Anropa kan inte skicka headers.
- Sidor i förhandsvisningen får inte göra nätverksanrop (`fetch`), eftersom
  skripten körs där.
- Fackord: SQL-injektion (som i Flask-kursen), query string, headers,
  allowlist, edge case, säkerhetstest, pytest.
