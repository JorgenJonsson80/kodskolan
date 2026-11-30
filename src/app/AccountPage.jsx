import { useEffect, useState } from 'react';
import AccountPanel from '../core/components/AccountPanel';
import SiteFooter from '../core/components/SiteFooter';
import { contactUrl } from '../core/lib/contact';
import { errorText, MIN_PASSWORD } from '../core/lib/authText';
import { NEW_PASSWORD, useAccount } from '../core/lib/useAccount';
import { useAccess } from '../core/lib/useAccess';
import {
  accessDateText,
  accessSummary,
  CODE_PARAM,
  SOURCE_ICON,
  PRICE_TEXT,
  PENDING_CODE_KEY,
  timeLeftText,
} from '../core/lib/access';
import { readJson, writeJson } from '../core/lib/storage';
import { COURSES } from './courses';
import ProfileSection from './ProfileSection';
import MyClasses from './MyClasses';
import JoinClassForm from './JoinClassForm';
import { CLASS_PARAM, fetchClassName, PENDING_CLASS_KEY } from './classes';
import {
  clearLocalData,
  deleteMyAccount,
  downloadJson,
  localData,
  myData,
} from './myData';

const CONFIRM_WORD = 'RADERA';
// Så många gånger tillgången hämtas igen efter ett köp, var tredje sekund.
const MAX_CHECKS = 20;

// Lösenordet kan sättas här av den som loggat in med länk eller Google, och
// hit leder länken i mejlet för "Glömt lösenordet?" (?nytt-losenord).
function PasswordForm({ account }) {
  const fromMail = new URLSearchParams(window.location.search).has(
    NEW_PASSWORD,
  );
  const [password, setPassword] = useState('');
  const [state, setState] = useState('idle');
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setState('saving');
    setError(null);
    const failed = await account.setPassword(password);
    if (failed) {
      setError(errorText(failed));
      setState('idle');
    } else {
      setPassword('');
      setState('saved');
    }
  }

  return (
    <section id="losenord" className={fromMail ? 'card' : undefined}>
      <h2>{fromMail ? 'Välj ett nytt lösenord' : 'Lösenord'}</h2>
      {state === 'saved' ? (
        <p>✓ Lösenordet är sparat. Nästa gång kan du logga in med det.</p>
      ) : (
        <form className="password-form" onSubmit={handleSubmit}>
          <p className="muted">
            Med ett lösenord kan du logga in utan att vänta på ett mejl.
          </p>
          <input
            type="password"
            required
            minLength={MIN_PASSWORD}
            placeholder={`Nytt lösenord (minst ${MIN_PASSWORD} tecken)`}
            aria-label="Nytt lösenord"
            autoComplete="new-password"
            autoFocus={fromMail}
            value={password}
            onChange={event => setPassword(event.target.value)}
          />
          <button
            className="primary-button"
            type="submit"
            disabled={state === 'saving'}
          >
            {state === 'saving' ? 'Sparar…' : 'Spara lösenordet'}
          </button>
          {error && <p className="feedback-error">{error}</p>}
        </form>
      )}
    </section>
  );
}

// Efter tiden: varifrån tillgången kommer, om det inte är en kod (den
// visas med namn).
const SOURCE_TEXT = { stripe: ' – köpt', admin: ' – du är admin' };

const courseName = courseId =>
  courseId === '*'
    ? 'Alla kurser'
    : (COURSES.find(course => course.id === courseId)?.name ?? courseId);

// Koden eller klassen från adressen (/konto?kod=TESTA&klass=AB12CD), eller
// den som sparats innan inloggningen (som leder tillbaka hit utan dem).
function pendingFromUrl(param, key) {
  const fromUrl = new URLSearchParams(window.location.search).get(param);
  if (fromUrl) {
    writeJson(key, fromUrl);
    return fromUrl;
  }
  return readJson(key, '', value => typeof value === 'string');
}

const initialCode = () => pendingFromUrl(CODE_PARAM, PENDING_CODE_KEY);
const initialClass = () => pendingFromUrl(CLASS_PARAM, PENDING_CLASS_KEY);

// Klassen från länken: namnet läraren ser och Gå med i klassen.
function ClassSection({ code, className, onJoined }) {
  const [joined, setJoined] = useState(false);
  return (
    <section id="klass">
      <h2>Klassen {className ?? code}</h2>
      {className === null ? (
        <p className="muted">Det finns ingen klass med koden {code}.</p>
      ) : joined ? (
        <>
          <p className="feedback-success">
            ✓ Du är med i {className}! Läraren ser nu hur det går för dig.
          </p>
          <a className="primary-button" href={import.meta.env.BASE_URL}>
            Börja koda →
          </a>
        </>
      ) : (
        <>
          <p className="muted">
            Läraren ser vilka övningar du klarat och hur många du klarat per dag
            – inte din kod. Du kan lämna klassen när du vill, här på Mitt konto.
          </p>
          <JoinClassForm
            code={code}
            onJoined={() => {
              writeJson(PENDING_CLASS_KEY, null);
              setJoined(true);
              onJoined();
            }}
          />
        </>
      )}
    </section>
  );
}

// Full tillgång: vad man har och rutan för en tillgångskod.
function AccessSection({ account }) {
  const { access, redeem, buy, reload } = useAccess(account.user);
  const [buyError, setBuyError] = useState(null);
  const [buying, setBuying] = useState(false);
  const summary = access ? accessSummary(access) : [];
  // Köpet ger alla kurser för alltid. En kod med slutdatum, som en
  // pilotkod, gör det inte, så köpknappen syns ändå.
  const ownsAll = summary.some(item => item.courseId === '*' && !item.until);
  // Tillbaka från Stripe: webhooken kan dröja, så tillgången hämtas igen
  // var tredje sekund tills köpet syns, som längst en minut.
  const justBought = new URLSearchParams(window.location.search).has('kopt');
  const [checks, setChecks] = useState(0);
  const stillWaiting = justBought && !ownsAll && checks < MAX_CHECKS;
  useEffect(() => {
    if (!stillWaiting || access === null) return;
    const timer = setTimeout(() => {
      setChecks(count => count + 1);
      reload();
    }, 3000);
    return () => clearTimeout(timer);
  }, [stillWaiting, access]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleBuy() {
    setBuying(true);
    setBuyError(await buy());
    setBuying(false);
  }

  const [code, setCode] = useState(initialCode);
  const [state, setState] = useState('idle');
  const [error, setError] = useState(null);
  const [redeemed, setRedeemed] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setState('saving');
    setError(null);
    const failed = await redeem(code.trim());
    if (failed) {
      setError(failed);
      setState('idle');
    } else {
      writeJson(PENDING_CODE_KEY, null);
      setRedeemed(code.trim().toUpperCase());
      setCode('');
      setState('saved');
    }
  }

  // Sidan ritas först när inloggningen är klar, så webbläsaren hinner inte
  // hoppa till #tillgang själv.
  useEffect(() => {
    if (window.location.hash === '#tillgang') {
      document.getElementById('tillgang')?.scrollIntoView();
    }
  }, []);

  const contact = contactUrl();

  return (
    <section id="tillgang">
      <h2>Full tillgång</h2>
      {!account.user ? (
        <p className="muted">
          {code
            ? `Logga in ovanför för att lösa in koden ${code}.`
            : 'Har du en kod? Logga in ovanför, så kan du skriva in den här.'}
        </p>
      ) : (
        <>
          {access === null ? (
            <p className="muted">Hämtar…</p>
          ) : summary.length === 0 ? (
            <p className="muted">
              Du har de gratis banorna. Har du en kod kan du skriva in den här.
            </p>
          ) : (
            <ul className="access-list">
              {summary.map(({ courseId, until, source, code: usedCode }) => (
                <li key={`access-${courseId}`}>
                  <span aria-hidden="true">{SOURCE_ICON[source] ?? '✓'}</span>{' '}
                  <strong>{courseName(courseId)}</strong>
                  {until
                    ? ` till och med ${accessDateText(until)}`
                    : ', för alltid'}
                  {source === 'code' && usedCode ? (
                    <>
                      , med koden <strong>{usedCode}</strong>
                    </>
                  ) : (
                    SOURCE_TEXT[source]
                  )}
                  {timeLeftText(until) && (
                    <strong className="access-left">
                      {' '}
                      · {timeLeftText(until)}
                    </strong>
                  )}
                </li>
              ))}
            </ul>
          )}
          {summary.some(item => item.until) && (
            <p className="muted">
              När tiden är slut finns dina framsteg, din kod och dina diplom
              kvar, och gratisbanorna i varje kurs är öppna som vanligt.
            </p>
          )}
          {justBought && (
            <p role="status">
              {ownsAll ? (
                '🎉 Tack för köpet! Nu har du alla kurser, för alltid.'
              ) : stillWaiting ? (
                '🎉 Tack för köpet! Väntar på bekräftelsen från betalningen…'
              ) : (
                <>
                  Betalningen är inte bekräftad än. Ladda om sidan om en stund.
                  Syns den fortfarande inte
                  {contact ? (
                    <>
                      , <a href={contact}>hör av dig</a> så löser vi det.
                    </>
                  ) : (
                    ', hör av dig så löser vi det.'
                  )}
                </>
              )}
            </p>
          )}
          {PRICE_TEXT && !ownsAll && !justBought && (
            <div className="buy-box">
              <p>
                <strong>Full tillgång: {PRICE_TEXT}</strong> – en gång, för alla
                kurser och för alltid.
              </p>
              <button
                type="button"
                className="primary-button"
                onClick={handleBuy}
                disabled={buying}
              >
                {buying ? 'Öppnar betalningen…' : `Köp för ${PRICE_TEXT}`}
              </button>
              {buyError && <p className="feedback-error">{buyError}</p>}
            </div>
          )}
          {state === 'saved' && (
            <p role="status">
              ✓ Klart! Koden <strong>{redeemed}</strong> är inlöst. Banorna
              öppnas i kurserna direkt.
            </p>
          )}
          <form className="password-form" onSubmit={handleSubmit}>
            <input
              required
              placeholder="Din kod, t.ex. TESTA-2026"
              aria-label="Kod"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={code}
              onChange={event => setCode(event.target.value)}
            />
            <button
              className={code.trim() ? 'primary-button' : undefined}
              type="submit"
              disabled={state === 'saving'}
            >
              {state === 'saving' ? 'Löser in…' : 'Lös in koden'}
            </button>
            {error && <p className="feedback-error">{error}</p>}
          </form>
        </>
      )}
    </section>
  );
}

function DeleteAccount({ onDeleted }) {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState('');
  const [state, setState] = useState('idle');

  async function handleDelete(event) {
    event.preventDefault();
    setState('deleting');
    try {
      await deleteMyAccount();
      onDeleted();
    } catch {
      setState('error');
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="danger-button"
        onClick={() => setOpen(true)}
      >
        Radera mitt konto…
      </button>
    );
  }

  return (
    <form className="danger-zone" onSubmit={handleDelete}>
      <p>
        Kontot, framstegen i alla kurser och dina diplom raderas för gott. Det
        går inte att ångra, och diplomlänkar du delat slutar fungera. Ladda ner
        din data först om du vill spara något.
      </p>
      <label>
        Skriv <strong>{CONFIRM_WORD}</strong> för att bekräfta
        <input
          value={word}
          onChange={event => setWord(event.target.value)}
          autoComplete="off"
        />
      </label>
      <div className="danger-actions">
        <button
          type="submit"
          className="danger-button"
          disabled={word.trim() !== CONFIRM_WORD || state === 'deleting'}
        >
          {state === 'deleting' ? 'Raderar…' : 'Radera kontot för gott'}
        </button>
        <button type="button" onClick={() => setOpen(false)}>
          Avbryt
        </button>
      </div>
      {state === 'error' && (
        <p className="feedback-error">
          Det gick inte att radera kontot. Försök igen om en stund.
        </p>
      )}
    </form>
  );
}

// /konto: vad Kodskolan sparar om dig, att ladda ner det och att radera
// det (GDPR). Utan inloggning finns bara det som sparats i webbläsaren.
export default function AccountPage() {
  const account = useAccount();
  const [exportError, setExportError] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [localCleared, setLocalCleared] = useState(false);
  const contact = contactUrl();

  async function handleExport() {
    setExportError(false);
    try {
      downloadJson(await myData(account.user), 'kodskolan-min-data.json');
    } catch {
      setExportError(true);
    }
  }

  function handleClearLocal() {
    clearLocalData();
    setLocalCleared(true);
  }

  const hasLocal = !localCleared && Object.keys(localData()).length > 0;
  // Kommer man med en kod (/konto?kod=PINK-2026, eller en som väntar sedan
  // förra besöket) handlar sidan om den: kontot och koden först, och
  // texten om vad som sparas efter.
  const [arrivedWithCode] = useState(initialCode);
  const [arrivedWithClass] = useState(initialClass);
  const codeFirst =
    account.isAvailable && Boolean(arrivedWithCode || arrivedWithClass);
  // undefined medan namnet hämtas, null om klassen inte finns.
  const [className, setClassName] = useState(undefined);
  // Mina klasser längre ner hämtas om när man gått med.
  const [classVersion, setClassVersion] = useState(0);
  useEffect(() => {
    if (!arrivedWithClass || !account.isAvailable) return;
    let ignore = false;
    fetchClassName(arrivedWithClass).then(
      found => !ignore && setClassName(found ?? null),
      () => !ignore && setClassName(null),
    );
    return () => {
      ignore = true;
    };
  }, [arrivedWithClass, account.isAvailable]);
  const accessSection = account.isAvailable && account.isReady && (
    <AccessSection account={account} />
  );
  const privacy = (
    <section className="home-intro">
      <h2>Det här sparar Kodskolan om dig</h2>
      <ul>
        <li>
          <strong>I den här webbläsaren:</strong> vilka övningar du klarat, din
          kod i varje övning, på Lekplatsen och dina appar i Byggstudion.
          Lekplatsen och Byggstudion sparas bara här, så de finns kvar när du
          loggar ut.
        </li>
        <li>
          <strong>I ditt konto</strong> (om du loggar in): din mejladress, samma
          framsteg och kod, dina diplom med namnet du valt, vilken tillgång du
          har (och koden du löste in den med), felrapporter du skickat, hur
          många övningar du klarat per dag (för din streak), din profil om du
          skapat en och klasser du gått med i eller skapat.
        </li>
      </ul>
      <p className="muted">
        Ingen reklam och inga cookies. Kontot används bara för att dina framsteg
        ska följa med dig.
      </p>
      <h3>Statistik</h3>
      <p className="muted">
        För att se var kurserna är för svåra och hitta fel räknar vi besök,
        klarade övningar och banor, använda facit, vilken mall som används i
        Byggstudion och fel som uppstår i sidan. Det skickas till PostHog i EU
        utan cookies och utan något som sparas i din webbläsare, så vi kan inte
        känna igen dig från dag till dag. Din kod och din mejladress skickas
        aldrig. Har du slagit på Do Not Track i webbläsaren skickas ingenting.
      </p>
      <p>
        <a href={`${import.meta.env.BASE_URL}integritet`}>
          Läs hela integritetspolicyn
        </a>
      </p>
    </section>
  );

  return (
    <>
      <header className="app-header">
        <h1>
          <a className="home-link" href={import.meta.env.BASE_URL}>
            Kodskolan
          </a>{' '}
          › Mitt konto och data
        </h1>
      </header>
      <main className="home account-page">
        {deleted ? (
          <section className="home-intro">
            <h2>Ditt konto är raderat</h2>
            <p>
              Kontot och allt i det är borta, och framstegen i den här
              webbläsaren också. Välkommen tillbaka när du vill!
            </p>
            <a href={import.meta.env.BASE_URL}>Till startsidan</a>
          </section>
        ) : (
          <>
            {codeFirst && !account.user && (
              <section className="home-intro">
                <h2>
                  {arrivedWithCode
                    ? '🎟️ Välkommen! Du har en kod'
                    : '👋 Välkommen!'}
                </h2>
                <p>
                  {arrivedWithCode && (
                    <>
                      Med koden <strong>{arrivedWithCode}</strong> får du full
                      tillgång
                      {arrivedWithClass ? ', och du' : '.'}
                    </>
                  )}
                  {arrivedWithClass && (
                    <>
                      {arrivedWithCode ? ' ' : 'Du '}
                      går med i klassen{' '}
                      <strong>{className ?? arrivedWithClass}</strong>.
                    </>
                  )}{' '}
                  Så här gör du:
                </p>
                <ol>
                  <li>
                    Skapa ett gratis konto här under
                    {account.hasGoogle ? ', med Google eller din mejl.' : '.'}
                  </li>
                  <li>
                    {account.hasGoogle ? 'Med mejl: klicka' : 'Klicka'} på
                    länken vi skickar, så bekräftas kontot och du kommer
                    tillbaka hit.
                  </li>
                  {arrivedWithCode && (
                    <li>
                      Tryck på <strong>Lös in koden</strong>.
                    </li>
                  )}
                  {arrivedWithClass && (
                    <li>
                      Skriv ditt namn och tryck på{' '}
                      <strong>Gå med i klassen</strong>. Läraren ser vilka
                      övningar du klarat, inte din kod.
                    </li>
                  )}
                </ol>
              </section>
            )}
            {!codeFirst && privacy}

            {account.isReady && (
              <div className="home-account">
                <AccountPanel
                  account={{ ...account, status: 'synced' }}
                  onSignOut={account.signOut}
                  compact={codeFirst && !account.user}
                  initialMode={codeFirst ? 'signup' : 'login'}
                />
              </div>
            )}

            {codeFirst && account.user && accessSection}
            {account.user && arrivedWithClass && (
              <ClassSection
                code={arrivedWithClass}
                className={className}
                onJoined={() => setClassVersion(count => count + 1)}
              />
            )}
            {account.user && <PasswordForm account={account} />}
            {codeFirst && privacy}
            {!codeFirst && accessSection}

            {account.user && <ProfileSection account={account} />}
            {account.user && (
              <MyClasses key={`klasser-${classVersion}`} account={account} />
            )}

            <section>
              <h2>Ladda ner din data</h2>
              <p>
                {account.user
                  ? 'Allt i ditt konto och i den här webbläsaren, som en JSON-fil.'
                  : 'Det som sparats i den här webbläsaren, som en JSON-fil.'}
              </p>
              <button type="button" onClick={handleExport}>
                ⬇️ Ladda ner min data
              </button>
              {exportError && (
                <p className="feedback-error">
                  Det gick inte att hämta din data. Försök igen om en stund.
                </p>
              )}
            </section>

            <section>
              <h2>Radera</h2>
              {account.user ? (
                <DeleteAccount onDeleted={() => setDeleted(true)} />
              ) : hasLocal ? (
                <>
                  <p>
                    Det som finns här är bara i den här webbläsaren, även
                    Lekplatsen och Byggstudion efter att du loggat ut. Sitter du
                    vid en delad dator kan du tömma allt. Ladda ner det först om
                    du vill spara något.
                  </p>
                  <button
                    type="button"
                    className="danger-button"
                    onClick={handleClearLocal}
                  >
                    Töm allt i webbläsaren
                  </button>
                </>
              ) : (
                <p className="muted">
                  {localCleared
                    ? '✓ Allt i webbläsaren är borta.'
                    : 'Det finns inget sparat om dig här.'}
                </p>
              )}
            </section>

            {contact && (
              <section>
                <h2>Frågor?</h2>
                <p>
                  Hör av dig på <a href={contact}>mejl</a>, så svarar vi så
                  snart vi kan.
                </p>
              </section>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
