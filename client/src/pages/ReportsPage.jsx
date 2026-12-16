import { useCallback, useEffect, useState } from 'react';
import { Download, Printer, BarChart3, PieChart, RefreshCw, Users } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { dashboardService, getErrorMessage, patientService } from '../services/api';
import { useToast } from '../components/ToastContext';

export const ReportsPage = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [doctorStats, setDoctorStats] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReportData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, docStatsRes, patientsRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getDoctorStatistics(),
        patientService.getAll(),
      ]);
      setStats(statsRes.data);
      setDoctorStats(docStatsRes.data || []);
      setPatients(patientsRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load hospital reports.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  const handleExportPatientsCsv = () => {
    if (!patients.length) {
      showToast('No patient records available to export.', 'info');
      return;
    }

    const headers = [
      'Patient Name',
      'Age',
      'Gender',
      'Status',
      'Assigned Doctor',
      'Specialization',
      'Admitted Date',
    ];

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = patients.map((p) => [
      p.name,
      p.age,
      p.gender,
      p.status,
      p.doctorDetails?.name || 'Unassigned',
      p.doctorDetails?.specialization || 'N/A',
      p.admittedDate ? new Date(p.admittedDate).toISOString().split('T')[0] : '',
    ]);

    const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join(
      '\n'
    );

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `hospital-patients-report-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Patient report CSV downloaded.', 'success');
  };

  if (loading && !stats) {
    return <LoadingSpinner label="Generating live clinical reports..." fullPage />;
  }

  if (error && !stats) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const totalPatients = Math.max(stats?.totalPatients || 0, 1);

  const statusRows = [
    {
      label: 'Stable',
      count: stats?.stablePatients || 0,
      color: 'bg-teal-600',
      badge: 'text-teal-700 bg-teal-50',
    },
    {
      label: 'Under Observation',
      count: stats?.underObservationPatients || 0,
      color: 'bg-amber-500',
      badge: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Discharged',
      count: stats?.dischargedPatients || 0,
      color: 'bg-slate-600',
      badge: 'text-slate-700 bg-slate-100',
    },
  ];

  const genderDistribution = stats?.genderDistribution || { Male: 0, Female: 0, Other: 0 };
  const genderRows = [
    { label: 'Male', count: genderDistribution.Male || 0, color: 'bg-blue-700' },
    { label: 'Female', count: genderDistribution.Female || 0, color: 'bg-indigo-600' },
    { label: 'Other', count: genderDistribution.Other || 0, color: 'bg-purple-600' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="no-print flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Hospital Analytics & Reports</h2>
          <p className="text-sm text-slate-500">
            Real-time statistical breakdown from MongoDB aggregation pipelines.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadReportData}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print Report
          </button>
          <button
            type="button"
            onClick={handleExportPatientsCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Breakdown Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Status Distribution */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <PieChart className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Patient Status Breakdown</h3>
              <p className="text-xs text-slate-500">
                Total tracked patients: {stats?.totalPatients ?? 0}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {statusRows.map((row) => {
              const pct = stats?.totalPatients ? Math.round((row.count / totalPatients) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${row.badge}`}>
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Gender Demographics */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Gender Demographics</h3>
              <p className="text-xs text-slate-500">Aggregated via MongoDB $group</p>
            </div>
          </div>

          <div className="space-y-4">
            {genderRows.map((row) => {
              const pct = stats?.totalPatients ? Math.round((row.count / totalPatients) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className="text-xs font-semibold text-slate-600">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Doctor Caseload Matrix */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-4">
          <BarChart3 className="h-5 w-5 text-teal-600" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Doctor-wise Caseload & Case-Mix Report
            </h3>
            <p className="text-xs text-slate-500">
              Calculated via $group and $lookup aggregation on patients and doctors collections
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Doctor</th>
                <th className="px-4 py-3.5">Specialization</th>
                <th className="px-4 py-3.5 text-center">Total Assigned</th>
                <th className="px-4 py-3.5 text-center">Stable</th>
                <th className="px-4 py-3.5 text-center">Under Observation</th>
                <th className="px-6 py-3.5 text-center">Discharged</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {doctorStats.map((doc) => (
                <tr key={doc.doctorId} className="hover:bg-slate-50/80">
                  <td className="px-6 py-3.5 font-semibold text-slate-900">{doc.doctorName}</td>
                  <td className="px-4 py-3.5 text-slate-600">{doc.specialization}</td>
                  <td className="px-4 py-3.5 text-center font-bold text-slate-900">
                    {doc.totalPatients}
                  </td>
                  <td className="px-4 py-3.5 text-center font-semibold text-teal-700">
                    {doc.stableCount}
                  </td>
                  <td className="px-4 py-3.5 text-center font-semibold text-amber-700">
                    {doc.underObservationCount}
                  </td>
                  <td className="px-6 py-3.5 text-center font-semibold text-slate-600">
                    {doc.dischargedCount}
                  </td>
                </tr>
              ))}
              {doctorStats.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500">
                    No doctor statistics available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default ReportsPage;
