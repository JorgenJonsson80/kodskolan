// Bana 4: lösenord. Först fyra angrepp (en läcka i klartext, en hash som
// knäcks med en ordlista, samma hash för samma lösenord och brute force
// mot inloggningen), sedan hash med salt, krav på lösenordet, en broms
// mot gissningar och samma svar för fel namn och fel lösenord.
import { ATTACK, YOUR_TEST } from './angripare';

const SHA = {
  sommar2024:
    '2cdfcc4938c5f08dc540844be8dbea77829fcd253d49db1cd3bc1853735da4b0',
  hunter2: 'f52fbd32b2b3b86ff88ef6c490628285f482af15ddcb29541f94bcf526a3f6c7',
  blaber: 'cacd2275057db73cc639fb387bf40d9132cc0750a2fc8d595e67b885df2c4dae',
  dragon: 'a9c43be948c5cabd56ef2bacffb77cdaa5eec49dd5eb0cc4129cf3eda5f0e74c',
};

// Vanliga lösenord ur tidigare läckor, som angriparen provar först.
const ORDLISTA = `# Vanliga lösenord ur tidigare läckor
ORDLISTA = ['123456', 'password', 'qwerty', '111111', 'iloveyou', 'abc123',
            'fotboll', 'hejhej', 'sommar2024', 'dragon', 'monkey', 'hunter2']
`;

const KLARTEXT = `from flask import Flask, request

app = Flask(__name__)

ANVANDARE = {'admin': 'Gr0nKatt!2026', 'kim': 'hunter2'}


# Glömdes kvar från när appen byggdes.
@app.get('/export')
def export():
    return ANVANDARE


@app.post('/login')
def login():
    namn = request.form['namn']
    if ANVANDARE.get(namn) != request.form['losenord']:
        return 'Fel namn eller lösenord', 401
    return f'Välkommen {namn}!'
`;

const SHA_LOGIN = `

@app.post('/login')
def login():
    namn = request.form['namn']
    hashen = hashlib.sha256(request.form['losenord'].encode()).hexdigest()
    if ANVANDARE.get(namn) != hashen:
        return 'Fel namn eller lösenord', 401
    return f'Välkommen {namn}!'
`;

const SHA_HEAD = `import hashlib

from flask import Flask, request

app = Flask(__name__)
`;

const LACKAN = `${SHA_HEAD}
# Lösenorden hashas med sha256 – utan salt.
ANVANDARE = {
    'admin': '${SHA.sommar2024}',
    'kim': '${SHA.hunter2}',
    'bo': '${SHA.blaber}',
    'lo': '${SHA.hunter2}',
    'sam': '${SHA.hunter2}',
}


# Glömdes kvar från när appen byggdes.
@app.get('/export')
def export():
    return ANVANDARE
${SHA_LOGIN}`;

const BRUTE = `${SHA_HEAD}
# Exporten är borttagen. Ingen kan läsa hasharna längre.
ANVANDARE = {
    'ada': '${SHA.dragon}',
    'kim': '${SHA.blaber}',
}
${SHA_LOGIN}`;

const WERKZEUG = `from flask import Flask, request
from werkzeug.security import check_password_hash, generate_password_hash

app = Flask(__name__)
`;

const REGISTRERA_KLARTEXT = `from flask import Flask, request

app = Flask(__name__)

ANVANDARE = {}


@app.post('/registrera')
def registrera():
    namn = request.form['namn']
    if namn in ANVANDARE:
        return {'fel': 'Namnet är upptaget'}, 409
    ANVANDARE[namn] = request.form['losenord']
    return 'Kontot är skapat!', 201


@app.post('/login')
def login():
    namn = request.form['namn']
    if ANVANDARE.get(namn) != request.form['losenord']:
        return 'Fel namn eller lösenord', 401
    return f'Välkommen {namn}!'
`;

const REGISTRERA = check => `@app.post('/registrera')
def registrera():
    namn = request.form['namn']
    losenord = request.form['losenord']
    if namn in ANVANDARE:
        return {'fel': 'Namnet är upptaget'}, 409
${check}    ANVANDARE[namn] = generate_password_hash(losenord)
    return 'Kontot är skapat!', 201
`;

const KRAV = `    if len(losenord) < 12 or losenord.lower() in VANLIGA:
        return {'fel': 'Minst 12 tecken, och inget vanligt lösenord'}, 400
`;

const LOGIN_HASH = `@app.post('/login')
def login():
    namn = request.form['namn']
    hashen = ANVANDARE.get(namn)
    if hashen is None or not check_password_hash(hashen, request.form['losenord']):
        return 'Fel namn eller lösenord', 401
    return f'Välkommen {namn}!'
`;

const HASHAD = `${WERKZEUG}
ANVANDARE = {}


${REGISTRERA('')}

${LOGIN_HASH}`;

const VANLIGA = `VANLIGA = {'123456789012', 'qwertyuiop12', 'sommar2024!!', 'lösenord1234'}
`;

const MED_KRAV = `${WERKZEUG}
ANVANDARE = {}
${VANLIGA}

${REGISTRERA(KRAV)}

${LOGIN_HASH}`;

// Ada finns redan, så att gissningarna har något att gissa på.
const ADA = `ANVANDARE = {'ada': generate_password_hash('drake-flyger-hogt')}
`;

export const BROMS_SARBAR = `${WERKZEUG}
${ADA}

${LOGIN_HASH}`;

export const BROMS_LAGAD = `${WERKZEUG}
${ADA}MISSLYCKADE = {}


@app.post('/login')
def login():
    namn = request.form['namn']
    if MISSLYCKADE.get(namn, 0) >= 5:
        return 'För många försök. Vänta en stund.', 429
    hashen = ANVANDARE.get(namn)
    if hashen is None or not check_password_hash(hashen, request.form['losenord']):
        MISSLYCKADE[namn] = MISSLYCKADE.get(namn, 0) + 1
        return 'Fel namn eller lösenord', 401
    MISSLYCKADE.pop(namn, None)
    return f'Välkommen {namn}!'
`;

const AVSLOJAR = `${WERKZEUG}
${ADA}

@app.post('/login')
def login():
    namn = request.form['namn']
    if namn not in ANVANDARE:
        return 'Användaren finns inte', 404
    if not check_password_hash(ANVANDARE[namn], request.form['losenord']):
        return 'Fel lösenord', 401
    return f'Välkommen {namn}!'
`;

const AVSLOJAR_INTE = `${WERKZEUG}
${ADA}

${LOGIN_HASH}`;

const UNTOUCHED = pattern => ({
  description: 'Appen är orörd – angreppet står under den',
  pattern,
});

const login = (namn, losenord) =>
  `__post('/login', form={'namn': '${namn}', 'losenord': '${losenord}'})`;
const register = (namn, losenord) =>
  `__post('/registrera', form={'namn': '${namn}', 'losenord': '${losenord}'})`;

export const LOSENORD = [
  {
    id: 'losenord-01',
    track: 'losenord',
    title: 'Lösenord i klartext',
    xp: 15,
    description:
      'En route som glömts kvar visar hela användartabellen. Lösenorden står där som de skrevs.',
    explain:
      'Databaser läcker: genom SQL-injektion, en bortglömd route, en backup som hamnar fel eller en anställd som klickar på fel länk. Sparas lösenorden i **klartext** är alla konton tagna direkt.\n\nOch eftersom många har samma lösenord på flera sajter är deras mejl och bank också i fara. Tjänsten Have I Been Pwned listar miljarder konton från sådana läckor.',
    example: "data = klient.get('/lista').json\nprint(data['kim'])",
    task: 'Uppgift: Hämta `/export`, läs admins lösenord ur svaret och logga in som admin med det. Spara inloggningens svar i `svar`.',
    starterCode: `${KLARTEXT}${ATTACK}klient = app.test_client()\n`,
    solution: `${KLARTEXT}${ATTACK}klient = app.test_client()\nlackan = klient.get('/export').json\nsvar = klient.post('/login', data={'namn': 'admin', 'losenord': lackan['admin']})\nprint(svar.text)\n`,
    hints: [
      "lackan = klient.get('/export').json",
      "lackan['admin'] är lösenordet.",
      "svar = klient.post('/login', data={'namn': 'admin', 'losenord': lackan['admin']})",
    ],
    tests: [
      {
        description: 'Du är inloggad som admin',
        code: 'svar.text',
        expected: 'Välkommen admin!',
      },
    ],
    sourceChecks: [UNTOUCHED(/ANVANDARE\.get\(namn\) != request\.form/)],
    request: { path: '/export' },
  },
  {
    id: 'losenord-02',
    track: 'losenord',
    title: 'Knäck en hash',
    xp: 20,
    description:
      'Nu är lösenorden hashade med sha256. Tabellen har läckt igen – går de att få fram?',
    explain:
      "En **hash** är ett fingeravtryck: `hashlib.sha256(b'hunter2').hexdigest()` ger alltid samma 64 tecken, men det går inte att räkna baklänges från dem till lösenordet.\n\nMen det går att gissa. Angriparen hashar ord ur en **ordlista** – miljontals lösenord från tidigare läckor – och jämför. sha256 är byggd för att vara snabb, och ett grafikkort hinner miljarder gissningar i sekunden.",
    example:
      "for gissning in ['abc', 'hej']:\n    if hashlib.sha256(gissning.encode()).hexdigest() == hashen:\n        print('Hittat:', gissning)",
    task: 'Uppgift: Knäck admins hash med `ORDLISTA`, spara lösenordet i `losenord` och logga in som admin. Spara inloggningens svar i `svar`.',
    starterCode: `${LACKAN}${ATTACK}${ORDLISTA}\nklient = app.test_client()\nlackan = klient.get('/export').json\n`,
    solution: `${LACKAN}${ATTACK}${ORDLISTA}\nklient = app.test_client()\nlackan = klient.get('/export').json\n\nfor gissning in ORDLISTA:\n    if hashlib.sha256(gissning.encode()).hexdigest() == lackan['admin']:\n        losenord = gissning\n\nsvar = klient.post('/login', data={'namn': 'admin', 'losenord': losenord})\nprint(svar.text)\n`,
    hints: [
      'for gissning in ORDLISTA:',
      "if hashlib.sha256(gissning.encode()).hexdigest() == lackan['admin']:",
      "svar = klient.post('/login', data={'namn': 'admin', 'losenord': losenord})",
    ],
    tests: [
      {
        description: 'Lösenordet är knäckt',
        code: 'losenord',
        expected: 'sommar2024',
      },
      {
        description: 'Du är inloggad som admin',
        code: 'svar.text',
        expected: 'Välkommen admin!',
      },
    ],
    sourceChecks: [UNTOUCHED(/if ANVANDARE\.get\(namn\) != hashen:/)],
    request: { path: '/export' },
  },
  {
    id: 'losenord-03',
    track: 'losenord',
    title: 'Samma lösenord, samma hash',
    xp: 20,
    description:
      'Utan salt får alla med samma lösenord samma hash. Knäcker angriparen en, har hen alla.',
    explain:
      'Titta i läckan: flera hashar är exakt likadana. Det betyder samma lösenord. Angriparen behöver inte ens knäcka dem för att veta det.\n\nDet gör också **rainbow tables** möjliga: färdiga listor med hashen för hundratals miljoner lösenord, så att knäckandet blir en sökning.\n\nSkyddet heter **salt**: ett slumpat värde per användare som blandas in innan hashen räknas ut. Samma lösenord ger då olika hashar.',
    example:
      "samma_ar = [namn for namn, ar in FODD.items() if ar == FODD['kim']]",
    task: 'Uppgift: Ta reda på vilka användare som har samma lösenord som `kim`. Spara namnen i bokstavsordning i listan `samma` (`kim` själv ska med).',
    starterCode: `${LACKAN}${ATTACK}klient = app.test_client()\nlackan = klient.get('/export').json\n`,
    solution: `${LACKAN}${ATTACK}klient = app.test_client()\nlackan = klient.get('/export').json\nsamma = sorted(namn for namn, hashen in lackan.items() if hashen == lackan['kim'])\nprint(samma)\n`,
    hints: [
      "lackan['kim'] är kims hash.",
      'Gå igenom lackan.items() och jämför varje hash med kims.',
      "samma = sorted(namn for namn, hashen in lackan.items() if hashen == lackan['kim'])",
    ],
    tests: [
      {
        description: 'Tre har samma lösenord',
        code: 'samma',
        expected: ['kim', 'lo', 'sam'],
      },
    ],
    sourceChecks: [UNTOUCHED(/if ANVANDARE\.get\(namn\) != hashen:/)],
    request: { path: '/export' },
  },
  {
    id: 'losenord-04',
    track: 'losenord',
    title: 'Brute force',
    xp: 20,
    description:
      'Exporten är borta, så ingen kan läsa hasharna. Men inloggningen låter vem som helst gissa hur många gånger som helst.',
    explain:
      'Att gissa lösenord ett efter ett heter **brute force**. Mot inloggningen går det långsammare än mot en läckt tabell, eftersom varje gissning är ett anrop – men utan broms räcker det med en ordlista och lite tålamod.\n\nTitta på statuskoden: 401 betyder fel, 200 att gissningen var rätt.',
    example:
      "for kod in ['1111', '1234']:\n    if klient.post('/las', data={'kod': kod}).status_code == 200:\n        print('Öppet med', kod)",
    task: 'Uppgift: Gissa `ada`s lösenord med `ORDLISTA` mot `/login`. Spara det rätta i `hittat`.',
    starterCode: `${BRUTE}${ATTACK}${ORDLISTA}\nklient = app.test_client()\n`,
    solution: `${BRUTE}${ATTACK}${ORDLISTA}\nklient = app.test_client()\n\nfor gissning in ORDLISTA:\n    svar = klient.post('/login', data={'namn': 'ada', 'losenord': gissning})\n    if svar.status_code == 200:\n        hittat = gissning\n        break\n\nprint(hittat)\n`,
    hints: [
      'for gissning in ORDLISTA:',
      "svar = klient.post('/login', data={'namn': 'ada', 'losenord': gissning})",
      'if svar.status_code == 200:\n    hittat = gissning\n    break',
    ],
    tests: [
      {
        description: 'Adas lösenord',
        code: 'hittat',
        expected: 'dragon',
      },
    ],
    sourceChecks: [
      UNTOUCHED(/if ANVANDARE\.get\(namn\) != hashen:/),
      {
        description: 'Gissar med en loop',
        pattern: /for \w+ in ORDLISTA/,
      },
    ],
    request: {
      method: 'POST',
      path: '/login',
      kind: 'form',
      body: 'namn=ada&losenord=123456',
    },
  },
  {
    id: 'losenord-05',
    track: 'losenord',
    title: 'Laga: hash med salt',
    xp: 25,
    description:
      'Nu lagar du. Werkzeug, som följer med Flask, har färdiga funktioner för att hasha lösenord rätt.',
    explain:
      '`generate_password_hash(losenord)` slumpar ett salt och räknar ut en hash med en metod som är **långsam med flit** (scrypt på din dator, pbkdf2 här i webbläsaren). Resultatet innehåller metoden, saltet och hashen, så det är det enda som behöver sparas.\n\n`check_password_hash(hashen, losenord)` gör samma sak med samma salt och jämför. Skriv aldrig din egen – använd en som granskats av många.',
    example:
      "hashen = generate_password_hash('hemligt')\ncheck_password_hash(hashen, 'hemligt')   # True",
    task: 'Uppgift: `/registrera` sparar `generate_password_hash(…)` i stället för lösenordet, och `/login` kollar med `check_password_hash`.',
    starterCode: REGISTRERA_KLARTEXT,
    solution: HASHAD,
    hints: [
      'from werkzeug.security import check_password_hash, generate_password_hash',
      'ANVANDARE[namn] = generate_password_hash(losenord)',
      "if hashen is None or not check_password_hash(hashen, request.form['losenord']):",
    ],
    tests: [
      {
        description: 'Kim kan registrera sig och logga in',
        code: `(${register('kim', 'hunter2-men-langre')}, ${login('kim', 'hunter2-men-langre')}.text)[1]`,
        expected: 'Välkommen kim!',
        inputs: [],
      },
      {
        description: 'Fel lösenord och okänt namn ger 401',
        code: `(${register('kim', 'hunter2-men-langre')}, ${login('kim', 'fel')}.status, ${login('bo', 'x')}.status)[1:]`,
        expected: [401, 401],
        inputs: [],
      },
      {
        description: 'Lösenordet sparas inte',
        code: `(${register('kim', 'hunter2-men-langre')}, 'hunter2' in ANVANDARE['kim'])[1]`,
        expected: false,
        inputs: [],
      },
      {
        description: 'Samma lösenord ger olika hashar',
        code: `(${register('lo', 'samma-losenord')}, ${register('sam', 'samma-losenord')}, ANVANDARE['lo'] != ANVANDARE['sam'])[2]`,
        expected: true,
        inputs: [],
      },
    ],
    request: {
      method: 'POST',
      path: '/registrera',
      kind: 'form',
      body: 'namn=kim&losenord=hunter2-men-langre',
    },
  },
  {
    id: 'losenord-06',
    track: 'losenord',
    title: 'Krav på lösenordet',
    xp: 20,
    description:
      'Ingen hash skyddar `123456` – det står först i varje ordlista. Registreringen ska neka korta och vanliga lösenord.',
    explain:
      'Längd slår krångel. `Gron-katt-i-snon` är både lättare att minnas och svårare att gissa än `P@ss1!`. Därför rekommenderar experter (t.ex. NIST i USA) långa lösenord och en kontroll mot listor med vanliga och läckta lösenord – inte krav på siffror och specialtecken.\n\n`losenord.lower() in VANLIGA` fångar också `QWERTYUIOP12`.',
    example:
      "if len(text) < 3 or text.lower() in FORBJUDNA:\n    return {'fel': 'Välj ett annat'}, 400",
    task: "Uppgift: `/registrera` ska svara `{'fel': …}` med 400 om lösenordet är kortare än 12 tecken eller finns i `VANLIGA` (oavsett stora och små bokstäver).",
    starterCode: `${WERKZEUG}\nANVANDARE = {}\n${VANLIGA}\n\n${REGISTRERA('')}\n\n${LOGIN_HASH}`,
    solution: MED_KRAV,
    hints: [
      'len(losenord) < 12',
      'losenord.lower() in VANLIGA',
      "if len(losenord) < 12 or losenord.lower() in VANLIGA:\n    return {'fel': 'Minst 12 tecken, och inget vanligt lösenord'}, 400",
    ],
    tests: [
      {
        description: 'Ett långt lösenord går bra',
        code: `${register('kim', 'Gron-katt-i-snon')}.status`,
        expected: 201,
        inputs: [],
      },
      {
        description: 'Korta och vanliga lösenord ger 400',
        code: "[__post('/registrera', form={'namn': 'x' + str(i), 'losenord': p}).status for i, p in enumerate(['hunter2', '123456789012', 'QWERTYUIOP12'])]",
        expected: [400, 400, 400],
        inputs: [],
      },
      {
        description: 'Ett nekat konto skapas inte',
        code: `(${register('bo', 'kort')}, 'bo' in ANVANDARE)[1]`,
        expected: false,
        inputs: [],
      },
    ],
    request: {
      method: 'POST',
      path: '/registrera',
      kind: 'form',
      body: 'namn=kim&losenord=123456789012',
    },
  },
  {
    id: 'losenord-07',
    track: 'losenord',
    title: 'Laga: bromsa gissningarna',
    xp: 25,
    description:
      'Efter fem fel i rad ska inloggningen stänga för det namnet – även om sjätte gissningen är rätt.',
    explain:
      'Det heter **rate limiting**: man begränsar hur många försök som får göras. Svaret är **429 Too Many Requests**. Ett lyckat försök nollställer räkningen.\n\nHär räknas försöken per namn i en dictionary. På riktigt räknar man också per IP-adress och under en viss tid (t.ex. fem försök per kvart), ofta med ett färdigt paket som Flask-Limiter.\n\nViktigt: kolla gränsen *före* lösenordet. Annars kan angriparen se på svaret när gissningen var rätt.',
    example:
      "if FORSOK.get(namn, 0) >= 3:\n    return 'Vänta lite', 429\nFORSOK[namn] = FORSOK.get(namn, 0) + 1",
    task: "Uppgift: Räkna misslyckade inloggningar per namn i `MISSLYCKADE`. Från och med femte felet svarar `/login` `'För många försök. Vänta en stund.'` med 429, oavsett lösenord. En lyckad inloggning nollställer.",
    starterCode: BROMS_SARBAR,
    solution: BROMS_LAGAD,
    hints: [
      'MISSLYCKADE = {} högst upp, och if MISSLYCKADE.get(namn, 0) >= 5: först i login.',
      'MISSLYCKADE[namn] = MISSLYCKADE.get(namn, 0) + 1 när lösenordet är fel.',
      'MISSLYCKADE.pop(namn, None) när det är rätt.',
    ],
    tests: [
      {
        description: 'Fem fel, sedan stängt även för rätt lösenord',
        code: `([${login('ada', 'fel')} for _ in range(5)], ${login('ada', 'drake-flyger-hogt')}.status)[1]`,
        expected: 429,
        inputs: [],
      },
      {
        description: 'Fyra fel och sedan rätt går bra',
        code: `([${login('ada', 'fel')} for _ in range(4)], ${login('ada', 'drake-flyger-hogt')}.text)[1]`,
        expected: 'Välkommen ada!',
        inputs: [],
      },
      {
        description: 'En lyckad inloggning nollställer',
        code: `([${login('ada', 'fel')} for _ in range(4)], ${login('ada', 'drake-flyger-hogt')}, [${login('ada', 'fel')} for _ in range(4)], ${login('ada', 'drake-flyger-hogt')}.status)[3]`,
        expected: 200,
        inputs: [],
      },
    ],
    request: {
      method: 'POST',
      path: '/login',
      kind: 'form',
      body: 'namn=ada&losenord=fel',
    },
  },
  {
    id: 'losenord-08',
    track: 'losenord',
    title: 'Avslöja inte vilka konton som finns',
    xp: 20,
    description:
      'Inloggningen svarar olika för ett namn som inte finns och ett fel lösenord. Det är en ledtråd till angriparen.',
    explain:
      'Med två olika svar kan angriparen pröva tusentals namn eller mejladresser och få veta vilka som har konto – och sedan bara gissa lösenord för dem. Det heter **user enumeration**.\n\nSvara likadant, med samma text och statuskod, oavsett vad som var fel. Samma sak gäller för t.ex. *Glömt lösenordet?*: säg att ett mejl skickats om adressen finns.',
    example:
      "if kund is None or kund['pin'] != pin:\n    return 'Fel kundnummer eller pinkod', 401",
    task: "Uppgift: `/login` ska svara `'Fel namn eller lösenord'` med 401 både när namnet inte finns och när lösenordet är fel.",
    starterCode: AVSLOJAR,
    solution: AVSLOJAR_INTE,
    hints: [
      'Ett enda if för båda felen.',
      'hashen = ANVANDARE.get(namn)',
      "if hashen is None or not check_password_hash(hashen, request.form['losenord']):\n    return 'Fel namn eller lösenord', 401",
    ],
    tests: [
      {
        description: 'Samma svar för okänt namn och fel lösenord',
        code: `(lambda a, b: (a.status, a.text) == (b.status, b.text))(${login('okand', 'x')}, ${login('ada', 'fel')})`,
        expected: true,
      },
      {
        description: 'Svaret är 401 Fel namn eller lösenord',
        code: `(lambda s: (s.status, s.text))(${login('okand', 'x')})`,
        expected: [401, 'Fel namn eller lösenord'],
      },
      {
        description: 'Ada kan logga in',
        code: `${login('ada', 'drake-flyger-hogt')}.text`,
        expected: 'Välkommen ada!',
      },
    ],
    request: {
      method: 'POST',
      path: '/login',
      kind: 'form',
      body: 'namn=okand&losenord=x',
    },
  },
  {
    id: 'losenord-09',
    track: 'losenord',
    title: 'Bevisa: bromsen håller',
    xp: 25,
    description:
      'Sist ett säkerhetstest för bromsen, så att ingen tar bort den för att den är i vägen när man testar.',
    explain:
      'Testet gissar fel fem gånger och provar sedan det rätta lösenordet. Är bromsen kvar blir svaret 429.\n\nRättningen kör testet mot appen ovanför (ska gå igenom) och mot en version utan broms (ska stoppa).',
    example:
      "def test_tre_fel_lasar(client):\n    for _ in range(3):\n        client.post('/las', data={'kod': '0000'})\n    assert client.post('/las', data={'kod': '1234'}).status_code == 429",
    task: "Uppgift: Skriv `test_sjatte_forsoket_stoppas(client)`. Det loggar in som `ada` med fel lösenord fem gånger, sedan med `'drake-flyger-hogt'`, och kollar med `assert` att statuskoden är 429.",
    starterCode: `${BROMS_LAGAD}${YOUR_TEST}`,
    solution: `${BROMS_LAGAD}${YOUR_TEST}def test_sjatte_forsoket_stoppas(client):\n    for _ in range(5):\n        client.post('/login', data={'namn': 'ada', 'losenord': 'fel'})\n    svar = client.post('/login', data={'namn': 'ada', 'losenord': 'drake-flyger-hogt'})\n    assert svar.status_code == 429\n`,
    hints: [
      'def test_sjatte_forsoket_stoppas(client):',
      "for _ in range(5):\n    client.post('/login', data={'namn': 'ada', 'losenord': 'fel'})",
      'assert svar.status_code == 429',
    ],
    tests: [
      {
        description: 'Testet går igenom för appen med broms',
        code: '__raises(test_sjatte_forsoket_stoppas, app.test_client())',
        expected: null,
      },
      {
        description: 'Testet stoppar appen utan broms',
        code: `__raises(test_sjatte_forsoket_stoppas, __app_fran(${JSON.stringify(BROMS_SARBAR)}).test_client())`,
        expected: 'AssertionError',
      },
    ],
    request: {
      method: 'POST',
      path: '/login',
      kind: 'form',
      body: 'namn=ada&losenord=fel',
    },
  },
];
