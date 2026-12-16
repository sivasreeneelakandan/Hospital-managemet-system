import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Mail,
  Phone,
  Stethoscope,
  Users,
  Eye,
  Pencil,
  Trash2,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import DoctorFormModal from '../components/DoctorFormModal';
import DoctorDetailsModal from '../components/DoctorDetailsModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { doctorService, getErrorMessage } from '../services/api';
import { useToast } from '../components/ToastContext';

export const DoctorsPage = () => {
  const { showToast } = useToast();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [specializationFilter, setSpecializationFilter] = useState('All');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [viewDoctorId, setViewDoctorId] = useState(null);
  const [doctorToDelete, setDoctorToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await doctorService.getAll();
      setDoctors(res.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch doctors.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  const specializations = useMemo(() => {
    const unique = Array.from(new Set(doctors.map((d) => d.specialization).filter(Boolean)));
    return ['All', ...unique.sort()];
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return doctors.filter((doc) => {
      const matchesSpec =
        specializationFilter === 'All' || doc.specialization === specializationFilter;
      const matchesQuery =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialization.toLowerCase().includes(q) ||
        doc.email.toLowerCase().includes(q);
      return matchesSpec && matchesQuery;
    });
  }, [doctors, searchTerm, specializationFilter]);

  const handleDeleteConfirm = async () => {
    if (!doctorToDelete) return;
    setDeleting(true);
    try {
      const res = await doctorService.remove(doctorToDelete._id);
      showToast(res.message || 'Doctor deleted successfully.', 'success');
      setDoctorToDelete(null);
      loadDoctors();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete doctor.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search doctors by name, specialty, email..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <select
            value={specializationFilter}
            onChange={(e) => setSpecializationFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
            aria-label="Filter by specialization"
          >
            {specializations.map((spec) => (
              <option key={spec} value={spec}>
                {spec === 'All' ? 'All Specializations' : spec}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingDoctor(null);
            setFormModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add New Doctor
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSpinner label="Loading physicians..." fullPage />
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center text-sm text-rose-700">
          {error}
        </div>
      ) : filteredDoctors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Stethoscope className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-800">No doctors found</p>
          <p className="mt-1 text-sm text-slate-500">
            {doctors.length === 0
              ? 'Get started by adding your first physician.'
              : 'Try adjusting your search or specialization filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredDoctors.map((doc) => (
            <article
              key={doc._id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white group-hover:bg-teal-600 transition-colors">
                      {doc.name
                        ?.replace(/^Dr\.\s*/i, '')
                        .split(' ')
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join('') || 'DR'}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {doc.name}
                      </h3>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                        <Stethoscope className="h-3 w-3" />
                        {doc.specialization}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 rounded-xl bg-slate-100 px-3 py-1.5 text-center">
                    <div className="flex items-center justify-center gap-1 text-slate-900">
                      <Users className="h-3.5 w-3.5 text-teal-600" />
                      <span className="text-sm font-bold">{doc.patientCount ?? 0}</span>
                    </div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                      Patients
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
                  <div className="flex items-center gap-2.5 truncate">
                    <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                    <span className="truncate">{doc.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>{doc.phone}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setViewDoctorId(doc._id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Details
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDoctor(doc);
                      setFormModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDoctorToDelete(doc)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modals */}
      <DoctorFormModal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingDoctor(null);
        }}
        doctor={editingDoctor}
        onSuccess={loadDoctors}
      />

      <DoctorDetailsModal
        isOpen={Boolean(viewDoctorId)}
        onClose={() => setViewDoctorId(null)}
        doctorId={viewDoctorId}
      />

      <ConfirmDialog
        isOpen={Boolean(doctorToDelete)}
        onClose={() => setDoctorToDelete(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
        title="Delete Doctor"
        confirmLabel="Delete Doctor"
        message={
          doctorToDelete
            ? doctorToDelete.patientCount > 0
              ? `Are you sure you want to remove ${doctorToDelete.name}? They currently have ${doctorToDelete.patientCount} assigned patient(s), who will become unassigned.`
              : `Are you sure you want to permanently remove ${doctorToDelete.name} (${doctorToDelete.specialization})?`
            : ''
        }
      />
    </div>
  );
};

export default DoctorsPage;
