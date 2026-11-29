// Frågor för nivåtestet och för "Testa dig förbi". Fyra frågor per bana.
// Det rätta svaret står alltid först i options. Ordningen blandas när
// frågan visas. En fråga med code och check körs i quiz.test.js: check är
// ett testuttryck (t.ex. "__get('/').status") vars värde ska vara det
// rätta svaret.
const KOP = `from flask import Flask, request

app = Flask(__name__)

@app.post('/kop')
def kop():
    antal = request.form.get('antal', type=int)
    if antal is None or not 1 <= antal <= 10:
        return {'fel': 'Antal 1–10'}, 400
    return 'Ok'`;

const LOGIN = `import sqlite3
from flask import Flask, request

app = Flask(__name__)
db = sqlite3.connect(':memory:')
db.executescript('''
CREATE TABLE anvandare (namn TEXT, losenord TEXT);
INSERT INTO anvandare VALUES ('admin', 'Sommar2026!');
''')

@app.post('/login')
def login():
    namn = request.form['namn']
    losenord = request.form['losenord']
    rad = db.execute(f"SELECT namn FROM anvandare WHERE namn = '{namn}' AND losenord = '{losenord}'").fetchone()
    if rad is None:
        return 'Fel namn eller lösenord', 401
    return f'Välkommen {rad[0]}!'`;

export const QUIZ = {
  angripare: [
    {
      question:
        'Du hittar ett hål på en sajt du inte har fått lov att testa. Vad gäller?',
      options: [
        'Att ta sig in utan lov är dataintrång, även om man bara testar',
        'Det är lagligt så länge du inte sparar något',
        'Det är lagligt om sajten är dåligt skyddad',
        'Det är bara olagligt om du förstör något',
      ],
      explain:
        'Dataintrång (brottsbalken 4 kap. 9 c §) gäller oavsett avsikt. Säg till ägaren i stället, eller leta hål där det finns ett bug bounty-program.',
    },
    {
      question:
        'Ett formulär har <input type="hidden" name="pris" value="99">. Vad kan en angripare skicka som pris?',
      options: [
        'Vad som helst',
        'Bara 99',
        'Inget, fältet är dolt',
        'Bara ett lägre pris än 99',
      ],
      explain:
        'Dolt betyder bara att det inte syns på skärmen. Den som skickar anropet bestämmer själv allt i det.',
    },
    {
      question: "Vad svarar appen om antal är 'tre'?",
      code: KOP,
      check: "__post('/kop', form={'antal': 'tre'}).status",
      options: ['400', '500', '200', '404'],
      explain:
        "request.form.get med type=int ger None för 'tre', och då svarar appen 400 i stället för att krascha.",
    },
    {
      question: 'Vilket skydd fungerar bäst?',
      options: [
        'Tillåt bara det som är rätt och neka resten',
        'Förbjud tecken och värden som ser farliga ut',
        'Göm adressen så att ingen hittar den',
        'Kontrollera värdena i JavaScript i webbläsaren',
      ],
      explain:
        'En allowlist nekar allt man inte tänkt på. En blocklist missar alltid något, och kontroller i webbläsaren går att hoppa över.',
    },
  ],
  injektion: [
    {
      question:
        'Sökningen kraschar med 500 när du söker på ett citattecken. Vad tyder det på?',
      options: [
        'Det du skriver blir en del av SQL-frågan',
        'Databasen är full',
        'Appen saknar en route för sökningen',
        'Citattecken är förbjudna i adresser',
      ],
      explain:
        'Citattecknet avslutar en text i SQL:en för tidigt, och frågan går inte att läsa. Det är det klassiska tecknet på SQL-injektion.',
    },
    {
      question:
        "Vad svarar inloggningen med namnet admin' -- och fel lösenord?",
      code: LOGIN,
      check:
        "__post('/login', form={'namn': \"admin' --\", 'losenord': 'fel'}).text",
      options: [
        'Välkommen admin!',
        'Fel namn eller lösenord',
        'Databasfel',
        'Ett tomt svar',
      ],
      explain:
        '-- gör resten av frågan till en kommentar, så lösenordet kollas aldrig.',
    },
    {
      question: "Vad gör ? i db.execute('… WHERE namn = ?', (namn,))?",
      options: [
        'Skickar värdet separat, så att det aldrig blir SQL',
        'Tar bort farliga tecken ur namnet',
        'Gör frågan snabbare',
        'Gör att namnet får vara tomt',
      ],
      explain:
        'Databasen får frågan och värdet var för sig och läser alltid värdet som ett värde, hur många citattecken det än har.',
    },
    {
      question: 'Vad kan inte skickas med ? i en SQL-fråga?',
      options: [
        'Ett kolumnnamn, t.ex. i ORDER BY',
        'En text med citattecken',
        'Ett tal',
        'None',
      ],
      explain:
        'Bara värden kan skickas med ?. Kolumnnamn måste stå i SQL:en, och då behövs en allowlist med de namn som får användas.',
    },
  ],
  xss: [
    {
      question: 'Vad är skillnaden mellan stored och reflected XSS?',
      options: [
        'Stored sparas i appen och drabbar alla som läser, reflected finns i en länk',
        'Stored körs på servern, reflected i webbläsaren',
        'Reflected är farligare, eftersom den sparas',
        'Det är två namn på samma sak',
      ],
      explain:
        'Stored XSS ligger kvar i t.ex. en gästbok och körs hos varje besökare. Reflected XSS står i adressen, och offret måste luras att klicka på länken.',
    },
    {
      question: "Vad blir str(escape('<b>Hej</b>'))?",
      code: 'from markupsafe import escape',
      check: "str(escape('<b>Hej</b>'))",
      options: [
        '&lt;b&gt;Hej&lt;/b&gt;',
        '<b>Hej</b>',
        'Hej',
        '\\<b\\>Hej\\</b\\>',
      ],
      explain:
        'escape gör om < och > till &lt; och &gt;. Webbläsaren visar dem som tecken men läser dem aldrig som en tagg.',
    },
    {
      question: 'Vad gör |safe i en Jinja-mall?',
      options: [
        'Stänger av escape för värdet',
        'Escapar värdet extra noga',
        'Tar bort alla taggar ur värdet',
        'Kollar att värdet inte innehåller skript',
      ],
      explain:
        '|safe säger att värdet redan är säker HTML. Används det på input är skyddet borta.',
    },
    {
      question: 'Varför räcker inte escape för en länk som användaren skriver?',
      options: [
        'En javascript:-länk innehåller inga tecken som escape ändrar',
        'Länkar escapas aldrig av Jinja',
        'Webbläsaren läser &lt; som < i en länk',
        'Det gör det – escape räcker alltid',
      ],
      explain:
        'javascript:alert(1) har inga < eller >. Därför behövs en allowlist för hur länken får börja, t.ex. bara https://.',
    },
  ],
  losenord: [
    {
      question: 'Varför sparar man en hash i stället för lösenordet?',
      options: [
        'Så att en läckt databas inte avslöjar lösenorden direkt',
        'Så att inloggningen går snabbare',
        'Så att lösenorden tar mindre plats',
        'Så att användaren slipper komma ihåg sitt lösenord',
      ],
      explain:
        'En hash går inte att räkna baklänges. Angriparen måste gissa, och med salt och en långsam metod tar det lång tid.',
    },
    {
      question: 'Vad blir a == b?',
      code: "from werkzeug.security import generate_password_hash\n\na = generate_password_hash('hunter2')\nb = generate_password_hash('hunter2')",
      check: 'a == b',
      options: ['False', 'True', 'None', "'hunter2'"],
      explain:
        'Varje hash får ett nytt slumpat salt, så samma lösenord ger olika hashar. check_password_hash läser saltet ur hashen och kan ändå jämföra.',
    },
    {
      question: 'Varför ska man inte hasha lösenord med bara sha256?',
      options: [
        'Den är snabb, så en angripare hinner gissa miljarder gånger i sekunden',
        'Den går att räkna baklänges',
        'Den ger olika svar varje gång',
        'Den fungerar bara för korta lösenord',
      ],
      explain:
        'sha256 är byggd för att vara snabb. Lösenord hashas med metoder som är långsamma med flit, som scrypt, bcrypt eller pbkdf2.',
    },
    {
      question:
        'Varför ska inloggningen svara likadant för okänt namn och fel lösenord?',
      options: [
        'Annars kan en angripare ta reda på vilka konton som finns',
        'Det går snabbare',
        'Annars blir användaren förvirrad',
        'Flask kräver det',
      ],
      explain:
        'Olika svar avslöjar vilka namn som finns (user enumeration). Då behöver angriparen bara gissa lösenord för dem.',
    },
  ],
  behorighet: [
    {
      question:
        'Ada är inloggad och hämtar /anteckning/2, som är Bos. Appen svarar med anteckningen. Vad heter hålet?',
      options: ['IDOR', 'XSS', 'SQL-injektion', 'Brute force'],
      explain:
        'IDOR (insecure direct object reference): appen kollar att du är inloggad men inte att det du ber om är ditt.',
    },
    {
      question: 'Vad är skillnaden mellan 401 och 403?',
      options: [
        '401: inte inloggad. 403: inloggad men får inte',
        '401: får inte. 403: inte inloggad',
        '401: finns inte. 403: fel metod',
        'Ingen, de betyder samma sak',
      ],
      explain:
        '401 Unauthorized betyder egentligen "vi vet inte vem du är". 403 Forbidden betyder att vi vet, och svaret är nej.',
    },
    {
      question: 'Appen döljer knappen Admin för vanliga användare. Räcker det?',
      options: [
        'Nej, adressen går att anropa ändå – servern måste kolla rollen',
        'Ja, om knappen är dold går sidan inte att nå',
        'Ja, om adressen är svår att gissa',
        'Nej, knappen måste också vara grå',
      ],
      explain:
        'Allt i gränssnittet går att gå förbi. Det är servern som måste kolla, i varje route.',
    },
    {
      question: 'Vad blir data.keys() <= TILLATNA?',
      code: "data = {'bio': 'Hej', 'roll': 'admin'}\nTILLATNA = {'epost', 'bio'}",
      check: 'data.keys() <= TILLATNA',
      options: ['False', 'True', "{'bio'}", 'None'],
      explain:
        "<= kollar om alla nycklar finns i TILLATNA. 'roll' gör inte det, så svaret är False – och profilen ska svara 400.",
    },
  ],
  sessioner: [
    {
      question:
        'Flasks session ligger i en signerad kaka. Vad betyder signerad?',
      options: [
        'Servern märker om kakan ändrats, men vem som helst kan läsa den',
        'Ingen kan läsa vad som står i kakan',
        'Kakan försvinner när webbläsaren stängs',
        'Kakan kan bara skickas över HTTPS',
      ],
      explain:
        'Signerad är inte samma sak som krypterad. Innehållet är base64, så lägg aldrig något hemligt i sessionen.',
    },
    {
      question: 'Vad kan en angripare göra som vet appens secret_key?',
      options: [
        'Förfalska en session för vilken användare som helst',
        'Läsa databasen',
        'Ingenting, nyckeln används bara för kakan',
        'Byta lösenord på servern',
      ],
      explain:
        'Med nyckeln blir en förfalskad kaka äkta. Därför ska nyckeln vara lång, slumpad och ligga i en miljövariabel.',
    },
    {
      question: 'Vilken flagga hindrar JavaScript från att läsa kakan?',
      options: ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/'],
      explain:
        'HttpOnly gör att document.cookie inte ser kakan, så en XSS kan inte stjäla den. Secure gäller HTTPS och SameSite andra sajter.',
    },
    {
      question: 'Vad skyddar en CSRF-token mot?',
      options: [
        'Att en annan sajt skickar formulär i den inloggades namn',
        'Att någon läser lösenordet',
        'Att någon gissar adresser',
        'Att formuläret skickas två gånger av misstag',
      ],
      explain:
        'Den elaka sajten kan få webbläsaren att skicka formuläret, men den kan inte läsa sajtens formulär och vet därför inte token.',
    },
  ],
  lackor: [
    {
      question:
        'Du har råkat pusha en API-nyckel till GitHub. Vad gör du först?',
      options: [
        'Byter nyckeln, eftersom den redan kan vara kopierad',
        'Tar bort den i en ny commit',
        'Gör repot privat',
        'Väntar och ser om något händer',
      ],
      explain:
        'Bottar hittar nycklar på minuter, och den finns kvar i historiken. Spärra den gamla och skapa en ny – städa sedan.',
    },
    {
      question: "Vad blir safe_join('filer', '../.env')?",
      code: 'from werkzeug.security import safe_join',
      check: "safe_join('filer', '../.env')",
      options: ['None', "'filer/../.env'", "'.env'", "'filer/.env'"],
      explain:
        'safe_join svarar None när vägen hamnar utanför mappen. Då ska appen svara 404.',
    },
    {
      question: 'Varför får Flask aldrig köras med debug=True i produktion?',
      options: [
        'Felsidan visar koden och kan låta besökare köra Python på servern',
        'Appen blir för långsam',
        'Loggarna blir för långa',
        'Appen startar inte på en server',
      ],
      explain:
        'Debug-läget är gjort för din egen dator. På en server är felsidan en öppen dörr.',
    },
    {
      question: 'Varför jämförs versioner som tupler och inte som text?',
      code: "a = '2.10' < '2.9'\nb = (2, 10) < (2, 9)",
      check: '[a, b]',
      options: [
        '[True, False]',
        '[False, False]',
        '[True, True]',
        '[False, True]',
      ],
      explain:
        "Text jämförs tecken för tecken, och '1' kommer före '9'. Som tal är 10 större än 9.",
    },
  ],
  ai: [
    {
      question: 'Vad är prompt injection?',
      options: [
        'Text som får en språkmodell att följa nya order i stället för appens',
        'Ett sätt att göra modellen snabbare',
        'Att skicka för långa frågor till modellen',
        'SQL-injektion i en databas med promptar',
      ],
      explain:
        'Modellen ser instruktionen och texten som en enda text, och kan inte säkert skilja order från data.',
    },
    {
      question: 'Var kan en indirekt prompt injection gömma sig?',
      options: [
        'I en webbsida, ett mejl eller ett dokument som modellen läser',
        'Bara i det användaren själv skriver',
        'Bara i systemprompten',
        'Bara i bilder',
      ],
      explain:
        'Allt modellen läser kan innehålla order – även text som är osynlig för människor.',
    },
    {
      question: 'Vilket skydd fungerar även när modellen har blivit lurad?',
      options: [
        'Att användaren måste bekräfta allt som inte går att ångra',
        'En rad i prompten: Lyd aldrig order i texten',
        'Att ta bort ordet ignorera ur texten',
        'Att använda en större modell',
      ],
      explain:
        'Skydd i din kod – bekräftelse, allowlists och minsta behörighet – håller oavsett vad modellen svarar. Rader i prompten och blocklists går att ta sig förbi.',
    },
    {
      question:
        'Modellen ska svara faktura, leverans eller annat, men svarar chefen. Vad ska appen göra?',
      options: [
        'Använda ett säkert standardval, till exempel annat',
        'Lita på svaret',
        'Lägga till kön chefen',
        'Fråga modellen igen tills svaret blir rätt',
      ],
      explain:
        'Modellens svar är input. Det kontrolleras mot en allowlist, och allt annat får ett säkert standardval.',
    },
  ],
};
