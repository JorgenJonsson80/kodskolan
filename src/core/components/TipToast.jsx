import { MOD } from '../lib/platform';

// Texterna till tipsen som dyker upp (när de visas står i lib/tips.js).
// tab är fliken i lathunden (Hjälp-rutan) som förklarar mer, och action
// en knapp som gör saken direkt.
const TIPS = {
  kortkommando: {
    tab: 'kortkommandon',
    text: (
      <>
        Tryck <kbd>{MOD}+Enter</kbd> för att kolla lösningen, så slipper du leta
        efter knappen.
      </>
    ),
  },
  'rad-for-rad': {
    tab: 'verktyg',
    text: (
      <>
        Tryck på <strong>👣 Kör rad för rad</strong>. Då ser du vad varje rad
        gör och vad variablerna innehåller, och ofta var det går fel.
      </>
    ),
  },
  skillnaden: {
    tab: 'verktyg',
    text: (
      <>
        Under ett test som inte gick igenom finns{' '}
        <strong>🔍 Visa skillnaden</strong>. Den visar exakt vilka tecken som
        skiljer, till exempel ett mellanslag som saknas.
      </>
    ),
  },
  fastnat: {
    tab: 'verktyg',
    text: (
      <>
        Längst ner under övningen finns <strong>🆘 Fastnat?</strong> med fler
        sätt att förstå: en förklaring, en video eller en färdig fråga till en
        AI som hjälper utan att ge svaret.
      </>
    ),
  },
  formatera: {
    tab: 'kortkommandon',
    text: (
      <>
        Tryck <kbd>{MOD}+Shift+F</kbd>, så snyggar editorn till indrag och
        mellanslag åt dig.
      </>
    ),
  },
  storlek: {
    tab: 'verktyg',
    text: (
      <>
        Dra i kanten under editorn för att göra den högre, eller tryck på ⬅️{' '}
        <strong>Dölj menyn</strong> för att få mer plats.
      </>
    ),
  },
  facit: {
    tab: 'kom-igang',
    text: (
      <>
        Skriv av facit själv i stället för att kopiera det. Fingrarna minns
        bättre än ögonen.
      </>
    ),
  },
  repetera: {
    tab: 'traning',
    action: 'repetera',
    text: (
      <>
        Frågor från banorna du klarat har kommit tillbaka under{' '}
        <strong>🔁 Repetera</strong>. Svarar du igen efter några dagar minns du
        längre. Det tar en minut.
      </>
    ),
  },
  lekplatsen: {
    tab: 'verktyg',
    action: 'lekplatsen',
    text: (
      <>
        På <strong>🧪 Lekplatsen</strong> kan du skriva vad du vill och köra
        det, utan tester och utan rätt eller fel.
      </>
    ),
  },
  hover: {
    tab: 'verktyg',
    text: (
      <>
        Håll musen över ett ord i koden, så ser du vad det är och vad det hör
        till.
      </>
    ),
  },
};

// En liten ruta i hörnet. Den tar aldrig fokus, så att den inte stör den
// som skriver.
export default function TipToast({
  id,
  actions,
  onShowMore,
  onClose,
  onTurnOff,
}) {
  const tip = TIPS[id];
  const action = tip.action && actions[tip.action];
  return (
    <aside className="tip-toast" role="status" aria-label="Tips">
      <button
        type="button"
        className="tip-close"
        aria-label="Stäng tipset"
        onClick={onClose}
      >
        ✕
      </button>
      <p className="tip-title">💡 Visste du det här?</p>
      <p>{tip.text}</p>
      <p className="tip-actions">
        {action && (
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              onClose();
              action.run();
            }}
          >
            {action.label}
          </button>
        )}
        <button type="button" onClick={() => onShowMore(tip.tab)}>
          Visa mer
        </button>
        <button type="button" className="tip-off" onClick={onTurnOff}>
          Inga fler tips
        </button>
      </p>
    </aside>
  );
}
