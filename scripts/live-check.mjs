// Nattlig koll av den publicerade sajten (.github/workflows/live-check.yml).
// Testerna kör allt mot källkoden, men fel som bara finns i bygget syns
// inte där – som betalövningarna som tappade sina filer, eller HTML-kursens
// bilder som gav 404. Här öppnas den riktiga sajten i Chrome:
//
// - alla sidor i sitemap.xml ska ladda utan fel
// - i varje kurs löses första övningen, bossarna och första projektsteget i
//   gratisbanorna med facit, plus tre övningar som byts varje natt, så att
//   alla gratisövningar hinner köras på ungefär en vecka. LIVE_ALL=1 kör
//   alla på en gång.
//
// Fel är: en övning som inte blir godkänd (två försök), en krasch i sidan
// eller en fil på sajten som inte går att hämta. Inget sparas: ingen
// inloggning, och statistiken till PostHog stoppas. Skärmbilder på det
// som gick fel hamnar i live-check/.
//
//   npm run live-check [-- https://annan.adress]
import { appendFileSync, mkdirSync, rmSync } from 'node:fs';
import process from 'node:process';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const SITE = (
  process.argv[2] ??
  process.env.LIVE_URL ??
  'https://kodskolan.nu'
).replace(/\/$/, '');
const ORIGIN = new URL(SITE).origin;
const OUT = 'live-check';
const ROTATING = 3;
const WORKERS = 3;
const DAY = Math.floor(Date.now() / 86_400_000);

// Övningarna och facit ur källkoden, bara gratisbanorna – betalbanorna
// kräver ett konto med tillgång.
async function loadCourses() {
  const server = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true },
    appType: 'custom',
  });
  try {
    const load = path => server.ssrLoadModule(path);
    const { FREE_TRACKS } = await load('/src/core/lib/access.js');
    const { COURSES } = await load('/src/app/courses.js');
    const courses = [];
    for (const course of COURSES.filter(item => item.load)) {
      const dir = `/src/courses/${course.id}`;
      const { meta } = await load(`${dir}/meta.js`);
      const { TRACKS, tracks } = await load(`${dir}/data/tracks.js`);
      const content = await load(`${dir}/content.js`);
      const free = new Set(
        (TRACKS ?? tracks)
          .slice(0, meta.freeTracks ?? FREE_TRACKS)
          .map(track => track.id),
      );
      const all = [...content.LESSONS, ...content.PROJECT_STEPS].filter(item =>
        free.has(item.track),
      );
      const fixed = [
        all[0],
        ...all.filter(item => item.isBoss),
        content.PROJECT_STEPS.find(step => free.has(step.track)),
      ];
      const rotating = Array.from(
        { length: ROTATING },
        (_, index) => all[(DAY * ROTATING + index) % all.length],
      );
      const chosen = process.env.LIVE_ALL ? all : [...fixed, ...rotating];
      const unique = new Map(
        chosen.filter(Boolean).map(item => [item.id, item]),
      );
      courses.push({
        id: course.id,
        prefix: meta.storagePrefix,
        items: [...unique.values()].map(({ id, title, solution }) => ({
          id,
          title,
          solution,
        })),
      });
    }
    return courses;
  } finally {
    await server.close();
  }
}

// Samlar det som går fel medan sidan används. Elevkoden körs i workers
// och sandlådor, så ett fel i sidan är alltid appens.
function watch(page, problems) {
  page.on('pageerror', error => problems.push(`Fel i sidan: ${error.message}`));
  page.on('response', response => {
    const own = response.url().startsWith(ORIGIN);
    if (response.status() >= (own ? 400 : 500)) {
      problems.push(`HTTP ${response.status()}: ${response.url()}`);
    }
  });
  page.on('requestfailed', request => {
    const reason = request.failure()?.errorText ?? '';
    // ERR_ABORTED är en hämtning som avbröts när sidan laddades om.
    if (request.url().startsWith(ORIGIN) && !reason.includes('ERR_ABORTED')) {
      problems.push(`Kunde inte hämta ${request.url()} (${reason})`);
    }
  });
}

async function newPage(browser, problems) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  await context.route(/posthog/i, route => route.abort());
  const page = await context.newPage();
  watch(page, problems);
  return { context, page };
}

async function sitemap() {
  const response = await fetch(`${SITE}/sitemap.xml`);
  if (!response.ok) throw new Error(`sitemap.xml gav ${response.status}`);
  const text = await response.text();
  // Adresserna i sitemap.xml gäller den riktiga domänen.
  return [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, loc]) => ORIGIN + new URL(loc).pathname,
  );
}

async function checkPages(browser) {
  const problems = [];
  const { context, page } = await newPage(browser, problems);
  const results = [];
  for (const url of await sitemap()) {
    const response = await page
      .goto(url, { waitUntil: 'networkidle', timeout: 60_000 })
      .catch(error => ({ status: () => error.message.split('\n')[0] }));
    if (response.status() !== 200) {
      problems.push(`Sidan gav ${response.status()}`);
    }
    const found = problems.splice(0);
    results.push({ url, problems: [...new Set(found)] });
    console.log(found.length ? '❌' : '✅', url, found.join(' | '));
  }
  await context.close();
  return results;
}

// Lägger facit som utkast och trycker på Kolla lösning. Svarar null när
// övningen blev godkänd, annars vad som syntes.
async function solve(page, prefix, item) {
  await page.evaluate(
    ({ prefix, item }) => {
      localStorage.setItem(`${prefix}help-seen`, 'true');
      localStorage.setItem(`${prefix}current-lesson`, JSON.stringify(item.id));
      localStorage.setItem(
        `${prefix}drafts`,
        JSON.stringify({ [item.id]: item.solution }),
      );
      localStorage.setItem(
        'kodskolan-tips',
        JSON.stringify({ seen: [], off: true, clicks: 0 }),
      );
    },
    { prefix, item },
  );
  await page.reload();
  const button = page.locator(
    '.editor-actions button:has-text("Kolla lösning")',
  );
  await button.waitFor({ timeout: 60_000 });
  // Ett projektsteg kan fråga hur man vill bygga.
  if (await page.locator('dialog[open]').count()) {
    await page.keyboard.press('Escape');
  }
  await button.click();
  await page
    .locator(
      '.feedback-message.feedback-success, .feedback-try-again, .feedback-error',
    )
    .first()
    .waitFor({ timeout: 120_000 });
  if (await page.locator('.feedback-message.feedback-success').count()) {
    return null;
  }
  const shown = page.locator('.feedback-try-again, .feedback-error').first();
  return (await shown.innerText()).replace(/\s+/g, ' ').slice(0, 300);
}

async function checkCourse(browser, course) {
  const problems = [];
  const { context, page } = await newPage(browser, problems);
  await page.goto(`${SITE}/${course.id}/`);
  const results = [];
  for (const item of course.items) {
    let failure;
    let attempts = 0;
    // Ett andra försök, så att ett tillfälligt nätfel inte larmar.
    do {
      attempts += 1;
      problems.splice(0);
      failure = await solve(page, course.prefix, item).catch(
        error => `Kraschade: ${error.message.split('\n')[0]}`,
      );
    } while (failure && attempts < 2);
    if (failure || problems.length) {
      await page.screenshot({ path: `${OUT}/${course.id}-${item.id}.png` });
    }
    const found = [...new Set(problems.splice(0))];
    results.push({ course: course.id, ...item, failure, attempts, found });
    console.log(
      failure || found.length ? '❌' : attempts > 1 ? '⚠️ ' : '✅',
      course.id,
      item.id,
      failure ?? '',
      found.join(' | '),
    );
  }
  await context.close();
  return results;
}

async function inPool(items, run) {
  const queue = [...items];
  const results = [];
  await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      while (queue.length) results.push(await run(queue.shift()));
    }),
  );
  return results;
}

// Sammanfattningen som syns i körningen på GitHub.
function summary(pages, exercises) {
  const brokenPages = pages.filter(page => page.problems.length);
  const failed = exercises.filter(item => item.failure || item.found.length);
  const flaky = exercises.filter(item => !item.failure && item.attempts > 1);
  const lines = [
    `## ${brokenPages.length + failed.length ? '❌' : '✅'} ${SITE}`,
    '',
    `- Sidor: ${pages.length - brokenPages.length} av ${pages.length} utan fel`,
    `- Övningar: ${exercises.length - failed.length} av ${exercises.length} godkända med facit`,
  ];
  if (brokenPages.length) {
    lines.push('', '### Sidor med fel', '');
    for (const page of brokenPages) {
      lines.push(`- ${page.url}: ${page.problems.join('; ')}`);
    }
  }
  if (failed.length) {
    lines.push('', '### Övningar med fel', '');
    for (const item of failed) {
      const what = [item.failure, ...item.found].filter(Boolean).join('; ');
      lines.push(`- **${item.course}** ${item.id} (${item.title}): ${what}`);
    }
  }
  if (flaky.length) {
    lines.push('', '### Godkända först i andra försöket', '');
    for (const item of flaky) lines.push(`- ${item.course} ${item.id}`);
  }
  return { text: lines.join('\n'), ok: !brokenPages.length && !failed.length };
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const courses = await loadCourses();
const browser = await chromium.launch();
try {
  const pages = await checkPages(browser);
  const exercises = (
    await inPool(courses, course => checkCourse(browser, course))
  ).flat();
  const { text, ok } = summary(pages, exercises);
  console.log(`\n${text}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  }
  process.exitCode = ok ? 0 : 1;
} finally {
  await browser.close();
}
