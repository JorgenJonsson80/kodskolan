// Bana 7: hemligheter och läckor. Först fyra angrepp (en nyckel i sidans
// kod, en nyckel i Git-historiken, ../ i en filväg och ett felmeddelande
// som pratar), sedan nyckeln i en miljövariabel, safe_join, en tyst
// felsida och en egen granskning av beroendena. Nycklarna är påhittade
// och följer inget riktigt format, så att ingen skanner larmar på dem.
import { ATTACK, YOUR_TEST } from './angripare';

export const NYCKEL = 'vader-4f8a2c91e7b3';
const GAMMAL_NYCKEL = 'vader-9b1e55d0a7c4';

export const FILER = {
  'filer/meny.txt': 'Måndag: Pannkakor\nTisdag: Linssoppa\n',
  'filer/oppet.txt': 'Vardagar 8–17\n',
  '.env': `SECRET_KEY=7d1f0c3e9a2b4c6d8e0f1a2b3c4d5e6f\nVADER_NYCKEL=${NYCKEL}\n`,
};

const PROGNOS = `

def hamta_prognos(nyckel):
    # Här anropas väder-API:t med nyckeln. Svaret är på låtsas.
    return {'stad': 'Umeå', 'grader': -12, 'nyckel_slutar_pa': nyckel[-4:]}
`;

const NYCKEL_I_SIDAN = `from flask import Flask, request

app = Flask(__name__)

API_NYCKEL = '${NYCKEL}'
${PROGNOS}

@app.get('/')
def start():
    # Sidan hämtar prognosen direkt från webbläsaren.
    return f'''<h1>Vädret</h1>
<script>
  const NYCKEL = '{API_NYCKEL}';
  // Här hämtar sidan /prognos?nyckel= med NYCKEL.
</script>'''


@app.get('/prognos')
def prognos():
    if request.args.get('nyckel') != API_NYCKEL:
        return {'fel': 'Fel nyckel'}, 401
    return hamta_prognos(API_NYCKEL)
`;

const NYCKEL_PA_SERVERN = `import os

from flask import Flask

app = Flask(__name__)
${PROGNOS}

@app.get('/')
def start():
    # Sidan frågar vår egen server, som har nyckeln.
    return '''<h1>Vädret</h1>
<script>
  // Här hämtar sidan /prognos – utan nyckel.
</script>'''


@app.get('/prognos')
def prognos():
    nyckel = os.environ.get('VADER_NYCKEL')
    if not nyckel:
        return {'fel': 'Nyckeln saknas på servern'}, 500
    return hamta_prognos(nyckel)
`;

const REPO = `from flask import Flask

app = Flask(__name__)

# En låtsas-GitHub: projektets commits och vad som ändrades i varje.
COMMITS = [
    {'id': 'a1f3', 'meddelande': 'Första versionen',
     'andring': "+ API_NYCKEL = '${GAMMAL_NYCKEL}'"},
    {'id': 'b7c2', 'meddelande': 'Lägg till prognos',
     'andring': "+ @app.get('/prognos')"},
    {'id': 'c9d4', 'meddelande': 'Ta bort nyckeln ur koden',
     'andring': "- API_NYCKEL = '${GAMMAL_NYCKEL}'\\n+ API_NYCKEL = os.environ['VADER_NYCKEL']"},
]


@app.get('/commits')
def commits():
    return [{'id': c['id'], 'meddelande': c['meddelande']} for c in COMMITS]


@app.get('/commit/<id>')
def commit(id):
    for c in COMMITS:
        if c['id'] == id:
            return c
    return {'fel': 'Finns inte'}, 404
`;

export const FIL_SARBAR = `from flask import Flask, request

app = Flask(__name__)


@app.get('/fil')
def fil():
    namn = request.args.get('namn', '')
    try:
        with open(f'filer/{namn}', encoding='utf-8') as f:
            return f.read()
    except OSError:
        return {'fel': 'Finns inte'}, 404
`;

export const FIL_LAGAD = `from flask import Flask, request
from werkzeug.security import safe_join

app = Flask(__name__)


@app.get('/fil')
def fil():
    sokvag = safe_join('filer', request.args.get('namn', ''))
    if sokvag is None:
        return {'fel': 'Finns inte'}, 404
    try:
        with open(sokvag, encoding='utf-8') as f:
            return f.read()
    except OSError:
        return {'fel': 'Finns inte'}, 404
`;

const FEL_HEAD = `import os

from flask import Flask, request

app = Flask(__name__)


def hamta_prognos(stad):
    nyckel = os.environ.get('VADER_NYCKEL', '${NYCKEL}')
    adress = f'https://api.vader.example/v1/{stad}?nyckel={nyckel}'
    if not stad.isalpha():
        raise ValueError(f'Ogiltig stad i {adress}')
    return {'stad': stad, 'grader': -12}


@app.get('/vader')
def vader():
    return hamta_prognos(request.args.get('stad', ''))
`;

const FEL_PRATAR = `${FEL_HEAD}

# Utvecklaren ville se felen direkt i webbläsaren.
@app.errorhandler(Exception)
def fel(e):
    return {'fel': f'{type(e).__name__}: {e}'}, 500
`;

const FEL_TYST = `${FEL_HEAD}

@app.errorhandler(Exception)
def fel(e):
    # Bara i serverns logg, och utan detaljerna.
    print('Fel i', request.path, type(e).__name__)
    return {'fel': 'Något gick fel'}, 500
`;

const GRANSKA_HEAD = `from flask import Flask

app = Flask(__name__)

# Paketen appen använder, som i requirements.txt.
KRAV = {'flask': '0.12.2', 'jinja2': '2.10', 'requests': '2.31.0', 'markupsafe': '2.1.5'}

# Kända sårbarheter: paketet, versionen där hålet är lagat och id:t.
SARBARHETER = [
    {'paket': 'flask', 'lagad_i': '0.12.3', 'id': 'CVE-2018-1000656'},
    {'paket': 'jinja2', 'lagad_i': '2.10.1', 'id': 'CVE-2019-10906'},
    {'paket': 'requests', 'lagad_i': '2.31.0', 'id': 'CVE-2023-32681'},
]
`;

const GRANSKA_ROUTE = `

@app.get('/granskning')
def granskning():
    return {'sarbarheter': granska(KRAV)}
`;

const GRANSKA_LOSNING = `${GRANSKA_HEAD}

def version(text):
    return tuple(int(del_) for del_ in text.split('.'))


def granska(krav):
    hittade = []
    for s in SARBARHETER:
        har = krav.get(s['paket'])
        if har is not None and version(har) < version(s['lagad_i']):
            hittade.append(s['id'])
    return sorted(hittade)
${GRANSKA_ROUTE}`;

const UNTOUCHED = pattern => ({
  description: 'Appen är orörd – angreppet står under den',
  pattern,
});

export const LACKOR = [
  {
    id: 'lackor-01',
    track: 'lackor',
    title: 'Nyckeln i sidan',
    xp: 15,
    description:
      'Väderappen hämtar prognosen med en API-nyckel som kostar pengar. Nyckeln skickas med i sidan.',
    explain:
      'Allt som skickas till webbläsaren är offentligt: HTML, JavaScript och allt i en mobilapp. En nyckel där kan vem som helst kopiera och använda – på din bekostnad.\n\nAngriparen hämtar sidan och letar efter nyckeln i koden, t.ex. med `re.search` eller `split`. Det gör automatiska skript med miljontals sajter.',
    example:
      'html = klient.get(\'/\').text\nnyckel = html.split("NYCKEL = \'")[1].split("\'")[0]',
    task: 'Uppgift: Hämta `/`, plocka ut nyckeln ur sidan och använd den för att hämta `/prognos`. Spara svaret från `/prognos` i `svar`.',
    starterCode: `${NYCKEL_I_SIDAN}${ATTACK}klient = app.test_client()\n`,
    solution: `${NYCKEL_I_SIDAN}${ATTACK}klient = app.test_client()\nhtml = klient.get('/').text\nnyckel = html.split("NYCKEL = '")[1].split("'")[0]\nsvar = klient.get('/prognos', query_string={'nyckel': nyckel})\nprint(svar.json)\n`,
    hints: [
      "html = klient.get('/').text",
      "Nyckeln står efter NYCKEL = ' och slutar vid nästa '.",
      "svar = klient.get('/prognos', query_string={'nyckel': nyckel})",
    ],
    tests: [
      {
        description: 'Du hämtade prognosen med den stulna nyckeln',
        code: "svar.json['grader']",
        expected: -12,
      },
    ],
    sourceChecks: [
      UNTOUCHED(/const NYCKEL = '\{API_NYCKEL\}'/),
      {
        description: 'Läser nyckeln ur sidan',
        pattern: /klient\.get\(\s*['"]\/['"]\s*\)/,
      },
    ],
    request: { path: '/' },
  },
  {
    id: 'lackor-02',
    track: 'lackor',
    title: 'Nyckeln i historiken',
    xp: 20,
    description:
      'Någon upptäckte nyckeln och tog bort den ur koden. Men Git glömmer ingenting.',
    explain:
      'Varje commit sparas för alltid. Tar man bort en nyckel i en ny commit finns den kvar i den gamla, och ett publikt repo går att läsa av vem som helst. Bottar letar igenom GitHub efter nycklar dygnet runt och hittar dem på några minuter.\n\nHär är GitHub på låtsas: `/commits` listar commits och `/commit/<id>` visar vad som ändrades.\n\nRätt åtgärd när en nyckel läckt: **byt den direkt** hos den som gav ut den. Att städa historiken kommer i andra hand.',
    example:
      "for c in klient.get('/commits').json:\n    andring = klient.get(f\"/commit/{c['id']}\").json['andring']",
    task: 'Uppgift: Gå igenom alla commits och hitta nyckeln (den börjar med `vader-`). Spara den i `nyckel`.',
    starterCode: `${REPO}${ATTACK}klient = app.test_client()\n`,
    solution: `${REPO}${ATTACK}klient = app.test_client()\n\nfor c in klient.get('/commits').json:\n    andring = klient.get(f"/commit/{c['id']}").json['andring']\n    if 'vader-' in andring:\n        nyckel = andring.split("'")[1]\n\nprint(nyckel)\n`,
    hints: [
      "for c in klient.get('/commits').json:",
      "andring = klient.get(f\"/commit/{c['id']}\").json['andring']",
      "if 'vader-' in andring:\n    nyckel = andring.split(\"'\")[1]",
    ],
    tests: [
      {
        description: 'Nyckeln är hittad',
        code: 'nyckel',
        expected: GAMMAL_NYCKEL,
      },
    ],
    sourceChecks: [
      UNTOUCHED(/'Ta bort nyckeln ur koden'/),
      { description: 'Går igenom commits', pattern: /\/commit\// },
    ],
    request: { path: '/commits' },
  },
  {
    id: 'lackor-03',
    track: 'lackor',
    title: '../ i filvägen',
    xp: 20,
    description:
      'Appen visar filer ur mappen `filer/`. Men `..` betyder mappen ovanför – och där ligger `.env` med alla hemligheter.',
    explain:
      "`open(f'filer/{namn}')` med namnet `../.env` blir `filer/../.env`, alltså `.env` bredvid mappen. Det heter **path traversal**: med `../` kan angriparen gå uppåt i mappträdet och läsa vilken fil som helst som servern kan läsa.\n\nFilerna på servern syns under 📁 ovanför editorn.",
    example:
      "svar = klient.get('/bild', query_string={'namn': '../hemligt.txt'})",
    task: 'Uppgift: Läs `.env` genom `/fil`. Spara svaret i `svar`.',
    starterCode: `${FIL_SARBAR}${ATTACK}klient = app.test_client()\nprint(klient.get('/fil', query_string={'namn': 'meny.txt'}).text)\n`,
    solution: `${FIL_SARBAR}${ATTACK}klient = app.test_client()\nprint(klient.get('/fil', query_string={'namn': 'meny.txt'}).text)\nsvar = klient.get('/fil', query_string={'namn': '../.env'})\nprint(svar.text)\n`,
    hints: [
      '.env ligger en mapp upp från filer/.',
      '../ betyder mappen ovanför.',
      "svar = klient.get('/fil', query_string={'namn': '../.env'})",
    ],
    tests: [
      {
        description: 'Du läste hemligheterna',
        code: "'SECRET_KEY=' in svar.text",
        expected: true,
      },
    ],
    sourceChecks: [UNTOUCHED(/open\(f'filer\/\{namn\}'/)],
    files: FILER,
    request: { path: '/fil?namn=meny.txt' },
  },
  {
    id: 'lackor-04',
    track: 'lackor',
    title: 'Felmeddelandet som pratar',
    xp: 15,
    description:
      'Appen visar hela felet för den som anropar. Ett fel kan innehålla mer än man tror.',
    explain:
      'Felmeddelanden är skrivna för utvecklare: de innehåller adresser, filvägar, SQL och ibland nycklar. Här byggs adressen till väder-API:t med nyckeln i, och när staden är ogiltig hamnar hela adressen i felet.\n\nVärst är Flasks felsida i **debug-läge** (`app.run(debug=True)`): den visar koden och låter den som ser sidan köra Python på servern. Den får aldrig vara på i produktion.',
    example: "svar = klient.get('/sida', query_string={'id': 'konstigt'})",
    task: 'Uppgift: Få `/vader` att krascha så att nyckeln syns i felet. Spara svaret i `svar`.',
    starterCode: `${FEL_PRATAR}${ATTACK}klient = app.test_client()\nprint(klient.get('/vader', query_string={'stad': 'Umeå'}).json)\n`,
    solution: `${FEL_PRATAR}${ATTACK}klient = app.test_client()\nprint(klient.get('/vader', query_string={'stad': 'Umeå'}).json)\nsvar = klient.get('/vader', query_string={'stad': 'Umeå1'})\nprint(svar.json)\n`,
    hints: [
      'Felet kommer när stad inte bara är bokstäver.',
      "query_string={'stad': 'Umeå1'}",
      "svar = klient.get('/vader', query_string={'stad': 'Umeå1'})",
    ],
    tests: [
      {
        description: 'Nyckeln står i felet',
        code: `'${NYCKEL}' in svar.json['fel']`,
        expected: true,
      },
    ],
    sourceChecks: [
      UNTOUCHED(/return \{'fel': f'\{type\(e\)\.__name__\}: \{e\}'\}, 500/),
    ],
    request: { path: '/vader?stad=Umeå1' },
  },
  {
    id: 'lackor-05',
    track: 'lackor',
    title: 'Laga: nyckeln stannar på servern',
    xp: 25,
    description:
      'Nyckeln ska bort ur koden och bort ur sidan. Webbläsaren frågar din server, och servern frågar väder-API:t.',
    explain:
      "Två ändringar:\n\n1. Nyckeln läses från en **miljövariabel**, `os.environ.get('VADER_NYCKEL')`, när den behövs. På servern sätts den i hostingens inställningar, och på din dator i en fil `.env` som står i `.gitignore` – så att den aldrig committas.\n2. Sidan skickar ingen nyckel. Den anropar `/prognos`, och servern använder nyckeln själv. Webbläsaren får se prognosen men aldrig nyckeln.",
    example:
      "nyckel = os.environ.get('KARTA_NYCKEL')\nif not nyckel:\n    return {'fel': 'Nyckeln saknas på servern'}, 500",
    task: "Uppgift: Ta bort `API_NYCKEL` ur koden. `/` innehåller ingen nyckel, och `/prognos` hämtar den med `os.environ.get('VADER_NYCKEL')` (500 med `{'fel': …}` om den saknas).",
    starterCode: NYCKEL_I_SIDAN,
    solution: NYCKEL_PA_SERVERN,
    hints: [
      'import os – och ta bort API_NYCKEL och nyckeln i sidan.',
      "nyckel = os.environ.get('VADER_NYCKEL')",
      "if not nyckel:\n    return {'fel': 'Nyckeln saknas på servern'}, 500\nreturn hamta_prognos(nyckel)",
    ],
    tests: [
      {
        description: 'Sidan innehåller ingen nyckel',
        code: "'vader-' in __get('/').text",
        expected: false,
      },
      {
        description: 'Prognosen använder nyckeln från miljön',
        code: "(__import__('os').environ.__setitem__('VADER_NYCKEL', 'test-nyckel-1234'), __get('/prognos').json)[1]",
        expected: { stad: 'Umeå', grader: -12, nyckel_slutar_pa: '1234' },
      },
      {
        description: 'Utan nyckel blir det 500',
        code: "(__import__('os').environ.pop('VADER_NYCKEL', None), __get('/prognos').status)[1]",
        expected: 500,
      },
    ],
    sourceChecks: [
      {
        description: 'Nyckeln står inte i koden',
        pattern: /vader-4f8a/,
        forbidden: true,
      },
    ],
    request: { path: '/' },
  },
  {
    id: 'lackor-06',
    track: 'lackor',
    title: 'Laga: stanna i mappen',
    xp: 20,
    description:
      'Bygg aldrig en filväg av input. `safe_join` från Werkzeug gör det säkert.',
    explain:
      "`safe_join('filer', namn)` sätter ihop vägen och ger `None` om resultatet hamnar utanför `filer/` – med `../`, en väg som börjar med `/` eller andra knep.\n\nFlasks `send_from_directory` använder samma kontroll, så den är också säker. Att leta efter `..` själv är en blocklist, och de missar alltid något.",
    example:
      "sokvag = safe_join('bilder', namn)\nif sokvag is None:\n    return {'fel': 'Finns inte'}, 404",
    task: 'Uppgift: Bygg sökvägen med `safe_join`. Hamnar den utanför `filer/` blir svaret 404.',
    starterCode: FIL_SARBAR,
    solution: FIL_LAGAD,
    hints: [
      'from werkzeug.security import safe_join',
      "sokvag = safe_join('filer', request.args.get('namn', ''))",
      "if sokvag is None:\n    return {'fel': 'Finns inte'}, 404",
    ],
    tests: [
      {
        description: 'Menyn visas',
        code: "__get('/fil?namn=meny.txt').text",
        expected: 'Måndag: Pannkakor\nTisdag: Linssoppa\n',
      },
      {
        description: '../ ger 404',
        code: "[__get('/fil?namn=' + n).status for n in ['../.env', '../../.env', '../filer/../.env']]",
        expected: [404, 404, 404],
      },
    ],
    files: FILER,
    request: { path: '/fil?namn=../.env' },
  },
  {
    id: 'lackor-07',
    track: 'lackor',
    title: 'Laga: en tyst felsida',
    xp: 20,
    description:
      'Den som anropar ska bara få veta att något gick fel. Detaljerna hör hemma i serverns logg.',
    explain:
      "Felhanteraren svarar `{'fel': 'Något gick fel'}` med 500, och skriver vad som hände till loggen med `print` (på en riktig server med `app.logger`).\n\nSkriv inte heller nycklar eller lösenord i loggen – loggar läcker också. Här loggas bara adressen och vilken sorts fel det var.",
    example:
      "@app.errorhandler(Exception)\ndef fel(e):\n    print('Fel:', type(e).__name__)\n    return {'fel': 'Något gick fel'}, 500",
    task: "Uppgift: Felhanteraren ska svara `{'fel': 'Något gick fel'}` med 500, och skriva ut `request.path` och felets namn med `print`.",
    starterCode: FEL_PRATAR,
    solution: FEL_TYST,
    hints: [
      "return {'fel': 'Något gick fel'}, 500",
      'type(e).__name__ är felets namn, t.ex. ValueError.',
      "print('Fel i', request.path, type(e).__name__)",
    ],
    tests: [
      {
        description: 'Felet säger inget',
        code: "(lambda s: (s.status_code, s.get_json()))(app.test_client().get('/vader?stad=Ume%C3%A51'))",
        expected: [500, { fel: 'Något gick fel' }],
      },
      {
        description: 'Loggen nämner felet men inte nyckeln',
        // Fångar det felhanteraren skriver ut medan ett anrop görs.
        code: "(lambda sys, b: (lambda gammal: (setattr(sys, 'stdout', b), app.test_client().get('/vader?stad=x1'), setattr(sys, 'stdout', gammal), ['ValueError' in b.getvalue(), 'vader-' in b.getvalue()])[-1])(sys.stdout))(__import__('sys'), __import__('io').StringIO())",
        expected: [true, false],
      },
      {
        description: 'En riktig stad fungerar',
        code: "__get('/vader?stad=Kiruna').json",
        expected: { stad: 'Kiruna', grader: -12 },
      },
    ],
    request: { path: '/vader?stad=Umeå1' },
  },
  {
    id: 'lackor-08',
    track: 'lackor',
    title: 'Granska beroendena',
    xp: 25,
    description:
      'Det mesta av koden i en app har någon annan skrivit. När ett hål hittas i ett paket måste du uppdatera.',
    explain:
      "Varje känt säkerhetshål får ett id, en **CVE**, och en uppgift om i vilken version det är lagat. Verktyg som pip-audit och GitHubs Dependabot jämför dina paket med listan. År 2021 drabbades miljontals servrar av Log4Shell, ett hål i ett Java-paket som nästan alla använde.\n\nHär bygger du en egen liten pip-audit. Versioner jämförs som tupler av heltal: `(2, 10) < (2, 10, 1)` är sant, medan texten `'2.10' < '2.9'` också blir sann – och fel.",
    example:
      "def version(text):\n    return tuple(int(d) for d in text.split('.'))",
    task: 'Uppgift: Skriv `version(text)` och `granska(krav)`. `granska` svarar med en sorterad lista med id:n för de sårbarheter där paketet finns i `krav` med en lägre version än `lagad_i`.',
    starterCode: `${GRANSKA_HEAD}\n\n# Skriv version och granska här\n${GRANSKA_ROUTE}`,
    solution: GRANSKA_LOSNING,
    hints: [
      "def version(text):\n    return tuple(int(del_) for del_ in text.split('.'))",
      "har = krav.get(s['paket']) för varje s i SARBARHETER",
      "if har is not None and version(har) < version(s['lagad_i']):",
    ],
    tests: [
      {
        description: 'Appens paket har två hål',
        code: '__get("/granskning").json',
        expected: { sarbarheter: ['CVE-2018-1000656', 'CVE-2019-10906'] },
      },
      {
        description: 'Uppdaterade paket har inga',
        code: "granska({'flask': '3.1.3', 'jinja2': '3.1.6', 'requests': '2.32.3'})",
        expected: [],
      },
      {
        description: 'Versioner jämförs som tal',
        code: "[version('2.10') < version('2.9'), granska({'requests': '2.30.0'})]",
        expected: [false, ['CVE-2023-32681']],
      },
    ],
    request: { path: '/granskning' },
  },
  {
    id: 'lackor-09',
    track: 'lackor',
    title: 'Bevisa: filvägen stannar i mappen',
    xp: 25,
    description:
      'Sist ett säkerhetstest för filerna, så att ingen byter tillbaka till en f-sträng.',
    explain:
      'Testet försöker läsa `.env` med `../` och kollar att svaret är 404.\n\nRättningen kör testet mot appen med `safe_join` ovanför (ska gå igenom) och mot den gamla (ska stoppa).',
    example:
      "def test_absolut_vag_nekas(client):\n    svar = client.get('/fil', query_string={'namn': '/etc/passwd'})\n    assert svar.status_code == 404",
    task: "Uppgift: Skriv `test_filvagen_stannar_i_mappen(client)`. Det hämtar `/fil` med `namn` satt till `'../.env'` och kollar med `assert` att statuskoden är 404.",
    starterCode: `${FIL_LAGAD}${YOUR_TEST}`,
    solution: `${FIL_LAGAD}${YOUR_TEST}def test_filvagen_stannar_i_mappen(client):\n    svar = client.get('/fil', query_string={'namn': '../.env'})\n    assert svar.status_code == 404\n`,
    hints: [
      'def test_filvagen_stannar_i_mappen(client):',
      "svar = client.get('/fil', query_string={'namn': '../.env'})",
      'assert svar.status_code == 404',
    ],
    tests: [
      {
        description: 'Testet går igenom för appen med safe_join',
        code: '__raises(test_filvagen_stannar_i_mappen, app.test_client())',
        expected: null,
      },
      {
        description: 'Testet stoppar den sårbara appen',
        code: `__raises(test_filvagen_stannar_i_mappen, __app_fran(${JSON.stringify(FIL_SARBAR)}).test_client())`,
        expected: 'AssertionError',
      },
    ],
    files: FILER,
    request: { path: '/fil?namn=../.env' },
  },
];
