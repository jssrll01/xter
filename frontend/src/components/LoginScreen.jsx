import { useState } from 'react';
export default function LoginScreen({ initialUrl, error, onLogin }) {
  const [url, setUrl] = useState(initialUrl);
  const [token, setToken] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!token.trim()) return;
    let u = url.trim().replace(/\/+$/, '').replace(/\/term$/, '').replace(/^http/, 'ws');
    if (!/^wss?:\/\//.test(u)) u = 'ws://' + u;
    onLogin(u, token.trim());
  };
  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        <h1>&gt;_ XTer</h1>
        <p>Connect to your XTer backend.</p>
        <label>Backend URL
          <input value={url} onChange={(e) => setUrl(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck="false" />
        </label>
        <label>Token
          <input type="password" value={token} onChange={(e) => setToken(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck="false" placeholder="XTER_TOKEN from backend/.env" />
        </label>
        {error && <div className="error">{error}</div>}
        <button className="primary" type="submit">Connect</button>
      </form>
    </div>
  );
}
