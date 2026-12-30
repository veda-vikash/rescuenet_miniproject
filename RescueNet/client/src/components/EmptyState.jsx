import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'No data found', description = 'There are no records to display right now.', action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-300">
      <div className="w-12 h-12 rounded-full bg-slate-200/70 flex items-center justify-center text-slate-500 mb-3">
        <Inbox className="w-6 h-6" />
      </div>
      <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
      <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
