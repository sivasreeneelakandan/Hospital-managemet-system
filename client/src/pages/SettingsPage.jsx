import { useCallback, useEffect, useState } from 'react';
import {
  Database,
  RefreshCw,
  Save,
  Building2,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';
import { getErrorMessage, systemService } from '../services/api';
import { useToast } from '../components/ToastContext';

export const SettingsPage = () => {
  const { showToast } = useToast();

  const [hospitalName, setHospitalName] = useState(
    () => localStorage.getItem('hms_hospital_name') || 'MedCore General'
  );
  const [adminEmail, setAdminEmail] = useState(
    () => localStorage.getItem('hms_admin_email') || 'admin@hospital.com'
  );

  const [health, setHealth] = useState(null);
  const [loadingHealth, setLoadingHealth] = useState(true);
  const [seedModalOpen, setSeedModalOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const fetchHealth = useCallback(async () => {
    setLoadingHealth(true);
    try {
      const res = await systemService.getHealth();
      setHealth(res.data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to query backend health.'), 'error');
      setHealth(null);
    } finally {
      setLoadingHealth(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  const handleSavePreferences = (e) => {
    e.preventDefault();
    const cleanedName = hospitalName.trim() || 'MedCore General';
    localStorage.setItem('hms_hospital_name', cleanedName);
    localStorage.setItem('hms_admin_email', adminEmail.trim() || 'admin@hospital.com');
    setHospitalName(cleanedName);
    window.dispatchEvent(new Event('hms-settings-updated'));
    showToast('Hospital preferences saved.', 'success');
  };

  const handleResetSampleData = async () => {
    setSeeding(true);
    try {
      const res = await systemService.seedData(true);
      showToast(res.message || 'Sample data restored successfully.', 'success');
      setSeedModalOpen(false);
      fetchHealth();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to reset sample data.'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const isConnected = health?.database?.state === 'Connected';

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Hospital Profile Preferences */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Hospital Profile Settings</h2>
            <p className="text-xs text-slate-500">
              Customize facility branding displayed in the navigation sidebar.
            </p>
          </div>
        </div>

        <form onSubmit={handleSavePreferences} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Hospital Display Name
            </label>
            <input
              type="text"
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Administrator Contact Email
            </label>
            <input
              type="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              <Save className="h-4 w-4" />
              Save Preferences
            </button>
          </div>
        </form>
      </section>

      {/* MongoDB Diagnostics & Sample Data Management */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">MongoDB Connection & Data</h2>
              <p className="text-xs text-slate-500">
                Live health check for `hospitalDB` collections and sample seed utility.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchHealth}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingHealth ? 'animate-spin' : ''}`} />
            Check Status
          </button>
        </div>

        {loadingHealth && !health ? (
          <div className="py-8">
            <LoadingSpinner label="Checking MongoDB diagnostics..." />
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-medium text-slate-500">Connection Status</p>
                <div className="mt-1.5 flex items-center gap-2">
                  {isConnected ? (
                    <CheckCircle2 className="h-4 w-4 text-teal-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-rose-600" />
                  )}
                  <span className="text-sm font-bold text-slate-900">
                    {health?.database?.state || 'Offline'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  DB: {health?.database?.name || 'hospitalDB'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-medium text-slate-500">`doctors` Collection</p>
                <p className="mt-1.5 text-2xl font-bold text-slate-900">
                  {health?.collections?.doctors ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500">Active records</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-medium text-slate-500">`patients` Collection</p>
                <p className="mt-1.5 text-2xl font-bold text-slate-900">
                  {health?.collections?.patients ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500">Active records</p>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Reset & Re-seed Sample Hospital Data
                </p>
                <p className="text-xs text-slate-600">
                  Restores Dr. Sarah Jenkins, Dr. Alex Rivera, and the 3 sample patients (John Doe,
                  Jane Smith, Mark Miller).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSeedModalOpen(true)}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Sample Data
              </button>
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={seedModalOpen}
        onClose={() => setSeedModalOpen(false)}
        onConfirm={handleResetSampleData}
        loading={seeding}
        variant="primary"
        title="Reset Sample Data?"
        confirmLabel="Yes, Reset & Seed"
        message="This will replace all current doctors and patients in hospitalDB with the default sample dataset (2 doctors and 3 patients)."
      />
    </div>
  );
};

export default SettingsPage;
