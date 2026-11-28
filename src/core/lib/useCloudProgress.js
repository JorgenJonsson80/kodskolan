import { useEffect, useRef, useState } from 'react';
import { mergeCompleted, mergeDrafts } from './progress';
import {
  belongsTo,
  isStringMap,
  progressKeys,
  readJson,
  writeJson,
} from './storage';
import { supabase } from './supabase';
import { useAccount } from './useAccount';

// Väntan innan nästa försök när kontot inte gick att nå: 2, 4, 8 … sekunder,
// som mest en halv minut.
export const retryDelay = failures => Math.min(30000, 2000 * 2 ** failures);

// Synkar kursens framsteg med kontot: en rad per kurs i course_progress.
// status: 'loading' när kontot hämtas, 'saving' tills servern sagt att
// senaste ändringen är sparad, 'synced' när den är det och 'error' när
// kontot inte gick att nå (då försöker den igen av sig själv, och retry()
// försöker direkt).
export function useCloudProgress({
  courseId,
  storagePrefix,
  completedIds,
  setCompletedIds,
  drafts,
  setDrafts,
  projectModes,
  setProjectModes,
}) {
  const account = useAccount();
  // Hur många försök i rad som misslyckats, och en räknare som ökar för
  // att försöka igen.
  const [failures, setFailures] = useState(0);
  const [attempt, setAttempt] = useState(0);
  // Vems framsteg som hämtats. Inget sparas förrän de hämtats, annars
  // kan tomma framsteg skriva över det som finns i kontot.
  const [loadedUserId, setLoadedUserId] = useState(null);
  // Det som senast bekräftats sparat. Är framstegen något annat väntar en
  // ändring på att sparas.
  const [lastSaved, setLastSaved] = useState(null);
  // Sparandet som väntar på sin sekund, så att det kan skickas direkt när
  // sidan stängs eller man loggar ut.
  const pendingSave = useRef(null);
  const userId = account.user?.id ?? null;

  // Hämta kontots framsteg och slå ihop dem med webbläsarens.
  useEffect(() => {
    if (!supabase || !userId || loadedUserId === userId) return;
    let ignore = false;
    supabase
      .from('course_progress')
      .select('completed_ids, drafts, project_modes')
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (ignore) return;
        if (error) {
          setFailures(count => count + 1);
          return;
        }
        // Framsteg från ett annat konto i samma webbläsare byts ut mot
        // kontots, i stället för att slås ihop.
        const keys = progressKeys(storagePrefix);
        const mine = belongsTo(storagePrefix, userId);
        const synced = mine
          ? readJson(keys.syncedDrafts, null, isStringMap)
          : null;
        setCompletedIds(local =>
          mergeCompleted(mine ? local : [], data?.completed_ids),
        );
        setDrafts(local =>
          mergeDrafts(mine ? local : {}, data?.drafts, synced),
        );
        setProjectModes(local =>
          mergeDrafts(mine ? local : {}, data?.project_modes),
        );
        writeJson(keys.owner, userId);
        writeJson(
          keys.syncedDrafts,
          data?.drafts && isStringMap(data.drafts) ? data.drafts : {},
        );
        setLastSaved(null);
        setLoadedUserId(userId);
        setFailures(0);
      });
    return () => {
      ignore = true;
    };
  }, [
    courseId,
    storagePrefix,
    userId,
    loadedUserId,
    attempt,
    setCompletedIds,
    setDrafts,
    setProjectModes,
  ]);

  // Spara en sekund efter senaste ändringen, så att inte varje
  // tangenttryckning skickas.
  useEffect(() => {
    if (!supabase || !userId || loadedUserId !== userId) {
      pendingSave.current = null;
      return;
    }
    const sent = { completedIds, drafts, projectModes };
    let promise = null;
    const save = () => {
      promise ??= supabase
        .from('course_progress')
        .upsert({
          user_id: userId,
          course_id: courseId,
          completed_ids: completedIds,
          drafts,
          project_modes: projectModes,
          updated_at: new Date().toISOString(),
        })
        .then(({ error }) => {
          if (error) {
            setFailures(count => count + 1);
            return;
          }
          writeJson(progressKeys(storagePrefix).syncedDrafts, drafts);
          setLastSaved(sent);
          setFailures(0);
        });
      return promise;
    };
    pendingSave.current = save;
    const timer = setTimeout(save, 1000);
    return () => clearTimeout(timer);
  }, [
    courseId,
    storagePrefix,
    userId,
    loadedUserId,
    attempt,
    completedIds,
    drafts,
    projectModes,
  ]);

  // Försök igen en stund efter ett misslyckat försök.
  useEffect(() => {
    if (failures === 0) return;
    const timer = setTimeout(
      () => setAttempt(count => count + 1),
      retryDelay(failures - 1),
    );
    return () => clearTimeout(timer);
  }, [failures]);

  // Stängs sidan eller byter man flik skickas det som väntar direkt, så
  // att kontot inte saknar sista sekundens ändring.
  useEffect(() => {
    const flush = () => pendingSave.current?.();
    const onHide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  async function signOut() {
    await pendingSave.current?.();
    pendingSave.current = null;
    await account.signOut();
    setLoadedUserId(null);
    setFailures(0);
  }

  const isSaved =
    lastSaved?.completedIds === completedIds &&
    lastSaved?.drafts === drafts &&
    lastSaved?.projectModes === projectModes;
  const status = !userId
    ? 'synced'
    : failures > 0
      ? 'error'
      : loadedUserId !== userId
        ? 'loading'
        : isSaved
          ? 'synced'
          : 'saving';

  return {
    ...account,
    status,
    retry: () => setAttempt(count => count + 1),
    signOut,
  };
}
