import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Users, Activity, ShieldCheck } from 'lucide-react';
import api from '../lib/api';
import { GlassCard } from '../components/ui/Primitives';

const initialForm = { name: '', email: '', phone: '', company: '', message: '' };

export default function PublicCapturePage() {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('submitting');
    setErrorMsg('');
    try {
      await api.post('/public/leads', form);
      setStatus('success');
      setForm(initialForm);
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.response?.data?.error?.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="max-w-6xl mx-auto w-full px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-accent-gradient flex items-center justify-center">
            <Sparkles size={16} className="text-white" />
          </div>
          <span className="font-display font-bold text-lg">Pipeline</span>
        </div>
        <Link to="/login" className="btn-ghost text-sm">
          Team sign in <ArrowRight size={16} />
        </Link>
      </header>

      <main className="max-w-6xl mx-auto w-full px-6 flex-1 grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center py-12">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-violet-soft mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-violet animate-pulse" /> Now accepting new leads
          </span>
          <h1 className="text-4xl md:text-5xl font-display font-bold leading-[1.08] mb-5">
            Tell us about your business.
            <br />
            <span className="bg-accent-gradient bg-clip-text text-transparent">We'll take it from here.</span>
          </h1>
          <p className="text-ink-muted text-lg max-w-md mb-10">
            Drop your details below and a member of our sales team will follow up within one business day.
          </p>

          <div className="grid grid-cols-3 gap-4 max-w-md">
            {[
              { icon: Users, label: 'Real humans, not bots' },
              { icon: Activity, label: 'Tracked end-to-end' },
              { icon: ShieldCheck, label: 'Your data stays private' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col gap-2">
                <div className="w-9 h-9 rounded-xl glass flex items-center justify-center">
                  <Icon size={16} className="text-violet-soft" />
                </div>
                <p className="text-xs text-ink-muted leading-snug">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <GlassCard strong className="p-7 md:p-8 animate-fade-up" >
          {status === 'success' ? (
            <div className="py-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-mint/15 ring-1 ring-mint/30 flex items-center justify-center mx-auto mb-4">
                <Sparkles size={22} className="text-mint-soft" />
              </div>
              <h3 className="font-display font-semibold text-xl mb-2">Thanks — you're on our radar.</h3>
              <p className="text-ink-muted text-sm mb-6">Our team will be in touch shortly.</p>
              <button className="btn-ghost text-sm" onClick={() => setStatus('idle')}>
                Submit another
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="text-sm font-medium text-ink-muted mb-1.5 block">Full name</label>
                <input
                  name="name"
                  required
                  maxLength={150}
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Jane Doe"
                  className="input-field"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-ink-muted mb-1.5 block">Work email</label>
                <input
                  type="email"
                  name="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="jane@company.com"
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-ink-muted mb-1.5 block">Phone</label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Optional"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-ink-muted mb-1.5 block">Company</label>
                  <input
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    placeholder="Optional"
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-ink-muted mb-1.5 block">What do you need?</label>
                <textarea
                  name="message"
                  rows={3}
                  value={form.message}
                  onChange={handleChange}
                  placeholder="A couple of sentences is plenty"
                  className="input-field resize-none"
                />
              </div>

              {status === 'error' && <p className="text-sm text-coral-soft">{errorMsg}</p>}

              <button type="submit" disabled={status === 'submitting'} className="btn-primary mt-2 w-full">
                {status === 'submitting' ? 'Sending…' : 'Submit'}
                <ArrowRight size={16} />
              </button>
            </form>
          )}
        </GlassCard>
      </main>

      <footer className="max-w-6xl mx-auto w-full px-6 py-6 text-xs text-ink-faint">
        Built for Digital Heroes — Full Stack Development Assessment (Task A)
      </footer>
    </div>
  );
}
