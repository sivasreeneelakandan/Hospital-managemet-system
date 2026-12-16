import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Stethoscope,
  Users,
  HeartPulse,
  Eye,
  UserCheck,
  UserPlus,
  Plus,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { StatusBadge, GenderBadge } from '../components/StatusBadge';
import DoctorFormModal from '../components/DoctorFormModal';
import PatientFormModal from '../components/PatientFormModal';
import DoctorDetailsModal from '../components/DoctorDetailsModal';
import { dashboardService, doctorService, getErrorMessage } from '../services/api';

export const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [doctorStats, setDoctorStats] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [doctorModalOpen, setDoctorModalOpen] = useState(false);
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, docStatsRes, docsRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getDoctorStatistics(),
        doctorService.getAll(),
      ]);
      setStats(statsRes.data);
      setDoctorStats(docStatsRes.data || []);
      setDoctors(docsRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading && !stats) {
    return <LoadingSpinner label="Loading hospital dashboard..." fullPage />;
  }

  if (error && !stats) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <p className="text-base font-semibold text-rose-700">Failed to load dashboard</p>
        <p className="mt-1 text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  const maxPatientsPerDoctor = Math.max(
    1,
    ...doctorStats.map((d) => d.totalPatients || 0)
  );

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Clinical Operations Summary</h2>
          <p className="text-sm text-slate-500">
            Live metrics aggregated directly from MongoDB (`hospitalDB`).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setDoctorModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Doctor
          </button>
          <button
            type="button"
            onClick={() => setPatientModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            Admit Patient
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Doctors"
          value={stats?.totalDoctors ?? 0}
          subtitle="Active physicians"
          icon={Stethoscope}
          accent="navy"
        />
        <StatCard
          title="Total Patients"
          value={stats?.totalPatients ?? 0}
          subtitle="All admissions"
          icon={Users}
          accent="blue"
        />
        <StatCard
          title="Stable"
          value={stats?.stablePatients ?? 0}
          subtitle="Recovering normally"
          icon={HeartPulse}
          accent="teal"
        />
        <StatCard
          title="Under Observation"
          value={stats?.underObservationPatients ?? 0}
          subtitle="Active monitoring"
          icon={Eye}
          accent="amber"
        />
        <StatCard
          title="Discharged"
          value={stats?.dischargedPatients ?? 0}
          subtitle="Completed care"
          icon={UserCheck}
          accent="slate"
        />
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Admissions */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Patient Admissions</h3>
              <p className="text-xs text-slate-500">
                Latest admissions with attending physician joined via $lookup
              </p>
            </div>
            <Link
              to="/patients"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats?.recentAdmissions && stats.recentAdmissions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Patient</th>
                    <th className="px-4 py-3">Attending Doctor</th>
                    <th className="px-4 py-3">Admitted</th>
                    <th className="px-6 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recentAdmissions.map((patient) => (
                    <tr
                      key={patient._id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900">{patient.name}</p>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          <span>{patient.age} yrs</span>
                          <GenderBadge gender={patient.gender} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-800">
                          {patient.doctorDetails?.name || 'Unassigned'}
                        </p>
                        {patient.doctorDetails?.specialization && (
                          <p className="text-xs text-slate-500">
                            {patient.doctorDetails.specialization}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {formatDate(patient.admittedDate)}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <StatusBadge status={patient.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              No patient admissions recorded yet.
            </div>
          )}
        </section>

        {/* Doctor-wise Patient Statistics */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Doctor-wise Statistics</h3>
              <p className="text-xs text-slate-500">
                Caseload aggregated via MongoDB $group & $lookup
              </p>
            </div>
            <Link
              to="/doctors"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 p-4 space-y-3">
            {doctorStats.length > 0 ? (
              doctorStats.map((doc) => {
                const barWidth = Math.round(
                  ((doc.totalPatients || 0) / maxPatientsPerDoctor) * 100
                );
                return (
                  <div
                    key={doc.doctorId}
                    onClick={() => setSelectedDoctorId(doc.doctorId)}
                    className="cursor-pointer rounded-xl border border-slate-100 p-3.5 hover:border-teal-200 hover:bg-teal-50/30 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {doc.doctorName}
                        </p>
                        <p className="text-xs text-slate-500">{doc.specialization}</p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                        {doc.totalPatients} {doc.totalPatients === 1 ? 'Patient' : 'Patients'}
                      </span>
                    </div>

                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all duration-500"
                        style={{ width: `${doc.totalPatients > 0 ? Math.max(barWidth, 8) : 0}%` }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-medium text-slate-600">
                      <span className="text-teal-700">Stable: {doc.stableCount}</span>
                      <span className="text-amber-700">
                        Observation: {doc.underObservationCount}
                      </span>
                      <span className="text-slate-500">Discharged: {doc.dischargedCount}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center text-sm text-slate-500">
                No doctors available yet.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modals */}
      <DoctorFormModal
        isOpen={doctorModalOpen}
        onClose={() => setDoctorModalOpen(false)}
        onSuccess={loadDashboard}
      />
      <PatientFormModal
        isOpen={patientModalOpen}
        onClose={() => setPatientModalOpen(false)}
        doctors={doctors}
        onSuccess={loadDashboard}
      />
      <DoctorDetailsModal
        isOpen={Boolean(selectedDoctorId)}
        onClose={() => setSelectedDoctorId(null)}
        doctorId={selectedDoctorId}
      />
    </div>
  );
};

export default DashboardPage;
