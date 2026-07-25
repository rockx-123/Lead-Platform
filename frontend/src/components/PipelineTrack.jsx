import { STATUS_ORDER, STATUS_META } from '../lib/constants';

/**
 * The visual "signature" of the app: every lead's lifecycle is shown as
 * a track of dots (new -> contacted -> qualified -> proposal -> won/lost).
 * This is a genuine encoding of the domain concept (a lead moves through
 * a pipeline) rather than decoration.
 */
export default function PipelineTrack({ status, size = 'md' }) {
  const isClosed = status === 'won' || status === 'lost';
  const openStages = STATUS_ORDER.slice(0, 4); // new..proposal
  const currentIndex = openStages.indexOf(status);
  const dotSize = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';
  const gap = size === 'sm' ? 'gap-1' : 'gap-1.5';

  if (isClosed) {
    const meta = STATUS_META[status];
    return (
      <div className={`flex items-center ${gap}`}>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.bg} ${meta.text} ring-1 ${meta.ring}`}
        >
          {meta.label}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex items-center ${gap}`} title={STATUS_META[status]?.label}>
      {openStages.map((stage, i) => {
        const filled = i <= currentIndex;
        const meta = STATUS_META[stage];
        return (
          <span
            key={stage}
            className={`${dotSize} rounded-full transition-all duration-300`}
            style={{
              backgroundColor: filled ? meta.color : 'rgba(255,255,255,0.12)',
              boxShadow: filled ? `0 0 8px ${meta.color}66` : 'none',
              transform: i === currentIndex ? 'scale(1.4)' : 'scale(1)',
            }}
          />
        );
      })}
      <span className="ml-2 text-xs font-medium text-ink-muted">{STATUS_META[status]?.label}</span>
    </div>
  );
}
