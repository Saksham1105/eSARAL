import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Building2, CheckCircle2, XCircle, Ban, RotateCcw, FileText, AlertCircle } from 'lucide-react';
import { api } from '../../api/client.js';

export default function AdminHospitalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = (searchParams.get('status') || '').toUpperCase();
  const [hospitals, setHospitals] = useState([]);
  const [filter, setFilter] = useState(
    ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'].includes(initialStatus) ? initialStatus : ''
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionModal, setActionModal] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadHospitals = async (status = filter) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listAdminHospitals(status);
      setHospitals(data.hospitals || []);
    } catch (err) {
      setError(err.message || 'Failed to load hospitals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const paramStatus = (searchParams.get('status') || '').toUpperCase();
    const valid = ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'].includes(paramStatus)
      ? paramStatus
      : '';
    if (valid !== filter) setFilter(valid);
  }, [searchParams]);

  useEffect(() => {
    loadHospitals(filter);
  }, [filter]);

  const handleAction = async () => {
    if (!actionModal) return;
    setBusy(true);
    setError('');
    try {
      const { type, hospital } = actionModal;
      if (type === 'approve') await api.approveHospital(hospital._id, reason || 'Approved by Super Admin');
      if (type === 'reject') await api.rejectHospital(hospital._id, reason);
      if (type === 'suspend') await api.suspendHospital(hospital._id, reason || 'Suspended by Super Admin');
      if (type === 'reactivate') await api.reactivateHospital(hospital._id, reason || 'Reactivated by Super Admin');
      setActionModal(null);
      setReason('');
      await loadHospitals(filter);
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const badgeClass = (status) => {
    if (status === 'APPROVED') return 'bg-emerald-100 text-emerald-800';
    if (status === 'PENDING') return 'bg-amber-100 text-amber-800';
    if (status === 'REJECTED') return 'bg-rose-100 text-rose-800';
    return 'bg-slate-200 text-slate-800';
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677C8] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Overview
          </Link>
          <h1 className="mt-1.5 text-2xl font-bold text-[#0B1F33]">Hospital Verification &amp; Management</h1>
          <p className="text-sm text-slate-600">Review applications, inspect documents, approve, reject, or suspend hospitals.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'].map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              onClick={() => {
                setFilter(st);
                if (st) {
                  setSearchParams({ status: st });
                } else {
                  setSearchParams({});
                }
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                filter === st ? 'bg-[#0B1F33] text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {st || 'ALL'}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
        </div>
      ) : hospitals.length === 0 ? (
        <div className="lab-card rounded-2xl p-8 text-center text-sm text-slate-500">
          No hospitals found for this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {hospitals.map((h) => (
            <div key={h._id} className="lab-card rounded-2xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Building2 className="h-5 w-5 text-[#1677C8]" />
                    <h2 className="text-lg font-bold text-[#0B1F33]">{h.hospitalName}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeClass(h.verificationStatus)}`}>
                      {h.verificationStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Email: <strong>{h.officialEmail}</strong> · Reg No: <strong>{h.registrationNumber}</strong> · Contact: <strong>{h.contactNumber}</strong>
                  </p>
                  <p className="text-xs text-slate-500">Address: {h.address}</p>
                  {h.rejectionReason && (
                    <p className="text-xs text-rose-700">Rejection reason: {h.rejectionReason}</p>
                  )}
                  {h.verificationDocuments?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {h.verificationDocuments.map((doc, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700">
                          <FileText className="h-3 w-3 text-[#1677C8]" />
                          {doc.fileName} {doc.documentNote ? `— ${doc.documentNote}` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {h.verificationStatus === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => { setActionModal({ type: 'approve', hospital: h }); setReason(''); }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => { setActionModal({ type: 'reject', hospital: h }); setReason(''); }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {h.verificationStatus === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => { setActionModal({ type: 'suspend', hospital: h }); setReason(''); }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                    >
                      <Ban className="h-3.5 w-3.5" /> Suspend
                    </button>
                  )}
                  {(h.verificationStatus === 'SUSPENDED' || h.verificationStatus === 'REJECTED') && (
                    <button
                      type="button"
                      onClick={() => { setActionModal({ type: 'reactivate', hospital: h }); setReason(''); }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reactivate / Approve
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold capitalize text-[#0B1F33]">
              {actionModal.type} Hospital
            </h3>
            <p className="mt-1 text-xs text-slate-600">{actionModal.hospital.hospitalName}</p>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                actionModal.type === 'reject'
                  ? 'Enter rejection reason (required)...'
                  : 'Optional note / reason...'
              }
              className="mt-4 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#1677C8]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || (actionModal.type === 'reject' && !reason.trim())}
                onClick={handleAction}
                className="rounded-xl bg-[#0B1F33] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {busy ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
