const STATUS_STYLES = {
  Stable: 'bg-teal-50 text-teal-700 border-teal-200 dot-teal',
  'Under Observation': 'bg-amber-50 text-amber-700 border-amber-200 dot-amber',
  Discharged: 'bg-slate-100 text-slate-700 border-slate-200 dot-slate',
};

const DOT_STYLES = {
  Stable: 'bg-teal-500',
  'Under Observation': 'bg-amber-500',
  Discharged: 'bg-slate-500',
};

export const StatusBadge = ({ status }) => {
  const badgeClass = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const dotClass = DOT_STYLES[status] || 'bg-slate-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      {status}
    </span>
  );
};

export const GenderBadge = ({ gender }) => {
  const genderColors = {
    Male: 'bg-blue-50 text-blue-700 border-blue-200',
    Female: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Other: 'bg-purple-50 text-purple-700 border-purple-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
        genderColors[gender] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {gender}
    </span>
  );
};

export default StatusBadge;
