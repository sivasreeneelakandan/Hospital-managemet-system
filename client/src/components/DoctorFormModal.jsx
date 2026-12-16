import { useEffect, useState } from 'react';
import { Loader2, Stethoscope, Mail, Phone, User } from 'lucide-react';
import Modal from './Modal';
import { doctorService, getErrorMessage } from '../services/api';
import { useToast } from './ToastContext';

const SPECIALIZATIONS = [
  'Cardiology',
  'Pediatrics',
  'Neurology',
  'Orthopedics',
  'General Medicine',
  'Dermatology',
  'Oncology',
  'Emergency Medicine',
];

const INITIAL_FORM = {
  name: '',
  specialization: '',
  email: '',
  phone: '',
};

export const DoctorFormModal = ({ isOpen, onClose, doctor, onSuccess }) => {
  const { showToast } = useToast();
  const isEditing = Boolean(doctor?._id);

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (doctor) {
        setFormData({
          name: doctor.name || '',
          specialization: doctor.specialization || '',
          email: doctor.email || '',
          phone: doctor.phone || '',
        });
      } else {
        setFormData(INITIAL_FORM);
      }
      setErrors({});
      setServerError('');
    }
  }, [isOpen, doctor]);

  const validate = () => {
    const nextErrors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      nextErrors.name = 'Doctor name must be at least 2 characters.';
    }
    if (!formData.specialization.trim()) {
      nextErrors.specialization = 'Please select or enter a specialization.';
    }
    if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!/^\+?[0-9\s\-().]{7,20}$/.test(formData.phone.trim())) {
      nextErrors.phone = 'Please enter a valid phone number (e.g., +1234567890).';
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
        specialization: formData.specialization.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
      };

      if (isEditing) {
        await doctorService.update(doctor._id, payload);
        showToast('Doctor profile updated successfully.', 'success');
      } else {
        await doctorService.create(payload);
        showToast('New doctor added successfully.', 'success');
      }
      onSuccess?.();
      onClose();
    } catch (error) {
      const msg = getErrorMessage(error, 'Failed to save doctor details.');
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
      title={isEditing ? 'Edit Doctor Details' : 'Add New Doctor'}
      subtitle={
        isEditing
          ? 'Update physician profile and contact information.'
          : 'Register a new physician in the hospital directory.'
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
            Full Name <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g., Dr. Sarah Jenkins"
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors ${
                errors.name
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20'
              }`}
            />
          </div>
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Specialization <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Stethoscope className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              list="doctor-specializations"
              value={formData.specialization}
              onChange={(e) => handleChange('specialization', e.target.value)}
              placeholder="e.g., Cardiology"
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors ${
                errors.specialization
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20'
              }`}
            />
            <datalist id="doctor-specializations">
              {SPECIALIZATIONS.map((spec) => (
                <option key={spec} value={spec} />
              ))}
            </datalist>
          </div>
          {errors.specialization && (
            <p className="mt-1 text-xs text-rose-600">{errors.specialization}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="doctor@hospital.com"
                className={`w-full rounded-xl border py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors ${
                  errors.email
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20'
                }`}
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Phone Number <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                placeholder="+1234567890"
                className={`w-full rounded-xl border py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors ${
                  errors.phone
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20'
                }`}
              />
            </div>
            {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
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
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition-colors disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Add Doctor'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default DoctorFormModal;
