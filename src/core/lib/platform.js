// Tangenterna heter olika på Mac och Windows. Texterna visar det eleven
// har framför sig.
export const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad/.test(navigator.platform);
export const MOD = isMac ? 'Cmd' : 'Ctrl';
export const ALT = isMac ? 'Option' : 'Alt';
