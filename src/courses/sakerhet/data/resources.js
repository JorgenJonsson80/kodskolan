// Andra sätt att lära sig banans ämnen, för den som kört fast.
// read: en sida att läsa (oftast på engelska).
// video: en sökning på YouTube. Vi länkar till en sökning i stället för
// enskilda videor, eftersom videor kan försvinna men sökningen finns kvar.
export const RESOURCES = {
  angripare: [
    {
      topic: 'Vad ett anrop innehåller',
      read: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview',
      video: 'http request explained headers query string',
    },
    {
      topic: 'Lita aldrig på input',
      read: 'https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html',
      video: 'input validation web security',
    },
    {
      topic: 'Testa en Flask-app',
      read: 'https://flask.palletsprojects.com/en/stable/testing/',
      video: 'flask pytest test client tutorial',
    },
  ],
  injektion: [
    {
      topic: 'SQL-injektion',
      read: 'https://portswigger.net/web-security/sql-injection',
      video: 'sql injection explained',
    },
    {
      topic: 'Frågor med ?',
      read: 'https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html',
      video: 'parameterized queries python sqlite',
    },
    {
      topic: 'UNION-angrepp',
      read: 'https://portswigger.net/web-security/sql-injection/union-attacks',
      video: 'sql injection union attack',
    },
  ],
  xss: [
    {
      topic: 'XSS',
      read: 'https://portswigger.net/web-security/cross-site-scripting',
      video: 'cross site scripting explained',
    },
    {
      topic: 'Att escapa rätt',
      read: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html',
      video: 'xss prevention output encoding',
    },
    {
      topic: 'Content-Security-Policy',
      read: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP',
      video: 'content security policy explained',
    },
  ],
  losenord: [
    {
      topic: 'Spara lösenord rätt',
      read: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',
      video: 'password hashing salt explained',
    },
    {
      topic: 'Inloggning och brute force',
      read: 'https://portswigger.net/web-security/authentication',
      video: 'brute force attack rate limiting explained',
    },
    {
      topic: 'Har ditt konto läckt?',
      read: 'https://haveibeenpwned.com/',
      video: 'have i been pwned explained',
    },
  ],
  behorighet: [
    {
      topic: 'Behörighet och IDOR',
      read: 'https://portswigger.net/web-security/access-control/idor',
      video: 'idor vulnerability explained',
    },
    {
      topic: 'Roller och rättigheter',
      read: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html',
      video: 'broken access control owasp top 10',
    },
    {
      topic: 'Mass assignment',
      read: 'https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html',
      video: 'mass assignment vulnerability explained',
    },
  ],
  sessioner: [
    {
      topic: 'Sessioner och kakor',
      read: 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html',
      video: 'session cookies explained httponly secure samesite',
    },
    {
      topic: 'CSRF',
      read: 'https://portswigger.net/web-security/csrf',
      video: 'csrf attack explained',
    },
    {
      topic: 'Flasks secret_key',
      read: 'https://flask.palletsprojects.com/en/stable/config/#SECRET_KEY',
      video: 'flask secret key session cookie',
    },
  ],
  lackor: [
    {
      topic: 'Hemligheter i kod',
      read: 'https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html',
      video: 'api keys leaked github explained',
    },
    {
      topic: 'Path traversal',
      read: 'https://portswigger.net/web-security/file-path-traversal',
      video: 'path traversal vulnerability explained',
    },
    {
      topic: 'Sårbara paket',
      read: 'https://pypi.org/project/pip-audit/',
      video: 'pip audit dependabot vulnerable dependencies',
    },
  ],
  ai: [
    {
      topic: 'Prompt injection',
      read: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/',
      video: 'prompt injection explained',
    },
    {
      topic: 'Angrepp mot AI-appar',
      read: 'https://portswigger.net/web-security/llm-attacks',
      video: 'llm security owasp top 10',
    },
    {
      topic: 'AI-agenter och verktyg',
      read: 'https://genai.owasp.org/llmrisk/llm062025-excessive-agency/',
      video: 'ai agent security excessive agency',
    },
  ],
};
