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
};
