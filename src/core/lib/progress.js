// Slår ihop framstegen i webbläsaren med de som sparats i kontot, så att
// inget försvinner när man loggar in första gången.

// En övning som är klar på något av ställena räknas som klar.
export function mergeCompleted(local, remote) {
  return [...new Set([...(remote ?? []), ...local])];
}

// Kod som ändrats i webbläsaren sedan den senast synkades vinner över
// kontots. Annars vinner kontots, som kan ha skrivits på en annan dator
// efteråt – gammal kod här ska inte skriva över den. synced är koden som den
// såg ut vid senaste synken här, eller null om webbläsaren aldrig synkat
// med kontot: då räknas all kod här som ny, så att inget försvinner när man
// loggar in första gången.
export function mergeDrafts(local, remote, synced = null) {
  const saved =
    remote && typeof remote === 'object' && !Array.isArray(remote)
      ? remote
      : {};
  const changedHere = Object.entries(local).filter(
    ([id, code]) => !synced || synced[id] !== code,
  );
  return { ...saved, ...Object.fromEntries(changedHere) };
}
