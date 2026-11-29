import { chromium } from 'playwright';
const TRACK = process.argv[2];
const base = 'http://localhost:5199/sakerhet';
const P = 'kodskolan-sakerhet-';
const S = '/private/tmp/claude-501/-Users-jorgenjonsson-Kod-2026-kodskolan/5a288a4a-3516-4df9-abd6-2681be477c7a/scratchpad';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && errors.push(m.text()));
await page.goto(base);
const all = await page.evaluate(async () =>
  (await import('/src/courses/sakerhet/data/lessons/index.js')).LESSONS.map(l => ({ id: l.id, track: l.track, solution: l.solution })),
);
const lessons = all.filter(l => l.track === TRACK);
await page.evaluate(({ all, lessons, P, TRACK }) => {
  localStorage.setItem(`${P}drafts`, JSON.stringify(Object.fromEntries(lessons.map(l => [l.id, l.solution]))));
  const before = all.slice(0, all.findIndex(l => l.track === TRACK));
  localStorage.setItem(`${P}completed-ids`, JSON.stringify(before.map(l => l.id)));
  localStorage.setItem(`${P}help-seen`, 'true');
  localStorage.setItem(`${P}current-lesson`, JSON.stringify(lessons[0].id));
}, { all, lessons, P, TRACK });
await page.reload();
const closeDialogs = async () => {
  for (let k = 0; k < 3; k++) if (await page.locator('dialog[open]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
};
// Första körningen startar Python – vänta tills labbet är redo.
await page.locator('text=Labbet är redo').waitFor({ timeout: 90000 }).catch(() => {});
const results = [];
for (const [i, lesson] of lessons.entries()) {
  await closeDialogs();
  const t0 = Date.now();
  await page.locator('button:has-text("Kolla lösning")').click();
  const ok = await page.locator('.feedback-message.feedback-success').first().waitFor({ timeout: 60000 }).then(() => true, () => false);
  const ms = Date.now() - t0;
  if (!ok) {
    results.push(`✗ ${lesson.id} (${ms} ms): ${(await page.locator('.feedback-try-again, main').first().innerText()).slice(0, 300).replace(/\s+/g, ' ')}`);
    await page.screenshot({ path: `${S}/fail.png` });
    break;
  }
  results.push(`✓ ${lesson.id} (${ms} ms)`);
  if (i === lessons.length - 1) break;
  await closeDialogs();
  await page.locator('button:has-text("Nästa övning")').first().click();
  await page.waitForTimeout(400);
}
console.log(results.join('\n'));
console.log('FEL:', errors.filter(e => !/posthog|favicon|supabase/i.test(e)).slice(0, 10));
await browser.close();
