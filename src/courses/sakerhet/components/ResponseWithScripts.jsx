import ResponseView from '../../flask/components/ResponseView';

// Flask-kursens svar, men med skript påslagna i sandlådan, så att ett
// XSS-angrepp syns på riktigt. Sandlådan har ingen origin (se ResponseView).
export default function ResponseWithScripts(props) {
  return <ResponseView {...props} scripts />;
}
