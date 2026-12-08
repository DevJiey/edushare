import { useEffect, useState, useCallback } from 'react';
import {
  FileCheck2,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  ExternalLink,
  Trash2,
  Award,
  X,
} from 'lucide-react';
import api, { getFileUrl } from '../api/axios';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
};

export default function AdminModerationPage() {
  const [resources, setResources] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/admin/resources', { params });
      setResources(data.resources || []);
      setCounts(data.counts || { pending: 0, approved: 0, rejected: 0, total: 0 });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to load moderation queue.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(fetchQueue, 200);
    return () => clearTimeout(t);
  }, [fetchQueue]);

  const handleModerate = async (id, status) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const { data } = await api.patch(`/admin/resources/${id}/status`, { status });
      setFeedback({ type: 'success', text: data.message });
      await fetchQueue();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to update resource status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Permanently delete "${title}"?`)) return;
    setBusyId(id);
    setFeedback(null);
    try {
      const { data } = await api.delete(`/admin/resources/${id}`);
      setFeedback({ type: 'success', text: data.message });
      await fetchQueue();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to remove resource.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
          <FileCheck2 className="w-6 h-6 text-teal-700 shrink-0" />
          Resource Moderation Queue
        </h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-amber-700">
            Pending Review
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{counts.pending}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-emerald-700">
            Approved Live
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{counts.approved}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-rose-700">
            Rejected
            <XCircle className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{counts.rejected}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Total Uploads
            <FileCheck2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{counts.total}</p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-sm flex items-center justify-between ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {[
            { key: 'pending', label: `Pending (${counts.pending})` },
            { key: 'approved', label: `Approved (${counts.approved})` },
            { key: 'rejected', label: `Rejected (${counts.rejected})` },
            { key: 'all', label: `All (${counts.total})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, subject, uploader..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>
      </div>

      {/* Resource Cards */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            Loading moderation queue...
          </div>
        ) : resources.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No resources found in this queue.
          </div>
        ) : (
          resources.map((res) => (
            <div
              key={res.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-teal-100 text-teal-800 text-xs font-bold">
                    {res.subject?.course_code}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium capitalize">
                    {res.resource_type.replace('_', ' ')}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
                      STATUS_BADGE[res.status] || STATUS_BADGE.pending
                    }`}
                  >
                    {res.status}
                  </span>
                  {res.is_verified_instructor && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 text-xs font-semibold">
                      <Award className="w-3.5 h-3.5" />
                      Verified by Instructor
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-slate-900">{res.title}</h3>
                <p className="text-sm text-slate-600 line-clamp-2">{res.description}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>
                    Uploaded by <strong className="text-slate-700">{res.uploader?.full_name}</strong>{' '}
                    ({res.uploader?.role})
                  </span>
                  <span>Subject: {res.subject?.subject_name}</span>
                  <span>{new Date(res.created_at).toLocaleString()}</span>
                </div>

                {res.resource_tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {res.resource_tags.map(({ tag }) => (
                      <span
                        key={tag.id}
                        className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium"
                      >
                        #{tag.tag_name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={getFileUrl(res.file_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Inspect File
                </a>

                {res.status !== 'approved' && (
                  <button
                    disabled={busyId === res.id}
                    onClick={() => handleModerate(res.id, 'approved')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>
                )}

                {res.status !== 'rejected' && (
                  <button
                    disabled={busyId === res.id}
                    onClick={() => handleModerate(res.id, 'rejected')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                )}

                <button
                  disabled={busyId === res.id}
                  onClick={() => handleDelete(res.id, res.title)}
                  title="Permanent Takedown"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
