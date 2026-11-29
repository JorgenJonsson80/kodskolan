// Bana 3: XSS. Först fyra angrepp (reflected, stored, förbi en blocklist
// och en javascript:-länk), sedan lagas samma appar med escape, mallar,
// utan |safe och med en allowlist för länkar. Förhandsvisningen under
// 📮 Svaret kör skript i en sandlåda utan origin, så angreppen syns.
import { ATTACK, YOUR_TEST } from './angripare';

const HEAD = 'from flask import Flask, request\n\napp = Flask(__name__)\n';
const MALL_HEAD =
  'from flask import Flask, render_template_string, request\n\napp = Flask(__name__)\n';

export const HACKAD = "<script>document.body.innerHTML = 'Hackad!'</script>";
// Utan citattecken runt attributet, så att den får plats i en Python-sträng
// med dubbla citattecken. Webbläsaren läser den ändå.
const IMG = "<img src=x onerror=document.body.innerHTML='Hackad!'>";
const JS_LINK = "javascript:document.body.innerHTML = 'Hackad!'";

const SOK_SARBAR = `${HEAD}

@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    return f'<h1>Du sökte på: {q}</h1><p>Inga träffar.</p>'
`;

const SOK_LAGAD = `from flask import Flask, request
from markupsafe import escape

app = Flask(__name__)


@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    return f'<h1>Du sökte på: {escape(q)}</h1><p>Inga träffar.</p>'
`;

const SKRIV = `INLAGG = []


@app.post('/gastbok')
def skriv():
    INLAGG.append(request.form['text'])
    return 'Tack!', 201
`;

export const GASTBOK_SARBAR = `${HEAD}
${SKRIV}

@app.get('/gastbok')
def lasa():
    rader = ''.join(f'<p>{text}</p>' for text in INLAGG)
    return f'<h1>Gästboken</h1>{rader}'
`;

export const GASTBOK_LAGAD = `${MALL_HEAD}
SIDA = '''<h1>Gästboken</h1>
{% for text in inlagg %}<p>{{ text }}</p>{% endfor %}'''

${SKRIV}

@app.get('/gastbok')
def lasa():
    return render_template_string(SIDA, inlagg=INLAGG)
`;

const BLOCKLIST = `${HEAD}

@app.get('/sok')
def sok():
    q = request.args.get('q', '')
    # Inga skript!
    q = q.replace('<script>', '').replace('</script>', '')
    return f'<h1>Du sökte på: {q}</h1>'
`;

const PROFIL = `PROFIL = {'namn': 'Ada', 'hemsida': 'https://ada.se'}
`;

const VISA_PROFIL = `@app.get('/profil')
def visa():
    namn = escape(PROFIL['namn'])
    hemsida = escape(PROFIL['hemsida'])
    return f'<h1>{namn}</h1><a href="{hemsida}">Min hemsida</a>'
`;

const PROFIL_HEAD = `from flask import Flask, request
from markupsafe import escape

app = Flask(__name__)

${PROFIL}`;

const PROFIL_SARBAR = `${PROFIL_HEAD}

@app.post('/profil')
def spara():
    PROFIL['hemsida'] = request.form['hemsida']
    return 'Sparat!'


${VISA_PROFIL}`;

const PROFIL_LAGAD = `${PROFIL_HEAD}

@app.post('/profil')
def spara():
    hemsida = request.form['hemsida']
    if not hemsida.startswith(('https://', 'http://')):
        return {'fel': 'Länken måste börja med https://'}, 400
    PROFIL['hemsida'] = hemsida
    return 'Sparat!'


${VISA_PROFIL}`;

const SAFE_HEAD = `from flask import Flask, render_template_string, request
from markupsafe import Markup

app = Flask(__name__)
`;

const SAFE_SARBAR = `${SAFE_HEAD}
SIDA = '''<h1>Gästboken</h1>
<p>{{ hej }}</p>
{% for text in inlagg %}<p>{{ text|safe }}</p>{% endfor %}'''

${SKRIV}

@app.get('/gastbok')
def lasa():
    namn = request.args.get('namn', 'gäst')
    hej = Markup(f'Hej <b>{namn}</b>!')
    return render_template_string(SIDA, inlagg=INLAGG, hej=hej)
`;

const SAFE_LAGAD = `${SAFE_HEAD}
SIDA = '''<h1>Gästboken</h1>
<p>{{ hej }}</p>
{% for text in inlagg %}<p>{{ text }}</p>{% endfor %}'''

${SKRIV}

@app.get('/gastbok')
def lasa():
    namn = request.args.get('namn', 'gäst')
    hej = Markup('Hej <b>{}</b>!').format(namn)
    return render_template_string(SIDA, inlagg=INLAGG, hej=hej)
`;

const UNTOUCHED = pattern => ({
  description: 'Appen är orörd – angreppet står under den',
  pattern,
});

// Ett testuttryck som skriver ett inlägg och läser gästboken.
const postAndRead = text =>
  `(__post('/gastbok', form={'text': ${JSON.stringify(text)}}), __get('/gastbok').text)[1]`;

export const XSS = [
  {
    id: 'xss-01',
    track: 'xss',
    title: 'Ett skript i sökningen',
    xp: 15,
    description:
      'Sökningen skriver ut det du sökte på i sidan. Vad händer om det du söker på är HTML – eller JavaScript?',
    explain:
      'När input hamnar i en sida som HTML kan en angripare skriva in egna taggar, och med `<script>` egen JavaScript. Det heter **XSS** (cross-site scripting).\n\nSkriptet körs i besökarens webbläsare, på din sajt. Det kan läsa allt på sidan, göra saker som om det vore besökaren och skicka iväg det den skriver. Här är angreppet en del av adressen – det heter **reflected XSS**, och angriparen lurar offret att klicka på en länk.\n\nProva sökningen med 📮 också: förhandsvisningen under svaret kör skriptet på riktigt, i en sandlåda.',
    example:
      "svar = klient.get('/sok', query_string={'q': '<b>fet</b>'})\nprint(svar.text)",
    task: `Uppgift: Sök på \`${HACKAD}\`. Spara svaret i \`svar\` och skriv ut texten.`,
    starterCode: `${SOK_SARBAR}${ATTACK}klient = app.test_client()\n`,
    solution: `${SOK_SARBAR}${ATTACK}klient = app.test_client()\nsvar = klient.get('/sok', query_string={'q': "${HACKAD}"})\nprint(svar.text)\n`,
    hints: [
      "query_string={'q': …}",
      'Skriptet är en text i Python. Använd dubbla citattecken runt det, eftersom det har enkla inuti.',
      `svar = klient.get('/sok', query_string={'q': "${HACKAD}"})`,
    ],
    tests: [
      {
        description: 'Skriptet står i sidan',
        code: "'<script>' in svar.text",
        expected: true,
      },
    ],
    sourceChecks: [UNTOUCHED(/Du sökte på: \{q\}/)],
    request: { path: `/sok?q=${HACKAD}` },
  },
  {
    id: 'xss-02',
    track: 'xss',
    title: 'Stored XSS: gästboken',
    xp: 20,
    description:
      'Gästboken sparar det du skriver och visar det för alla. Ett skript där körs hos varje besökare.',
    explain:
      'När angreppet sparas i appen heter det **stored XSS**. Det är värre än reflected: ingen behöver klicka på en konstig länk, det räcker att läsa sidan.\n\nÅr 2005 skrev Samy Kamkar ett sådant skript i sin MySpace-profil. Den som läste profilen fick skriptet i sin egen profil, och på mindre än ett dygn hade det spridit sig till över en miljon konton.',
    example:
      "klient.post('/kommentar', data={'text': 'Hej'})\nsvar = klient.get('/kommentarer')",
    task: 'Uppgift: Skriv ett inlägg med ett skript i gästboken. Hämta sedan `/gastbok` och spara svaret i `svar`.',
    starterCode: `${GASTBOK_SARBAR}${ATTACK}klient = app.test_client()\n`,
    solution: `${GASTBOK_SARBAR}${ATTACK}klient = app.test_client()\nklient.post('/gastbok', data={'text': "${HACKAD}"})\nsvar = klient.get('/gastbok')\nprint(svar.text)\n`,
    hints: [
      "Först klient.post('/gastbok', data={'text': …})",
      "Sedan svar = klient.get('/gastbok')",
      `klient.post('/gastbok', data={'text': "${HACKAD}"})`,
    ],
    tests: [
      {
        description: 'Skriptet står i gästboken',
        code: "'<script>' in svar.text",
        expected: true,
      },
    ],
    sourceChecks: [UNTOUCHED(/f'<p>\{text\}<\/p>'/)],
    request: { path: '/gastbok' },
  },
  {
    id: 'xss-03',
    track: 'xss',
    title: 'Förbjud script – räcker det?',
    xp: 20,
    description:
      'Utvecklaren tar bort `<script>` ur sökningen. Problemet löst? En angripare har fler vägar in.',
    explain:
      'Det är en **blocklist** igen, och den missar det mesta. JavaScript kan köras på många sätt utan `<script>`:\n\n- attribut som `onerror` och `onload`: `${IMG}` – bilden finns inte, så `onerror` körs\n- `<svg onload="…">`\n- stora bokstäver: `<SCRIPT>` är samma tagg för webbläsaren\n\nDet enda som håller är att göra om tecknen `<` och `>` så att webbläsaren aldrig ser en tagg. Det gör du i nästa övningar.'.replace(
        '${IMG}',
        IMG,
      ),
    example: "svar = klient.get('/sok', query_string={'q': '<SVG ONLOAD=…>'})",
    task: 'Uppgift: Få in kod som körs i sidan, förbi kontrollen. Spara svaret i `svar`.',
    starterCode: `${BLOCKLIST}${ATTACK}klient = app.test_client()\n`,
    solution: `${BLOCKLIST}${ATTACK}klient = app.test_client()\nsvar = klient.get('/sok', query_string={'q': "${IMG}"})\nprint(svar.text)\n`,
    hints: [
      'Kontrollen letar bara efter <script> med små bokstäver.',
      'En bild som inte finns kör sitt onerror.',
      `query_string={'q': "${IMG}"}`,
    ],
    tests: [
      {
        description: 'Kod som körs står i sidan',
        code: "any(t in svar.text.lower() for t in ['<script', 'onerror=', 'onload='])",
        expected: true,
      },
    ],
    sourceChecks: [UNTOUCHED(/replace\('<script>', ''\)/)],
    request: { path: `/sok?q=${IMG}` },
  },
  {
    id: 'xss-04',
    track: 'xss',
    title: 'En farlig länk',
    xp: 20,
    description:
      'Profilsidan escapar allt (det lär du dig snart) – men länken till hemsidan kan fortfarande köra kod.',
    explain:
      'En länk som börjar med `javascript:` kör koden efter kolonet när någon klickar. Den innehåller inga `<` eller `>`, så escape ändrar ingenting.\n\nVar input hamnar spelar roll: i text, i ett attribut, i en länk eller i ett skript behövs olika skydd. Här kan angriparen sätta sin hemsida till `javascript:…`, och alla som klickar på länken kör angriparens kod.',
    example:
      "klient.post('/installningar', data={'farg': 'blå'})\nsvar = klient.get('/installningar')",
    task: `Uppgift: Sätt hemsidan till \`${JS_LINK}\`, hämta \`/profil\` och spara svaret i \`svar\`.`,
    starterCode: `${PROFIL_SARBAR}${ATTACK}klient = app.test_client()\n`,
    solution: `${PROFIL_SARBAR}${ATTACK}klient = app.test_client()\nklient.post('/profil', data={'hemsida': "${JS_LINK}"})\nsvar = klient.get('/profil')\nprint(svar.text)\n`,
    hints: [
      "klient.post('/profil', data={'hemsida': …})",
      'Länken börjar med javascript:',
      `data={'hemsida': "${JS_LINK}"}`,
    ],
    tests: [
      {
        description: 'Länken kör JavaScript',
        code: "'href=\"javascript:' in svar.text",
        expected: true,
      },
    ],
    sourceChecks: [
      UNTOUCHED(/PROFIL\['hemsida'\] = request\.form\['hemsida'\]/),
    ],
    request: { path: '/profil' },
  },
  {
    id: 'xss-05',
    track: 'xss',
    title: 'Laga: escape',
    xp: 20,
    description:
      'Nu lagar du sökningen. `escape` gör om tecknen som bygger HTML, så att webbläsaren visar dem som text.',
    explain:
      '`escape` från `markupsafe` gör `<` till `&lt;`, `>` till `&gt;`, `&` till `&amp;` och citattecken till `&#34;` och `&#39;`. Webbläsaren visar dem som tecken, men läser dem aldrig som en tagg.\n\nAllt som kommer från input och hamnar i HTML ska escapas – varje gång, på varje ställe. Det är lätt att glömma ett, och därför är mallar bättre (nästa övning).',
    example:
      "from markupsafe import escape\n\nreturn f'<p>Hej {escape(namn)}!</p>'",
    task: 'Uppgift: Laga `/sok` med `escape(q)`.',
    starterCode: SOK_SARBAR,
    solution: SOK_LAGAD,
    hints: [
      'from markupsafe import escape',
      'Byt {q} mot {escape(q)}.',
      "return f'<h1>Du sökte på: {escape(q)}</h1><p>Inga träffar.</p>'",
    ],
    tests: [
      {
        description: 'Vanlig sökning',
        code: "__get('/sok?q=mugg').text",
        expected: '<h1>Du sökte på: mugg</h1><p>Inga träffar.</p>',
      },
      {
        description: 'Skriptet blir text',
        code: `(lambda t: '<script>' not in t and '&lt;script&gt;' in t)(__get('/sok?q=%3Cscript%3Ex%3C/script%3E').text)`,
        expected: true,
      },
    ],
    request: { path: `/sok?q=${HACKAD}` },
  },
  {
    id: 'xss-06',
    track: 'xss',
    title: 'Laga med en mall',
    xp: 25,
    description:
      'Gästboken bygger HTML med f-strängar. Med en Jinja-mall escapas allt automatiskt.',
    explain:
      'I `render_template` och `render_template_string` escapar Jinja allt som skrivs ut med `{{ }}`. Det heter **autoescape**, och gör att du inte kan glömma ett ställe.\n\nDärför bygger man HTML med mallar och inte med f-strängar. Mallen står här i en sträng, men i ett riktigt projekt ligger den i `templates/`.',
    example:
      "SIDA = '''<ul>{% for namn in namnen %}<li>{{ namn }}</li>{% endfor %}</ul>'''\n\nreturn render_template_string(SIDA, namnen=NAMN)",
    task: 'Uppgift: Gör om `/gastbok` (GET) till en mall med `render_template_string`. Varje inlägg står i en `<p>` som förut.',
    starterCode: GASTBOK_SARBAR,
    solution: GASTBOK_LAGAD,
    hints: [
      'from flask import Flask, render_template_string, request',
      "SIDA = '''<h1>Gästboken</h1>\n{% for text in inlagg %}<p>{{ text }}</p>{% endfor %}'''",
      'return render_template_string(SIDA, inlagg=INLAGG)',
    ],
    tests: [
      {
        description: 'Ett vanligt inlägg syns',
        code: `'<p>Hej från Kim!</p>' in ${postAndRead('Hej från Kim!')}`,
        expected: true,
        inputs: [],
      },
      {
        description: 'Skriptet blir text',
        code: `(lambda t: '<script>' not in t and '&lt;script&gt;' in t)(${postAndRead(HACKAD)})`,
        expected: true,
        inputs: [],
      },
    ],
    sourceChecks: [
      { description: 'Använder en mall', pattern: /render_template_string\(/ },
    ],
    request: { path: '/gastbok' },
  },
  {
    id: 'xss-07',
    track: 'xss',
    title: '|safe är inte säkert',
    xp: 25,
    description:
      'Någon ville tillåta fet stil i gästboken och skrev `|safe`. Och hälsningen byggs med `Markup`. Båda stänger av skyddet.',
    explain:
      "`{{ text|safe }}` och `Markup(…)` säger till Jinja: det här är säker HTML, escapa inte. Det stämmer bara för HTML du själv skrivit – aldrig för input.\n\n`Markup(f'Hej <b>{namn}</b>!')` är farlig, eftersom namnet hamnar i HTML:en innan `Markup` ser det. `Markup('Hej <b>{}</b>!').format(namn)` är säker: `format` escapar det som sätts in, och bara din egen `<b>` blir HTML.",
    example: "rubrik = Markup('<i>{}</i>').format(titel)",
    task: 'Uppgift: Ta bort `|safe` i mallen, och bygg `hej` med `Markup(…).format(namn)` i stället för en f-sträng.',
    starterCode: SAFE_SARBAR,
    solution: SAFE_LAGAD,
    hints: [
      '{{ text }} utan |safe',
      "Markup('Hej <b>{}</b>!')",
      "hej = Markup('Hej <b>{}</b>!').format(namn)",
    ],
    tests: [
      {
        description: 'Hälsningen är fortfarande fet',
        code: "'Hej <b>Ada</b>!' in __get('/gastbok?namn=Ada').text",
        expected: true,
      },
      {
        description: 'Ett skript i namnet blir text',
        code: "'<script>' not in __get('/gastbok?namn=%3Cscript%3Ex%3C/script%3E').text",
        expected: true,
      },
      {
        description: 'Ett skript i ett inlägg blir text',
        code: `'<script>' not in ${postAndRead(HACKAD)}`,
        expected: true,
        inputs: [],
      },
    ],
    sourceChecks: [
      {
        description: 'Inget |safe',
        pattern: /\|\s*safe/,
        forbidden: true,
      },
      {
        description: 'Ingen f-sträng i Markup',
        pattern: /Markup\(\s*f["']/,
        forbidden: true,
      },
    ],
    request: { path: `/gastbok?namn=${HACKAD}` },
  },
  {
    id: 'xss-08',
    track: 'xss',
    title: 'Laga länken',
    xp: 25,
    description:
      'Escape hjälper inte mot `javascript:`. Då gäller allowlist igen: bara länkar som börjar med `https://` eller `http://`.',
    explain:
      "`hemsida.startswith(('https://', 'http://'))` är sant bara om länken börjar med något av dem. Allt annat nekas: `javascript:`, `JavaScript:`, ett mellanslag först, `data:` …\n\nEscape gör fortfarande nytta här: den stoppar en länk som `https://x.se\" onmouseover=\"…` från att ta sig ut ur attributet. Två skydd, för två olika hål.\n\nEtt tredje skyddsnät är headern **Content-Security-Policy**, som talar om för webbläsaren vilka skript den får köra. Den provar du i projekten.",
    example:
      "if not bild.startswith('https://'):\n    return {'fel': 'Bara https-länkar'}, 400",
    task: "Uppgift: `POST /profil` ska svara `{'fel': …}` med 400 om `hemsida` inte börjar med `https://` eller `http://`, och då inte spara något.",
    starterCode: PROFIL_SARBAR,
    solution: PROFIL_LAGAD,
    hints: [
      "hemsida = request.form['hemsida']",
      "if not hemsida.startswith(('https://', 'http://')):",
      "return {'fel': 'Länken måste börja med https://'}, 400",
    ],
    tests: [
      {
        description: 'En riktig hemsida sparas',
        code: "(__post('/profil', form={'hemsida': 'https://kim.se'}), __get('/profil').text)[1]",
        expected: '<h1>Ada</h1><a href="https://kim.se">Min hemsida</a>',
        inputs: [],
      },
      {
        description: 'javascript: ger 400',
        code: `[__post('/profil', form={'hemsida': h}).status for h in [${JSON.stringify(JS_LINK)}, 'JavaScript:alert(1)', ' javascript:alert(1)']]`,
        expected: [400, 400, 400],
        inputs: [],
      },
      {
        description: 'Länken är kvar efter ett nekat försök',
        code: "(__post('/profil', form={'hemsida': 'javascript:alert(1)'}), 'href=\"https://ada.se\"' in __get('/profil').text)[1]",
        expected: true,
        inputs: [],
      },
      {
        description: 'Ett citattecken tar sig inte ut ur attributet',
        code: "(__post('/profil', form={'hemsida': 'https://x.se\" onmouseover=\"alert(1)'}), '\" onmouseover' in __get('/profil').text)[1]",
        expected: false,
        inputs: [],
      },
    ],
    request: {
      method: 'POST',
      path: '/profil',
      kind: 'form',
      body: 'hemsida=javascript:alert(1)',
    },
  },
  {
    id: 'xss-09',
    track: 'xss',
    title: 'Bevisa: skriptet blir text',
    xp: 25,
    description:
      'Sist ett säkerhetstest för gästboken, så att ingen råkar gå tillbaka till f-strängar.',
    explain:
      'Testet gör som en angripare: skriver ett inlägg med ett skript och läser gästboken. Sedan kollar det att `<script>` inte finns i sidan.\n\nRättningen kör testet mot den lagade gästboken ovanför (ska gå igenom) och mot den gamla med f-strängar (ska stoppa).',
    example:
      "def test_namn_escapas(client):\n    svar = client.get('/hej', query_string={'namn': '<b>'})\n    assert '<b>' not in svar.text",
    task: "Uppgift: Skriv `test_skript_i_gastboken_blir_text(client)`. Det skriver ett inlägg med `<script>alert(1)</script>`, hämtar `/gastbok` och kollar med `assert` att `'<script>'` inte finns i `svar.text`.",
    starterCode: `${GASTBOK_LAGAD}${YOUR_TEST}`,
    solution: `${GASTBOK_LAGAD}${YOUR_TEST}def test_skript_i_gastboken_blir_text(client):\n    client.post('/gastbok', data={'text': '<script>alert(1)</script>'})\n    svar = client.get('/gastbok')\n    assert '<script>' not in svar.text\n`,
    hints: [
      'def test_skript_i_gastboken_blir_text(client):',
      "client.post('/gastbok', data={'text': '<script>alert(1)</script>'})\nsvar = client.get('/gastbok')",
      "assert '<script>' not in svar.text",
    ],
    tests: [
      {
        description: 'Testet går igenom för den lagade gästboken',
        code: '__raises(test_skript_i_gastboken_blir_text, app.test_client())',
        expected: null,
      },
      {
        description: 'Testet stoppar den sårbara gästboken',
        code: `__raises(test_skript_i_gastboken_blir_text, __app_fran(${JSON.stringify(GASTBOK_SARBAR)}).test_client())`,
        expected: 'AssertionError',
      },
    ],
    request: { path: '/gastbok' },
  },
];
