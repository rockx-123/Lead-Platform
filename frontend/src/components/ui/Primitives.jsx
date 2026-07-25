export function GlassCard({ children, className = '', strong = false }) {
  return <div className={`${strong ? 'glass-strong' : 'glass'} rounded-2xl ${className}`}>{children}</div>;
}

export function Avatar({ name, size = 8 }) {
  const initials = (name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <div
      className={`flex items-center justify-center rounded-full bg-accent-gradient text-white font-semibold shrink-0`}
      style={{ width: `${size * 4}px`, height: `${size * 4}px`, fontSize: `${size * 1.3}px` }}
    >
      {initials}
    </div>
  );
}

export function Spinner({ className = '' }) {
  return (
    <div
      className={`animate-spin rounded-full border-2 border-white/20 border-t-violet-soft ${className}`}
      style={{ width: 20, height: 20 }}
    />
  );
}

export function RoleBadge({ role }) {
  const isAdmin = role === 'admin';
  return (
    <span
      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide ${
        isAdmin ? 'bg-coral/15 text-coral-soft ring-1 ring-coral/30' : 'bg-white/10 text-ink-muted ring-1 ring-white/10'
      }`}
    >
      {role}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl glass flex items-center justify-center mb-4">
          <Icon size={24} className="text-ink-muted" />
        </div>
      )}
      <h3 className="text-lg font-semibold text-ink mb-1">{title}</h3>
      {description && <p className="text-sm text-ink-muted max-w-sm">{description}</p>}
    </div>
  );
}
