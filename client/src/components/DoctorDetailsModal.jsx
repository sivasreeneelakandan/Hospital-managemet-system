import { useEffect, useState } from 'react';
import { Mail, Phone, Stethoscope, Users, Calendar } from 'lucide-react';
import Modal from './Modal';
import LoadingSpinner from './LoadingSpinner';
import { StatusBadge, GenderBadge } from './StatusBadge';
import { doctorService, getErrorMessage } from '../services/api';

export const DoctorDetailsModal = ({ isOpen, onClose, doctorId }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [doctor, setDoctor] = useState(null);

  useEffect(() => {
    if (!isOpen || !doctorId) return;
    let active = true;

    const loadDetails = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await doctorService.getById(doctorId);
        if (active) setDoctor(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load doctor details.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDetails();
    return () => {
      active = false;
    };
  }, [isOpen, doctorId]);

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Doctor Profile & Caseload"
      subtitle="Physician information and dynamically assigned patients"
      maxWidth="max-w-2xl"
    >
      {loading ? (
        <LoadingSpinner label="Loading physician profile..." fullPage />
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : doctor ? (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-slate-900 p-5 text-white">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-500/20 border border-teal-400/30 text-teal-300 font-bold text-xl">
                {doctor.name
                  ?.replace(/^Dr\.\s*/i, '')
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('') || 'DR'}
              </div>
              <div>
                <h4 className="text-lg font-bold">{doctor.name}</h4>
                <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-2.5 py-0.5 text-xs font-medium text-teal-200">
                  <Stethoscope className="h-3.5 w-3.5" />
                  {doctor.specialization}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-white/10 px-4 py-2.5 text-center">
              <p className="text-xs uppercase tracking-wider text-slate-300">Assigned Patients</p>
              <p className="text-2xl font-bold text-white">{doctor.patientCount ?? 0}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
              <Mail className="h-4 w-4 text-teal-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Email</p>
                <p className="truncate text-sm font-medium text-slate-800">{doctor.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
              <Phone className="h-4 w-4 text-teal-600 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Phone</p>
                <p className="text-sm font-medium text-slate-800">{doctor.phone}</p>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h5 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Users className="h-4 w-4 text-teal-600" />
                Assigned Patients ({doctor.assignedPatients?.length || 0})
              </h5>
            </div>

            {doctor.assignedPatients && doctor.assignedPatients.length > 0 ? (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {doctor.assignedPatients.map((patient) => (
                  <div
                    key={patient._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white px-4 py-3 hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{patient.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>Age {patient.age}</span>
                        <span>•</span>
                        <GenderBadge gender={patient.gender} />
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Admitted {formatDate(patient.admittedDate)}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={patient.status} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-sm text-slate-500">
                No patients are currently assigned to this doctor.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
};

export default DoctorDetailsModal;
