// @vitest-environment jsdom
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { progressKeys, writeJson } from './storage';

// En låtsas-Supabase: en inloggad elev och kontots rad i course_progress.
// fail styr om nästa hämtning eller sparning misslyckas.
const db = vi.hoisted(() => ({
  row: null,
  failLoad: 0,
  failSave: 0,
  saves: [],
  holdSave: null,
}));

vi.mock('./supabase', () => {
  const user = { id: 'anna', email: 'anna@example.com' };
  let session = { user };
  let listener = () => {};
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => {
      if (db.failLoad > 0) {
        db.failLoad -= 1;
        return { data: null, error: { message: 'nere' } };
      }
      return { data: db.row, error: null };
    },
    upsert: async row => {
      if (db.holdSave) await db.holdSave;
      if (db.failSave > 0) {
        db.failSave -= 1;
        return { error: { message: 'nere' } };
      }
      db.saves.push(row);
      db.row = row;
      return { error: null };
    },
  };
  return {
    supabase: {
      from: () => query,
      auth: {
        getSession: async () => ({ data: { session } }),
        onAuthStateChange: callback => {
          listener = callback;
          return { data: { subscription: { unsubscribe() {} } } };
        },
        // Som Supabase: lyssnarna får veta det innan signOut är klar.
        signOut: async () => {
          session = null;
          listener('SIGNED_OUT', null);
          return { error: null };
        },
        signIn: () => {
          session = { user };
        },
      },
    },
  };
});

// Google-frågan i useAccount.
globalThis.fetch = async () => ({ json: async () => ({}) });

const { useCloudProgress } = await import('./useCloudProgress');

const PREFIX = 'test-';
let latest;
function Harness() {
  const [completedIds, setCompletedIds] = useState([]);
  const [drafts, setDrafts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(`${PREFIX}drafts`)) ?? {};
    } catch {
      return {};
    }
  });
  const [projectModes, setProjectModes] = useState({});
  const cloud = useCloudProgress({
    courseId: 'python',
    storagePrefix: PREFIX,
    completedIds,
    setCompletedIds,
    drafts,
    setDrafts,
    projectModes,
    setProjectModes,
  });
  latest = { cloud, drafts, setDrafts };
  return null;
}

let root;
async function mount() {
  const container = document.createElement('div');
  root = createRoot(container);
  await act(async () => root.render(<Harness />));
  // getSession och hämtningen.
  await act(async () => {});
}

// Låt timrarna gå och promises bli klara.
async function wait(ms) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  localStorage.clear();
  (await import('./supabase')).supabase.auth.signIn();
  Object.assign(db, {
    row: null,
    failLoad: 0,
    failSave: 0,
    saves: [],
    holdSave: null,
  });
});

afterEach(async () => {
  await act(async () => root?.unmount());
  vi.useRealTimers();
});

describe('useCloudProgress', () => {
  it('försöker hämta igen av sig själv när första försöket misslyckas', async () => {
    db.failLoad = 1;
    db.row = { completed_ids: [], drafts: { a: 'från kontot' } };
    await mount();
    expect(latest.cloud.status).toBe('error');
    await wait(2000);
    expect(latest.drafts).toEqual({ a: 'från kontot' });
    await wait(1000);
    expect(latest.cloud.status).toBe('synced');
  });

  it('Försök nu hämtar direkt', async () => {
    db.failLoad = 1;
    await mount();
    expect(latest.cloud.status).toBe('error');
    await act(async () => latest.cloud.retry());
    await wait(0);
    expect(latest.cloud.status).not.toBe('error');
  });

  it('visar Sparar… tills servern sagt att det är sparat', async () => {
    await mount();
    await wait(1000);
    expect(latest.cloud.status).toBe('synced');

    let release;
    db.holdSave = new Promise(resolve => (release = resolve));
    await act(async () => latest.setDrafts({ a: 'ny kod' }));
    expect(latest.cloud.status).toBe('saving');
    await wait(1000);
    expect(latest.cloud.status).toBe('saving');
    await act(async () => release());
    await wait(0);
    expect(latest.cloud.status).toBe('synced');
    expect(db.row.drafts).toEqual({ a: 'ny kod' });
  });

  it('sparar igen efter ett misslyckat försök, utan ny ändring', async () => {
    await mount();
    db.failSave = 1;
    await wait(1000);
    expect(latest.cloud.status).toBe('error');
    await wait(2000);
    await wait(1000);
    expect(latest.cloud.status).toBe('synced');
    expect(db.saves).toHaveLength(1);
  });

  it('skickar det som väntar direkt när sidan stängs', async () => {
    await mount();
    await wait(1000);
    await act(async () => latest.setDrafts({ a: 'sista sekunden' }));
    await act(async () => window.dispatchEvent(new Event('pagehide')));
    expect(db.row.drafts).toEqual({ a: 'sista sekunden' });
  });

  it('låter inte gammal kod på den här datorn skriva över nyare i kontot', async () => {
    // Dator A synkade 'gammal'. Sedan skrev dator B 'ny' i kontot.
    const keys = progressKeys(PREFIX);
    writeJson(keys.owner, 'anna');
    writeJson(keys.drafts, { a: 'gammal' });
    writeJson(keys.syncedDrafts, { a: 'gammal' });
    db.row = { completed_ids: [], drafts: { a: 'ny' } };
    await mount();
    expect(latest.drafts).toEqual({ a: 'ny' });
    await wait(1000);
    expect(db.row.drafts).toEqual({ a: 'ny' });
  });

  it('skickar kod som ändrats här sedan senaste synken', async () => {
    const keys = progressKeys(PREFIX);
    writeJson(keys.owner, 'anna');
    writeJson(keys.drafts, { a: 'ändrad offline' });
    writeJson(keys.syncedDrafts, { a: 'gammal' });
    db.row = { completed_ids: [], drafts: { a: 'gammal', b: 'från B' } };
    await mount();
    await wait(1000);
    expect(db.row.drafts).toEqual({ a: 'ändrad offline', b: 'från B' });
  });

  it('väntar in sparandet innan utloggningen och tömmer sedan kontots framsteg', async () => {
    await mount();
    await wait(1000);
    await act(async () => latest.setDrafts({ a: 'precis skrivet' }));
    await act(async () => latest.cloud.signOut());
    expect(db.row.drafts).toEqual({ a: 'precis skrivet' });
    expect(localStorage.getItem(progressKeys(PREFIX).owner)).toBeNull();
    expect(localStorage.getItem(progressKeys(PREFIX).syncedDrafts)).toBeNull();
  });
});
