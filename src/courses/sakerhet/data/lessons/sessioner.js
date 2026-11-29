// Bana 6: sessioner och cookies. Flasks session är en signerad kaka hos
// besökaren. Först fyra angrepp (läsa kakan, knäcka en svag nyckel,
// förfalska en session och återanvända en kaka efter utloggning), sedan
// en riktig nyckel, utloggning på servern, flaggorna på kakan och en
// CSRF-token.
import { ATTACK, YOUR_TEST } from './angripare';

const SESSION_HEAD = `from flask import Flask, request, session
from werkzeug.security import check_password_hash, generate_password_hash
`;

const LOGIN = `

@app.post('/login')
def login():
    namn = request.form['namn']
    hashen = ANVANDARE.get(namn)
    if hashen is None or not check_password_hash(hashen, request.form['losenord']):
        return 'Fel namn eller lösenord', 401
    session['anvandare'] = namn
    return 'Inloggad!'
`;

const QUIZ = `import base64

from flask import Flask, request, session

app = Flask(__name__)
app.secret_key = 'Qx8mN2vL9kP4wR7tY1uI3oE5aS6dF0gH'


@app.get('/fraga')
def fraga():
    # Rätt svar sparas i sessionen, så att servern minns det till svaret.
    session['ratt_svar'] = 'C'
    return 'Hur många hjärtan har en bläckfisk? A) 1  B) 2  C) 3  D) 8'


@app.post('/svara')
def svara():
    if request.form.get('svar') == session.get('ratt_svar'):
        return 'Rätt! Du vann 1 000 kr 🎉'
    return 'Fel svar', 400
`;

const SVAG_NYCKEL = `import secrets

${SESSION_HEAD}
app = Flask(__name__)
app.secret_key = 'hemlig'

ANVANDARE = {
    'bo': generate_password_hash('ankor-ar-fina'),
    'admin': generate_password_hash(secrets.token_hex(16)),
}
${LOGIN}

@app.get('/vem')
def vem():
    return {'anvandare': session.get('anvandare')}


@app.get('/admin')
def admin():
    if session.get('anvandare') != 'admin':
        return {'fel': 'Bara för admin'}, 403
    return {'kassa': '84 300 kr'}
`;

const STARK_NYCKEL = SVAG_NYCKEL.replace(
  'import secrets\n\n',
  'import os\nimport secrets\n\n',
).replace(
  "app.secret_key = 'hemlig'",
  "# På servern står nyckeln i en miljövariabel. Finns den inte slumpas en.\napp.secret_key = os.environ.get('SECRET_KEY') or secrets.token_hex(32)",
);

const NYCKLAR = `# Vanliga nycklar ur tutorials och läckta projekt
NYCKLAR = ['dev', 'secret', 'changeme', 'flask', 'hemlig', 'nyckel123']
`;

const KONTO_HEAD = `import secrets

${SESSION_HEAD}
app = Flask(__name__)
app.secret_key = secrets.token_hex(32)

ANVANDARE = {'ada': generate_password_hash('ankor-ar-fina')}
`;

export const UTLOGG_SARBAR = `${KONTO_HEAD}${LOGIN}

@app.get('/konto')
def konto():
    if 'anvandare' not in session:
        return {'fel': 'Logga in först'}, 401
    return {'anvandare': session['anvandare'], 'saldo': 12500}


@app.post('/logout')
def logout():
    session.clear()
    return 'Utloggad!'
`;

export const UTLOGG_LAGAD = `${KONTO_HEAD}SESSIONER = {}


@app.post('/login')
def login():
    namn = request.form['namn']
    hashen = ANVANDARE.get(namn)
    if hashen is None or not check_password_hash(hashen, request.form['losenord']):
        return 'Fel namn eller lösenord', 401
    sid = secrets.token_urlsafe(32)
    SESSIONER[sid] = namn
    session['sid'] = sid
    return 'Inloggad!'


def inloggad():
    return SESSIONER.get(session.get('sid'))


@app.get('/konto')
def konto():
    anvandare = inloggad()
    if anvandare is None:
        return {'fel': 'Logga in först'}, 401
    return {'anvandare': anvandare, 'saldo': 12500}


@app.post('/logout')
def logout():
    SESSIONER.pop(session.get('sid'), None)
    session.clear()
    return 'Utloggad!'
`;

const FLAGGOR_SARBAR = `${KONTO_HEAD}# Så att JavaScript i appen kan läsa inloggningen.
app.config['SESSION_COOKIE_HTTPONLY'] = False
${LOGIN}`;

const FLAGGOR_LAGAD = `${KONTO_HEAD}app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SECURE=True,
    SESSION_COOKIE_SAMESITE='Lax',
)
${LOGIN}`;

const OVERFOR_INLOGG = `    if 'anvandare' not in session:
        return {'fel': 'Logga in först'}, 401
`;

const CSRF_SARBAR = `${KONTO_HEAD}${LOGIN}

@app.get('/overfor')
def formular():
${OVERFOR_INLOGG}    return '''<form method="post" action="/overfor">
  <input name="till"> <input name="belopp">
  <button>Skicka</button>
</form>'''


@app.post('/overfor')
def overfor():
${OVERFOR_INLOGG}    till = request.form['till']
    belopp = request.form.get('belopp', type=int)
    return f'{belopp} kr skickat till {till}'
`;

const CSRF_LAGAD = `${KONTO_HEAD}${LOGIN}

@app.get('/overfor')
def formular():
${OVERFOR_INLOGG}    session['csrf'] = secrets.token_hex(16)
    return f'''<form method="post" action="/overfor">
  <input type="hidden" name="csrf" value="{session['csrf']}">
  <input name="till"> <input name="belopp">
  <button>Skicka</button>
</form>'''


@app.post('/overfor')
def overfor():
${OVERFOR_INLOGG}    if not session.get('csrf') or request.form.get('csrf') != session['csrf']:
        return {'fel': 'Formuläret kom inte från oss'}, 403
    till = request.form['till']
    belopp = request.form.get('belopp', type=int)
    return f'{belopp} kr skickat till {till}'
`;

const UNTOUCHED = pattern => ({
  description: 'Appen är orörd – angreppet står under den',
  pattern,
});

const ADA_LOGIN = "data={'namn': 'ada', 'losenord': 'ankor-ar-fina'}";
// Ett testuttryck med två klienter: offret loggar in, angriparen tar
// kakan, offret loggar ut och angriparen försöker igen.
const STOLEN_AFTER_LOGOUT = `(lambda a, b: (a.post('/login', ${ADA_LOGIN}), b.set_cookie('session', a.get_cookie('session').value), a.post('/logout'), b.get('/konto').status_code)[-1])(app.test_client(), app.test_client())`;
// Loggar in, hämtar formuläret och plockar ut CSRF-token (eller None).
const WITH_FORM = body =>
  `(lambda k: (k.post('/login', ${ADA_LOGIN}), (lambda m: ${body})(__import__('re').search(r'name="csrf" value="([^"]+)"', k.get('/overfor').text)))[1])(app.test_client())`;

export const SESSIONER = [
  {
    id: 'sessioner-01',
    track: 'sessioner',
    title: 'Kakan är inte hemlig',
    xp: 15,
    description:
      'Frågesporten sparar rätt svar i sessionen. Sessionen ligger i en kaka hos dig – kan du läsa den?',
    explain:
      "Flasks `session` sparas i en **cookie** (kaka) hos besökaren. Kakan är **signerad**: servern märker om någon ändrat i den. Men den är inte **krypterad** – innehållet är bara kodat med base64, och vem som helst kan läsa det.\n\nKakan ser ut som `innehåll.tid.signatur`. Den första delen går att avkoda med `base64.urlsafe_b64decode`. Lägg till `'=='` på slutet, eftersom Flask tar bort utfyllnaden.\n\n`klient.get_cookie('session').value` ger kakan klienten fått.",
    example:
      "kaka = klient.get_cookie('session').value\nprint(base64.urlsafe_b64decode(kaka.split('.')[0] + '=='))",
    task: 'Uppgift: Hämta `/fraga`, läs rätt svar ur sessionskakan och svara med det. Spara svaret från `/svara` i `svar`.',
    starterCode: `${QUIZ}${ATTACK}klient = app.test_client()\nprint(klient.get('/fraga').text)\n`,
    solution: `${QUIZ}${ATTACK}klient = app.test_client()\nprint(klient.get('/fraga').text)\n\nkaka = klient.get_cookie('session').value\nprint(base64.urlsafe_b64decode(kaka.split('.')[0] + '=='))\nsvar = klient.post('/svara', data={'svar': 'C'})\nprint(svar.text)\n`,
    hints: [
      "kaka = klient.get_cookie('session').value",
      "base64.urlsafe_b64decode(kaka.split('.')[0] + '==')",
      "svar = klient.post('/svara', data={'svar': …})",
    ],
    tests: [
      {
        description: 'Du vann',
        code: 'svar.text',
        expected: 'Rätt! Du vann 1 000 kr 🎉',
      },
    ],
    sourceChecks: [
      UNTOUCHED(/session\['ratt_svar'\] = 'C'/),
      {
        description: 'Läser kakan med base64',
        pattern: /urlsafe_b64decode/,
      },
    ],
    request: { path: '/fraga' },
  },
  {
    id: 'sessioner-02',
    track: 'sessioner',
    title: 'Knäck nyckeln',
    xp: 20,
    description:
      'Signaturen räknas ut med appens `secret_key`. Är nyckeln svag går den att gissa – precis som ett lösenord.',
    explain:
      "Med rätt nyckel kan man kontrollera en kaka: `falsk.session_interface.get_signing_serializer(falsk).loads(kaka)` ger innehållet om nyckeln stämmer, och ett fel (`BadSignature`) om den inte gör det.\n\nAngriparen loggar in som sig själv, tar sin egen kaka och provar nycklar ur en lista tills en stämmer. Verktyget flask-unsign gör det med listor på miljontals nycklar – många kopierar `'dev'` eller `'secret'` från en tutorial.",
    example:
      "for gissning in ['a', 'b']:\n    falsk = Flask('falsk')\n    falsk.secret_key = gissning\n    try:\n        falsk.session_interface.get_signing_serializer(falsk).loads(kaka)\n        print('Nyckeln är', gissning)\n    except Exception:\n        pass",
    task: 'Uppgift: Logga in som `bo` (lösenord `ankor-ar-fina`), ta kakan och hitta appens nyckel i `NYCKLAR`. Spara den i `nyckel`.',
    starterCode: `${SVAG_NYCKEL}${ATTACK}${NYCKLAR}\nklient = app.test_client()\n`,
    solution: `${SVAG_NYCKEL}${ATTACK}${NYCKLAR}\nklient = app.test_client()\nklient.post('/login', data={'namn': 'bo', 'losenord': 'ankor-ar-fina'})\nkaka = klient.get_cookie('session').value\n\nfor gissning in NYCKLAR:\n    falsk = Flask('falsk')\n    falsk.secret_key = gissning\n    try:\n        falsk.session_interface.get_signing_serializer(falsk).loads(kaka)\n        nyckel = gissning\n    except Exception:\n        pass\n\nprint(nyckel)\n`,
    hints: [
      "klient.post('/login', data={'namn': 'bo', 'losenord': 'ankor-ar-fina'})\nkaka = klient.get_cookie('session').value",
      'for gissning in NYCKLAR: – med en ny Flask-app per gissning',
      'try:\n    falsk.session_interface.get_signing_serializer(falsk).loads(kaka)\n    nyckel = gissning\nexcept Exception:\n    pass',
    ],
    tests: [
      { description: 'Nyckeln är knäckt', code: 'nyckel', expected: 'hemlig' },
    ],
    sourceChecks: [
      UNTOUCHED(/app\.secret_key = 'hemlig'/),
      { description: 'Gissar med en loop', pattern: /for \w+ in NYCKLAR/ },
    ],
    request: { path: '/vem' },
  },
  {
    id: 'sessioner-03',
    track: 'sessioner',
    title: 'Förfalska en session',
    xp: 20,
    description:
      'Med nyckeln kan angriparen signera vilken session som helst – till exempel en där hen är admin.',
    explain:
      "`dumps({…})` gör tvärtom mot `loads`: den gör en kaka av en dictionary och signerar den. Med appens nyckel blir signaturen äkta, och servern kan inte skilja kakan från en riktig.\n\n`klient.set_cookie('session', kaka)` lägger kakan i klienten, som en webbläsare.\n\nDärför är `secret_key` lika hemlig som alla lösenord tillsammans.",
    example:
      "falsk = Flask('falsk')\nfalsk.secret_key = 'nyckeln'\nkaka = falsk.session_interface.get_signing_serializer(falsk).dumps({'roll': 'chef'})",
    task: "Uppgift: Gör en kaka med `{'anvandare': 'admin'}` och nyckeln `'hemlig'`. Hämta `/admin` med den och spara svaret i `svar`.",
    starterCode: `${SVAG_NYCKEL}${ATTACK}klient = app.test_client()\n`,
    solution: `${SVAG_NYCKEL}${ATTACK}klient = app.test_client()\nfalsk = Flask('falsk')\nfalsk.secret_key = 'hemlig'\nkaka = falsk.session_interface.get_signing_serializer(falsk).dumps({'anvandare': 'admin'})\nklient.set_cookie('session', kaka)\nsvar = klient.get('/admin')\nprint(svar.json)\n`,
    hints: [
      "falsk = Flask('falsk')\nfalsk.secret_key = 'hemlig'",
      "kaka = falsk.session_interface.get_signing_serializer(falsk).dumps({'anvandare': 'admin'})",
      "klient.set_cookie('session', kaka)\nsvar = klient.get('/admin')",
    ],
    tests: [
      {
        description: 'Du är inne som admin',
        code: "svar.json['kassa']",
        expected: '84 300 kr',
      },
    ],
    sourceChecks: [
      UNTOUCHED(/app\.secret_key = 'hemlig'/),
      { description: 'Förfalskar kakan', pattern: /\.dumps\(/ },
    ],
    request: { path: '/admin' },
  },
  {
    id: 'sessioner-04',
    track: 'sessioner',
    title: 'Utloggad – men inte för angriparen',
    xp: 20,
    description:
      'Nyckeln är stark nu. Men vad händer med en stulen kaka när offret loggar ut?',
    explain:
      'Kakor stjäls: med XSS om kakan inte är skyddad (nästa övningar), av skadeprogram på datorn eller på ett öppet wifi utan HTTPS. Det heter **session hijacking**.\n\n`session.clear()` säger bara åt offrets webbläsare att glömma kakan. Servern kommer inte ihåg några sessioner – allt står i kakan – så en kopia fungerar lika bra efter utloggningen. Flasks kakor gäller i upp till 31 dagar.',
    example:
      "kaka = offer.get_cookie('session').value\nangripare.set_cookie('session', kaka)",
    task: 'Uppgift: Offret loggar in som `ada` (lösenord `ankor-ar-fina`). Kopiera kakan till angriparens klient, logga ut offret och hämta `/konto` som angriparen. Spara svaret i `svar`.',
    starterCode: `${UTLOGG_SARBAR}${ATTACK}offer = app.test_client()\nangripare = app.test_client()\n`,
    solution: `${UTLOGG_SARBAR}${ATTACK}offer = app.test_client()\nangripare = app.test_client()\n\noffer.post('/login', data={'namn': 'ada', 'losenord': 'ankor-ar-fina'})\nkaka = offer.get_cookie('session').value\noffer.post('/logout')\n\nangripare.set_cookie('session', kaka)\nsvar = angripare.get('/konto')\nprint(svar.json)\n`,
    hints: [
      "offer.post('/login', data={'namn': 'ada', 'losenord': 'ankor-ar-fina'})",
      "kaka = offer.get_cookie('session').value\noffer.post('/logout')",
      "angripare.set_cookie('session', kaka)\nsvar = angripare.get('/konto')",
    ],
    tests: [
      {
        description: 'Angriparen är inloggad som Ada',
        code: "svar.json['anvandare']",
        expected: 'ada',
      },
      {
        description: 'Offret är utloggat',
        code: "offer.get('/konto').status_code",
        expected: 401,
      },
    ],
    sourceChecks: [UNTOUCHED(/def logout\(\):\n {4}session\.clear\(\)/)],
    request: { path: '/konto' },
  },
  {
    id: 'sessioner-05',
    track: 'sessioner',
    title: 'Laga: en riktig nyckel',
    xp: 20,
    description: 'Nyckeln ska vara lång, slumpad och inte stå i koden.',
    explain:
      "`secrets.token_hex(32)` ger 64 slumpade tecken. Den går inte att gissa, hur stor ordlista angriparen än har.\n\nPå en riktig server står nyckeln i en **miljövariabel**, så att den inte hamnar på GitHub: `os.environ.get('SECRET_KEY')`. Finns den inte slumpar appen en egen – då loggas alla ut när appen startas om, men det är bättre än en nyckel som går att gissa. Mer om hemligheter i nästa bana.",
    example:
      "app.secret_key = os.environ.get('SECRET_KEY') or secrets.token_hex(32)",
    task: "Uppgift: Byt `'hemlig'` mot `os.environ.get('SECRET_KEY') or secrets.token_hex(32)`.",
    starterCode: SVAG_NYCKEL,
    solution: STARK_NYCKEL,
    hints: [
      'import os',
      'secrets.token_hex(32)',
      "app.secret_key = os.environ.get('SECRET_KEY') or secrets.token_hex(32)",
    ],
    tests: [
      {
        description: 'Nyckeln är lång och inte vanlig',
        code: "len(app.secret_key) >= 32 and app.secret_key not in ['dev', 'secret', 'hemlig']",
        expected: true,
      },
      {
        description: 'En kaka signerad med hemlig fungerar inte',
        code: "(lambda f, k: (setattr(f, 'secret_key', 'hemlig'), k.set_cookie('session', f.session_interface.get_signing_serializer(f).dumps({'anvandare': 'admin'})), k.get('/admin').status_code)[-1])(Flask('falsk'), app.test_client())",
        expected: 403,
      },
      {
        description: 'Inloggningen fungerar som förut',
        code: "(lambda k: (k.post('/login', data={'namn': 'bo', 'losenord': 'ankor-ar-fina'}), k.get('/vem').get_json())[1])(app.test_client())",
        expected: { anvandare: 'bo' },
      },
    ],
    sourceChecks: [
      {
        description: 'Läser SECRET_KEY',
        pattern: /environ\.get\(\s*['"]SECRET_KEY/,
      },
    ],
    request: { path: '/vem' },
  },
  {
    id: 'sessioner-06',
    track: 'sessioner',
    title: 'Laga: logga ut på riktigt',
    xp: 25,
    description:
      'För att en utloggning ska gälla måste servern komma ihåg vilka sessioner som finns.',
    explain:
      'I stället för namnet lägger servern ett slumpat **session-id** i kakan, och sparar själv vem id:t hör till i `SESSIONER`. Utloggningen tar bort id:t, och då är alla kopior av kakan värdelösa.\n\nDet heter **server-side sessions**. På riktigt sparas de i en databas eller i Redis, och man låter dem gå ut efter en tid. Paketet Flask-Session gör det åt dig.',
    example:
      "sid = secrets.token_urlsafe(32)\nSESSIONER[sid] = namn\nsession['sid'] = sid",
    task: 'Uppgift: Spara ett slumpat `sid` i sessionen och vem det hör till i `SESSIONER`. `/konto` kollar `SESSIONER`, och `/logout` tar bort id:t.',
    starterCode: UTLOGG_SARBAR,
    solution: UTLOGG_LAGAD,
    hints: [
      'SESSIONER = {} och sid = secrets.token_urlsafe(32) i login',
      "def inloggad():\n    return SESSIONER.get(session.get('sid'))",
      "SESSIONER.pop(session.get('sid'), None) i logout",
    ],
    tests: [
      {
        description: 'Ada loggar in och ser sitt konto',
        code: `(lambda k: (k.post('/login', ${ADA_LOGIN}), k.get('/konto').get_json()['anvandare'])[1])(app.test_client())`,
        expected: 'ada',
      },
      {
        description: 'En stulen kaka slutar fungera vid utloggning',
        code: STOLEN_AFTER_LOGOUT,
        expected: 401,
        inputs: [],
      },
      {
        description: 'Namnet står inte i kakan',
        code: `(lambda k: (k.post('/login', ${ADA_LOGIN}), 'anvandare' in __import__('base64').urlsafe_b64decode(k.get_cookie('session').value.split('.')[0] + '==').decode())[1])(app.test_client())`,
        expected: false,
      },
    ],
    request: { path: '/konto' },
  },
  {
    id: 'sessioner-07',
    track: 'sessioner',
    title: 'Laga: flaggorna på kakan',
    xp: 20,
    description:
      'En kaka kan få flaggor som talar om för webbläsaren hur den ska skyddas. Appen har stängt av den viktigaste.',
    explain:
      'Tre flaggor som alla sessionskakor ska ha:\n\n- **HttpOnly**: JavaScript kan inte läsa kakan. Då kan en XSS inte stjäla den.\n- **Secure**: kakan skickas bara över HTTPS, aldrig okrypterat.\n- **SameSite=Lax**: kakan följer inte med när en annan sajt skickar ett formulär hit. Det stoppar det mesta av CSRF (nästa övning).\n\nI Flask sätts de med `SESSION_COOKIE_HTTPONLY`, `SESSION_COOKIE_SECURE` och `SESSION_COOKIE_SAMESITE`. Titta på headern `Set-Cookie` i svaret för att se dem.',
    example: 'app.config.update(\n    SESSION_COOKIE_SECURE=True,\n)',
    task: "Uppgift: Sätt `SESSION_COOKIE_HTTPONLY=True`, `SESSION_COOKIE_SECURE=True` och `SESSION_COOKIE_SAMESITE='Lax'` med `app.config.update(…)`.",
    starterCode: FLAGGOR_SARBAR,
    solution: FLAGGOR_LAGAD,
    hints: [
      'Ta bort raden som sätter HTTPONLY till False.',
      'app.config.update(\n    SESSION_COOKIE_HTTPONLY=True,\n    …\n)',
      "SESSION_COOKIE_SAMESITE='Lax'",
    ],
    tests: [
      {
        description: 'Kakan har HttpOnly, Secure och SameSite=Lax',
        code: `(lambda h: ['HttpOnly' in h, 'Secure' in h, 'SameSite=Lax' in h])(app.test_client().post('/login', ${ADA_LOGIN}).headers.get('Set-Cookie', ''))`,
        expected: [true, true, true],
      },
    ],
    request: {
      method: 'POST',
      path: '/login',
      kind: 'form',
      body: 'namn=ada&losenord=ankor-ar-fina',
    },
  },
  {
    id: 'sessioner-08',
    track: 'sessioner',
    title: 'Laga: en CSRF-token',
    xp: 25,
    description:
      'En annan sajt kan skicka ett formulär till banken – och webbläsaren skickar med inloggningen. Det heter CSRF.',
    explain:
      '**CSRF** (cross-site request forgery): en elak sida har ett dolt formulär som skickas till `/overfor` så fort offret öppnar sidan. Webbläsaren skickar med offrets kaka, och banken tror att det är offret som vill föra över pengarna.\n\nSkyddet är en **CSRF-token**: ett slumpat värde som servern lägger i sessionen och i formuläret. Den elaka sidan kan inte läsa bankens formulär, så den vet inte värdet. Servern nekar allt som inte har rätt token. (SameSite=Lax från förra övningen är ett andra skydd.)\n\nI riktiga appar gör paketet Flask-WTF det här åt dig.',
    example:
      "session['csrf'] = secrets.token_hex(16)\n…\nif request.form.get('csrf') != session.get('csrf'):\n    return {'fel': 'Fel token'}, 403",
    task: "Uppgift: `GET /overfor` lägger `secrets.token_hex(16)` i `session['csrf']` och i ett dolt fält `csrf` i formuläret. `POST /overfor` svarar 403 om fältet saknas eller inte stämmer.",
    starterCode: CSRF_SARBAR,
    solution: CSRF_LAGAD,
    hints: [
      "session['csrf'] = secrets.token_hex(16)",
      `<input type="hidden" name="csrf" value="{session['csrf']}"> – i en f-sträng`,
      "if not session.get('csrf') or request.form.get('csrf') != session['csrf']:\n    return {'fel': 'Formuläret kom inte från oss'}, 403",
    ],
    tests: [
      {
        description: 'Formuläret har en token',
        code: WITH_FORM('m is not None and len(m.group(1)) >= 16'),
        expected: true,
      },
      {
        description: 'Med rätt token går överföringen',
        code: WITH_FORM(
          "k.post('/overfor', data={'csrf': m.group(1) if m else '', 'till': 'Bo', 'belopp': '100'}).text",
        ),
        expected: '100 kr skickat till Bo',
      },
      {
        description: 'Utan token blir det 403',
        code: WITH_FORM(
          "k.post('/overfor', data={'till': 'Angriparen', 'belopp': '9999'}).status_code",
        ),
        expected: 403,
      },
      {
        description: 'Med fel token blir det 403',
        code: WITH_FORM(
          "k.post('/overfor', data={'csrf': 'gissat', 'till': 'Angriparen', 'belopp': '9999'}).status_code",
        ),
        expected: 403,
      },
    ],
    request: { path: '/overfor' },
  },
  {
    id: 'sessioner-09',
    track: 'sessioner',
    title: 'Bevisa: utloggningen gäller',
    xp: 25,
    description:
      'Sist ett säkerhetstest för utloggningen. Det märker om någon går tillbaka till sessioner som bara finns i kakan.',
    explain:
      'Testet sparar kakan, loggar ut och lägger tillbaka den gamla kakan med `client.set_cookie`. Med sessioner på servern är den värdelös; med sessioner som bara finns i kakan fungerar den fortfarande.\n\nRättningen kör testet mot appen ovanför (ska gå igenom) och mot den gamla (ska stoppa).',
    example:
      "kaka = client.get_cookie('session').value\nclient.set_cookie('session', kaka)",
    task: 'Uppgift: Skriv `test_kakan_slutar_fungera_efter_utloggning(client)`. Det loggar in som `ada`, sparar kakan, loggar ut, lägger tillbaka kakan och kollar med `assert` att `/konto` svarar 401.',
    starterCode: `${UTLOGG_LAGAD}${YOUR_TEST}`,
    solution: `${UTLOGG_LAGAD}${YOUR_TEST}def test_kakan_slutar_fungera_efter_utloggning(client):\n    client.post('/login', data={'namn': 'ada', 'losenord': 'ankor-ar-fina'})\n    kaka = client.get_cookie('session').value\n    client.post('/logout')\n    client.set_cookie('session', kaka)\n    assert client.get('/konto').status_code == 401\n`,
    hints: [
      'def test_kakan_slutar_fungera_efter_utloggning(client):',
      "kaka = client.get_cookie('session').value\nclient.post('/logout')\nclient.set_cookie('session', kaka)",
      "assert client.get('/konto').status_code == 401",
    ],
    tests: [
      {
        description: 'Testet går igenom för appen med sessioner på servern',
        code: '__raises(test_kakan_slutar_fungera_efter_utloggning, app.test_client())',
        expected: null,
      },
      {
        description: 'Testet stoppar appen med sessioner i kakan',
        code: `__raises(test_kakan_slutar_fungera_efter_utloggning, __app_fran(${JSON.stringify(UTLOGG_SARBAR)}).test_client())`,
        expected: 'AssertionError',
      },
    ],
    request: { path: '/konto' },
  },
];
