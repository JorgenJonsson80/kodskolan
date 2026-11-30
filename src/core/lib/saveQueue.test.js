import { describe, expect, it } from 'vitest';
import { createSaveQueue } from './useCloudProgress';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

describe('createSaveQueue', () => {
  it('låter inte en långsam äldre sparning skriva över en nyare', async () => {
    const enqueue = createSaveQueue();
    let saved = null;
    const save = (code, ms) => () => wait(ms).then(() => (saved = code));
    const older = enqueue(save('gammal kod', 50));
    const newer = enqueue(save('ny kod', 0));
    await Promise.all([older, newer]);
    expect(saved).toBe('ny kod');
  });

  it('fortsätter efter en sparning som misslyckats', async () => {
    const enqueue = createSaveQueue();
    const failed = enqueue(() => Promise.reject(new Error('nätfel')));
    const next = enqueue(() => Promise.resolve(true));
    await expect(failed).rejects.toThrow('nätfel');
    await expect(next).resolves.toBe(true);
  });
});
