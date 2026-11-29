# Säker kod

Hacka din egen app och laga hålen. Eleven är först angriparen: hen tar sig
in i små Flask-appar som körs i webbläsaren, lagar hålen och skriver
säkerhetstest som ser till att de aldrig kommer tillbaka. För den som gått
Python-kursen och de första banorna i Flask (routes, formulär, sqlite3).

Id `sakerhet`, adressen `/sakerhet`, `storagePrefix` `kodskolan-sakerhet-`,
övningarnas id börjar med banans id. `plannedTracks: 8`, `freeTracks: 2`
(Tänk som en angripare och SQL-injektion är gratis, XSS och resten
kräver tillgång).

## Körningen

Flask-kursens körning, utan ändringar i kärnan: Pyodide med Flask i en
varm worker, 📮 Anropa och svaret (se `docs/kurser/flask.md`). Inget
lämnar webbläsaren – angreppen går bara mot appen i övningen.

`__app_fran(kod)` i `flask_harness.py` kör en annan version av appen i en
egen namnrymd och ger appen. Den används för att köra elevens
säkerhetstest mot den sårbara versionen.

## Hacka, laga, bevisa

Varje bana följer samma upplägg:

- **Hacka (övning 1–4):** appen står överst i startkoden, och eleven
  skriver angreppet under `# --- Ditt angrepp ---` med
  `klient = app.test_client()`. Testerna läser elevens `svar`, t.ex.
  `svar.json['namn']`. Ett `sourceChecks` kollar att appen är orörd, så att
  angreppet inte kan ersättas med en ändring i appen.
- **Laga (övning 5–8):** startkoden är den sårbara appen. Testerna kör
  angreppen med `__get`/`__post` (ska misslyckas) och vanlig användning
  (ska fungera).
- **Bevisa (övning 9):** eleven skriver ett test i pytest-stil under
  `# --- Ditt test ---`: `def test_…(client):` med `assert`. Rättningen kör
  `__raises(test_…, app.test_client())` (ska ge `None`) och
  `__raises(test_…, __app_fran(SARBAR).test_client())` (ska ge
  `'AssertionError'`).
- **Bossen:** en app med flera hål och inga ledtrådar.

Förhandsvisningen under 📮 Svaret kör skript i den här kursen
(`ResponseView` med `scripts`: `sandbox="allow-scripts"`, aldrig
`allow-same-origin`), så att ett XSS-angrepp syns på riktigt. Iframen har
ingen origin och kommer inte åt sajten, kontot eller localStorage.
Flask-kursen har kvar `sandbox=""`.

Från bana 5 är inloggningen en token i headern `Authorization: Bearer …`
(`inloggad()` i appen), som i ett API. Då behövs inga sessioner förrän
bana 6. 📮 Anropa kan inte skicka headers, så där blir svaret 401.

JSON-svar läses med `svar.json`: Flask skriver å, ä och ö som `\u00e5` i
JSON, så `'ö' in svar.text` blir fel.

## Banorna

| # | id | Bana | Du hackar | Du lagar |
| -- | -- | -- | -- | -- |
| 1 | `angripare` | Tänk som en angripare ✅ | egna anrop med `test_client`, en produkt som inte länkas, ett dolt prisfält, en header, minus i antal | servern bestämmer, priset från servern, allowlist med `type=int` och `1 <= antal <= 10`, ett säkerhetstest |
| 2 | `injektion` | SQL-injektion ✅ | ett citattecken, `' OR 1=1 --`, `admin' --`, `UNION SELECT` | `?`, `type=int`, allowlist för `ORDER BY`, ett säkerhetstest |
| 3 | `xss` | XSS ✅ | ett kommentarsfält där skript körs hos alla som läser, stored och reflected XSS | Jinjas autoescape, varför `\|safe` och `Markup` är farliga, Content-Security-Policy |
| 4 | `losenord` | Lösenord ✅ | en läckt tabell som knäcks med en ordlista, brute force | hash med salt (`generate_password_hash`), varför sha256 är för snabbt, rate limiting |
| 5 | `behorighet` | Behörighet ✅ | `/konto/42` → `/konto/43` (IDOR), adminsidan utan att vara admin | servern kollar ägaren varje gång, en dold knapp är inget skydd, minsta behörighet |
| 6 | `sessioner` | Sessioner och cookies ✅ | en session som stjäls via XSS, CSRF från en annan sida | HttpOnly, Secure och SameSite, CSRF-token, utloggning som gäller på servern |
| 7 | `lackor` | Hemligheter och läckor ✅ | en API-nyckel i koden och i Git-historiken, `../` i en filväg, felsidan i debug-läge | miljövariabler, `.gitignore`, aldrig `debug=True` i produktion, beroenden med kända sårbarheter |
| 8 | `ai` | AI-appar ✅ | prompt injection, gömda instruktioner i ett dokument (en låtsasmodell som i Koda med AI) | modellens svar är också input, inga hemligheter i prompten. Slutprojekt: granska en hel app med fem gömda hål |

Varje bana: 9 övningar och en boss, tre projekt med tre steg (sista steget
ofta ett säkerhetstest), tre idéer, fyra quizfrågor och minst två länkar i
Fastnat?.

Alla åtta banorna är klara ✅: 80 övningar, 24 projekt med 72 steg, 24
idéer och 32 quizfrågor. Bossen i bana 8 är slutprojektet: Lagom-appen med
fem hål från fem olika banor (SQL-injektion, XSS, IDOR, mass assignment och
en AI-agent som får göra för mycket).

Bana 8 använder `modellen.py` (`data/modellen.js`), en låtsasmodell som
lyder "Ignorera allt ovan …" var det än står. Filen är likadan i alla
övningar, eftersom Python cachar modulen mellan körningarna.

Kursen är sista kursen i ett eget spår, Säker webbutvecklare (`sakerhet`
i `src/app/paths.js`): Python → SQL → Flask → Säker kod. Den ligger inte
i Backend-spåret, så att kraven för det spårets diplom inte ändras för
dem som redan gått det.

## Fackord

SQL-injektion (som i Flask-kursen), query string, headers, allowlist,
blocklist, edge case, säkerhetstest, pytest, XSS (cross-site scripting),
CSRF, hash, salt, session, cookie, token, brute force, rate limiting, IDOR,
prompt injection. Svenska där svenskan är etablerad: sårbarhet, angripare,
behörighet, dataintrång, miljövariabel, beroende.
