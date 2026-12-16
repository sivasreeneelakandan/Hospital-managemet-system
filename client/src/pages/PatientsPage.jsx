import { useCallback, useEffect, useState } from 'react';
import {
  UserPlus,
  Search,
  Filter,
  Pencil,
  Trash2,
  Stethoscope,
  Users,
  RotateCcw,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { StatusBadge, GenderBadge } from '../components/StatusBadge';
import PatientFormModal from '../components/PatientFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { doctorService, getErrorMessage, patientService } from '../services/api';
import { useToast } from '../components/ToastContext';

const STATUS_OPTIONS = ['All', 'Stable', 'Under Observation', 'Discharged'];
const GENDER_OPTIONS = ['All', 'Male', 'Female', 'Other'];

export const PatientsPage = () => {
  const { showToast } = useToast();

  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [genderFilter, setGenderFilter] = useState('All');
  const [doctorFilter, setDoctorFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [patientToDelete, setPatientToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDoctors = useCallback(async () => {
    try {
      const res = await doctorService.getAll();
      setDoctors(res.data || []);
    } catch {
      // Handled gracefully if doctors fail to load
    }
  }, []);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await patientService.getAll({
        search: search.trim() || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        gender: genderFilter !== 'All' ? genderFilter : undefined,
        doctorId: doctorFilter !== 'All' ? doctorFilter : undefined,
      });
      setPatients(res.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch patients.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, genderFilter, doctorFilter]);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPatients();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadPatients]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setGenderFilter('All');
    setDoctorFilter('All');
  };

  const handleDeleteConfirm = async () => {
    if (!patientToDelete) return;
    setDeleting(true);
    try {
      await patientService.remove(patientToDelete._id);
      showToast(`Deleted patient record for ${patientToDelete.name}.`, 'success');
      setPatientToDelete(null);
      loadPatients();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete patient.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'All' ||
    genderFilter !== 'All' ||
    doctorFilter !== 'All';

  return (
    <div className="space-y-6">
      {/* Search & Filters Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patients by name..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingPatient(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            Admit New Patient
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Filter className="h-3.5 w-3.5 text-teal-600" />
            Filters:
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-teal-500"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status === 'All' ? 'All Statuses' : status}
              </option>
            ))}
          </select>

          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            aria-label="Filter by gender"
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-teal-500"
          >
            {GENDER_OPTIONS.map((gender) => (
              <option key={gender} value={gender}>
                {gender === 'All' ? 'All Genders' : gender}
              </option>
            ))}
          </select>

          <select
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
            aria-label="Filter by assigned doctor"
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-teal-500"
          >
            <option value="All">All Doctors</option>
            {doctors.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.name}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}

          <span className="ml-auto text-xs font-medium text-slate-500">
            Showing {patients.length} {patients.length === 1 ? 'patient' : 'patients'}
          </span>
        </div>
      </div>

      {/* Patients Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading patient records..." fullPage />
        ) : error ? (
          <div className="p-8 text-center text-sm text-rose-700">{error}</div>
        ) : patients.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-base font-semibold text-slate-800">No patients found</p>
            <p className="mt-1 text-sm text-slate-500">
              {hasActiveFilters
                ? 'No patients match your current search or filters.'
                : 'Admit a new patient to start tracking records.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Patient Name</th>
                  <th className="px-4 py-3.5">Age & Gender</th>
                  <th className="px-4 py-3.5">Assigned Doctor</th>
                  <th className="px-4 py-3.5">Admitted Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((patient) => (
                  <tr key={patient._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{patient.name}</p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-700">{patient.age} yrs</span>
                        <GenderBadge gender={patient.gender} />
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {patient.doctorDetails ? (
                        <div className="flex items-center gap-2">
                          <Stethoscope className="h-4 w-4 text-teal-600 shrink-0" />
                          <div>
                            <p className="font-medium text-slate-900">
                              {patient.doctorDetails.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {patient.doctorDetails.specialization}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs italic text-slate-400">
                          Doctor Unassigned
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-slate-600 whitespace-nowrap">
                      {formatDate(patient.admittedDate)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <StatusBadge status={patient.status} />
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPatient(patient);
                            setModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setPatientToDelete(patient)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/50 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <PatientFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingPatient(null);
        }}
        patient={editingPatient}
        doctors={doctors}
        onSuccess={loadPatients}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(patientToDelete)}
        onClose={() => setPatientToDelete(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
        title="Delete Patient Record"
        confirmLabel="Delete Patient"
        message={
          patientToDelete
            ? `Are you sure you want to permanently delete the patient record for ${patientToDelete.name}?`
            : ''
        }
      />
    </div>
  );
};

export default PatientsPage;
