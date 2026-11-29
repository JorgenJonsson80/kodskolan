import { projectSteps } from '../../../core/projects';

// Projekt som låses upp när en bana är klar. Eleven väljer ett av tre men
// kan göra alla. Varje projekt byggs i steg, och koden från förra steget
// följer med till nästa. why förklarar varför koden ser ut som den gör.
// Här bygger eleven säkert från början, och sista steget är ofta ett
// säkerhetstest som rättas mot en sårbar version (__app_fran).
const HEAD = 'from flask import Flask, request\n\napp = Flask(__name__)\n';

// --- Bana 1: Anmälan till loppet ---
const ANMAL_1 = `${HEAD}

@app.post('/anmal')
def anmal():
    namn = request.form.get('namn', '')
    alder = request.form.get('alder', type=int)
    if alder is None or not 7 <= alder <= 99:
        return {'fel': 'Ålder måste vara 7–99'}, 400
    return f'{namn} är anmäld!'
`;
const LOPP = "LOPP = {'5 km': 150, '10 km': 200}\n";
const ANMAL_2 = `${HEAD}
${LOPP}

@app.post('/anmal')
def anmal():
    namn = request.form.get('namn', '')
    alder = request.form.get('alder', type=int)
    if alder is None or not 7 <= alder <= 99:
        return {'fel': 'Ålder måste vara 7–99'}, 400
    lopp = request.form.get('lopp')
    if lopp not in LOPP:
        return {'fel': 'Välj 5 km eller 10 km'}, 400
    return f'{namn} är anmäld till {lopp}!'
`;
const ANMAL_3 = `${HEAD}
${LOPP}

@app.post('/anmal')
def anmal():
    namn = request.form.get('namn', '')
    alder = request.form.get('alder', type=int)
    if alder is None or not 7 <= alder <= 99:
        return {'fel': 'Ålder måste vara 7–99'}, 400
    lopp = request.form.get('lopp')
    if lopp not in LOPP:
        return {'fel': 'Välj 5 km eller 10 km'}, 400
    avgift = LOPP[lopp]
    if alder < 18:
        avgift = avgift // 2
    return f'{namn} är anmäld till {lopp}. Avgift: {avgift} kr.'
`;

// --- Bana 1: Klassens omröstning ---
const ROSTA_1 = `${HEAD}
ALTERNATIV = {'pizza', 'tacos', 'sushi'}
ROSTER = {'pizza': 0, 'tacos': 0, 'sushi': 0}


@app.post('/rosta')
def rosta():
    val = request.form.get('val')
    if val not in ALTERNATIV:
        return {'fel': 'Rösta på pizza, tacos eller sushi'}, 400
    ROSTER[val] += 1
    return 'Tack för din röst!'
`;
const ROSTA_SARBAR = `${HEAD}
ROSTER = {'pizza': 0, 'tacos': 0, 'sushi': 0}


@app.post('/rosta')
def rosta():
    val = request.form.get('val')
    ROSTER[val] = ROSTER.get(val, 0) + 1
    return 'Tack för din röst!'
`;
const ROSTA_2 = ROSTA_1.replace(
  'ROSTER = {',
  '# Ändra till False när röstningen är slut.\nOPPEN = True\nROSTER = {',
).concat(`

@app.get('/resultat')
def resultat():
    if OPPEN:
        return {'fel': 'Röstningen pågår'}, 403
    return ROSTER
`);
const ROSTA_TEST = `

def test_okant_val_raknas_inte(client):
    svar = client.post('/rosta', data={'val': 'glass'})
    assert svar.status_code == 400
`;

// --- Bana 1: Presentkortet ---
const KORT_1 = `${HEAD}
KORT = {'saldo': 500}


@app.post('/handla')
def handla():
    belopp = request.form.get('belopp', type=int)
    if belopp is None or belopp < 1:
        return {'fel': 'Beloppet måste vara minst 1 kr'}, 400
    KORT['saldo'] -= belopp
    return {'saldo': KORT['saldo']}
`;
const KORT_2 = KORT_1.replace(
  "    KORT['saldo'] -= belopp",
  "    if belopp > KORT['saldo']:\n        return {'fel': 'För lite pengar på kortet'}, 400\n    KORT['saldo'] -= belopp",
);
const KORT_SARBAR = `${HEAD}
KORT = {'saldo': 500}


@app.post('/handla')
def handla():
    belopp = int(request.form['belopp'])
    KORT['saldo'] -= belopp
    return {'saldo': KORT['saldo']}
`;
const KORT_TEST = `

def test_minusbelopp_ger_inga_pengar(client):
    svar = client.post('/handla', data={'belopp': '-100'})
    assert svar.status_code == 400
`;

// --- Bana 2: gemensamt ---
const DB = `import sqlite3

from flask import Flask, request

app = Flask(__name__)

db = sqlite3.connect(':memory:')
`;

// --- Bana 2: Bibliotekets sök ---
const BIBLIOTEK = `${DB}db.executescript('''
CREATE TABLE bocker (id INTEGER PRIMARY KEY, titel TEXT, forfattare TEXT);
INSERT INTO bocker (titel, forfattare) VALUES
  ('Mio, min Mio', 'Astrid Lindgren'), ('Muminpappans memoarer', 'Tove Jansson'), ('Ronja Rövardotter', 'Astrid Lindgren');
''')
`;
const BIB_1 = `${BIBLIOTEK}

@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    rader = db.execute('SELECT titel FROM bocker WHERE titel LIKE ?', (f'%{q}%',)).fetchall()
    return [titel for (titel,) in rader]
`;
const BIB_2 = `${BIBLIOTEK}

@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    rader = db.execute(
        'SELECT titel FROM bocker WHERE titel LIKE ? OR forfattare LIKE ?',
        (f'%{q}%', f'%{q}%'),
    ).fetchall()
    return [titel for (titel,) in rader]
`;
const BIB_3 = `${BIBLIOTEK}
SORTERING = {'titel', 'forfattare'}


@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    sortera = request.args.get('sortera', 'titel')
    if sortera not in SORTERING:
        return {'fel': 'Sortera på titel eller forfattare'}, 400
    rader = db.execute(
        f'SELECT titel FROM bocker WHERE titel LIKE ? OR forfattare LIKE ? ORDER BY {sortera}',
        (f'%{q}%', f'%{q}%'),
    ).fetchall()
    return [titel for (titel,) in rader]
`;

// --- Bana 2: Anslagstavlan ---
const TAVLA = `${DB}db.execute('CREATE TABLE lappar (id INTEGER PRIMARY KEY, text TEXT)')
`;
const TAVLA_1 = `${TAVLA}

@app.post('/lapp')
def ny_lapp():
    text = request.form.get('text', '')
    cur = db.execute('INSERT INTO lappar (text) VALUES (?)', (text,))
    db.commit()
    return {'id': cur.lastrowid}, 201
`;
const TAVLA_2 = `${TAVLA_1}

@app.get('/lappar')
def lappar():
    rader = db.execute('SELECT text FROM lappar ORDER BY id').fetchall()
    return [text for (text,) in rader]
`;
const TAVLA_3 = `${TAVLA_2}

@app.delete('/lapp/<int:id>')
def ta_bort(id):
    cur = db.execute('DELETE FROM lappar WHERE id = ?', (id,))
    db.commit()
    if cur.rowcount == 0:
        return {'fel': 'Finns inte'}, 404
    return '', 204
`;
const DROP = "'); DROP TABLE lappar; --";

// --- Bana 2: Receptbanken ---
const RECEPT = `${DB}db.executescript('''
CREATE TABLE recept (id INTEGER PRIMARY KEY, namn TEXT, kategori TEXT);
INSERT INTO recept (namn, kategori) VALUES
  ('Pannkakor', 'efterrätt'), ('Linssoppa', 'middag'), ('Kladdkaka', 'efterrätt');
''')
`;
const RECEPT_1 = `${RECEPT}

@app.get('/recept')
def lista():
    kategori = request.args.get('kategori', '')
    rader = db.execute('SELECT namn FROM recept WHERE kategori = ?', (kategori,)).fetchall()
    return [namn for (namn,) in rader]
`;
const RECEPT_2 = `${RECEPT_1}

@app.get('/recept/<int:id>')
def ett(id):
    rad = db.execute('SELECT namn, kategori FROM recept WHERE id = ?', (id,)).fetchone()
    if rad is None:
        return {'fel': 'Finns inte'}, 404
    return {'namn': rad[0], 'kategori': rad[1]}
`;
const RECEPT_SARBAR = `${RECEPT}

@app.get('/recept')
def lista():
    kategori = request.args.get('kategori', '')
    rader = db.execute(f"SELECT namn FROM recept WHERE kategori = '{kategori}'").fetchall()
    return [namn for (namn,) in rader]
`;
const RECEPT_TEST = `

def test_injektion_i_kategori_hittar_inget(client):
    svar = client.get('/recept', query_string={'kategori': "' OR 1=1 --"})
    assert svar.json == []
`;

// --- Bana 3: gemensamt ---
const MALL = `from flask import Flask, render_template_string, request

app = Flask(__name__)
`;

// --- Bana 3: Kommentarsfältet ---
const KOMMENTAR_POST = `KOMMENTARER = []


@app.post('/kommentar')
def ny_kommentar():
    KOMMENTARER.append(request.form['text'])
    return 'Tack!', 201
`;
const KOMMENTAR_1 = `${MALL}
SIDA = '''<h1>Kommentarer</h1>
{% for text in kommentarer %}<p>{{ text }}</p>{% endfor %}'''

${KOMMENTAR_POST}

@app.get('/kommentarer')
def kommentarer():
    return render_template_string(SIDA, kommentarer=KOMMENTARER)
`;
const KOMMENTAR_2 = `${MALL}
SIDA = '''<h1>Kommentarer</h1>
{% for k in kommentarer %}<p><b>{{ k['namn'] }}</b>: {{ k['text'] }}</p>{% endfor %}'''

KOMMENTARER = []


@app.post('/kommentar')
def ny_kommentar():
    namn = request.form.get('namn', '').strip() or 'Anonym'
    KOMMENTARER.append({'namn': namn, 'text': request.form['text']})
    return 'Tack!', 201


@app.get('/kommentarer')
def kommentarer():
    return render_template_string(SIDA, kommentarer=KOMMENTARER)
`;
const CSP = `

@app.after_request
def sakerhetsheaders(svar):
    svar.headers['Content-Security-Policy'] = "script-src 'self'"
    return svar
`;

// --- Bana 3: Profilsidan ---
const PROFILSIDA_1 = `${MALL}
PROFILER = {'ada': {'namn': 'Ada', 'bio': 'Skriver kod.', 'hemsida': 'https://ada.se'}}
SIDA = '''<h1>{{ p['namn'] }}</h1>
<p>{{ p['bio'] }}</p>
<a href="{{ p['hemsida'] }}">Hemsida</a>'''


@app.get('/profil/<anvandare>')
def profil(anvandare):
    if anvandare not in PROFILER:
        return {'fel': 'Finns inte'}, 404
    return render_template_string(SIDA, p=PROFILER[anvandare])
`;
const PROFIL_SPARA = check => `

@app.post('/profil/<anvandare>')
def spara(anvandare):
    if anvandare not in PROFILER:
        return {'fel': 'Finns inte'}, 404
    hemsida = request.form['hemsida']
${check}    PROFILER[anvandare]['bio'] = request.form['bio']
    PROFILER[anvandare]['hemsida'] = hemsida
    return 'Sparat!'
`;
const LANK_KOLL = `    if not hemsida.startswith(('https://', 'http://')):
        return {'fel': 'Länken måste börja med https://'}, 400
`;
const PROFILSIDA_2 = `${PROFILSIDA_1}${PROFIL_SPARA(LANK_KOLL)}`;
const PROFILSIDA_SARBAR = `${PROFILSIDA_1}${PROFIL_SPARA('')}`;
const PROFIL_TEST = `

def test_javascript_lank_nekas(client):
    svar = client.post('/profil/ada', data={'bio': 'Hej', 'hemsida': 'javascript:alert(1)'})
    assert svar.status_code == 400
`;

// --- Bana 3: Sökmotorn ---
const SIDOR = `SIDOR = ['Katter i Sverige', 'Hundar och katter', 'Fåglar i stan']
`;
const SOKMOTOR_1 = `${MALL}
${SIDOR}SIDA = '''<h1>Du sökte på: {{ q }}</h1>
<ul>{% for s in traffar %}<li>{{ s }}</li>{% endfor %}</ul>'''


@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    traffar = [s for s in SIDOR if q.lower() in s.lower()]
    return render_template_string(SIDA, q=q, traffar=traffar)
`;
const SOKMOTOR_2 = `from flask import Flask, render_template_string, request
from markupsafe import Markup

app = Flask(__name__)

${SIDOR}SIDA = '''<h1>{{ rubrik }}</h1>
<ul>{% for s in traffar %}<li>{{ s }}</li>{% endfor %}</ul>'''


@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    traffar = [s for s in SIDOR if q.lower() in s.lower()]
    rubrik = Markup('{} träffar för <i>{}</i>').format(len(traffar), q)
    return render_template_string(SIDA, rubrik=rubrik, traffar=traffar)
`;
const SOKMOTOR_SARBAR = `from flask import Flask, request

app = Flask(__name__)

${SIDOR}

@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    traffar = [s for s in SIDOR if q.lower() in s.lower()]
    rader = ''.join(f'<li>{s}</li>' for s in traffar)
    return f'<h1>{len(traffar)} träffar för <i>{q}</i></h1><ul>{rader}</ul>'
`;
const SOK_TEST = `

def test_sokordet_blir_text(client):
    svar = client.get('/sok', query_string={'q': '<script>alert(1)</script>'})
    assert '<script>' not in svar.text
`;

export const PROJECTS = [
  {
    id: 'proj-anmalan',
    track: 'angripare',
    title: 'Anmälan till loppet',
    reward: { emoji: '🏃', name: 'Nummerlapp' },
    summary:
      'Ett anmälningsformulär till ett motionslopp, där servern kollar allt.',
    steps: [
      {
        title: 'Åldern är ett tal',
        why: 'Formuläret i webbläsaren kan ha type="number" och min="7", men det skyddar inget. Servern kollar själv, och request.form.get med type=int ger None för allt som inte är ett tal.',
        xp: 15,
        description: 'Loppet är för alla mellan 7 och 99 år.',
        task: "Uppgift: `POST /anmal` tar emot `namn` och `alder`. Är åldern inte ett heltal 7–99 blir svaret `{'fel': …}` med 400, annars `'Ada är anmäld!'`.",
        starterCode: `${HEAD}\n# Steg 1: kolla åldern\n`,
        solution: ANMAL_1,
        hints: [
          "alder = request.form.get('alder', type=int)",
          'if alder is None or not 7 <= alder <= 99:',
          "return f'{namn} är anmäld!'",
        ],
        tests: [
          {
            description: 'Ada, 36 år',
            code: "__post('/anmal', form={'namn': 'Ada', 'alder': '36'}).text",
            expected: 'Ada är anmäld!',
          },
          {
            description: 'Fel ålder ger 400',
            code: "[__post('/anmal', form={'namn': 'X', 'alder': a}).status for a in ['6', '100', '-1', 'tio']]",
            expected: [400, 400, 400, 400],
          },
        ],
        request: {
          method: 'POST',
          path: '/anmal',
          kind: 'form',
          body: 'namn=Ada&alder=36',
        },
      },
      {
        title: 'Bara riktiga lopp',
        why: 'En allowlist med de lopp som finns. Allt annat nekas, även sådant ingen tänkt på, som "100 km" eller en tom rad.',
        xp: 15,
        description: 'Man kan springa 5 km eller 10 km.',
        task: "Uppgift: `lopp` måste finnas i `LOPP`, annars 400. Svaret blir `'Ada är anmäld till 10 km!'`.",
        solution: ANMAL_2,
        hints: [
          "LOPP = {'5 km': 150, '10 km': 200}",
          'if lopp not in LOPP:',
          "return f'{namn} är anmäld till {lopp}!'",
        ],
        tests: [
          {
            description: 'Ada springer 10 km',
            code: "__post('/anmal', form={'namn': 'Ada', 'alder': '36', 'lopp': '10 km'}).text",
            expected: 'Ada är anmäld till 10 km!',
          },
          {
            description: 'Ett lopp som inte finns ger 400',
            code: "[__post('/anmal', form={'namn': 'X', 'alder': '20', 'lopp': l}).status for l in ['100 km', '']]",
            expected: [400, 400],
          },
        ],
        request: {
          method: 'POST',
          path: '/anmal',
          kind: 'form',
          body: 'namn=Ada&alder=36&lopp=10 km',
        },
      },
      {
        title: 'Avgiften räknar servern ut',
        why: 'Avgiften kommer från LOPP och åldern, aldrig från formuläret. Skickar någon med ett fält som avgift=0 struntar servern i det.',
        xp: 20,
        description: 'Den som är under 18 betalar halva avgiften.',
        task: "Uppgift: Svara `'Ada är anmäld till 10 km. Avgift: 200 kr.'`. Under 18 år blir avgiften hälften (`// 2`). Ett fält `avgift` i formuläret ska inte spela någon roll.",
        solution: ANMAL_3,
        hints: [
          'avgift = LOPP[lopp]',
          'if alder < 18:\n    avgift = avgift // 2',
          "return f'{namn} är anmäld till {lopp}. Avgift: {avgift} kr.'",
        ],
        tests: [
          {
            description: 'Ada betalar 200 kr',
            code: "__post('/anmal', form={'namn': 'Ada', 'alder': '36', 'lopp': '10 km', 'avgift': '0'}).text",
            expected: 'Ada är anmäld till 10 km. Avgift: 200 kr.',
          },
          {
            description: 'Kim, 12 år, betalar 75 kr för 5 km',
            code: "__post('/anmal', form={'namn': 'Kim', 'alder': '12', 'lopp': '5 km'}).text",
            expected: 'Kim är anmäld till 5 km. Avgift: 75 kr.',
          },
        ],
        request: {
          method: 'POST',
          path: '/anmal',
          kind: 'form',
          body: 'namn=Ada&alder=36&lopp=10 km&avgift=0',
        },
      },
    ],
  },
  {
    id: 'proj-omrostning',
    track: 'angripare',
    title: 'Klassens omröstning',
    reward: { emoji: '🗳️', name: 'Valurna' },
    summary:
      'Klassen röstar om vad det ska bli på avslutningen – och ingen ska kunna fuska.',
    steps: [
      {
        title: 'Bara riktiga alternativ',
        why: 'Utan kontroll kan vem som helst rösta på "glass" eller på ett alternativ med tusen tecken. Med en allowlist räknas bara de tre som finns.',
        xp: 15,
        description: 'Det går att rösta på pizza, tacos eller sushi.',
        task: "Uppgift: `POST /rosta` med `val` räknar en röst i `ROSTER` och svarar `'Tack för din röst!'`. Ett val som inte finns i `ALTERNATIV` ger 400.",
        starterCode: `${HEAD}\nALTERNATIV = {'pizza', 'tacos', 'sushi'}\nROSTER = {'pizza': 0, 'tacos': 0, 'sushi': 0}\n\n# Steg 1: ta emot en röst\n`,
        solution: ROSTA_1,
        hints: [
          "val = request.form.get('val')",
          'if val not in ALTERNATIV:',
          'ROSTER[val] += 1',
        ],
        tests: [
          {
            description: 'En röst på tacos räknas',
            code: "(__post('/rosta', form={'val': 'tacos'}), ROSTER['tacos'])[1]",
            expected: 1,
            inputs: [],
          },
          {
            description: 'Glass ger 400 och räknas inte',
            code: "(__post('/rosta', form={'val': 'glass'}).status, 'glass' in ROSTER)",
            expected: [400, false],
            inputs: [],
          },
        ],
        request: {
          method: 'POST',
          path: '/rosta',
          kind: 'form',
          body: 'val=tacos',
        },
      },
      {
        title: 'Resultatet när röstningen är slut',
        why: 'Att inte länka till resultatet räcker inte – någon gissar /resultat. Servern kollar själv om röstningen är slut, varje gång.',
        xp: 15,
        description: 'Ingen ska se hur det går förrän alla röstat.',
        task: "Uppgift: Lägg till `OPPEN = True` och `GET /resultat`. Medan `OPPEN` är `True` svarar den `{'fel': 'Röstningen pågår'}` med 403, annars `ROSTER`.",
        solution: ROSTA_2,
        hints: [
          'OPPEN = True högst upp',
          "@app.get('/resultat')",
          "if OPPEN:\n    return {'fel': 'Röstningen pågår'}, 403",
        ],
        tests: [
          {
            description: 'Resultatet är hemligt medan röstningen pågår',
            code: "__get('/resultat').status",
            expected: 403,
          },
          {
            description: 'När röstningen är slut syns det',
            code: "(globals().__setitem__('OPPEN', False), __get('/resultat').json)[1]",
            expected: { pizza: 0, tacos: 0, sushi: 0 },
            inputs: [],
          },
        ],
        request: { path: '/resultat' },
      },
      {
        title: 'Ett säkerhetstest',
        why: 'Testet röstar på något som inte finns och kollar att det nekas. Rättningen kör det också mot en version utan allowlist, där fusket går igenom.',
        xp: 20,
        description: 'Sist ett test, så att kontrollen aldrig försvinner.',
        task: "Uppgift: Skriv `test_okant_val_raknas_inte(client)`. Det röstar på `'glass'` och kollar med `assert` att statuskoden är 400.",
        solution: `${ROSTA_2}${ROSTA_TEST}`,
        hints: [
          'def test_okant_val_raknas_inte(client):',
          "svar = client.post('/rosta', data={'val': 'glass'})",
          'assert svar.status_code == 400',
        ],
        tests: [
          {
            description: 'Testet går igenom för din app',
            code: '__raises(test_okant_val_raknas_inte, app.test_client())',
            expected: null,
          },
          {
            description: 'Testet stoppar en app utan allowlist',
            code: `__raises(test_okant_val_raknas_inte, __app_fran(${JSON.stringify(ROSTA_SARBAR)}).test_client())`,
            expected: 'AssertionError',
          },
        ],
      },
    ],
  },
  {
    id: 'proj-presentkort',
    track: 'angripare',
    title: 'Presentkortet',
    reward: { emoji: '🎁', name: 'Presentkort' },
    summary:
      'Ett presentkort på 500 kr som inte går att fylla på med minusköp.',
    steps: [
      {
        title: 'Handla med kortet',
        why: 'Ett minusbelopp skulle fylla på kortet i stället för att dra pengar. Därför måste beloppet vara ett heltal på minst 1 kr.',
        xp: 15,
        description: 'Kortet har 500 kr.',
        task: "Uppgift: `POST /handla` med `belopp` drar beloppet från `KORT['saldo']` och svarar `{'saldo': …}`. Ett belopp som inte är ett heltal på minst 1 ger 400.",
        starterCode: `${HEAD}\nKORT = {'saldo': 500}\n\n# Steg 1: handla\n`,
        solution: KORT_1,
        hints: [
          "belopp = request.form.get('belopp', type=int)",
          'if belopp is None or belopp < 1:',
          "KORT['saldo'] -= belopp",
        ],
        tests: [
          {
            description: 'Ett köp för 120 kr',
            code: "__post('/handla', form={'belopp': '120'}).json",
            expected: { saldo: 380 },
            inputs: [],
          },
          {
            description: 'Minus, noll och text ger 400',
            code: "[__post('/handla', form={'belopp': b}).status for b in ['-100', '0', 'mycket']]",
            expected: [400, 400, 400],
            inputs: [],
          },
        ],
        request: {
          method: 'POST',
          path: '/handla',
          kind: 'form',
          body: 'belopp=120',
        },
      },
      {
        title: 'Inte mer än det som finns',
        why: 'Ett saldo får aldrig bli negativt. Kollen görs innan något dras, så att ett nekat köp inte ändrar något.',
        xp: 15,
        description: 'Man kan inte handla för mer än saldot.',
        task: "Uppgift: Är beloppet större än saldot blir svaret `{'fel': 'För lite pengar på kortet'}` med 400, och saldot ändras inte.",
        solution: KORT_2,
        hints: [
          "if belopp > KORT['saldo']:",
          "return {'fel': 'För lite pengar på kortet'}, 400",
          'Kolla innan du drar pengarna.',
        ],
        tests: [
          {
            description: '600 kr ger 400',
            code: "__post('/handla', form={'belopp': '600'}).status",
            expected: 400,
            inputs: [],
          },
          {
            description: 'Saldot är kvar efter ett nekat köp',
            code: "(__post('/handla', form={'belopp': '600'}), KORT['saldo'])[1]",
            expected: 500,
            inputs: [],
          },
          {
            description: 'Exakt 500 kr går',
            code: "__post('/handla', form={'belopp': '500'}).json",
            expected: { saldo: 0 },
            inputs: [],
          },
        ],
        request: {
          method: 'POST',
          path: '/handla',
          kind: 'form',
          body: 'belopp=600',
        },
      },
      {
        title: 'Ett säkerhetstest',
        why: 'Testet gör det en fuskare skulle göra: handlar för minus 100 kr. Rättningen kör det också mot en version utan kontroll, där kortet fylls på.',
        xp: 20,
        description: 'Sist ett test mot minusköp.',
        task: "Uppgift: Skriv `test_minusbelopp_ger_inga_pengar(client)`. Det handlar för `'-100'` och kollar med `assert` att statuskoden är 400.",
        solution: `${KORT_2}${KORT_TEST}`,
        hints: [
          'def test_minusbelopp_ger_inga_pengar(client):',
          "svar = client.post('/handla', data={'belopp': '-100'})",
          'assert svar.status_code == 400',
        ],
        tests: [
          {
            description: 'Testet går igenom för din app',
            code: '__raises(test_minusbelopp_ger_inga_pengar, app.test_client())',
            expected: null,
            inputs: [],
          },
          {
            description: 'Testet stoppar en app utan kontroll',
            code: `__raises(test_minusbelopp_ger_inga_pengar, __app_fran(${JSON.stringify(KORT_SARBAR)}).test_client())`,
            expected: 'AssertionError',
          },
        ],
      },
    ],
  },
  {
    id: 'proj-bibliotek',
    track: 'injektion',
    title: 'Bibliotekets sök',
    reward: { emoji: '📚', name: 'Lånekort' },
    summary: 'En sökning i bibliotekets böcker, säker från första raden.',
    steps: [
      {
        title: 'Sök på titel',
        why: 'Värdet skickas med ? och procenttecknen ligger i värdet. Då kan sökningen innehålla vilka tecken som helst, även citattecken.',
        xp: 15,
        description: 'Biblioteket har tre böcker i databasen.',
        task: 'Uppgift: `GET /sok?q=` svarar med en lista med titlarna som innehåller `q`. Använd `LIKE ?`.',
        starterCode: `${BIBLIOTEK}\n# Steg 1: sök på titel\n`,
        solution: BIB_1,
        hints: [
          "q = request.args.get('q', '')",
          "'SELECT titel FROM bocker WHERE titel LIKE ?', (f'%{q}%',)",
          'return [titel for (titel,) in rader]',
        ],
        tests: [
          {
            description: 'Sökning på mio',
            code: "__get('/sok?q=mio').json",
            expected: ['Mio, min Mio'],
          },
          {
            description: 'Ett angrepp hittar inget',
            code: "__get('/sok?q=%27%20OR%201%3D1%20--').json",
            expected: [],
          },
        ],
        request: { path: '/sok?q=mio' },
      },
      {
        title: 'Sök på författare också',
        why: 'Två ? fylls i tur och ordning från tupeln. Samma värde kan skickas två gånger.',
        xp: 15,
        description: 'Den som söker på Lindgren vill se hennes böcker.',
        task: 'Uppgift: Sökningen ska träffa både titel och författare: `WHERE titel LIKE ? OR forfattare LIKE ?`.',
        solution: BIB_2,
        hints: [
          'OR forfattare LIKE ?',
          "(f'%{q}%', f'%{q}%')",
          'Två ? behöver två värden.',
        ],
        tests: [
          {
            description: 'Lindgren ger två böcker',
            code: "__get('/sok?q=lindgren').json",
            expected: ['Mio, min Mio', 'Ronja Rövardotter'],
          },
          {
            description: 'Mumin hittas på titeln',
            code: "__get('/sok?q=mumin').json",
            expected: ['Muminpappans memoarer'],
          },
        ],
        request: { path: '/sok?q=lindgren' },
      },
      {
        title: 'Sortera säkert',
        why: 'Kolumnnamn kan inte skickas med ?. En allowlist gör att bara titel och forfattare kan hamna i ORDER BY.',
        xp: 20,
        description: 'Listan ska kunna sorteras.',
        task: "Uppgift: `?sortera=` får vara `titel` (standard) eller `forfattare`. Allt annat ger 400 med `{'fel': …}`.",
        solution: BIB_3,
        hints: [
          "SORTERING = {'titel', 'forfattare'}",
          'if sortera not in SORTERING:',
          "f'… ORDER BY {sortera}' – efter kontrollen",
        ],
        tests: [
          {
            description: 'Sorterat på författare',
            code: "__get('/sok?q=&sortera=forfattare').json",
            expected: [
              'Mio, min Mio',
              'Ronja Rövardotter',
              'Muminpappans memoarer',
            ],
          },
          {
            description: 'Sorterat på titel',
            code: "__get('/sok').json",
            expected: [
              'Mio, min Mio',
              'Muminpappans memoarer',
              'Ronja Rövardotter',
            ],
          },
          {
            description: 'Annan sortering ger 400',
            code: "__get('/sok?sortera=titel%20DESC').status",
            expected: 400,
          },
        ],
        request: { path: '/sok?sortera=forfattare' },
      },
    ],
  },
  {
    id: 'proj-anslag',
    track: 'injektion',
    title: 'Anslagstavlan',
    reward: { emoji: '📌', name: 'Häftstift' },
    summary:
      'En anslagstavla där vem som helst sätter upp lappar – och ingen lapp kan förstöra databasen.',
    steps: [
      {
        title: 'Sätt upp en lapp',
        why: 'INSERT är lika farligt som SELECT med en f-sträng. Med ? sparas texten som den är, vad den än innehåller.',
        xp: 15,
        description: 'En lapp är bara en text.',
        task: "Uppgift: `POST /lapp` med `text` sparar lappen med `INSERT … VALUES (?)` och svarar `{'id': …}` med 201.",
        starterCode: `${TAVLA}\n# Steg 1: spara en lapp\n`,
        solution: TAVLA_1,
        hints: [
          "text = request.form.get('text', '')",
          "db.execute('INSERT INTO lappar (text) VALUES (?)', (text,))",
          "return {'id': cur.lastrowid}, 201",
        ],
        tests: [
          {
            description: 'Första lappen får id 1',
            code: "__post('/lapp', form={'text': 'Cykel säljes'}).json",
            expected: { id: 1 },
            inputs: [],
          },
          {
            description: 'Lappen finns i tabellen',
            code: "(__post('/lapp', form={'text': 'Kattvakt sökes'}), [t for (t,) in db.execute('SELECT text FROM lappar')])[1]",
            expected: ['Kattvakt sökes'],
            inputs: [],
          },
        ],
        request: {
          method: 'POST',
          path: '/lapp',
          kind: 'form',
          body: 'text=Cykel säljes',
        },
      },
      {
        title: 'Läs alla lappar',
        why: 'En lapp med SQL i texten är bara en text som ser konstig ut. Tabellen finns kvar, eftersom texten aldrig blev SQL.',
        xp: 15,
        description: 'Nu ska lapparna synas.',
        task: `Uppgift: \`GET /lappar\` svarar med en lista med alla texter, äldst först. En lapp med texten \`${DROP}\` ska sparas och visas som vanlig text.`,
        solution: TAVLA_2,
        hints: [
          "@app.get('/lappar')",
          "'SELECT text FROM lappar ORDER BY id'",
          'return [text for (text,) in rader]',
        ],
        tests: [
          {
            description: 'Två lappar i ordning',
            code: "(__post('/lapp', form={'text': 'A'}), __post('/lapp', form={'text': 'B'}), __get('/lappar').json)[-1]",
            expected: ['A', 'B'],
            inputs: [],
          },
          {
            description: 'SQL i en lapp är bara text',
            code: `(__post('/lapp', form={'text': ${JSON.stringify(DROP)}}), __get('/lappar').json)[-1]`,
            expected: [DROP],
            inputs: [],
          },
        ],
        request: { path: '/lappar' },
      },
      {
        title: 'Ta ner en lapp',
        why: '<int:id> släpper bara in tal i routen, och ? gör att id:t aldrig blir SQL. rowcount säger om någon lapp fanns.',
        xp: 20,
        description: 'Gamla lappar ska kunna tas bort.',
        task: "Uppgift: `DELETE /lapp/<int:id>` tar bort lappen och svarar `''` med 204, eller `{'fel': 'Finns inte'}` med 404.",
        solution: TAVLA_3,
        hints: [
          "@app.delete('/lapp/<int:id>')",
          "db.execute('DELETE FROM lappar WHERE id = ?', (id,))",
          'if cur.rowcount == 0: … 404',
        ],
        tests: [
          {
            description: 'Lapp 1 tas bort',
            code: "(__post('/lapp', form={'text': 'A'}), __delete('/lapp/1').status, __get('/lappar').json)[1:]",
            expected: [204, []],
            inputs: [],
          },
          {
            description: 'En lapp som inte finns ger 404',
            code: "__delete('/lapp/9').status",
            expected: 404,
            inputs: [],
          },
        ],
        request: { method: 'DELETE', path: '/lapp/1' },
      },
    ],
  },
  {
    id: 'proj-recept',
    track: 'injektion',
    title: 'Receptbanken',
    reward: { emoji: '🍲', name: 'Grytlapp' },
    summary:
      'Recept per kategori, med ett säkerhetstest som vakar över sökningen.',
    steps: [
      {
        title: 'Recept per kategori',
        why: 'Kategorin kommer från adressen och är alltså input. Med = ? jämförs den som text och kan aldrig ändra frågan.',
        xp: 15,
        description: 'Receptbanken har middagar och efterrätter.',
        task: 'Uppgift: `GET /recept?kategori=` svarar med namnen på recepten i kategorin. Använd `WHERE kategori = ?`.',
        starterCode: `${RECEPT}\n# Steg 1: recept per kategori\n`,
        solution: RECEPT_1,
        hints: [
          "kategori = request.args.get('kategori', '')",
          "'SELECT namn FROM recept WHERE kategori = ?', (kategori,)",
          'return [namn for (namn,) in rader]',
        ],
        tests: [
          {
            description: 'Efterrätterna',
            code: "__get('/recept?kategori=efterr%C3%A4tt').json",
            expected: ['Pannkakor', 'Kladdkaka'],
          },
          {
            description: 'Ett angrepp hittar inget',
            code: "__get('/recept?kategori=%27%20OR%201%3D1%20--').json",
            expected: [],
          },
        ],
        request: { path: '/recept?kategori=middag' },
      },
      {
        title: 'Ett recept',
        why: 'Ett id från adressen görs om till ett tal av <int:id> och skickas med ?. Två skydd, och 404 för det som inte finns.',
        xp: 15,
        description: 'Varje recept har en egen adress.',
        task: "Uppgift: `GET /recept/<int:id>` svarar `{'namn': …, 'kategori': …}`, eller 404.",
        solution: RECEPT_2,
        hints: [
          "@app.get('/recept/<int:id>')",
          "'SELECT namn, kategori FROM recept WHERE id = ?', (id,)",
          "if rad is None:\n    return {'fel': 'Finns inte'}, 404",
        ],
        tests: [
          {
            description: 'Linssoppa',
            code: "__get('/recept/2').json",
            expected: { namn: 'Linssoppa', kategori: 'middag' },
          },
          {
            description: 'Recept 9 ger 404',
            code: "__get('/recept/9').status",
            expected: 404,
          },
        ],
        request: { path: '/recept/2' },
      },
      {
        title: 'Ett säkerhetstest',
        why: 'Testet söker med ett angrepp och kollar att svaret är tomt. Rättningen kör det också mot en version med f-sträng, där alla recept läcker.',
        xp: 20,
        description: 'Sist ett test som vakar över sökningen.',
        task: "Uppgift: Skriv `test_injektion_i_kategori_hittar_inget(client)`. Det söker med kategorin `' OR 1=1 --` och kollar med `assert` att `svar.json` är `[]`.",
        solution: `${RECEPT_2}${RECEPT_TEST}`,
        hints: [
          'def test_injektion_i_kategori_hittar_inget(client):',
          "svar = client.get('/recept', query_string={'kategori': \"' OR 1=1 --\"})",
          'assert svar.json == []',
        ],
        tests: [
          {
            description: 'Testet går igenom för din app',
            code: '__raises(test_injektion_i_kategori_hittar_inget, app.test_client())',
            expected: null,
          },
          {
            description: 'Testet stoppar en app med f-sträng',
            code: `__raises(test_injektion_i_kategori_hittar_inget, __app_fran(${JSON.stringify(RECEPT_SARBAR)}).test_client())`,
            expected: 'AssertionError',
          },
        ],
      },
    ],
  },
  {
    id: 'proj-kommentarer',
    track: 'xss',
    title: 'Kommentarsfältet',
    reward: { emoji: '💬', name: 'Pratbubbla' },
    summary:
      'Kommentarer under en artikel – med mallar och ett skyddsnät i webbläsaren.',
    steps: [
      {
        title: 'Kommentarer i en mall',
        why: 'Mallen escapar allt i {{ }}, så en kommentar med HTML visas som text. Med en f-sträng hade det räckt med en enda glömd escape.',
        xp: 15,
        description: 'Läsarna kan skriva kommentarer.',
        task: 'Uppgift: `POST /kommentar` sparar `text` i `KOMMENTARER`. `GET /kommentarer` visar dem med en mall, en `<p>` per kommentar.',
        starterCode: `${MALL}\n# Steg 1: kommentarer i en mall\n`,
        solution: KOMMENTAR_1,
        hints: [
          "KOMMENTARER.append(request.form['text'])",
          "SIDA = '''<h1>Kommentarer</h1>\n{% for text in kommentarer %}<p>{{ text }}</p>{% endfor %}'''",
          'return render_template_string(SIDA, kommentarer=KOMMENTARER)',
        ],
        tests: [
          {
            description: 'En kommentar syns',
            code: "(__post('/kommentar', form={'text': 'Bra skrivet!'}), '<p>Bra skrivet!</p>' in __get('/kommentarer').text)[1]",
            expected: true,
            inputs: [],
          },
          {
            description: 'HTML i en kommentar blir text',
            code: "(__post('/kommentar', form={'text': '<b>fet</b>'}), '&lt;b&gt;fet&lt;/b&gt;' in __get('/kommentarer').text)[1]",
            expected: true,
            inputs: [],
          },
        ],
        request: {
          method: 'POST',
          path: '/kommentar',
          kind: 'form',
          body: 'text=<b>fet</b>',
        },
      },
      {
        title: 'Namn också',
        why: 'Namnet är också input och escapas likadant. Den egna <b> runt namnet står i mallen, så den är din HTML och blir fet.',
        xp: 15,
        description: 'Varje kommentar får ett namn.',
        task: "Uppgift: Spara en dictionary med `namn` och `text` per kommentar. Tomt namn blir `'Anonym'`. Visa `<p><b>namn</b>: text</p>`.",
        solution: KOMMENTAR_2,
        hints: [
          "namn = request.form.get('namn', '').strip() or 'Anonym'",
          "KOMMENTARER.append({'namn': namn, 'text': request.form['text']})",
          "<p><b>{{ k['namn'] }}</b>: {{ k['text'] }}</p>",
        ],
        tests: [
          {
            description: 'Kim skriver en kommentar',
            code: "(__post('/kommentar', form={'namn': 'Kim', 'text': 'Hej'}), '<p><b>Kim</b>: Hej</p>' in __get('/kommentarer').text)[1]",
            expected: true,
            inputs: [],
          },
          {
            description: 'Utan namn blir det Anonym',
            code: "(__post('/kommentar', form={'text': 'Hej'}), '<b>Anonym</b>' in __get('/kommentarer').text)[1]",
            expected: true,
            inputs: [],
          },
          {
            description: 'Ett skript i namnet blir text',
            code: "(__post('/kommentar', form={'namn': '<script>x</script>', 'text': 'Hej'}), '<script>' in __get('/kommentarer').text)[1]",
            expected: false,
            inputs: [],
          },
        ],
        request: { path: '/kommentarer' },
      },
      {
        title: 'Ett skyddsnät: CSP',
        why: "Content-Security-Policy talar om för webbläsaren vilka skript den får köra. Med script-src 'self' körs bara skript från egna filer, aldrig ett <script> mitt i sidan. Slinker en XSS igenom ändå gör den ingen skada.",
        xp: 20,
        description: 'Sist en header som skyddar om något missas.',
        task: "Uppgift: Lägg till en funktion med `@app.after_request` som sätter headern `Content-Security-Policy` till `script-src 'self'` på varje svar.",
        solution: `${KOMMENTAR_2}${CSP}`,
        hints: [
          '@app.after_request\ndef sakerhetsheaders(svar):',
          "svar.headers['Content-Security-Policy'] = \"script-src 'self'\"",
          'return svar',
        ],
        tests: [
          {
            description: 'Kommentarssidan har headern',
            code: "app.test_client().get('/kommentarer').headers.get('Content-Security-Policy')",
            expected: "script-src 'self'",
          },
          {
            description: 'Alla svar har den, även POST',
            code: "app.test_client().post('/kommentar', data={'text': 'x'}).headers.get('Content-Security-Policy')",
            expected: "script-src 'self'",
            inputs: [],
          },
        ],
        request: { path: '/kommentarer' },
      },
    ],
  },
  {
    id: 'proj-profilsida',
    track: 'xss',
    title: 'Profilsidan',
    reward: { emoji: '🙋', name: 'Namnskylt' },
    summary: 'En profil med bio och hemsida, där ingen länk kan köra kod.',
    steps: [
      {
        title: 'Visa profilen',
        why: 'Allt i profilen kommer från användaren och skrivs ut med {{ }}. Även länken i href escapas, så den kan inte ta sig ut ur attributet.',
        xp: 15,
        description: 'Varje användare har en profilsida.',
        task: 'Uppgift: `GET /profil/<anvandare>` visar namn, bio och en länk till hemsidan med en mall, eller 404 om användaren inte finns.',
        starterCode: `${MALL}\nPROFILER = {'ada': {'namn': 'Ada', 'bio': 'Skriver kod.', 'hemsida': 'https://ada.se'}}\n\n# Steg 1: visa profilen\n`,
        solution: PROFILSIDA_1,
        hints: [
          "@app.get('/profil/<anvandare>')",
          "<h1>{{ p['namn'] }}</h1> och <a href=\"{{ p['hemsida'] }}\">Hemsida</a>",
          'return render_template_string(SIDA, p=PROFILER[anvandare])',
        ],
        tests: [
          {
            description: 'Adas profil',
            code: "(lambda t: '<h1>Ada</h1>' in t and 'href=\"https://ada.se\"' in t)(__get('/profil/ada').text)",
            expected: true,
          },
          {
            description: 'Okänd användare ger 404',
            code: "__get('/profil/bo').status",
            expected: 404,
          },
        ],
        request: { path: '/profil/ada' },
      },
      {
        title: 'Ändra profilen',
        why: 'Escape stoppar taggar men inte javascript:-länkar. Därför en allowlist för hur länken får börja, och kollen görs innan något sparas.',
        xp: 20,
        description: 'Nu ska man kunna ändra sin bio och hemsida.',
        task: 'Uppgift: `POST /profil/<anvandare>` sparar `bio` och `hemsida`. En hemsida som inte börjar med `https://` eller `http://` ger 400, och då sparas ingenting.',
        solution: PROFILSIDA_2,
        hints: [
          "@app.post('/profil/<anvandare>')",
          "if not hemsida.startswith(('https://', 'http://')):",
          'Kolla länken innan du sparar bion.',
        ],
        tests: [
          {
            description: 'En ny bio och hemsida',
            code: "(__post('/profil/ada', form={'bio': 'Älskar <3 Python', 'hemsida': 'https://ada.dev'}), __get('/profil/ada').text)[1]",
            expected:
              '<h1>Ada</h1>\n<p>Älskar &lt;3 Python</p>\n<a href="https://ada.dev">Hemsida</a>',
            inputs: [],
          },
          {
            description: 'javascript: ger 400 och sparar inget',
            code: "(__post('/profil/ada', form={'bio': 'Hackad', 'hemsida': 'javascript:alert(1)'}).status, 'Hackad' in __get('/profil/ada').text)",
            expected: [400, false],
            inputs: [],
          },
        ],
        request: {
          method: 'POST',
          path: '/profil/ada',
          kind: 'form',
          body: 'bio=Hej&hemsida=javascript:alert(1)',
        },
      },
      {
        title: 'Ett säkerhetstest',
        why: 'Testet försöker spara en javascript:-länk och kollar att den nekas. Rättningen kör det också mot en version utan kontrollen.',
        xp: 20,
        description: 'Sist ett test för länken.',
        task: "Uppgift: Skriv `test_javascript_lank_nekas(client)`. Det sparar `hemsida` `'javascript:alert(1)'` för `ada` och kollar med `assert` att statuskoden är 400.",
        solution: `${PROFILSIDA_2}${PROFIL_TEST}`,
        hints: [
          'def test_javascript_lank_nekas(client):',
          "svar = client.post('/profil/ada', data={'bio': 'Hej', 'hemsida': 'javascript:alert(1)'})",
          'assert svar.status_code == 400',
        ],
        tests: [
          {
            description: 'Testet går igenom för din app',
            code: '__raises(test_javascript_lank_nekas, app.test_client())',
            expected: null,
          },
          {
            description: 'Testet stoppar en app utan kontroll',
            code: `__raises(test_javascript_lank_nekas, __app_fran(${JSON.stringify(PROFILSIDA_SARBAR)}).test_client())`,
            expected: 'AssertionError',
          },
        ],
      },
    ],
  },
  {
    id: 'proj-sokmotor',
    track: 'xss',
    title: 'Sökmotorn',
    reward: { emoji: '🔍', name: 'Sökglas' },
    summary: 'En liten sökmotor som visar sökordet – som text, aldrig som kod.',
    steps: [
      {
        title: 'Sök bland sidorna',
        why: 'Sökordet visas i rubriken, och det är där reflected XSS brukar sitta. I en mall escapas det automatiskt.',
        xp: 15,
        description: 'Sökmotorn har tre sidor.',
        task: 'Uppgift: `GET /sok?q=` visar `<h1>Du sökte på: …</h1>` och en `<li>` per sida i `SIDOR` som innehåller sökordet (oavsett stora och små bokstäver). Använd en mall.',
        starterCode: `${MALL}\n${SIDOR}\n# Steg 1: sök\n`,
        solution: SOKMOTOR_1,
        hints: [
          'traffar = [s for s in SIDOR if q.lower() in s.lower()]',
          "SIDA = '''<h1>Du sökte på: {{ q }}</h1>\n<ul>{% for s in traffar %}<li>{{ s }}</li>{% endfor %}</ul>'''",
          'return render_template_string(SIDA, q=q, traffar=traffar)',
        ],
        tests: [
          {
            description: 'Katter ger två träffar',
            code: "__get('/sok?q=katter').text.count('<li>')",
            expected: 2,
          },
          {
            description: 'Sökordet blir text',
            code: "'<script>' in __get('/sok?q=%3Cscript%3Ex%3C/script%3E').text",
            expected: false,
          },
        ],
        request: { path: '/sok?q=katter' },
      },
      {
        title: 'En snyggare rubrik',
        why: 'Markup(…).format(…) blandar din egen HTML med input: <i> blir kursiv, men sökordet escapas. Med en f-sträng i Markup hade sökordet blivit HTML.',
        xp: 20,
        description:
          'Rubriken ska säga hur många träffar det blev, med sökordet kursivt.',
        task: "Uppgift: Rubriken blir `'2 träffar för <i>katter</i>'`. Bygg den med `Markup('{} träffar för <i>{}</i>').format(…)` och skicka den till mallen som `rubrik`.",
        solution: SOKMOTOR_2,
        hints: [
          'from markupsafe import Markup',
          "rubrik = Markup('{} träffar för <i>{}</i>').format(len(traffar), q)",
          '<h1>{{ rubrik }}</h1>',
        ],
        tests: [
          {
            description: 'Rubriken med kursivt sökord',
            code: "'<h1>2 träffar för <i>katter</i></h1>' in __get('/sok?q=katter').text",
            expected: true,
          },
          {
            description: 'Sökordet blir fortfarande text',
            code: "'<h1>0 träffar för <i>&lt;b&gt;</i></h1>' in __get('/sok?q=%3Cb%3E').text",
            expected: true,
          },
        ],
        sourceChecks: [
          {
            description: 'Ingen f-sträng i Markup',
            pattern: /Markup\(\s*f["']/,
            forbidden: true,
          },
        ],
        request: { path: '/sok?q=katter' },
      },
      {
        title: 'Ett säkerhetstest',
        why: 'Testet söker på ett skript och kollar att det inte står i sidan. Rättningen kör det också mot en version byggd med f-strängar.',
        xp: 20,
        description: 'Sist ett test för sökordet.',
        task: "Uppgift: Skriv `test_sokordet_blir_text(client)`. Det söker på `<script>alert(1)</script>` och kollar med `assert` att `'<script>'` inte finns i `svar.text`.",
        solution: `${SOKMOTOR_2}${SOK_TEST}`,
        hints: [
          'def test_sokordet_blir_text(client):',
          "svar = client.get('/sok', query_string={'q': '<script>alert(1)</script>'})",
          "assert '<script>' not in svar.text",
        ],
        tests: [
          {
            description: 'Testet går igenom för din app',
            code: '__raises(test_sokordet_blir_text, app.test_client())',
            expected: null,
          },
          {
            description: 'Testet stoppar en app med f-strängar',
            code: `__raises(test_sokordet_blir_text, __app_fran(${JSON.stringify(SOKMOTOR_SARBAR)}).test_client())`,
            expected: 'AssertionError',
          },
        ],
      },
    ],
  },
];

export const PROJECT_STEPS = projectSteps(PROJECTS, text => `# ${text}`);
