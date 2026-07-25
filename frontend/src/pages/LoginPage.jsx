import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GlassCard } from '../components/ui/Primitives';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || '/app';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <GlassCard strong className="w-full max-w-sm p-8 animate-fade-up">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-xl bg-accent-gradient flex items-center justify-center">
            <Sparkles size={16} className="text-white" />
          </div>
          <span className="font-display font-bold text-lg">Pipeline</span>
        </div>

        <h1 className="font-display font-semibold text-xl mb-1">Sign in</h1>
        <p className="text-sm text-ink-muted mb-6">Use your team credentials to access the dashboard.</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-sm font-medium text-ink-muted mb-1.5 block">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="you@digitalheroes.test"
              autoFocus
            />
          </div>
          <div>
            <label className="text-sm font-medium text-ink-muted mb-1.5 block">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-sm text-coral-soft">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? 'Signing in…' : 'Sign in'}
            <LogIn size={16} />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-line text-xs text-ink-faint leading-relaxed">
          Demo credentials — Admin: <span className="font-mono">admin@digitalheroes.test / Admin@12345</span>
          <br />
          Member: <span className="font-mono">member@digitalheroes.test / Member@12345</span>
        </div>
      </GlassCard>
    </div>
  );
}
