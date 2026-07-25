import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, Inbox, Filter } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { STATUS_ORDER, STATUS_META } from '../lib/constants';
import PipelineTrack from '../components/PipelineTrack';
import { Avatar, Spinner, EmptyState } from '../components/ui/Primitives';

const LIMIT = 8;

export default function LeadsPage() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, debouncedSearch]);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (statusFilter) params.status = statusFilter;
      if (debouncedSearch) params.search = debouncedSearch;
      const res = await api.get('/leads', { params });
      setLeads(res.data.data.leads);
      setPagination(res.data.data.pagination);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl">{isAdmin ? 'All leads' : 'My leads'}</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            {pagination ? `${pagination.total} total` : 'Loading…'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads…"
              className="input-field pl-9 py-2 text-sm w-48"
            />
          </div>
          <div className="relative">
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field pl-8 py-2 text-sm appearance-none pr-8 cursor-pointer"
            >
              <option value="">All statuses</option>
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : leads.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No leads here"
          description={isAdmin ? 'Nothing matches these filters yet.' : "You don't have any leads assigned to you yet."}
        />
      ) : (
        <div className="flex flex-col gap-2">
          {leads.map((lead) => (
            <button
              key={lead.id || lead._id}
              onClick={() => navigate(`/app/leads/${lead.id || lead._id}`)}
              className="glass rounded-xl px-4 py-3.5 flex items-center gap-4 text-left hover:bg-white/[0.07] transition-colors group"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-ink truncate">{lead.name}</p>
                  {lead.company && <span className="text-xs text-ink-faint truncate">· {lead.company}</span>}
                </div>
                <p className="text-xs text-ink-muted truncate mt-0.5">{lead.email}</p>
              </div>

              <div className="hidden sm:block w-40 shrink-0">
                <PipelineTrack status={lead.status} size="sm" />
              </div>

              <div className="w-8 shrink-0 flex justify-center">
                {lead.assignedTo ? (
                  <div title={lead.assignedTo.name}>
                    <Avatar name={lead.assignedTo.name} size={7} />
                  </div>
                ) : (
                  <span className="text-[10px] text-ink-faint uppercase tracking-wide">—</span>
                )}
              </div>

              <ChevronRight size={16} className="text-ink-faint group-hover:text-ink-muted transition-colors shrink-0" />
            </button>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-line">
          <p className="text-xs text-ink-muted">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => p - 1)}
              className="btn-ghost !px-3 !py-1.5 text-sm"
            >
              <ChevronLeft size={15} /> Prev
            </button>
            <button
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="btn-ghost !px-3 !py-1.5 text-sm"
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
