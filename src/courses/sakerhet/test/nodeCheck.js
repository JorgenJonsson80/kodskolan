import { nodeRunFlask } from '../../flask/test/nodeFlask';
import { evaluate } from '../../flask/runner/evaluate';

// Kör en övning som i webbläsaren och ger feedbacken eleven skulle se.
// Kursen använder Flask-kursens körning.
export async function nodeCheck(lesson, code) {
  const run = await nodeRunFlask();
  const raw = run({
    code,
    tests: lesson.tests,
    files: lesson.files,
    request: { method: 'GET', path: '/', ...lesson.request },
  });
  return evaluate(lesson, code, raw);
}
