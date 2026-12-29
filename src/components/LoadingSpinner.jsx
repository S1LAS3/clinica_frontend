import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Carregando...', fullScreen = false }) {
  const wrapperClass = fullScreen
    ? 'min-h-[60vh] flex flex-col items-center justify-center gap-3'
    : 'py-10 flex flex-col items-center justify-center gap-2.5';

  return (
    <div className={wrapperClass} role="status" aria-live="polite">
      <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}
