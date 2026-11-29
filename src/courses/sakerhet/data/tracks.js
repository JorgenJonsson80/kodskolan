// Banorna i ordning. reward är föremålet eleven får när banan är klar, och
// canBuild avslutar meningen "Nu kan du t.ex. bygga …" i firandet. docs
// länkar till dokumentation (på engelska). Banorna byggs några i taget,
// se plannedTracks i meta.js och docs/kurser/sakerhet.md.
export const TRACKS = [
  {
    id: 'angripare',
    title: 'Tänk som en angripare',
    teaches: [
      'test_client',
      'query string',
      'dolda fält',
      'headers',
      'allowlist',
      'säkerhetstest',
    ],
    reward: { emoji: '🕵️', name: 'Detektivhatt' },
    canBuild:
      'ett formulär som inte går att lura, hur mycket någon än ändrar i anropet',
    docs: [
      {
        title: 'Testing Flask Applications',
        url: 'https://flask.palletsprojects.com/en/stable/testing/',
      },
      { title: 'OWASP Top 10', url: 'https://owasp.org/Top10/' },
    ],
  },
  {
    id: 'injektion',
    title: 'SQL-injektion',
    teaches: ["' OR 1=1 --", 'UNION', '?-parametrar', 'type=int', 'ORDER BY'],
    reward: { emoji: '🛡️', name: 'Sköld' },
    canBuild: 'en sökning och en inloggning som ingen tar sig förbi med SQL',
    docs: [
      {
        title: 'SQL injection (PortSwigger)',
        url: 'https://portswigger.net/web-security/sql-injection',
      },
      {
        title: 'sqlite3: placeholders',
        url: 'https://docs.python.org/3/library/sqlite3.html#sqlite3-placeholders',
      },
    ],
  },
  {
    id: 'xss',
    title: 'XSS',
    teaches: [
      'reflected XSS',
      'stored XSS',
      'escape',
      'autoescape',
      '|safe och Markup',
      'javascript:-länkar',
    ],
    reward: { emoji: '🧯', name: 'Brandsläckare' },
    canBuild: 'en gästbok och ett kommentarsfält där ingen kan smyga in kod',
    docs: [
      {
        title: 'Cross-site scripting (PortSwigger)',
        url: 'https://portswigger.net/web-security/cross-site-scripting',
      },
      {
        title: 'Security Considerations (Flask)',
        url: 'https://flask.palletsprojects.com/en/stable/web-security/',
      },
    ],
  },
  {
    id: 'losenord',
    title: 'Lösenord',
    teaches: [
      'hash',
      'ordlistor',
      'salt',
      'generate_password_hash',
      'rate limiting',
      'user enumeration',
    ],
    reward: { emoji: '🧂', name: 'Saltkar' },
    canBuild: 'en inloggning där en läckt databas inte avslöjar några lösenord',
    docs: [
      {
        title: 'Password Storage Cheat Sheet (OWASP)',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',
      },
      {
        title: 'werkzeug.security',
        url: 'https://werkzeug.palletsprojects.com/en/stable/utils/#module-werkzeug.security',
      },
    ],
  },
  {
    id: 'behorighet',
    title: 'Behörighet',
    teaches: [
      'IDOR',
      '401 och 403',
      'kolla ägaren',
      'roller',
      'mass assignment',
      'secrets',
    ],
    reward: { emoji: '🎫', name: 'Passerkort' },
    canBuild:
      'ett API där varje användare bara kommer åt sitt eget, hur hen än ändrar i adressen',
    docs: [
      {
        title: 'Access control (PortSwigger)',
        url: 'https://portswigger.net/web-security/access-control',
      },
      {
        title: 'Authorization Cheat Sheet (OWASP)',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html',
      },
    ],
  },
  {
    id: 'sessioner',
    title: 'Sessioner och cookies',
    teaches: [
      'signerade kakor',
      'secret_key',
      'session hijacking',
      'server-side sessions',
      'HttpOnly, Secure, SameSite',
      'CSRF-token',
    ],
    reward: { emoji: '🍪', name: 'Kakburk' },
    canBuild:
      'en inloggning där en stulen kaka inte räcker, och där andra sajter inte kan skicka formulär i ditt namn',
    docs: [
      {
        title: 'Sessions (Flask)',
        url: 'https://flask.palletsprojects.com/en/stable/quickstart/#sessions',
      },
      {
        title: 'CSRF (PortSwigger)',
        url: 'https://portswigger.net/web-security/csrf',
      },
    ],
  },
  {
    id: 'lackor',
    title: 'Hemligheter och läckor',
    teaches: [
      'nycklar i koden',
      'Git-historiken',
      'miljövariabler',
      'path traversal',
      'felmeddelanden',
      'CVE',
    ],
    reward: { emoji: '🚰', name: 'Kran' },
    canBuild:
      'en app där nycklarna stannar på servern och inget läcker ut genom filer eller fel',
    docs: [
      {
        title: 'Secrets Management Cheat Sheet (OWASP)',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html',
      },
      {
        title: 'Path traversal (PortSwigger)',
        url: 'https://portswigger.net/web-security/file-path-traversal',
      },
    ],
  },
  {
    id: 'ai',
    title: 'AI-appar',
    teaches: [
      'prompt injection',
      'systemprompt',
      'indirect prompt injection',
      'AI-agenter',
      'människan bestämmer',
      'slutprojektet',
    ],
    reward: { emoji: '🧠', name: 'Hjärna' },
    canBuild:
      'en AI-app där en lurad modell inte kan läcka, radera eller ta sig förbi dina kontroller',
    docs: [
      {
        title: 'OWASP Top 10 for LLM Applications',
        url: 'https://genai.owasp.org/llm-top-10/',
      },
      {
        title: 'LLM attacks (PortSwigger)',
        url: 'https://portswigger.net/web-security/llm-attacks',
      },
    ],
  },
];
