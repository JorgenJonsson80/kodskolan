// Spåren: kurser i en ordning som leder mot ett mål. Ett spår är klart när
// alla dess kurser är klara, och då kan eleven få ett spårdiplom.
export const PATHS = [
  {
    id: 'webb',
    icon: '🌐',
    title: 'Webbutvecklare',
    summary:
      'Bygg sajter och appar för webben: HTML och CSS, sedan JavaScript med React, och sist TypeScript.',
    courses: ['html', 'js', 'ts'],
  },
  {
    id: 'backend',
    icon: '🐍',
    title: 'Backend',
    summary:
      'Det som händer bakom sajten: Python, databaser med SQL och egna webb-API:er med Flask.',
    courses: ['python', 'sql', 'flask'],
  },
  {
    id: 'sakerhet',
    icon: '🛡️',
    title: 'Säker webbutvecklare',
    summary:
      'Bygg webbappar som håller: Python, SQL och Flask, och sist Säker kod där du hackar dina egna appar och lagar hålen.',
    courses: ['python', 'sql', 'flask', 'sakerhet'],
  },
  {
    id: 'data',
    icon: '📊',
    title: 'Data',
    summary:
      'Ta reda på saker med data: Python, SQL för att fråga databaser och sist hela analysen med pandas, diagram, statistik och en egen dashboard.',
    courses: ['python', 'sql', 'data'],
  },
  {
    id: 'fullstack',
    icon: '🚀',
    title: 'Fullstack',
    summary:
      'Allt från sidan till databasen: hela Webbutvecklare och Backend, och sist ett projekt där en React-sida pratar med ditt eget API.',
    courses: ['html', 'js', 'ts', 'python', 'sql', 'flask', 'fullstack'],
  },
  {
    id: 'ai',
    icon: '🤖',
    title: 'AI-utvecklare',
    summary:
      'Bygg egna AI-tjänster: Python, API:er med FastAPI, och sist språkmodeller med prompter, verktyg, egna dokument och agenter.',
    courses: ['python', 'fastapi', 'ai'],
  },
  {
    id: 'proffs',
    icon: '🧰',
    title: 'Proffsverktygen',
    summary:
      'Det som skiljer en nybörjare från ett proffs: terminalen, Git och GitHub, och att koda med AI-assistenter utan att lita blint på dem.',
    courses: ['git', 'kodamedai'],
  },
];
