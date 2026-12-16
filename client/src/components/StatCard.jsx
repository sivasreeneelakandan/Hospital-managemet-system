export const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'navy',
  onClick,
}) => {
  const accentMap = {
    navy: {
      iconBg: 'bg-slate-900 text-white',
      ring: 'hover:border-slate-300',
      badge: 'text-slate-600 bg-slate-100',
    },
    teal: {
      iconBg: 'bg-teal-600 text-white',
      ring: 'hover:border-teal-300',
      badge: 'text-teal-700 bg-teal-50',
    },
    blue: {
      iconBg: 'bg-blue-900 text-white',
      ring: 'hover:border-blue-300',
      badge: 'text-blue-800 bg-blue-50',
    },
    amber: {
      iconBg: 'bg-amber-500 text-white',
      ring: 'hover:border-amber-300',
      badge: 'text-amber-700 bg-amber-50',
    },
    slate: {
      iconBg: 'bg-slate-600 text-white',
      ring: 'hover:border-slate-300',
      badge: 'text-slate-700 bg-slate-100',
    },
  };

  const styles = accentMap[accent] || accentMap.navy;

  return (
    <div
      onClick={onClick}
      className={`group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${styles.ring} ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-105 ${styles.iconBg}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {subtitle && (
        <div className="mt-3 flex items-center">
          <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${styles.badge}`}>
            {subtitle}
          </span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
