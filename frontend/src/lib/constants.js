export const STATUS_ORDER = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];

export const STATUS_META = {
  new: { label: 'New', color: '#7C5CFF', bg: 'bg-violet/15', text: 'text-violet-soft', ring: 'ring-violet/30' },
  contacted: { label: 'Contacted', color: '#4C9EFF', bg: 'bg-sky-500/15', text: 'text-sky-300', ring: 'ring-sky-500/30' },
  qualified: { label: 'Qualified', color: '#FFB648', bg: 'bg-amber/15', text: 'text-amber-soft', ring: 'ring-amber/30' },
  proposal: { label: 'Proposal', color: '#FF9F5C', bg: 'bg-orange-500/15', text: 'text-orange-300', ring: 'ring-orange-500/30' },
  won: { label: 'Won', color: '#2FDDA6', bg: 'bg-mint/15', text: 'text-mint-soft', ring: 'ring-mint/30' },
  lost: { label: 'Lost', color: '#FF5C72', bg: 'bg-coral/15', text: 'text-coral-soft', ring: 'ring-coral/30' },
};

export const ACTIVE_STATUSES = STATUS_ORDER.filter((s) => !['won', 'lost'].includes(s));
