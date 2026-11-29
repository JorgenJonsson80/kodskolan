import { pythonExtensions, pythonHover } from '../python/editor/extensions';
import { errorTitle, explainError } from '../python/runner/friendlyErrors';
import { TIMEOUT_MS } from '../python/runner/python';
import ResponseWithScripts from './components/ResponseWithScripts';
import { IDEAS, ideaStarterCode } from './data/ideas';
import { CONTENT_LOCK, LESSONS } from './content';
import { PROJECT_STEPS, PROJECTS } from './content';
import { QUIZ } from './data/quiz';
import { RESOURCES } from './data/resources';
import { TRACKS } from './data/tracks';
import { meta } from './meta';
import { evaluate } from '../flask/runner/evaluate';
import { onStatus, runFlask, warmUp } from '../flask/runner/flask';
import { useWorkbench } from '../flask/useWorkbench';
import '../flask/flask.css';

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? 'Cmd' : 'Ctrl';

// Säker kod. Se Kontraktet i SPEC.md och docs/kurser/sakerhet.md. Kursen
// använder Flask-kursens körning, 📮 Anropa och svaret: eleven angriper och
// lagar Flask-appar som körs i webbläsaren, och inget skickas någonstans.
export default {
  ...meta,

  content: {
    lock: CONTENT_LOCK,
    tracks: TRACKS,
    lessons: LESSONS,
    projects: PROJECTS,
    projectSteps: PROJECT_STEPS,
    ideas: IDEAS,
    ideaStarterCode,
    quiz: QUIZ,
    resources: RESOURCES,
  },

  runtime: {
    run: runFlask,
    evaluate,
    warmUp,
    onStatus,
    timeoutMs: TIMEOUT_MS,
    hasResult: run => Boolean(run.response),
    statusText: {
      idle: '🔐 Labbet vilar',
      starting: '🔐 Startar Python och Flask…',
      ready: '🔐 Labbet är redo',
      loading: '🔐 Laddar…',
      failed: '🔐 Labbet kunde inte starta',
    },
  },

  editor: {
    extensions: pythonExtensions,
    describeAt: pythonHover,
    comment: text => `# ${text}`,
    codeFence: 'python',
    normalize: code =>
      code.replace(/#.*$/gm, '').replace(/"/g, "'").replace(/\s/g, ''),
    tips: (
      <>
        <kbd>Tab</kbd> drar in fyra mellanslag · 📮 under editorn provar ett
        anrop för hand
      </>
    ),
  },

  errors: { errorTitle, explainError, icon: '🔐' },

  useWorkbench,
  ResultPreview: ResponseWithScripts,
  playground: {
    runs: true,
    intro: (
      <>
        Bygg en Flask-app, angrip den med <code>app.test_client()</code> under
        och tryck på <strong>Kör koden</strong>. Allt körs i din webbläsare, så
        du angriper bara din egen app.
      </>
    ),
  },

  texts: {
    failedToStart:
      'Flask kunde inte starta. Kolla internetanslutningen och ladda om sidan.',
    starting: 'Startar Python och Flask…',
    running: 'Kör appen…',
    nothingPrinted: 'Inget skrevs ut. Svaret från appen står under 📮 Svaret.',
    warningsTitle: '⚠️ Bra att veta',
    docs: () => '📚 Läs mer (engelska)',
    readGuide: '📖 Läs mer',
    learning: 'säker kod i Python med Flask',
    copyNote:
      'Prova ett angrepp i taget och skriv ut svar.status_code och svar.text efter varje.',
    encouragement: {
      syntax: [
        'Ingen fara – det är bara ett tecken som fattas eller är för mycket. Kolla kolon och indrag.',
        'Python är petig med tecken och indrag. Läs förklaringen nedan, så hittar du det.',
      ],
      crash: [
        'Koden stoppade med ett fel. Läs förklaringen – den pekar ut raden.',
        'Står svar eller klient inte som det ska? Kolla raderna under Ditt angrepp.',
      ],
      tests: [
        'Inte än – men det är så man lär sig. Kolla testraderna nedan, de visar vad som inte stämde.',
        'Nära! Skriv ut svar.status_code och svar.text och jämför med uppgiften.',
        'Ingen fara, de flesta angrepp lyckas inte första gången. Inte för proffsen heller.',
        'Den här är klurig. Skriv upp SQL-frågan som den blir med din text, tecken för tecken.',
        'Du är envis, det är bra! Kika i 🆘 Fastnat? om du vill ha ett annat sätt att tänka.',
      ],
    },
  },

  help: {
    intro:
      'Här hackar du små Flask-appar för att se hur säkerhetshålen ser ut, och lagar dem sedan. Allt körs i din egen webbläsare',
    checkResult: (
      <>
        Det du skriver ut med <code>print</code> står under Utskrift. Under{' '}
        <em>📮 Svaret</em> ser du vad appen svarade på anropet du valt för hand.
      </>
    ),
    playground: 'till exempel en egen app som du angriper hur du vill',
    editor: (
      <>
        <li>
          <strong>📮 Anropa</strong> under editorn skickar ett anrop för hand:
          metod, adress och det som skickas med. Bra för att prova ett angrepp
          innan du skriver det i koden.
        </li>
        <li>
          <kbd>Tab</kbd> drar in raden fyra mellanslag. I Python är indraget
          viktigt: det visar vilka rader som hör till en funktion.
        </li>
        <li>
          <kbd>{MOD}+/</kbd> gör raden till en kommentar.
        </li>
      </>
    ),
    firstTips: (
      <>
        <li>
          <strong>Läs statuskoden.</strong> 404 betyder att routen inte finns,
          405 att den inte tar emot den metoden och 500 att koden kraschade.
        </li>
        <li>
          <strong>Skriv ut svaret.</strong>{' '}
          <code>print(svar.status_code, svar.text)</code> visar vad appen
          svarade på ditt angrepp.
        </li>
      </>
    ),
    laterTips: (
      <li>
        <strong>Tänk som en angripare.</strong> Vad har utvecklaren inte tänkt
        på? Minus, nollor, tomma fält, citattecken …
      </li>
    ),
    stuckTips: (
      <>
        <li>
          <strong>Skriv upp frågan.</strong> Sätt in din text i SQL:en för hand,
          tecken för tecken. Var hamnar citattecknen?
        </li>
        <li>
          <strong>Prova för hand.</strong> Skicka angreppet med 📮 och titta på
          svaret innan du skriver det i koden.
        </li>
      </>
    ),
  },
};
