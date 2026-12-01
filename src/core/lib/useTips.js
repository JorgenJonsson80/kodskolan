import { useCallback, useRef, useState } from 'react';
import { afterEvent, readTips, writeTips } from './tips';

// Håller reda på tipset som visas. Läget läses från webbläsaren vid varje
// händelse, så att en Kolla lösning som tar tid aldrig räknar med ett
// gammalt läge. lessonId är övningen där tipset dök upp: byter eleven
// övning försvinner det.
export function useTips() {
  const [tip, setTip] = useState(null);
  const shown = useRef(false);

  const notice = useCallback((event, lessonId) => {
    const before = readTips();
    const { state, tip: id } = afterEvent(before, event, shown.current);
    if (state !== before) writeTips(state);
    if (!id) return;
    shown.current = true;
    setTip({ id, lessonId });
  }, []);

  const close = useCallback(() => setTip(null), []);

  const turnOff = useCallback(() => {
    writeTips({ ...readTips(), off: true });
    setTip(null);
  }, []);

  return { tip, notice, close, turnOff };
}
