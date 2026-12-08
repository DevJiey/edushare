import { useState } from 'react';
import { X, Flag, AlertCircle, ShieldAlert } from 'lucide-react';
import api from '../api/axios';

const REPORT_REASONS = [
  {
    value: 'copyright',
    label: 'Copyright / IP Infringement',
    hint: 'Pirated commercial textbook, copyrighted exam key, or unauthorized copy.',
  },
  {
    value: 'inaccurate',
    label: 'Inaccurate / Outdated Information',
    hint: 'Flawed code examples, wrong formulas, or outdated syntax.',
  },
  {
    value: 'spam',
    label: 'Spam / Off-Topic Upload',
    hint: 'Unrelated to BCP BSIT curriculum or broken/duplicate file.',
  },
];

export default function ReportResourceModal({ resource, onClose, onReported }) {
  const [reason, setReason] = useState('inaccurate');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!resource) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (details.trim().length < 5) {
      setError('Please enter at least 5 characters explaining the issue.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post(`/resources/${resource.id}/report`, {
        reason,
        details: details.trim(),
      });
      onReported?.(data.message);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-rose-700">
            <Flag className="w-5 h-5" />
            <h2 className="font-bold text-slate-900">Flag / Report Resource</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <p className="text-slate-500">Reporting:</p>
            <p className="font-bold text-slate-900 mt-0.5">
              [{resource.subject?.course_code}] {resource.title}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Reason *</label>
            {REPORT_REASONS.map((item) => (
              <label
                key={item.value}
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                  reason === item.value
                    ? 'border-rose-400 bg-rose-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  value={item.value}
                  checked={reason === item.value}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1 accent-rose-600 cursor-pointer"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                  <p className="text-xs text-slate-500">{item.hint}</p>
                </div>
              </label>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Details for Moderator *
            </label>
            <textarea
              required
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Specify the page/section with an error or copyright concern..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>
              Copyright flags are prioritized by BSIT Admins for immediate takedown review.
            </span>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              <Flag className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
