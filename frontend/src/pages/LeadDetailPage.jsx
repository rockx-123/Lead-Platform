import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Building2, Send, Clock, UserPlus } from 'lucide-react';
import { format } from 'date-fns';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { STATUS_ORDER, STATUS_META } from '../lib/constants';
import PipelineTrack from '../components/PipelineTrack';
import { Avatar, Spinner } from '../components/ui/Primitives';

const ACTION_LABEL = {
  lead_created: 'Lead created',
  status_changed: 'Status changed',
  assigned: 'Reassigned',
  unassigned: 'Unassigned',
  note_added: 'Note added',
  lead_updated: 'Lead updated',
};

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { push } = useToast();

  const [lead, setLead] = useState(null);
  const [activity, setActivity] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [updating, setUpdating] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [leadRes, activityRes] = await Promise.all([
        api.get(`/leads/${id}`),
        api.get(`/leads/${id}/activity`),
      ]);
      setLead(leadRes.data.data.lead);
      setActivity(activityRes.data.data.activity);
      if (isAdmin) {
        const usersRes = await api.get('/auth/users');
        setUsers(usersRes.data.data.users);
      }
    } catch (err) {
      push(err.response?.data?.error?.message || 'Could not load this lead', 'error');
      navigate('/app');
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, navigate, push]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleStatusChange = async (status) => {
    setUpdating(true);
    try {
      const res = await api.patch(`/leads/${id}`, { status });
      setLead(res.data.data.lead);
      push(`Status updated to "${STATUS_META[status].label}"`, 'success');
      const activityRes = await api.get(`/leads/${id}/activity`);
      setActivity(activityRes.data.data.activity);
    } catch (err) {
      push(err.response?.data?.error?.message || 'Could not update status', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleAssign = async (userId) => {
    setUpdating(true);
    try {
      const res = await api.patch(`/leads/${id}`, { assignedTo: userId || null });
      setLead(res.data.data.lead);
      push('Assignment updated', 'success');
      const activityRes = await api.get(`/leads/${id}/activity`);
      setActivity(activityRes.data.data.activity);
    } catch (err) {
      push(err.response?.data?.error?.message || 'Could not reassign lead', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      const res = await api.post(`/leads/${id}/notes`, { text: noteText.trim() });
      setLead(res.data.data.lead);
      setNoteText('');
      const activityRes = await api.get(`/leads/${id}/activity`);
      setActivity(activityRes.data.data.activity);
    } catch (err) {
      push(err.response?.data?.error?.message || 'Could not add note', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  if (loading || !lead) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <button onClick={() => navigate(-1)} className="btn-ghost !px-3 !py-1.5 text-sm mb-6">
        <ArrowLeft size={15} /> Back
      </button>

      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
        <div className="flex items-center gap-4">
          <Avatar name={lead.name} size={12} />
          <div>
            <h1 className="font-display font-bold text-2xl">{lead.name}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-sm text-ink-muted">
              <span className="flex items-center gap-1.5">
                <Mail size={13} /> {lead.email}
              </span>
              {lead.phone && (
                <span className="flex items-center gap-1.5">
                  <Phone size={13} /> {lead.phone}
                </span>
              )}
              {lead.company && (
                <span className="flex items-center gap-1.5">
                  <Building2 size={13} /> {lead.company}
                </span>
              )}
            </div>
          </div>
        </div>
        <PipelineTrack status={lead.status} />
      </div>

      {lead.message && (
        <div className="glass rounded-xl p-4 mb-6 text-sm text-ink-muted italic">"{lead.message}"</div>
      )}

      <div className="grid md:grid-cols-2 gap-4 mb-8">
        <div className="glass rounded-xl p-4">
          <label className="text-xs font-semibold uppercase tracking-wide text-ink-faint mb-2 block">Status</label>
          <select
            value={lead.status}
            disabled={updating}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="input-field text-sm cursor-pointer"
          >
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </select>
        </div>

        <div className="glass rounded-xl p-4">
          <label className="text-xs font-semibold uppercase tracking-wide text-ink-faint mb-2 flex items-center gap-1.5">
            <UserPlus size={12} /> Assigned to
          </label>
          {isAdmin ? (
            <select
              value={lead.assignedTo?._id || lead.assignedTo?.id || ''}
              disabled={updating}
              onChange={(e) => handleAssign(e.target.value)}
              className="input-field text-sm cursor-pointer"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm text-ink py-2.5">{lead.assignedTo?.name || 'Unassigned'}</p>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <section>
          <h2 className="font-display font-semibold text-lg mb-3">Notes</h2>
          <form onSubmit={handleAddNote} className="flex gap-2 mb-4">
            <input
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add a note…"
              maxLength={2000}
              className="input-field text-sm"
            />
            <button type="submit" disabled={savingNote || !noteText.trim()} className="btn-primary !px-3.5">
              <Send size={15} />
            </button>
          </form>
          <div className="flex flex-col gap-3 max-h-96 overflow-y-auto pr-1">
            {lead.notes.length === 0 && <p className="text-sm text-ink-faint">No notes yet.</p>}
            {[...lead.notes].reverse().map((note) => (
              <div key={note._id} className="glass rounded-xl p-3.5">
                <p className="text-sm text-ink">{note.text}</p>
                <div className="flex items-center gap-1.5 mt-2 text-xs text-ink-faint">
                  <Avatar name={note.author?.name} size={4} />
                  <span>{note.author?.name}</span>
                  <span>·</span>
                  <span>{format(new Date(note.createdAt), 'MMM d, h:mm a')}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-display font-semibold text-lg mb-3">Activity trail</h2>
          <div className="flex flex-col gap-0 max-h-96 overflow-y-auto pr-1">
            {activity.map((a, i) => (
              <div key={a._id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-2 h-2 rounded-full bg-violet mt-1.5" />
                  {i < activity.length - 1 && <div className="w-px flex-1 bg-line" />}
                </div>
                <div className="pb-4">
                  <p className="text-sm text-ink font-medium">{ACTION_LABEL[a.action] || a.action}</p>
                  <p className="text-xs text-ink-faint flex items-center gap-1.5 mt-0.5">
                    <Clock size={11} />
                    {format(new Date(a.createdAt), 'MMM d, h:mm a')}
                    {a.actor?.name ? ` · ${a.actor.name}` : ' · Public form'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
