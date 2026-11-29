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
];
