import { useState } from 'react';
import { joinClass } from './classes';

// Namnet läraren ser och knappen Gå med i klassen. Används på /klass/<kod>
// och på /konto?kod=…&klass=…, där en länk från läraren både löser in en
// kod och tar eleven till klassen.
export default function JoinClassForm({ code, onJoined }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function handleJoin(event) {
    event.preventDefault();
    setError('');
    if (!name.trim()) return setError('Skriv namnet läraren ska se.');
    try {
      await joinClass(code, name);
      onJoined();
    } catch {
      setError('Det gick inte att gå med. Kolla koden och försök igen.');
    }
  }

  return (
    <form className="profile-form" onSubmit={handleJoin}>
      <label>
        Ditt namn, som läraren ser det
        <input
          value={name}
          maxLength={60}
          autoComplete="name"
          onChange={event => setName(event.target.value)}
        />
      </label>
      <div className="profile-buttons">
        <button className="primary-button" type="submit">
          Gå med i klassen
        </button>
      </div>
      {error && <p className="feedback-error">{error}</p>}
    </form>
  );
}
