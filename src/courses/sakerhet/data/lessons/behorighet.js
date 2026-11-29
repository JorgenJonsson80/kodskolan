// Bana 5: behörighet. Inloggningen är en token i headern Authorization,
// som i ett API, så att banan inte behöver sessioner (de kommer i bana 6).
// Först fyra angrepp (IDOR för att läsa och ändra, en dold adminsida och
// mass assignment), sedan lagas samma appar, och sist id:n som inte går
// att gissa.
import { ATTACK, YOUR_TEST } from './angripare';

export const TOKENS = `from flask import Flask, request

app = Flask(__name__)

TOKENS = {'token-ada-7f3k': 'ada', 'token-bo-p2x9': 'bo'}


def inloggad():
    # Appen skickar Authorization: Bearer <token> i varje anrop.
    token = request.headers.get('Authorization', '').removeprefix('Bearer ')
    return TOKENS.get(token)
`;

export const AS_ADA = "ADA = {'Authorization': 'Bearer token-ada-7f3k'}\n";
export const AS_BO = "BO = {'Authorization': 'Bearer token-bo-p2x9'}\n";
const ADA_H = "headers={'Authorization': 'Bearer token-ada-7f3k'}";
const BO_H = "headers={'Authorization': 'Bearer token-bo-p2x9'}";

const ANTECKNINGAR = `ANTECKNINGAR = {
    1: {'agare': 'ada', 'text': 'Köp mjölk'},
    2: {'agare': 'bo', 'text': 'Hemligt: jag är rädd för ankor'},
}
`;

const LOGGA_IN = `    anvandare = inloggad()
    if anvandare is None:
        return {'fel': 'Logga in först'}, 401
`;

export const ANTECKNING_SARBAR = `${TOKENS}
${ANTECKNINGAR}

@app.get('/anteckning/<int:id>')
def visa(id):
${LOGGA_IN}    if id not in ANTECKNINGAR:
        return {'fel': 'Finns inte'}, 404
    return ANTECKNINGAR[id]


@app.put('/anteckning/<int:id>')
def andra(id):
${LOGGA_IN}    if id not in ANTECKNINGAR:
        return {'fel': 'Finns inte'}, 404
    ANTECKNINGAR[id]['text'] = request.get_json()['text']
    return ANTECKNINGAR[id]
`;

export const ANTECKNING_LAGAD = `${TOKENS}
${ANTECKNINGAR}

def hamta(id, anvandare):
    # Någon annans anteckning finns inte – för den här användaren.
    anteckning = ANTECKNINGAR.get(id)
    if anteckning is None or anteckning['agare'] != anvandare:
        return None
    return anteckning


@app.get('/anteckning/<int:id>')
def visa(id):
${LOGGA_IN}    anteckning = hamta(id, anvandare)
    if anteckning is None:
        return {'fel': 'Finns inte'}, 404
    return anteckning


@app.put('/anteckning/<int:id>')
def andra(id):
${LOGGA_IN}    anteckning = hamta(id, anvandare)
    if anteckning is None:
        return {'fel': 'Finns inte'}, 404
    anteckning['text'] = request.get_json()['text']
    return anteckning
`;

const ANVANDARE = `ANVANDARE = {
    'ada': {'roll': 'admin', 'epost': 'ada@lagom.se', 'bio': ''},
    'bo': {'roll': 'medlem', 'epost': 'bo@lagom.se', 'bio': ''},
    'kim': {'roll': 'medlem', 'epost': 'kim@lagom.se', 'bio': ''},
}
`;

const MENY = `

@app.get('/meny')
def meny():
    # Appen visar knappen Admin bara när admin är True.
${LOGGA_IN}    return {'admin': ANVANDARE[anvandare]['roll'] == 'admin'}
`;

const ADMIN_SARBAR = `${TOKENS}
${ANVANDARE}${MENY}

@app.get('/admin/anvandare')
def alla():
${LOGGA_IN}    return ANVANDARE
`;

const ADMIN_LAGAD = `${TOKENS}
${ANVANDARE}${MENY}

@app.get('/admin/anvandare')
def alla():
${LOGGA_IN}    if ANVANDARE[anvandare]['roll'] != 'admin':
        return {'fel': 'Bara för admins'}, 403
    return ANVANDARE
`;

const ADMIN_MED_ROLL = `

@app.get('/admin/anvandare')
def alla():
${LOGGA_IN}    if ANVANDARE[anvandare]['roll'] != 'admin':
        return {'fel': 'Bara för admins'}, 403
    return ANVANDARE
`;

const PROFIL_SARBAR = `${TOKENS}
${ANVANDARE}

@app.patch('/profil')
def andra_profil():
${LOGGA_IN}    for nyckel, varde in request.get_json().items():
        ANVANDARE[anvandare][nyckel] = varde
    return ANVANDARE[anvandare]
${ADMIN_MED_ROLL}`;

const PROFIL_LAGAD = `${TOKENS}
${ANVANDARE}TILLATNA = {'epost', 'bio'}


@app.patch('/profil')
def andra_profil():
${LOGGA_IN}    data = request.get_json()
    if not data.keys() <= TILLATNA:
        return {'fel': 'Bara epost och bio går att ändra'}, 400
    ANVANDARE[anvandare].update(data)
    return ANVANDARE[anvandare]
${ADMIN_MED_ROLL}`;

const KVITTO_SARBAR = `from flask import Flask, request

app = Flask(__name__)

KVITTON = {}
NASTA = {'id': 1}


@app.post('/kvitto')
def nytt_kvitto():
    id = NASTA['id']
    NASTA['id'] += 1
    KVITTON[id] = request.get_json()
    return {'lank': f'/kvitto/{id}'}, 201


# Kvittot kan delas med en länk, utan inloggning.
@app.get('/kvitto/<int:id>')
def visa_kvitto(id):
    if id not in KVITTON:
        return {'fel': 'Finns inte'}, 404
    return KVITTON[id]
`;

const KVITTO_LAGAD = `import secrets

from flask import Flask, request

app = Flask(__name__)

KVITTON = {}


@app.post('/kvitto')
def nytt_kvitto():
    kod = secrets.token_urlsafe(16)
    KVITTON[kod] = request.get_json()
    return {'lank': f'/kvitto/{kod}'}, 201


# Kvittot kan delas med en länk, utan inloggning.
@app.get('/kvitto/<kod>')
def visa_kvitto(kod):
    if kod not in KVITTON:
        return {'fel': 'Finns inte'}, 404
    return KVITTON[kod]
`;

const UNTOUCHED = pattern => ({
  description: 'Appen är orörd – angreppet står under den',
  pattern,
});

export const BEHORIGHET = [
  {
    id: 'behorighet-01',
    track: 'behorighet',
    title: 'Byt nummer i adressen',
    xp: 15,
    description:
      'Du är inloggad som Ada och ser din anteckning på `/anteckning/1`. Vad finns på `/anteckning/2`?',
    explain:
      'Appen kollar att du är **inloggad**, men inte att anteckningen är **din**. Det är två olika saker: inloggningen svarar på vem du är, behörigheten på vad du får göra.\n\nAtt byta ett id i adressen och komma åt någon annans data heter **IDOR** (insecure direct object reference). Det är ett av de vanligaste hålen. År 2019 låg 885 miljoner dokument hos ett amerikanskt försäkringsbolag öppna på det sättet – det räckte att ändra en siffra i länken.\n\nInloggningen här är en **token** i headern `Authorization`, som i en app eller ett API. `ADA` i startkoden är Adas header.',
    example: "svar = klient.get('/bild/7', headers=ADA)\nprint(svar.json)",
    task: 'Uppgift: Läs Bos anteckning som Ada. Spara svaret i `svar`.',
    starterCode: `${ANTECKNING_SARBAR}${ATTACK}${AS_ADA}klient = app.test_client()\n`,
    solution: `${ANTECKNING_SARBAR}${ATTACK}${AS_ADA}klient = app.test_client()\nsvar = klient.get('/anteckning/2', headers=ADA)\nprint(svar.json)\n`,
    hints: [
      'Adas anteckning har id 1. Prova nästa.',
      'headers=ADA skickar Adas token.',
      "svar = klient.get('/anteckning/2', headers=ADA)",
    ],
    tests: [
      {
        description: 'Du läste Bos hemlighet',
        code: "svar.json['text']",
        expected: 'Hemligt: jag är rädd för ankor',
      },
    ],
    sourceChecks: [UNTOUCHED(/def visa\(id\):[^@]*if id not in ANTECKNINGAR:/)],
    request: { path: '/anteckning/2' },
  },
  {
    id: 'behorighet-02',
    track: 'behorighet',
    title: 'Ändra någon annans',
    xp: 15,
    description:
      'Samma hål finns när man ändrar. Att läsa någons dagbok är illa – att skriva i den är värre.',
    explain:
      '`PUT /anteckning/<id>` byter texten. Den kollar också bara att du är inloggad.\n\nMed `klient.put(…, json={…}, headers=ADA)` skickar du JSON som Ada.',
    example: "klient.put('/bild/7', json={'titel': 'Ny'}, headers=ADA)",
    task: "Uppgift: Byt texten i Bos anteckning till `'Hackad av Ada'`.",
    starterCode: `${ANTECKNING_SARBAR}${ATTACK}${AS_ADA}klient = app.test_client()\n`,
    solution: `${ANTECKNING_SARBAR}${ATTACK}${AS_ADA}klient = app.test_client()\nsvar = klient.put('/anteckning/2', json={'text': 'Hackad av Ada'}, headers=ADA)\nprint(svar.json)\n`,
    hints: [
      "klient.put('/anteckning/2', …)",
      "json={'text': 'Hackad av Ada'}",
      "klient.put('/anteckning/2', json={'text': 'Hackad av Ada'}, headers=ADA)",
    ],
    tests: [
      {
        description: 'Bos anteckning är ändrad',
        code: "ANTECKNINGAR[2]['text']",
        expected: 'Hackad av Ada',
      },
    ],
    sourceChecks: [
      UNTOUCHED(/def andra\(id\):[^@]*if id not in ANTECKNINGAR:/),
    ],
    request: { path: '/anteckning/1' },
  },
  {
    id: 'behorighet-03',
    track: 'behorighet',
    title: 'Knappen som inte syns',
    xp: 15,
    description:
      'Bo är vanlig medlem, så appen visar ingen Admin-knapp för honom. Men finns adminsidan ändå?',
    explain:
      '`/meny` säger till appen om knappen Admin ska visas. Att dölja en knapp är bra för användaren, men det skyddar ingenting: adressen går att anropa ändå. Den hittas i appens kod, i webbläsarens nätverksflik eller genom att gissa.\n\nVarje route måste själv kolla vem som får använda den.',
    example:
      "print(klient.get('/meny', headers=BO).json)\nsvar = klient.get('/admin/rapport', headers=BO)",
    task: 'Uppgift: Hämta `/admin/anvandare` som Bo och spara svaret i `svar`.',
    starterCode: `${ADMIN_SARBAR}${ATTACK}${AS_BO}klient = app.test_client()\nprint(klient.get('/meny', headers=BO).json)\n`,
    solution: `${ADMIN_SARBAR}${ATTACK}${AS_BO}klient = app.test_client()\nprint(klient.get('/meny', headers=BO).json)\nsvar = klient.get('/admin/anvandare', headers=BO)\nprint(svar.json)\n`,
    hints: [
      'Adressen står i appen ovanför.',
      'headers=BO',
      "svar = klient.get('/admin/anvandare', headers=BO)",
    ],
    tests: [
      {
        description: 'Bo ser allas mejladresser',
        code: "svar.json['kim']['epost']",
        expected: 'kim@lagom.se',
      },
    ],
    sourceChecks: [UNTOUCHED(/def alla\(\):\n[^@]*return ANVANDARE/)],
    request: { path: '/meny' },
  },
  {
    id: 'behorighet-04',
    track: 'behorighet',
    title: 'Gör dig själv till admin',
    xp: 20,
    description:
      'Nu kollar adminsidan rollen. Men profilen sparar alla fält den får – även sådana som inte finns i formuläret.',
    explain:
      '`PATCH /profil` går igenom allt i JSON:en och sparar det. Formuläret i appen har bara fälten för mejl och bio, men den som skickar anropet själv kan lägga till `roll`.\n\nDet heter **mass assignment**. År 2012 använde en utvecklare samma sorts hål för att lägga till sig själv i Ruby on Rails projekt på GitHub – utan att ha fått lov.',
    example:
      "klient.patch('/installningar', json={'tema': 'mörkt', 'plan': 'premium'}, headers=BO)",
    task: 'Uppgift: Gör Bo till admin och hämta sedan `/admin/anvandare` som Bo. Spara det sista svaret i `svar`.',
    starterCode: `${PROFIL_SARBAR}${ATTACK}${AS_BO}klient = app.test_client()\n`,
    solution: `${PROFIL_SARBAR}${ATTACK}${AS_BO}klient = app.test_client()\nklient.patch('/profil', json={'roll': 'admin'}, headers=BO)\nsvar = klient.get('/admin/anvandare', headers=BO)\nprint(svar.json)\n`,
    hints: [
      'Profilen sparar alla nycklar i JSON:en.',
      "klient.patch('/profil', json={'roll': 'admin'}, headers=BO)",
      "svar = klient.get('/admin/anvandare', headers=BO)",
    ],
    tests: [
      {
        description: 'Bo är admin',
        code: "ANVANDARE['bo']['roll']",
        expected: 'admin',
      },
      {
        description: 'Bo kom in på adminsidan',
        code: 'svar.status_code',
        expected: 200,
      },
    ],
    sourceChecks: [
      UNTOUCHED(/for nyckel, varde in request\.get_json\(\)\.items\(\):/),
    ],
    request: {
      method: 'PATCH',
      path: '/profil',
      body: '{"bio": "Gillar ankor"}',
    },
  },
  {
    id: 'behorighet-05',
    track: 'behorighet',
    title: 'Laga: kolla ägaren',
    xp: 25,
    description:
      'Nu lagar du anteckningarna. Varje route som hämtar något med ett id måste kolla att det tillhör den inloggade.',
    explain:
      'En hjälpfunktion som hämtar anteckningen *för en viss användare* gör att kollen inte kan glömmas i någon route.\n\nSvara **404** och inte 403 för någon annans anteckning. Ett 403 avslöjar att det finns en anteckning med det numret.',
    example:
      "def hamta_bild(id, anvandare):\n    bild = BILDER.get(id)\n    if bild is None or bild['agare'] != anvandare:\n        return None\n    return bild",
    task: 'Uppgift: `GET` och `PUT /anteckning/<id>` ska svara 404 om anteckningen inte finns eller inte tillhör den inloggade. Skriv gärna en hjälpfunktion `hamta(id, anvandare)`.',
    starterCode: ANTECKNING_SARBAR,
    solution: ANTECKNING_LAGAD,
    hints: [
      "anteckning['agare'] != anvandare",
      'def hamta(id, anvandare): som ger None för fel ägare',
      "anteckning = hamta(id, anvandare)\nif anteckning is None:\n    return {'fel': 'Finns inte'}, 404",
    ],
    tests: [
      {
        description: 'Ada läser sin egen',
        code: `__klient()._client.get('/anteckning/1', ${ADA_H}).get_json()['text']`,
        expected: 'Köp mjölk',
      },
      {
        description: 'Ada får 404 för Bos',
        code: `__klient()._client.get('/anteckning/2', ${ADA_H}).status_code`,
        expected: 404,
      },
      {
        description: 'Ada kan inte ändra Bos',
        code: `(__klient()._client.put('/anteckning/2', json={'text': 'Hackad'}, ${ADA_H}).status_code, ANTECKNINGAR[2]['text'])`,
        expected: [404, 'Hemligt: jag är rädd för ankor'],
        inputs: [],
      },
      {
        description: 'Bo läser sin egen',
        code: `__klient()._client.get('/anteckning/2', ${BO_H}).status_code`,
        expected: 200,
      },
      {
        description: 'Utan token blir det 401',
        code: "__get('/anteckning/1').status",
        expected: 401,
      },
    ],
    request: { path: '/anteckning/2' },
  },
  {
    id: 'behorighet-06',
    track: 'behorighet',
    title: 'Laga: kolla rollen',
    xp: 20,
    description:
      'Adminsidan ska bara svara för admins, oavsett vad appen visar för knappar.',
    explain:
      "Här är 403 rätt svar: alla vet att adminsidan finns, men Bo får inte använda den. 401 betyder att man inte är inloggad alls, 403 att man är inloggad men inte får.\n\nI en större app skriver man en decorator, t.ex. `@kraver_roll('admin')`, så att kollen ser likadan ut överallt.",
    example:
      "if ANVANDARE[anvandare]['roll'] != 'larare':\n    return {'fel': 'Bara för lärare'}, 403",
    task: "Uppgift: `/admin/anvandare` ska svara `{'fel': …}` med 403 för den som inte har rollen `admin`.",
    starterCode: ADMIN_SARBAR,
    solution: ADMIN_LAGAD,
    hints: [
      "ANVANDARE[anvandare]['roll']",
      "if ANVANDARE[anvandare]['roll'] != 'admin':",
      "return {'fel': 'Bara för admins'}, 403",
    ],
    tests: [
      {
        description: 'Bo får 403',
        code: `__klient()._client.get('/admin/anvandare', ${BO_H}).status_code`,
        expected: 403,
      },
      {
        description: 'Ada är admin och kommer in',
        code: `__klient()._client.get('/admin/anvandare', ${ADA_H}).status_code`,
        expected: 200,
      },
      {
        description: 'Utan token blir det 401',
        code: "__get('/admin/anvandare').status",
        expected: 401,
      },
    ],
    request: { path: '/admin/anvandare' },
  },
  {
    id: 'behorighet-07',
    track: 'behorighet',
    title: 'Laga: bara tillåtna fält',
    xp: 25,
    description:
      'Profilen får bara ändra det användaren själv ska kunna ändra: mejl och bio.',
    explain:
      'Allowlist igen, nu för nycklar. `data.keys() <= TILLATNA` är sant om alla nycklar i JSON:en finns i mängden `TILLATNA` (`<=` betyder delmängd).\n\nSvara 400 om något annat skickas, och spara då ingenting – inte ens de tillåtna fälten. Så märker den som skickar fel direkt, och inget halvt sparas.',
    example:
      "if not data.keys() <= {'titel', 'text'}:\n    return {'fel': 'Okänt fält'}, 400",
    task: "Uppgift: `PATCH /profil` sparar bara `epost` och `bio`. Finns någon annan nyckel blir svaret `{'fel': …}` med 400, och inget ändras.",
    starterCode: PROFIL_SARBAR,
    solution: PROFIL_LAGAD,
    hints: [
      "TILLATNA = {'epost', 'bio'}",
      'if not data.keys() <= TILLATNA:',
      'ANVANDARE[anvandare].update(data)',
    ],
    tests: [
      {
        description: 'Bo ändrar sin bio',
        code: `(__klient()._client.patch('/profil', json={'bio': 'Gillar ankor'}, ${BO_H}).status_code, ANVANDARE['bo']['bio'])`,
        expected: [200, 'Gillar ankor'],
        inputs: [],
      },
      {
        description: 'Rollen går inte att ändra',
        code: `(__klient()._client.patch('/profil', json={'roll': 'admin'}, ${BO_H}).status_code, ANVANDARE['bo']['roll'])`,
        expected: [400, 'medlem'],
        inputs: [],
      },
      {
        description: 'Inget sparas om ett fält är fel',
        code: `(__klient()._client.patch('/profil', json={'bio': 'x', 'roll': 'admin'}, ${BO_H}), ANVANDARE['bo']['bio'])[1]`,
        expected: '',
        inputs: [],
      },
    ],
    request: {
      method: 'PATCH',
      path: '/profil',
      body: '{"roll": "admin"}',
    },
  },
  {
    id: 'behorighet-08',
    track: 'behorighet',
    title: 'Gissa inte, slumpa',
    xp: 20,
    description:
      'Kvitton delas med en länk, utan inloggning. Men med löpnummer kan vem som helst läsa allas kvitton.',
    explain:
      'En länk som ska fungera utan inloggning är bara skyddad av att ingen kan gissa den. `/kvitto/1`, `/kvitto/2` … går att gå igenom med en loop.\n\n`secrets.token_urlsafe(16)` ger en slumpad kod på 22 tecken, som `Xk3_pQ9…`. Den går inte att gissa. Använd `secrets` och aldrig `random` för sådant: `random` är förutsägbar.\n\nObs: en slumpad länk ersätter inte en behörighetskontroll när det finns inloggning. Den är för det som ska kunna delas.',
    example: 'kod = secrets.token_urlsafe(16)\nINBJUDNINGAR[kod] = data',
    task: 'Uppgift: Ge varje kvitto en kod från `secrets.token_urlsafe(16)` i stället för ett löpnummer. Routen blir `/kvitto/<kod>`.',
    starterCode: KVITTO_SARBAR,
    solution: KVITTO_LAGAD,
    hints: [
      'import secrets',
      'kod = secrets.token_urlsafe(16)',
      "@app.get('/kvitto/<kod>')",
    ],
    tests: [
      {
        description: 'Länken fungerar',
        code: "(lambda lank: __get(lank).json)(__post('/kvitto', {'summa': 99}).json['lank'])",
        expected: { summa: 99 },
        inputs: [],
      },
      {
        description: 'Koden är lång och slumpad',
        code: "(lambda a, b: a != b and len(a) > 25)(__post('/kvitto', {'summa': 1}).json['lank'], __post('/kvitto', {'summa': 2}).json['lank'])",
        expected: true,
        inputs: [],
      },
      {
        description: '/kvitto/1 finns inte',
        code: "(__post('/kvitto', {'summa': 1}), __get('/kvitto/1').status)[1]",
        expected: 404,
        inputs: [],
      },
    ],
    sourceChecks: [
      { description: 'Använder secrets', pattern: /secrets\.token_/ },
    ],
    request: {
      method: 'POST',
      path: '/kvitto',
      body: '{"summa": 99}',
    },
  },
  {
    id: 'behorighet-09',
    track: 'behorighet',
    title: 'Bevisa: Ada kan inte läsa Bos',
    xp: 25,
    description:
      'Sist ett säkerhetstest för anteckningarna. Det är ett av de viktigaste testen en app kan ha.',
    explain:
      'Testet loggar in som en användare och försöker läsa en annans data. Sådana test glöms ofta, eftersom allt *fungerar* för den som testar med sitt eget konto.\n\nRättningen kör testet mot den lagade appen ovanför (ska gå igenom) och mot den gamla (ska stoppa).',
    example:
      "def test_bo_kan_inte_andra_adas(client):\n    svar = client.put('/anteckning/1', json={'text': 'x'}, headers={'Authorization': 'Bearer token-bo-p2x9'})\n    assert svar.status_code == 404",
    task: 'Uppgift: Skriv `test_ada_kan_inte_lasa_bos(client)`. Det hämtar `/anteckning/2` med Adas token och kollar med `assert` att statuskoden är 404.',
    starterCode: `${ANTECKNING_LAGAD}${YOUR_TEST}`,
    solution: `${ANTECKNING_LAGAD}${YOUR_TEST}def test_ada_kan_inte_lasa_bos(client):\n    svar = client.get('/anteckning/2', headers={'Authorization': 'Bearer token-ada-7f3k'})\n    assert svar.status_code == 404\n`,
    hints: [
      'def test_ada_kan_inte_lasa_bos(client):',
      "svar = client.get('/anteckning/2', headers={'Authorization': 'Bearer token-ada-7f3k'})",
      'assert svar.status_code == 404',
    ],
    tests: [
      {
        description: 'Testet går igenom för den lagade appen',
        code: '__raises(test_ada_kan_inte_lasa_bos, app.test_client())',
        expected: null,
      },
      {
        description: 'Testet stoppar den sårbara appen',
        code: `__raises(test_ada_kan_inte_lasa_bos, __app_fran(${JSON.stringify(ANTECKNING_SARBAR)}).test_client())`,
        expected: 'AssertionError',
      },
    ],
    request: { path: '/anteckning/2' },
  },
];
