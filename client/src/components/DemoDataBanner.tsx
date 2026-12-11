import { FlaskConical, Trash2 } from 'lucide-react';

interface DemoDataBannerProps {
  busy: boolean;
  onRemoveDemo: () => Promise<void>;
}

export function DemoDataBanner({ busy, onRemoveDemo }: DemoDataBannerProps) {
  return (
    <div
      role="status"
      className="rounded-3xl border border-terracotta-300 bg-terracotta-100/80 px-4 py-3.5 shadow-bento flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
    >
      <div className="flex items-start gap-3 text-sm text-sage-950">
        <div className="h-8 w-8 rounded-xl bg-terracotta-300/60 text-terracotta-600 flex items-center justify-center shrink-0">
          <FlaskConical className="h-4 w-4" />
        </div>
        <div>
          <span className="font-semibold">Sample Demo Data Active:</span>{' '}
          <span className="text-sage-800">
            You are viewing labeled sample readings so you can explore charts and rule-based alerts. Remove them whenever you are ready to enter real meter readings.
          </span>
        </div>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => void onRemoveDemo()}
        className="inline-flex items-center justify-center gap-1.5 shrink-0 rounded-xl border border-terracotta-400 bg-ivory-50 px-3.5 py-2 text-xs font-semibold text-sage-950 shadow-pill hover:bg-white disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-500"
      >
        <Trash2 className="h-3.5 w-3.5" />
        <span>{busy ? 'Removing...' : 'Remove Demo Data'}</span>
      </button>
    </div>
  );
}
