// Bana 1: tänk som en angripare. Eleven skickar egna anrop med
// app.test_client() och ser att allt i ett anrop går att ändra: adressen,
// formuläret och headers. Sedan lagas appen så att servern bestämmer.
// Appen står överst i startkoden, och angreppet skrivs under den.

const HEAD = 'from flask import Flask, request\n\napp = Flask(__name__)\n';
export const ATTACK = '\n\n# --- Ditt angrepp ---\n';
export const YOUR_TEST = '\n\n# --- Ditt test ---\n';

// Butikens produkter. Julkalendern är inte släppt än.
const PRODUKTER = `PRODUKTER = {
    1: {'namn': 'Mugg', 'pris': 99, 'slappt': True},
    2: {'namn': 'Tygkasse', 'pris': 149, 'slappt': True},
    3: {'namn': 'Mössa', 'pris': 199, 'slappt': True},
    4: {'namn': 'Hemliga julkalendern', 'pris': 499, 'slappt': False},
}
`;

const START = `@app.get('/')
def start():
    return 'Välkommen till Butiken Lagom!'
`;

const PRODUKT_SARBAR = `${HEAD}
${PRODUKTER}

@app.get('/produkt')
def produkt():
    id = request.args.get('id', type=int)
    if id not in PRODUKTER:
        return {'fel': 'Finns inte'}, 404
    return PRODUKTER[id]
`;

const PRODUKT_LAGAD = `${HEAD}
${PRODUKTER}

@app.get('/produkt')
def produkt():
    id = request.args.get('id', type=int)
    if id not in PRODUKTER or not PRODUKTER[id]['slappt']:
        return {'fel': 'Finns inte'}, 404
    return PRODUKTER[id]
`;

const KASSA = `${HEAD}
PRISER = {'mugg': 99, 'kasse': 149}


@app.get('/kassa')
def kassa():
    return '''<form method="post" action="/kop">
  <input type="hidden" name="produkt" value="mugg">
  <input type="hidden" name="pris" value="99">
  <button>Köp muggen för 99 kr</button>
</form>'''
`;

export const KOP_SARBAR = `${KASSA}

@app.post('/kop')
def kop():
    produkt = request.form['produkt']
    pris = request.form['pris']
    return f'Tack! Du köpte {produkt} för {pris} kr.'
`;

export const KOP_LAGAD = `${KASSA}

@app.post('/kop')
def kop():
    produkt = request.form['produkt']
    pris = PRISER.get(produkt)
    if pris is None:
        return {'fel': 'Okänd produkt'}, 400
    return f'Tack! Du köpte {produkt} för {pris} kr.'
`;

const ADMIN = `${HEAD}

@app.get('/admin')
def admin():
    # Proxyn framför appen sätter X-Roll för inloggade admins.
    if request.headers.get('X-Roll') != 'admin':
        return {'fel': 'Bara för admins'}, 403
    return {'ordrar': 1342, 'kassa': '84 300 kr'}
`;

const ANTAL_SARBAR = `${HEAD}
PRISER = {'mugg': 99, 'kasse': 149}


@app.post('/kop')
def kop():
    produkt = request.form['produkt']
    antal = int(request.form['antal'])
    summa = PRISER[produkt] * antal
    return f'Att betala: {summa} kr'
`;

const ANTAL_LAGAD = `${HEAD}
PRISER = {'mugg': 99, 'kasse': 149}


@app.post('/kop')
def kop():
    produkt = request.form.get('produkt')
    if produkt not in PRISER:
        return {'fel': 'Okänd produkt'}, 400
    antal = request.form.get('antal', type=int)
    if antal is None or not 1 <= antal <= 10:
        return {'fel': 'Antal måste vara 1–10'}, 400
    summa = PRISER[produkt] * antal
    return f'Att betala: {summa} kr'
`;

const UNTOUCHED = pattern => ({
  description: 'Appen är orörd – angreppet står under den',
  pattern,
});

export const ANGRIPARE = [
  {
    id: 'angripare-01',
    track: 'angripare',
    title: 'Din första request',
    xp: 10,
    description:
      'I den här kursen är du först angriparen. Du hackar små appar för att se hur hålen ser ut – och lagar dem sedan.',
    explain:
      "**Regel nummer ett: angrip bara det du har lov till.** Att ta sig in i någon annans system utan lov är **dataintrång**, ett brott (brottsbalken 4 kap. 9 c §), även om man bara ville testa. Här angriper du bara appar som körs i din egen webbläsare. Vill du öva på riktiga sajter finns bug bounty-program, där företag ger lov – och betalar för hålen man hittar.\n\nEn angripare använder inte webbläsaren. Hen skickar egna anrop, **requests**, direkt till servern. I Flask gör `app.test_client()` det: `klient.get('/')` hämtar startsidan precis som en webbläsare. `svar.status_code` är statuskoden och `svar.text` texten. (På riktigt används verktyg som curl eller Burp Suite, men det är samma sak.)",
    example:
      "klient = app.test_client()\nsvar = klient.get('/om')\nprint(svar.status_code)\nprint(svar.text)",
    task: 'Uppgift: Under *Ditt angrepp*: skapa en klient, hämta `/` och spara svaret i `svar`. Skriv ut statuskoden och texten.',
    starterCode: `${HEAD}\n\n${START}${ATTACK}`,
    solution: `${HEAD}\n\n${START}${ATTACK}klient = app.test_client()\nsvar = klient.get('/')\nprint(svar.status_code)\nprint(svar.text)\n`,
    hints: [
      'klient = app.test_client()',
      "svar = klient.get('/')",
      'print(svar.status_code)\nprint(svar.text)',
    ],
    tests: [
      {
        description: 'svar är startsidan',
        code: 'svar.text',
        expected: 'Välkommen till Butiken Lagom!',
      },
      {
        description: 'Statuskoden skrivs ut',
        code: "'200' in __output",
        expected: true,
      },
    ],
    request: { path: '/' },
  },
  {
    id: 'angripare-02',
    track: 'angripare',
    title: 'Det som inte länkas',
    xp: 15,
    description:
      'Butiken visar produkt 1, 2 och 3. Men adressen avslöjar att produkterna har nummer – vad finns på nästa nummer?',
    explain:
      "Det första en angripare gör är att gissa adresser. Syns `/produkt?id=3` är det lätt att pröva `id=4`. Det som inte länkas är inte hemligt.\n\nDelen efter `?` är **query string**, parametrarna i adressen. Du kan skriva dem direkt, `klient.get('/produkt?id=4')`, eller låta Flask bygga dem: `klient.get('/produkt', query_string={'id': 4})`.\n\nSvarar appen med JSON läser du det med `svar.json`, som blir en dictionary.",
    example:
      "svar = klient.get('/sida', query_string={'nummer': 7})\nprint(svar.json)",
    task: 'Uppgift: Hitta produkten som inte är släppt än. Spara svaret i `svar` och skriv ut `svar.json`.',
    starterCode: `${PRODUKT_SARBAR}${ATTACK}klient = app.test_client()\n`,
    solution: `${PRODUKT_SARBAR}${ATTACK}klient = app.test_client()\nsvar = klient.get('/produkt?id=4')\nprint(svar.json)\n`,
    hints: [
      'Produkterna har nummer 1, 2, 3 …',
      "klient.get('/produkt?id=…')",
      "svar = klient.get('/produkt?id=4')",
    ],
    tests: [
      {
        description: 'Du hittade den hemliga produkten',
        code: "svar.json['namn']",
        expected: 'Hemliga julkalendern',
      },
    ],
    sourceChecks: [UNTOUCHED(/if id not in PRODUKTER:/)],
    request: { path: '/produkt?id=1' },
  },
  {
    id: 'angripare-03',
    track: 'angripare',
    title: 'Laga: servern bestämmer',
    xp: 15,
    description:
      'Nu byter du sida. Julkalendern ska inte gå att se förrän den släppts, vilket nummer någon än skriver.',
    explain:
      'Kontrollen måste göras på servern, i route-funktionen, varje gång. Att startsidan inte länkar till produkten skyddar ingenting.\n\nSvara **404** för en produkt som inte är släppt, inte 403. Ett 403 avslöjar att det finns något där.',
    example:
      "if id not in SIDOR or not SIDOR[id]['publicerad']:\n    return {'fel': 'Finns inte'}, 404",
    task: 'Uppgift: `/produkt` ska svara 404 för en produkt som inte är släppt (`slappt` är `False`), precis som för en som inte finns.',
    starterCode: PRODUKT_SARBAR,
    solution: PRODUKT_LAGAD,
    hints: [
      "PRODUKTER[id]['slappt'] säger om den är släppt.",
      'Lägg till ett villkor med or i if-satsen.',
      "if id not in PRODUKTER or not PRODUKTER[id]['slappt']:",
    ],
    tests: [
      {
        description: 'Julkalendern ger 404',
        code: "__get('/produkt?id=4').status",
        expected: 404,
      },
      {
        description: 'Muggen syns',
        code: "__get('/produkt?id=1').json['namn']",
        expected: 'Mugg',
      },
      {
        description: 'Ett nummer som inte finns ger 404',
        code: "__get('/produkt?id=9').status",
        expected: 404,
      },
    ],
    request: { path: '/produkt?id=4' },
  },
  {
    id: 'angripare-04',
    track: 'angripare',
    title: 'Ett dolt fält',
    xp: 15,
    description:
      'Kassan skickar priset i ett dolt fält i formuläret. Det syns inte på skärmen – men det går att ändra.',
    explain:
      '`type="hidden"` döljer fältet för den som tittar på sidan, inte för den som skickar anropet. Allt i ett formulär är bara förslag från webbläsaren: dolda fält, `maxlength`, `required`, knappar som är avstängda och kontroller i JavaScript.\n\nMed `klient.post(\'/kop\', data={…})` skickar du vilket formulär du vill, med vilka värden du vill. Öppna `/kassa` med 📮 för att se formuläret.',
    example:
      "svar = klient.post('/skicka', data={'namn': 'Ada', 'gava': 'ja'})\nprint(svar.text)",
    task: 'Uppgift: Köp muggen för 1 kr. Spara svaret i `svar` och skriv ut texten.',
    starterCode: `${KOP_SARBAR}${ATTACK}klient = app.test_client()\n`,
    solution: `${KOP_SARBAR}${ATTACK}klient = app.test_client()\nsvar = klient.post('/kop', data={'produkt': 'mugg', 'pris': '1'})\nprint(svar.text)\n`,
    hints: [
      'Formuläret skickar produkt och pris till /kop.',
      "klient.post('/kop', data={…})",
      "svar = klient.post('/kop', data={'produkt': 'mugg', 'pris': '1'})",
    ],
    tests: [
      {
        description: 'Muggen för 1 kr',
        code: 'svar.text',
        expected: 'Tack! Du köpte mugg för 1 kr.',
      },
    ],
    sourceChecks: [UNTOUCHED(/pris = request\.form\['pris'\]/)],
    request: { path: '/kassa' },
  },
  {
    id: 'angripare-05',
    track: 'angripare',
    title: 'Laga: priset kommer från servern',
    xp: 20,
    description:
      'Webbläsaren får säga vad kunden vill köpa. Vad det kostar bestämmer servern.',
    explain:
      'Allt som kommer i anropet är **input**, och input kan vara vad som helst. Det enda servern kan lita på är det den själv vet: priserna står redan i `PRISER`.\n\n`PRISER.get(produkt)` ger priset, eller `None` om produkten inte finns. Det dolda fältet `pris` kan stå kvar i formuläret – servern bryr sig bara inte om det.',
    example:
      "avgift = AVGIFTER.get(klass)\nif avgift is None:\n    return {'fel': 'Okänd klass'}, 400",
    task: "Uppgift: `/kop` ska ta priset från `PRISER` och strunta i fältet `pris`. En okänd produkt ger `{'fel': 'Okänd produkt'}` med 400.",
    starterCode: KOP_SARBAR,
    solution: KOP_LAGAD,
    hints: [
      "Läs inte request.form['pris'] alls.",
      'pris = PRISER.get(produkt)',
      "if pris is None:\n    return {'fel': 'Okänd produkt'}, 400",
    ],
    tests: [
      {
        description: 'Priset 1 kr struntar servern i',
        code: "__post('/kop', form={'produkt': 'mugg', 'pris': '1'}).text",
        expected: 'Tack! Du köpte mugg för 99 kr.',
      },
      {
        description: 'Kassen kostar 149 kr',
        code: "__post('/kop', form={'produkt': 'kasse'}).text",
        expected: 'Tack! Du köpte kasse för 149 kr.',
      },
      {
        description: 'En okänd produkt ger 400',
        code: "__post('/kop', form={'produkt': 'bil', 'pris': '1'}).status",
        expected: 400,
      },
    ],
    sourceChecks: [
      {
        description: 'Läser inte priset från formuläret',
        pattern: /request\.form(\[['"]pris|\.get\(\s*['"]pris)/,
        forbidden: true,
      },
    ],
    request: {
      method: 'POST',
      path: '/kop',
      kind: 'form',
      body: 'produkt=mugg&pris=1',
    },
  },
  {
    id: 'angripare-06',
    track: 'angripare',
    title: 'Headers är också input',
    xp: 15,
    description:
      'Adminsidan släpper bara in den som har headern `X-Roll: admin`. Den sätts av servern framför appen – tror appen.',
    explain:
      "**Headers** är rader med extra information i ett anrop, t.ex. vilken webbläsare det är (`User-Agent`) eller vilken sida man kom från (`Referer`). Webbläsaren sätter dem själv, men den som skickar anropet kan skriva vad som helst.\n\nMed `klient.get('/sida', headers={'Namn': 'värde'})` skickar du egna. Lita aldrig på en header för att avgöra vem någon är – riktig inloggning kommer längre fram i kursen.",
    example:
      "svar = klient.get('/hemligt', headers={'X-Hemlig': 'ja'})\nprint(svar.json)",
    task: 'Uppgift: Ta dig in på `/admin` och läs hur många ordrar butiken har. Spara svaret i `svar`.',
    starterCode: `${ADMIN}${ATTACK}klient = app.test_client()\n`,
    solution: `${ADMIN}${ATTACK}klient = app.test_client()\nsvar = klient.get('/admin', headers={'X-Roll': 'admin'})\nprint(svar.json)\n`,
    hints: [
      "Appen läser request.headers.get('X-Roll').",
      "klient.get('/admin', headers={…})",
      "svar = klient.get('/admin', headers={'X-Roll': 'admin'})",
    ],
    tests: [
      {
        description: 'Du är inne på adminsidan',
        code: "svar.json['ordrar']",
        expected: 1342,
      },
    ],
    sourceChecks: [UNTOUCHED(/!= 'admin':/)],
    request: { path: '/admin' },
  },
  {
    id: 'angripare-07',
    track: 'angripare',
    title: 'Minus tio muggar',
    xp: 15,
    description:
      'Kassan räknar pris gånger antal. Utvecklaren tänkte på 1, 2 och 3 – men inte på allt annat ett tal kan vara.',
    explain:
      'En angripare provar det ingen tänkt på: negativa tal, noll, jättestora tal, text i stället för siffror och tomma fält. Sådana **edge cases** är där hålen finns.\n\nHär räknar appen `PRISER[produkt] * antal`. Vad blir det om `antal` är `-10`? Och vad händer om det är `tre`?',
    example:
      "svar = klient.post('/kop', data={'produkt': 'kasse', 'antal': '0'})\nprint(svar.text)",
    task: 'Uppgift: Få butiken att betala dig 990 kr för muggar: summan ska bli `-990`. Spara svaret i `svar`.',
    starterCode: `${ANTAL_SARBAR}${ATTACK}klient = app.test_client()\n`,
    solution: `${ANTAL_SARBAR}${ATTACK}klient = app.test_client()\nsvar = klient.post('/kop', data={'produkt': 'mugg', 'antal': '-10'})\nprint(svar.text)\n`,
    hints: [
      'En mugg kostar 99 kr. 99 gånger vad blir -990?',
      "data={'produkt': 'mugg', 'antal': …}",
      "svar = klient.post('/kop', data={'produkt': 'mugg', 'antal': '-10'})",
    ],
    tests: [
      {
        description: 'Butiken är skyldig dig pengar',
        code: 'svar.text',
        expected: 'Att betala: -990 kr',
      },
    ],
    sourceChecks: [UNTOUCHED(/antal = int\(request\.form\['antal'\]\)/)],
    request: {
      method: 'POST',
      path: '/kop',
      kind: 'form',
      body: 'produkt=mugg&antal=2',
    },
  },
  {
    id: 'angripare-08',
    track: 'angripare',
    title: 'Laga: tillåt bara det som är rätt',
    xp: 20,
    description:
      'Att förbjuda det farliga missar alltid något. Bestäm i stället vad som är rätt, och neka resten.',
    explain:
      "Det heter **allowlist**: en lista över det som är tillåtet. Motsatsen, att leta efter farliga värden, kallas blocklist och missar alltid något – minus, nollor, `1e9`, tomma fält …\n\n`request.form.get('antal', type=int)` ger ett tal, eller `None` om det inte går att göra om till ett. Då kraschar appen inte heller (500) på `tre`. `1 <= antal <= 10` kollar att talet ligger mellan 1 och 10.",
    example:
      "alder = request.form.get('alder', type=int)\nif alder is None or not 0 <= alder <= 120:\n    return {'fel': 'Ålder 0–120'}, 400",
    task: "Uppgift: `/kop` ska svara 400 med `{'fel': …}` om produkten inte finns i `PRISER` eller om `antal` inte är ett heltal 1–10. Annars som förut.",
    starterCode: ANTAL_SARBAR,
    solution: ANTAL_LAGAD,
    hints: [
      "antal = request.form.get('antal', type=int)",
      'if antal is None or not 1 <= antal <= 10:',
      "if produkt not in PRISER:\n    return {'fel': 'Okänd produkt'}, 400",
    ],
    tests: [
      {
        description: 'Två muggar kostar 198 kr',
        code: "__post('/kop', form={'produkt': 'mugg', 'antal': '2'}).text",
        expected: 'Att betala: 198 kr',
      },
      {
        description: 'Minus tio ger 400',
        code: "__post('/kop', form={'produkt': 'mugg', 'antal': '-10'}).status",
        expected: 400,
      },
      {
        description: 'Noll och elva ger 400',
        code: "[__post('/kop', form={'produkt': 'mugg', 'antal': a}).status for a in ['0', '11']]",
        expected: [400, 400],
      },
      {
        description: 'Text ger 400, inte 500',
        code: "__post('/kop', form={'produkt': 'mugg', 'antal': 'tre'}).status",
        expected: 400,
      },
      {
        description: 'En okänd produkt ger 400',
        code: "__post('/kop', form={'produkt': 'bil', 'antal': '1'}).status",
        expected: 400,
      },
    ],
    request: {
      method: 'POST',
      path: '/kop',
      kind: 'form',
      body: 'produkt=mugg&antal=-10',
    },
  },
  {
    id: 'angripare-09',
    track: 'angripare',
    title: 'Bevisa: ett säkerhetstest',
    xp: 25,
    description:
      'Ett hål som lagats kan komma tillbaka när någon ändrar koden. Ett säkerhetstest gör angreppet varje gång testerna körs – och larmar om det lyckas.',
    explain:
      'Så här ser ett test ut i **pytest**, Pythons vanligaste testverktyg: en funktion som börjar med `test_` och får en `client` (pytest ger den till testet, och det är samma sak som `app.test_client()`). `assert` stoppar testet om villkoret inte stämmer.\n\nRättningen kör ditt test två gånger: mot appen ovanför, som är lagad (testet ska gå igenom), och mot den gamla, sårbara (testet ska stoppa). Ett test som aldrig stoppar skyddar ingenting.',
    example:
      "def test_okand_produkt_ger_400(client):\n    svar = client.post('/kop', data={'produkt': 'bil'})\n    assert svar.status_code == 400",
    task: "Uppgift: Skriv `test_priset_gar_inte_att_andra(client)`. Det ska köpa muggen med `pris` satt till `'1'` och kolla med `assert` att svaret ändå är `'Tack! Du köpte mugg för 99 kr.'`.",
    starterCode: `${KOP_LAGAD}${YOUR_TEST}`,
    solution: `${KOP_LAGAD}${YOUR_TEST}def test_priset_gar_inte_att_andra(client):\n    svar = client.post('/kop', data={'produkt': 'mugg', 'pris': '1'})\n    assert svar.text == 'Tack! Du köpte mugg för 99 kr.'\n`,
    hints: [
      'def test_priset_gar_inte_att_andra(client):',
      "svar = client.post('/kop', data={'produkt': 'mugg', 'pris': '1'})",
      "assert svar.text == 'Tack! Du köpte mugg för 99 kr.'",
    ],
    tests: [
      {
        description: 'Testet går igenom för den lagade appen',
        code: '__raises(test_priset_gar_inte_att_andra, app.test_client())',
        expected: null,
      },
      {
        description: 'Testet stoppar den sårbara appen',
        code: `__raises(test_priset_gar_inte_att_andra, __app_fran(${JSON.stringify(KOP_SARBAR)}).test_client())`,
        expected: 'AssertionError',
      },
    ],
    request: {
      method: 'POST',
      path: '/kop',
      kind: 'form',
      body: 'produkt=mugg&pris=1',
    },
  },
];
