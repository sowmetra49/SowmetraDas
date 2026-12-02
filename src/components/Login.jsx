import { useState } from 'react';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try { await onLogin(email.trim(), password); }
    catch (err) { setError(err.message || 'Could not sign in.'); }
    finally { setPassword(''); setBusy(false); }
  }
  return (
    <section className="login">
      <h1>private blog.</h1>
      <p className="muted">this little corner of the internet is private.</p>
      <form onSubmit={submit}>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="username" value={email}
          onChange={e => setEmail(e.target.value)} required />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" value={password}
          onChange={e => setPassword(e.target.value)} required />
        <button disabled={busy}>{busy ? 'signing in...' : 'unlock blog'}</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
    </section>
  );
}
