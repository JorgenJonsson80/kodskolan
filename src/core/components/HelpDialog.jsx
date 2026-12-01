import { useEffect, useRef, useState } from 'react';
import { useCourse } from '../course';
import { DAILY_GOAL } from '../lib/activity';
import { ALT, isMac, MOD } from '../lib/platform';
import { INTERVALS, SESSION_SIZE } from '../lib/review';

const BASE = import.meta.env.BASE_URL;

const HELP_TABS = [
  { id: 'kom-igang', label: '🚀 Kom igång' },
  { id: 'traning', label: '🔁 Träna smart' },
  { id: 'verktyg', label: '🧰 Verktyg' },
  { id: 'kortkommandon', label: '⌨️ Kortkommandon' },
];

// "efter 1 dag, sedan efter 3, 7, 21 och 60 dagar", från review.js.
const reviewDays = `${INTERVALS[0]} dag, sedan efter ${INTERVALS.slice(1, -1).join(', ')} och ${INTERVALS.at(-1)} dagar`;

const OR = ' / ';
const THEN = ', sedan ';

// Kortkommandona som finns i alla kurser (CodeEditor.jsx och CodeMirrors
// egna). Det som skiljer kurserna åt står i kursens help.editor.
function shortcuts(canFormat) {
  return [
    ['Kolla lösning, eller Kör koden på Lekplatsen', [`${MOD}+Enter`]],
    ['Ångra', [`${MOD}+Z`]],
    ['Gör om', [isMac ? 'Cmd+Shift+Z' : 'Ctrl+Y']],
    ['Dra in raden, eller tillbaka', ['Tab', 'Shift+Tab'], OR],
    ['Gör raden till en kommentar, eller tillbaka', [`${MOD}+/`]],
    ['Flytta raden upp eller ner', [`${ALT}+↑`, `${ALT}+↓`], OR],
    ['Kopiera raden', [`Shift+${ALT}+↓`]],
    ['Visa förslagen (de kommer också av sig själva)', ['Ctrl+Mellanslag']],
    ['Välj ett förslag', ['↑ ↓', 'Enter'], THEN],
    ['Stäng förslagen', ['Esc']],
    canFormat && ['Snygga till koden', [`${MOD}+Shift+F`]],
    ['Lämna editorn med tangentbordet', ['Esc', 'Tab'], THEN],
  ].filter(Boolean);
}

// Lathunden: hur allt fungerar, i fyra flikar. Öppnas automatiskt första
// gången man besöker kursen, sedan från knappen Hjälp och från tipsen som
// dyker upp ("Visa mer" öppnar rätt flik). Håll den uppdaterad när
// funktioner läggs till.
export default function HelpDialog({ onClose, tab = 'kom-igang', firstVisit }) {
  const { help, editor, name } = useCourse();
  const dialogRef = useRef(null);
  const startRef = useRef(null);
  const tabRefs = useRef({});
  const [active, setActive] = useState(tab);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    // Fokus på Nu kör vi!, så att Enter stänger. Texten ska ändå läsas
    // från början.
    startRef.current?.focus();
    if (dialog) dialog.scrollTop = 0;
  }, []);

  // Pilarna byter flik, som i andra flikar på webben.
  function handleTabKey(event) {
    const index = HELP_TABS.findIndex(item => item.id === active);
    const next = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: HELP_TABS.length - 1,
    }[event.code];
    if (next === undefined) return;
    event.preventDefault();
    const target = HELP_TABS[(next + HELP_TABS.length) % HELP_TABS.length];
    setActive(target.id);
    tabRefs.current[target.id]?.focus();
  }

  return (
    <dialog
      ref={dialogRef}
      className="quiz help-dialog"
      aria-labelledby="help-title"
      onClose={onClose}
    >
      <h2 id="help-title">{firstVisit ? '👋 Välkommen!' : '📒 Lathund'}</h2>

      <div
        className="help-tabs"
        role="tablist"
        aria-label="Lathunden"
        onKeyDown={handleTabKey}
      >
        {HELP_TABS.map(item => (
          <button
            key={`tab-${item.id}`}
            ref={element => {
              tabRefs.current[item.id] = element;
            }}
            type="button"
            role="tab"
            id={`help-tab-${item.id}`}
            aria-selected={active === item.id}
            aria-controls={`help-panel-${item.id}`}
            tabIndex={active === item.id ? 0 : -1}
            onClick={() => setActive(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        className="help-panel"
        role="tabpanel"
        id={`help-panel-${active}`}
        aria-labelledby={`help-tab-${active}`}
      >
        {active === 'kom-igang' && <StartTab help={help} />}
        {active === 'traning' && <TrainingTab />}
        {active === 'verktyg' && <ToolsTab help={help} />}
        {active === 'kortkommandon' && (
          <ShortcutsTab
            help={help}
            canFormat={Boolean(editor.format)}
            courseName={name}
          />
        )}
      </div>

      <p className="help-links">
        <a href={`${BASE}spar`}>🎓 Spår och diplom</a>
        <a href={`${BASE}konto`}>👤 Mitt konto</a>
      </p>

      <form method="dialog">
        <button type="submit" className="primary-button" ref={startRef}>
          Nu kör vi!
        </button>
      </form>
    </dialog>
  );
}

function StartTab({ help }) {
  return (
    <>
      <p>
        {help.intro}, direkt i webbläsaren. Du behöver inte kunna något innan
        och inte installera något.
      </p>
      <ol className="help-steps">
        <li>
          <strong>Läs uppgiften.</strong> Ny på det? Öppna{' '}
          <em>📖 Ny på det här?</em> för en förklaring och ett exempel.
        </li>
        <li>
          <strong>Skriv din kod</strong> i den mörka rutan.
        </li>
        <li>
          <strong>Tryck på Kolla lösning</strong> (eller <kbd>{MOD}+Enter</kbd>
          ). Du ser direkt vilka tester som gick igenom. {help.checkResult}
        </li>
      </ol>
      <p className="muted">
        Fel är helt okej – du får ledtrådar på vägen. Kör du fast kan du se
        lösningen för en 🔑 nyckel. Du börjar med 3 och får en ny för var tredje
        övning du klarar på egen hand. Bossarna har inget facit.
      </p>
      <h3>Knep</h3>
      <ul>
        <li>
          <strong>Små steg.</strong> Skriv lite, kör, och skriv lite till. Det
          är lättare att hitta felet i tre nya rader än i trettio.
        </li>
        {help.laterTips}
        <li>
          <strong>Kolla facit efteråt.</strong> Är din lösning mycket längre än
          facit visas facit när du klarat uppgiften. Det finns ofta flera bra
          lösningar.
        </li>
        <li>
          <strong>Skriv av i stället för att kopiera.</strong> Har du tittat i
          facit, skriv koden själv. Fingrarna minns bättre än ögonen.
        </li>
      </ul>
    </>
  );
}

function TrainingTab() {
  return (
    <ul>
      <li>
        <strong>Banor.</strong> Varje bana låses upp när den förra är klar. Din
        figur går upp en nivå för varje klar bana och du får en pryl.
      </li>
      <li>
        👑 Varje bana slutar med en <strong>boss</strong>, en större uppgift
        utan ledtrådar. Besegra den så är banan klar.
      </li>
      <li>
        ⚡ Kan du redan en bana? <strong>Testa dig förbi</strong> med fyra
        snabba frågor, så låses nästa bana upp. Klara bossen så får du prylen.
        Har du kodat förut kan du göra <strong>nivåtestet</strong> och hoppa
        fram flera banor på en gång.
      </li>
      <li>
        🔁 <strong>Repetera.</strong> När en bana är klar kommer dess quizfrågor
        tillbaka, så att du inte glömmer. Svarar du rätt kommer frågan igen
        efter {reviewDays}. Svarar du fel kommer den tillbaka i morgon. Knappen
        🔁 Repetera syns i menyn när det finns frågor, högst {SESSION_SIZE} åt
        gången.
      </li>
      <li>
        🔥 <strong>Streak och dagens mål.</strong> Målet är {DAILY_GOAL}{' '}
        övningar om dagen, i vilken kurs som helst. Streaken räknar dagarna i
        rad med minst en klar övning. Lite varje dag fastnar bättre än mycket en
        gång i veckan.
      </li>
      <li>
        🛠️ När en bana är klar låses tre <strong>projekt</strong> upp under den.
        Välj ett och bygg det i steg – koden följer med till nästa steg. Bygger
        du utan ledtrådar får du 50 % extra XP.
      </li>
      <li>
        🏆 <strong>Samlingen</strong> visar prylarna från banorna och priserna
        från projekten du byggt.
      </li>
      <li>
        💾 Framstegen och koden du skrivit sparas i webbläsaren, så du kan
        fortsätta där du slutade. Loggar du in följer de med till andra enheter.
      </li>
      <li>
        🎓 <strong>Diplom.</strong> Klarar du alla bossar i kursen får du ett
        diplom med en egen länk som du kan dela. Ett <strong>spår</strong> är
        flera kurser i rad och har ett eget diplom. Diplomen kräver ett konto,
        så att det går att kontrollera att de är äkta.
      </li>
    </ul>
  );
}

function ToolsTab({ help }) {
  return (
    <ul>
      {help.firstTips}
      <li>
        🧪 På <strong>Lekplatsen</strong> skriver du fri kod utan tester
        {help.playground && <>, {help.playground}</>}. Klarar du ett projekt
        låses tre idéer upp att bygga helt själv.
      </li>
      <li>
        <strong>🔍 Visa skillnaden.</strong> Under ett test som inte gick igenom
        kan du se exakt vilka tecken som skiljer, till exempel ett mellanslag
        som saknas.
      </li>
      <li>
        <strong>🆘 Fastnat?</strong> Längst ner finns fler sätt att förstå: bryt
        ner koden på Lekplatsen, kopiera en färdig fråga till en AI som hjälper
        utan att ge svaret, eller hitta en förklaring och en video om ämnet.
      </li>
      <li>
        <strong>Håll musen över ett ord</strong> i koden, så ser du vad det är
        och vad det hör till.
      </li>
      <li>
        <strong>Mer plats.</strong> Dra i kanten under editorn för att göra den
        högre, och dubbelklicka för att återställa. ⬅️ Dölj menyn ger övningen
        och editorn hela bredden.
      </li>
    </ul>
  );
}

function ShortcutsTab({ help, canFormat, courseName }) {
  return (
    <>
      <table className="help-shortcuts">
        <tbody>
          {shortcuts(canFormat).map(([label, keys, separator]) => (
            <tr key={`shortcut-${label}`}>
              <td>{label}</td>
              <td>
                {keys.map((key, index) => (
                  <span key={`key-${key}`}>
                    {index > 0 && separator}
                    <kbd>{key}</kbd>
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Editorn i {courseName}</h3>
      <ul>{help.editor}</ul>
    </>
  );
}
