import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../state/authStore';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const signIn = useAuthStore(s => s.signIn);
  const navigate = useNavigate();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const err = await signIn(email, password);
    setLoading(false);
    if (err) return setError(err);
    navigate('/dashboard');
  }

  return (
    <div className="mx-auto mt-10 max-w-md animate-fade">
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-semibold">Welcome back</h2>
        <p className="text-sm text-gray-500">Login to continue</p>
      </div>
      <form onSubmit={onSubmit} className="card grid gap-3">
        <div>
          <label className="label">Email</label>
          <input className="input" placeholder="you@example.com" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" placeholder="••••••••" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
        </div>
        {error && <div className="text-sm text-red-600">{error}</div>}
        <button disabled={loading} type="submit" className="btn-primary">{loading ? 'Loading...' : 'Login'}</button>
      </form>
      <p className="mt-3 text-center text-sm text-gray-600">Don't have an account? <Link className="text-brand" to="/register">Register</Link></p>
    </div>
  );
}


