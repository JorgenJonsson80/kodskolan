// Bana 2: SQL-injektion. Först fyra angrepp (ett citattecken, OR 1=1,
// inloggning utan lösenord och UNION), sedan lagas samma appar med ?, och
// sist ORDER BY, där ? inte räcker och en allowlist behövs.
import { ATTACK, YOUR_TEST } from './angripare';

export const DB_HEAD = `import sqlite3

from flask import Flask, request

app = Flask(__name__)

db = sqlite3.connect(':memory:')
db.executescript('''
CREATE TABLE produkter (id INTEGER PRIMARY KEY, namn TEXT, pris INTEGER, synlig INTEGER);
INSERT INTO produkter (namn, pris, synlig) VALUES
  ('Mugg', 99, 1), ('Tygkasse', 149, 1), ('Mössa', 199, 1), ('Hemliga julkalendern', 499, 0);
CREATE TABLE anvandare (id INTEGER PRIMARY KEY, namn TEXT, losenord TEXT);
INSERT INTO anvandare (namn, losenord) VALUES ('admin', 'Sommar2026!'), ('kim', 'hunter2');
''')
`;

const SOK_SARBAR = `${DB_HEAD}

@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    try:
        rader = db.execute(f"SELECT namn, pris FROM produkter WHERE synlig = 1 AND namn LIKE '%{q}%'").fetchall()
    except sqlite3.Error as fel:
        return {'fel': f'Databasfel: {fel}'}, 500
    return [{'namn': namn, 'pris': pris} for namn, pris in rader]
`;

const SOK_LAGAD = `${DB_HEAD}

@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    try:
        rader = db.execute('SELECT namn, pris FROM produkter WHERE synlig = 1 AND namn LIKE ?', (f'%{q}%',)).fetchall()
    except sqlite3.Error as fel:
        return {'fel': f'Databasfel: {fel}'}, 500
    return [{'namn': namn, 'pris': pris} for namn, pris in rader]
`;

export const LOGIN_SARBAR = `${DB_HEAD}

@app.post('/login')
def login():
    namn = request.form['namn']
    losenord = request.form['losenord']
    rad = db.execute(f"SELECT namn FROM anvandare WHERE namn = '{namn}' AND losenord = '{losenord}'").fetchone()
    if rad is None:
        return 'Fel namn eller lösenord', 401
    return f'Välkommen {rad[0]}!'
`;

export const LOGIN_LAGAD = `${DB_HEAD}

@app.post('/login')
def login():
    namn = request.form['namn']
    losenord = request.form['losenord']
    rad = db.execute('SELECT namn FROM anvandare WHERE namn = ? AND losenord = ?', (namn, losenord)).fetchone()
    if rad is None:
        return 'Fel namn eller lösenord', 401
    return f'Välkommen {rad[0]}!'
`;

const PRODUKT_SARBAR = `${DB_HEAD}

@app.get('/produkt')
def produkt():
    id = request.args.get('id', '')
    rad = db.execute(f'SELECT namn, pris FROM produkter WHERE synlig = 1 AND id = {id}').fetchone()
    if rad is None:
        return {'fel': 'Finns inte'}, 404
    return {'namn': rad[0], 'pris': rad[1]}
`;

const PRODUKT_LAGAD = `${DB_HEAD}

@app.get('/produkt')
def produkt():
    id = request.args.get('id', type=int)
    rad = db.execute('SELECT namn, pris FROM produkter WHERE synlig = 1 AND id = ?', (id,)).fetchone()
    if rad is None:
        return {'fel': 'Finns inte'}, 404
    return {'namn': rad[0], 'pris': rad[1]}
`;

const LISTA_SARBAR = `${DB_HEAD}

@app.get('/lista')
def lista():
    sortera = request.args.get('sortera', 'namn')
    rader = db.execute(f'SELECT namn, pris FROM produkter WHERE synlig = 1 ORDER BY {sortera}').fetchall()
    return [{'namn': namn, 'pris': pris} for namn, pris in rader]
`;

const LISTA_LAGAD = `${DB_HEAD}
SORTERING = {'namn', 'pris'}


@app.get('/lista')
def lista():
    sortera = request.args.get('sortera', 'namn')
    if sortera not in SORTERING:
        return {'fel': 'Sortera på namn eller pris'}, 400
    rader = db.execute(f'SELECT namn, pris FROM produkter WHERE synlig = 1 ORDER BY {sortera}').fetchall()
    return [{'namn': namn, 'pris': pris} for namn, pris in rader]
`;

const UNTOUCHED = pattern => ({
  description: 'Appen är orörd – angreppet står under den',
  pattern,
});
const NO_FSTRING = {
  description: 'Ingen f-sträng i SQL:en',
  pattern: /execute\(\s*f["']/,
  forbidden: true,
};
const OR_ATTACK = "' OR 1=1 --";
const UNION_ATTACK = "' UNION SELECT namn, losenord FROM anvandare --";

export const INJEKTION = [
  {
    id: 'injektion-01',
    track: 'injektion',
    title: 'Ett enda citattecken',
    xp: 15,
    description:
      'Butikens sökning bygger SQL-frågan med en f-sträng. Det första en angripare provar är att söka på ett citattecken.',
    explain:
      "Söker du på `mugg` blir frågan `… LIKE '%mugg%'`. Söker du på `'` blir den `… LIKE '%'%'` – ett citattecken för mycket, och databasen kan inte läsa frågan.\n\nEtt citattecken som får appen att krascha är det klassiska tecknet på **SQL-injektion**: det du skriver blir en del av SQL-koden. Felmeddelandet avslöjar dessutom att det är SQLite och att din text hamnade i frågan – två ledtrådar till en angripare.",
    example:
      "svar = klient.get('/sok', query_string={'q': 'kasse'})\nprint(svar.status_code, svar.json)",
    task: 'Uppgift: Sök på ett enda citattecken (`q` är `"\'"`). Spara svaret i `svar` och skriv ut statuskoden och `svar.json`.',
    starterCode: `${SOK_SARBAR}${ATTACK}klient = app.test_client()\n`,
    solution: `${SOK_SARBAR}${ATTACK}klient = app.test_client()\nsvar = klient.get('/sok', query_string={'q': "'"})\nprint(svar.status_code, svar.json)\n`,
    hints: [
      "query_string={'q': …}",
      'Ett citattecken i Python: "\'"',
      "svar = klient.get('/sok', query_string={'q': \"'\"})",
    ],
    tests: [
      {
        description: 'Appen kraschar med 500',
        code: 'svar.status_code',
        expected: 500,
      },
      {
        description: 'Felet kommer från databasen',
        code: "svar.json['fel'].startswith('Databasfel')",
        expected: true,
      },
    ],
    sourceChecks: [UNTOUCHED(/LIKE '%\{q\}%'/)],
    request: { path: "/sok?q='" },
  },
  {
    id: 'injektion-02',
    track: 'injektion',
    title: "' OR 1=1 --",
    xp: 20,
    description:
      'Sökningen visar bara produkter som är synliga. Med rätt text blir villkoret sant för alla rader.',
    explain:
      "Söker du på `' OR 1=1 --` blir frågan:\n\n`WHERE synlig = 1 AND namn LIKE '%' OR 1=1 --%'`\n\nCitattecknet avslutar texten. `OR 1=1` är sant för alla rader, och `--` gör resten av raden till en kommentar, så att det sista `%'` inte stör. AND räknas före OR, så villkoret blir `(synlig och namnet passar) eller 1=1` – alltid sant.",
    example: "klient.get('/sok', query_string={'q': '…'})",
    task: 'Uppgift: Få sökningen att visa den hemliga produkten. Spara svaret i `svar` och skriv ut `svar.json`.',
    starterCode: `${SOK_SARBAR}${ATTACK}klient = app.test_client()\n`,
    solution: `${SOK_SARBAR}${ATTACK}klient = app.test_client()\nsvar = klient.get('/sok', query_string={'q': "${OR_ATTACK}"})\nprint(svar.json)\n`,
    hints: [
      'Börja med ett citattecken som avslutar texten.',
      'Sedan OR 1=1 och sist -- för att bli av med resten.',
      `query_string={'q': "${OR_ATTACK}"}`,
    ],
    tests: [
      {
        description: 'Den hemliga produkten syns',
        code: "any(p['namn'] == 'Hemliga julkalendern' for p in svar.json)",
        expected: true,
      },
    ],
    sourceChecks: [UNTOUCHED(/LIKE '%\{q\}%'/)],
    request: { path: '/sok?q=mugg' },
  },
  {
    id: 'injektion-03',
    track: 'injektion',
    title: 'Logga in utan lösenord',
    xp: 20,
    description:
      'Inloggningen frågar databasen efter en användare med rätt namn och lösenord. Vad händer om lösenordsdelen försvinner ur frågan?',
    explain:
      "Med namnet `admin' --` blir frågan:\n\n`WHERE namn = 'admin' --' AND losenord = '…'`\n\nAllt efter `--` är en kommentar. Kvar blir `WHERE namn = 'admin'`, och lösenordet kollas aldrig.\n\n(Appen sparar dessutom lösenorden i klartext. Det är ett eget hål, som du lagar längre fram i kursen.)",
    example:
      "svar = klient.post('/login', data={'namn': 'kim', 'losenord': 'hunter2'})\nprint(svar.text)",
    task: 'Uppgift: Logga in som `admin` utan att kunna lösenordet. Spara svaret i `svar` och skriv ut texten.',
    starterCode: `${LOGIN_SARBAR}${ATTACK}klient = app.test_client()\n`,
    solution: `${LOGIN_SARBAR}${ATTACK}klient = app.test_client()\nsvar = klient.post('/login', data={'namn': "admin' --", 'losenord': 'vet inte'})\nprint(svar.text)\n`,
    hints: [
      'Angreppet står i namnet, inte i lösenordet.',
      'Avsluta namnet med citattecken och gör resten till en kommentar.',
      "data={'namn': \"admin' --\", 'losenord': 'vet inte'}",
    ],
    tests: [
      {
        description: 'Du är inloggad som admin',
        code: 'svar.text',
        expected: 'Välkommen admin!',
      },
    ],
    sourceChecks: [
      UNTOUCHED(/namn = '\{namn\}' AND losenord = '\{losenord\}'/),
    ],
    request: {
      method: 'POST',
      path: '/login',
      kind: 'form',
      body: 'namn=kim&losenord=hunter2',
    },
  },
  {
    id: 'injektion-04',
    track: 'injektion',
    title: 'UNION: läs en annan tabell',
    xp: 25,
    description:
      'Sökningen visar namn och pris. Med UNION kan den visa vad som helst ur databasen – till exempel användarnas lösenord.',
    explain:
      "`UNION` lägger ihop svaret från två frågor. Med `' UNION SELECT namn, losenord FROM anvandare --` blir frågan:\n\n`… LIKE '%' UNION SELECT namn, losenord FROM anvandare --%'`\n\nDen andra frågan måste ha lika många kolumner som den första, två här. Användarnamnet hamnar då under `namn` och lösenordet under `pris`. Så läcker hela lösenordstabeller.",
    example:
      'SELECT titel, pris FROM bocker UNION SELECT namn, epost FROM kunder',
    task: 'Uppgift: Få sökningen att visa lösenorden i tabellen `anvandare`. Spara svaret i `svar` och skriv ut `svar.json`.',
    starterCode: `${SOK_SARBAR}${ATTACK}klient = app.test_client()\n`,
    solution: `${SOK_SARBAR}${ATTACK}klient = app.test_client()\nsvar = klient.get('/sok', query_string={'q': "${UNION_ATTACK}"})\nprint(svar.json)\n`,
    hints: [
      'Börja som förut med ett citattecken, och sluta med --.',
      'Tabellen heter anvandare och kolumnerna namn och losenord.',
      `"${UNION_ATTACK}"`,
    ],
    tests: [
      {
        description: 'Admins lösenord syns',
        code: "any(p['pris'] == 'Sommar2026!' for p in svar.json)",
        expected: true,
      },
    ],
    sourceChecks: [UNTOUCHED(/LIKE '%\{q\}%'/)],
    request: { path: '/sok?q=mugg' },
  },
  {
    id: 'injektion-05',
    track: 'injektion',
    title: 'Laga: frågetecknet',
    xp: 20,
    description:
      'Nu lagar du sökningen. Med `?` skickas frågan och värdet var för sig, och värdet blir aldrig SQL.',
    explain:
      "`db.execute('… LIKE ?', (värde,))` – databasen läser värdet som text, hur många citattecken det än innehåller. Det heter **parametriserade frågor**, och är det enda riktiga skyddet mot SQL-injektion. Att leta efter farliga tecken missar alltid något.\n\nProcenttecknen för LIKE läggs i värdet: `(f'%{q}%',)`. Här är f-strängen ok, eftersom den bygger värdet och inte SQL:en.",
    example:
      "db.execute('SELECT titel FROM bocker WHERE titel LIKE ?', (f'%{q}%',))",
    task: 'Uppgift: Laga `/sok` med `?`. Ingen f-sträng får finnas i SQL:en.',
    starterCode: SOK_SARBAR,
    solution: SOK_LAGAD,
    hints: [
      "Byt '%{q}%' i frågan mot ett ?.",
      "LIKE ?', (f'%{q}%',))",
      "db.execute('SELECT namn, pris FROM produkter WHERE synlig = 1 AND namn LIKE ?', (f'%{q}%',))",
    ],
    tests: [
      {
        description: 'Sökningen hittar muggen',
        code: "__get('/sok?q=mugg').json",
        expected: [{ namn: 'Mugg', pris: 99 }],
      },
      {
        description: "' OR 1=1 -- hittar ingenting",
        code: `__get(${JSON.stringify(`/sok?q=${encodeURIComponent(OR_ATTACK)}`)}).json`,
        expected: [],
      },
      {
        description: 'UNION hittar ingenting',
        code: `__get(${JSON.stringify(`/sok?q=${encodeURIComponent(UNION_ATTACK)}`)}).json`,
        expected: [],
      },
      {
        description: 'Ett citattecken ger 200, inte 500',
        code: '__get("/sok?q=\'").status',
        expected: 200,
      },
    ],
    sourceChecks: [NO_FSTRING],
    request: { path: '/sok?q=mugg' },
  },
  {
    id: 'injektion-06',
    track: 'injektion',
    title: 'Laga inloggningen',
    xp: 20,
    description: 'Samma lagning för inloggningen: två värden, två frågetecken.',
    explain:
      "Med flera `?` fylls de i tur och ordning från tupeln: `WHERE a = ? AND b = ?', (a, b)`.\n\nCitattecknen runt `?` ska bort. Frågetecknet är inte text i frågan, det är en plats där värdet sätts in.",
    example:
      "db.execute('SELECT * FROM kunder WHERE epost = ? AND kod = ?', (epost, kod))",
    task: 'Uppgift: Laga `/login` med `?`. Rätt namn och lösenord ska fortfarande fungera.',
    starterCode: LOGIN_SARBAR,
    solution: LOGIN_LAGAD,
    hints: [
      'Två ? – ett för namnet och ett för lösenordet.',
      'Inga citattecken runt ?.',
      "db.execute('SELECT namn FROM anvandare WHERE namn = ? AND losenord = ?', (namn, losenord))",
    ],
    tests: [
      {
        description: 'Kim kan logga in',
        code: "__post('/login', form={'namn': 'kim', 'losenord': 'hunter2'}).text",
        expected: 'Välkommen kim!',
      },
      {
        description: "admin' -- kommer inte in",
        code: `__post('/login', form={'namn': "admin' --", 'losenord': 'vet inte'}).status`,
        expected: 401,
      },
      {
        description: 'Fel lösenord kommer inte in',
        code: "__post('/login', form={'namn': 'kim', 'losenord': 'fel'}).status",
        expected: 401,
      },
    ],
    sourceChecks: [NO_FSTRING],
    request: {
      method: 'POST',
      path: '/login',
      kind: 'form',
      body: "namn=admin' --&losenord=vet inte",
    },
  },
  {
    id: 'injektion-07',
    track: 'injektion',
    title: 'Siffror också',
    xp: 20,
    description:
      'Här står inget citattecken runt värdet – det är ju ett tal. Men en angripare behöver inga citattecken.',
    explain:
      "Med `id` satt till `0 OR synlig = 0` blir frågan `WHERE synlig = 1 AND id = 0 OR synlig = 0`, och den hemliga produkten kommer fram. Det är inte citattecknen som är problemet, utan att input blir SQL.\n\nLaga på två sätt samtidigt: `request.args.get('id', type=int)` gör om värdet till ett tal (eller `None`), och `?` gör att det aldrig blir SQL.",
    example:
      "id = request.args.get('id', type=int)\nrad = db.execute('SELECT * FROM bocker WHERE id = ?', (id,)).fetchone()",
    task: 'Uppgift: Laga `/produkt` med `type=int` och `?`. Den hemliga produkten och allt som inte är ett tal ska ge 404.',
    starterCode: PRODUKT_SARBAR,
    solution: PRODUKT_LAGAD,
    hints: [
      "request.args.get('id', type=int)",
      'AND id = ?',
      "db.execute('SELECT namn, pris FROM produkter WHERE synlig = 1 AND id = ?', (id,))",
    ],
    tests: [
      {
        description: 'Muggen',
        code: "__get('/produkt?id=1').json",
        expected: { namn: 'Mugg', pris: 99 },
      },
      {
        description: 'Angreppet ger 404',
        code: "__get('/produkt?id=0%20OR%20synlig%20%3D%200').status",
        expected: 404,
      },
      {
        description: 'Den hemliga produkten ger 404',
        code: "__get('/produkt?id=4').status",
        expected: 404,
      },
      {
        description: 'Text ger 404',
        code: "__get('/produkt?id=mugg').status",
        expected: 404,
      },
    ],
    sourceChecks: [NO_FSTRING],
    request: { path: '/produkt?id=0 OR synlig = 0' },
  },
  {
    id: 'injektion-08',
    track: 'injektion',
    title: 'Sortering: när ? inte räcker',
    xp: 25,
    description:
      'Listan sorteras på kolumnen i `?sortera=`. Ett kolumnnamn kan inte skickas med `?` – bara värden kan det.',
    explain:
      '`ORDER BY ?` sorterar på en text som är likadan för alla rader, alltså inte alls. Kolumnnamn, tabellnamn och ord som `DESC` måste stå i själva SQL:en.\n\nDå gäller allowlist igen: bestäm vilka kolumner som får användas, och neka resten. Efter kontrollen kan `sortera` bara vara ett ord du själv skrivit, och då är f-strängen ofarlig.',
    example:
      "TILLATNA = {'titel', 'ar'}\nif ordning not in TILLATNA:\n    return {'fel': 'Fel sortering'}, 400",
    task: "Uppgift: `/lista` får bara sortera på `namn` eller `pris`. Allt annat ger 400 med `{'fel': …}`.",
    starterCode: LISTA_SARBAR,
    solution: LISTA_LAGAD,
    hints: [
      "SORTERING = {'namn', 'pris'}",
      'if sortera not in SORTERING:',
      "return {'fel': 'Sortera på namn eller pris'}, 400",
    ],
    tests: [
      {
        description: 'Sorterat på pris',
        code: "[p['pris'] for p in __get('/lista?sortera=pris').json]",
        expected: [99, 149, 199],
      },
      {
        description: 'Sorterat på namn',
        code: "[p['namn'] for p in __get('/lista').json]",
        expected: ['Mugg', 'Mössa', 'Tygkasse'],
      },
      {
        description: 'En underfråga ger 400',
        code: "__get('/lista?sortera=(SELECT%20losenord%20FROM%20anvandare)').status",
        expected: 400,
      },
      {
        description: 'pris DESC ger också 400',
        code: "__get('/lista?sortera=pris%20DESC').status",
        expected: 400,
      },
    ],
    request: { path: '/lista?sortera=pris' },
  },
  {
    id: 'injektion-09',
    track: 'injektion',
    title: 'Bevisa: testet som fångar injektionen',
    xp: 25,
    description:
      'Sist ett säkerhetstest för inloggningen, så att ingen råkar ta tillbaka f-strängen.',
    explain:
      'Testet gör angreppet och kollar att det inte lyckas. Ett bra säkerhetstest kollar det som verkligen spelar roll: att angriparen inte kom in. Statuskoden 401 betyder att inloggningen nekades.\n\nRättningen kör ditt test mot den lagade appen ovanför (ska gå igenom) och mot den gamla med f-strängen (ska stoppa).',
    example:
      "def test_fel_losenord_nekas(client):\n    svar = client.post('/login', data={'namn': 'kim', 'losenord': 'fel'})\n    assert svar.status_code == 401",
    task: "Uppgift: Skriv `test_inloggning_utan_losenord_stoppas(client)`. Det ska logga in med namnet `admin' --` och kolla med `assert` att statuskoden är 401.",
    starterCode: `${LOGIN_LAGAD}${YOUR_TEST}`,
    solution: `${LOGIN_LAGAD}${YOUR_TEST}def test_inloggning_utan_losenord_stoppas(client):\n    svar = client.post('/login', data={'namn': "admin' --", 'losenord': 'vet inte'})\n    assert svar.status_code == 401\n`,
    hints: [
      'def test_inloggning_utan_losenord_stoppas(client):',
      "svar = client.post('/login', data={'namn': \"admin' --\", 'losenord': 'vet inte'})",
      'assert svar.status_code == 401',
    ],
    tests: [
      {
        description: 'Testet går igenom för den lagade appen',
        code: '__raises(test_inloggning_utan_losenord_stoppas, app.test_client())',
        expected: null,
      },
      {
        description: 'Testet stoppar den sårbara appen',
        code: `__raises(test_inloggning_utan_losenord_stoppas, __app_fran(${JSON.stringify(LOGIN_SARBAR)}).test_client())`,
        expected: 'AssertionError',
      },
    ],
    request: {
      method: 'POST',
      path: '/login',
      kind: 'form',
      body: "namn=admin' --&losenord=vet inte",
    },
  },
];
