import { useEffect, useState } from 'react';
import { Calendar, Loader2, Stethoscope, User } from 'lucide-react';
import Modal from './Modal';
import { getErrorMessage, patientService } from '../services/api';
import { useToast } from './ToastContext';

const GENDERS = ['Male', 'Female', 'Other'];
const STATUSES = ['Stable', 'Under Observation', 'Discharged'];

const toDateInputValue = (dateVal) => {
  const date = dateVal ? new Date(dateVal) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toISOString().split('T')[0];
  return date.toISOString().split('T')[0];
};

export const PatientFormModal = ({ isOpen, onClose, patient, doctors = [], onSuccess }) => {
  const { showToast } = useToast();
  const isEditing = Boolean(patient?._id);

  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: 'Male',
    assignedDoctorId: '',
    admittedDate: toDateInputValue(),
    status: 'Stable',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (patient) {
        setFormData({
          name: patient.name || '',
          age: patient.age ?? '',
          gender: patient.gender || 'Male',
          assignedDoctorId: patient.assignedDoctorId || patient.doctorDetails?._id || '',
          admittedDate: toDateInputValue(patient.admittedDate),
          status: patient.status || 'Stable',
        });
      } else {
        setFormData({
          name: '',
          age: '',
          gender: 'Male',
          assignedDoctorId: doctors[0]?._id || '',
          admittedDate: toDateInputValue(),
          status: 'Stable',
        });
      }
      setErrors({});
      setServerError('');
    }
  }, [isOpen, patient, doctors]);

  const validate = () => {
    const nextErrors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      nextErrors.name = 'Patient name must be at least 2 characters.';
    }
    const ageNum = Number(formData.age);
    if (formData.age === '' || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 150) {
      nextErrors.age = 'Please enter a valid age between 0 and 150.';
    }
    if (!formData.gender) {
      nextErrors.gender = 'Please select a gender.';
    }
    if (!formData.assignedDoctorId) {
      nextErrors.assignedDoctorId = 'Please assign an attending doctor.';
    }
    if (!formData.status) {
      nextErrors.status = 'Please select a patient status.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        age: Number(formData.age),
        gender: formData.gender,
        assignedDoctorId: formData.assignedDoctorId,
        admittedDate: formData.admittedDate,
        status: formData.status,
      };

      if (isEditing) {
        await patientService.update(patient._id, payload);
        showToast('Patient record updated successfully.', 'success');
      } else {
        await patientService.create(payload);
        showToast('Patient admitted successfully.', 'success');
      }
      onSuccess?.();
      onClose();
    } catch (error) {
      const msg = getErrorMessage(error, 'Failed to save patient record.');
      setServerError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Patient Record' : 'Admit New Patient'}
      subtitle={
        isEditing
          ? 'Update patient status, details, and attending physician.'
          : 'Register a new patient admission and assign a doctor.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {serverError}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Patient Name <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g., John Doe"
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors ${
                errors.name
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20'
              }`}
            />
          </div>
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Age <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              max="150"
              value={formData.age}
              onChange={(e) => handleChange('age', e.target.value)}
              placeholder="e.g., 34"
              className={`w-full rounded-xl border px-3 py-2 text-sm text-slate-900 outline-none transition-colors ${
                errors.age
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20'
              }`}
            />
            {errors.age && <p className="mt-1 text-xs text-rose-600">{errors.age}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Gender <span className="text-rose-500">*</span>
            </label>
            <select
              value={formData.gender}
              onChange={(e) => handleChange('gender', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
            >
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            {errors.gender && <p className="mt-1 text-xs text-rose-600">{errors.gender}</p>}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Assigned Doctor <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Stethoscope className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <select
              value={formData.assignedDoctorId}
              onChange={(e) => handleChange('assignedDoctorId', e.target.value)}
              className={`w-full rounded-xl border bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors ${
                errors.assignedDoctorId
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20'
              }`}
            >
              <option value="">Select a doctor...</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name} ({doc.specialization})
                </option>
              ))}
            </select>
          </div>
          {errors.assignedDoctorId && (
            <p className="mt-1 text-xs text-rose-600">{errors.assignedDoctorId}</p>
          )}
          {doctors.length === 0 && (
            <p className="mt-1 text-xs text-amber-600">
              No doctors found. Please add a doctor first before admitting a patient.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Admitted Date
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="date"
                value={formData.admittedDate}
                onChange={(e) => handleChange('admittedDate', e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Patient Status <span className="text-rose-500">*</span>
            </label>
            <select
              value={formData.status}
              onChange={(e) => handleChange('status', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || doctors.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Update Patient' : 'Admit Patient'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default PatientFormModal;
