export default function StatusBadge({ status }) {
  const styles = {
    Critical: 'bg-red-100 text-red-800 border-red-200',
    High: 'bg-orange-100 text-orange-800 border-orange-200',
    Medium: 'bg-amber-100 text-amber-800 border-amber-200',
    Low: 'bg-sky-100 text-sky-800 border-sky-200',
    Pending: 'bg-amber-100 text-amber-800 border-amber-200',
    Assigned: 'bg-blue-100 text-blue-800 border-blue-200',
    Accepted: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    'In Progress': 'bg-purple-100 text-purple-800 border-purple-200',
    'In Transit': 'bg-purple-100 text-purple-800 border-purple-200',
    Resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
    Open: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Full: 'bg-orange-100 text-orange-800 border-orange-200',
    Closed: 'bg-slate-200 text-slate-700 border-slate-300',
    Missing: 'bg-red-100 text-red-800 border-red-200',
    Found: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'Partially Distributed': 'bg-amber-100 text-amber-800 border-amber-200',
    Distributed: 'bg-blue-100 text-blue-800 border-blue-200',
    available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    busy: 'bg-amber-100 text-amber-800 border-amber-200',
    offline: 'bg-slate-200 text-slate-700 border-slate-300',
  };

  const badgeClass = styles[status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeClass}`}>
      {status}
    </span>
  );
}
