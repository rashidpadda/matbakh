export function UnsavedBadge({ show, label }: { show: boolean; label: string }) {
  if (!show) return null;
  return (
    <span className="toast inline-flex items-center gap-1.5 text-xs font-semibold text-saffron-hover">
      <span className="pulse-dot h-2 w-2 rounded-full bg-saffron" aria-hidden="true" />
      {label}
    </span>
  );
}
