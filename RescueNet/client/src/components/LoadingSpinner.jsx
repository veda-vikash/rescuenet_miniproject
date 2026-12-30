import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-500">
      <Loader2 className="w-8 h-8 animate-spin text-blue-900" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
