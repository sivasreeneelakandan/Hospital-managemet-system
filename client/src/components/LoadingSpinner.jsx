import { Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ label = 'Loading data...', fullPage = false }) => {
  if (fullPage) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[320px] gap-3 text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        <p className="text-sm font-medium">{label}</p>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 text-slate-500 text-sm">
      <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
      <span>{label}</span>
    </div>
  );
};

export default LoadingSpinner;
