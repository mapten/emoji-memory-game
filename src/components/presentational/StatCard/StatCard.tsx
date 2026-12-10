type Props = {
  icon: string;
  label: string;
  value: string;
  /** Extra detail under the value. */
  hint?: string;
};

/** A key figure of the statistics (e.g. "🏆 Win rate: 67%"). */
export const StatCard = ({ icon, label, value, hint }: Props) => (
  <div data-testid="stat-card" className="flex flex-col gap-1 rounded-2xl border-2 border-primary/20 bg-white p-4">
    <div className="text-sm text-primary whitespace-nowrap"><span aria-hidden="true">{icon} </span>{label}</div>
    <div className="text-3xl font-bold text-quaternary">{value}</div>
    {hint && <div className="text-sm text-gray-600">{hint}</div>}
  </div>
);
