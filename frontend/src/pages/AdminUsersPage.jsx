import { useEffect, useState, useCallback } from 'react';
import { UserPlus, X } from 'lucide-react';
import api from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Avatar, RoleBadge, Spinner } from '../components/ui/Primitives';

const emptyForm = { name: '', email: '', password: '', role: 'member' };

export default function AdminUsersPage() {
  const { push } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data.data.users);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/auth/users', form);
      push(`${form.name} added to the team`, 'success');
      setForm(emptyForm);
      setShowForm(false);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not create account');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl">Team</h1>
          <p className="text-sm text-ink-muted mt-0.5">{users.length} accounts</p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary text-sm">
          {showForm ? <X size={16} /> : <UserPlus size={16} />}
          {showForm ? 'Cancel' : 'Add member'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="glass rounded-xl p-5 mb-6 grid md:grid-cols-2 gap-4">
          <input
            required
            placeholder="Full name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="input-field text-sm"
          />
          <input
            required
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            className="input-field text-sm"
          />
          <input
            required
            type="password"
            minLength={8}
            placeholder="Temporary password (min 8 chars)"
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            className="input-field text-sm"
          />
          <select
            value={form.role}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            className="input-field text-sm cursor-pointer"
          >
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
          {error && <p className="text-sm text-coral-soft md:col-span-2">{error}</p>}
          <button type="submit" disabled={saving} className="btn-primary text-sm md:col-span-2 justify-self-start">
            {saving ? 'Creating…' : 'Create account'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {users.map((u) => (
            <div key={u.id} className="glass rounded-xl px-4 py-3.5 flex items-center gap-3">
              <Avatar name={u.name} size={9} />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink truncate">{u.name}</p>
                <p className="text-xs text-ink-muted truncate">{u.email}</p>
              </div>
              <RoleBadge role={u.role} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
