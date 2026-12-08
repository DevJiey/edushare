import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Eye,
  X,
  FileText,
} from 'lucide-react';
import api, { getFileUrl } from '../api/axios';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, active: 0, rejected: 0, total: 0 });
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [proofModalUser, setProofModalUser] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/admin/users', { params });
      setUsers(data.users || []);
      setCounts(data.counts || { pending: 0, active: 0, rejected: 0, total: 0 });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to load user registrations.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(fetchUsers, 200);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleStatusChange = async (userId, newStatus) => {
    setActionId(userId);
    setFeedback(null);
    try {
      const { data } = await api.patch(`/admin/users/${userId}/status`, { status: newStatus });
      setFeedback({ type: 'success', text: data.message });
      await fetchUsers();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to update status.',
      });
    } finally {
      setActionId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-teal-700 shrink-0" />
          Admin Account Approval Queue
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
            Active Verified
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{counts.active}</p>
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
            Total Accounts
            <Users className="w-4 h-4" />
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
            { key: 'active', label: `Active (${counts.active})` },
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
            placeholder="Search name, email, student no..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>
      </div>

      {/* Mobile Card List (No Horizontal Scroll on Phones) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Loading registrations...
          </div>
        ) : users.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No accounts match this filter.
          </div>
        ) : (
          users.map((u) => (
            <div
              key={u.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{u.full_name}</p>
                  <p className="text-xs text-slate-500 truncate">{u.email}</p>
                </div>
                <span
                  className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize shrink-0 ${
                    STATUS_BADGE[u.status] || STATUS_BADGE.pending
                  }`}
                >
                  {u.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-mono font-semibold bg-slate-100 px-2 py-0.5 rounded">
                  {u.student_no}
                </span>
                <span className="capitalize font-medium">{u.role}</span>
                <span>· {u.year_level ? `Year ${u.year_level} BSIT` : 'Faculty / Staff'}</span>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                {u.proof_image_url ? (
                  <button
                    onClick={() => setProofModalUser(u)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-teal-800 text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View Proof
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">Pre-seeded</span>
                )}

                <div className="ml-auto flex items-center gap-2">
                  {u.status !== 'active' && (
                    <button
                      disabled={actionId === u.id}
                      onClick={() => handleStatusChange(u.id, 'active')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  )}
                  {u.status !== 'rejected' && u.role !== 'admin' && (
                    <button
                      disabled={actionId === u.id}
                      onClick={() => handleStatusChange(u.id, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Users Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Student / User</th>
                <th className="py-3.5 px-4">BCP ID &amp; Year</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Proof</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Loading registrations...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No accounts match this filter.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{u.full_name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-mono text-xs font-semibold text-slate-800">
                        {u.student_no}
                      </p>
                      <p className="text-xs text-slate-500">
                        {u.year_level ? `Year ${u.year_level} BSIT` : 'Faculty / Staff'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 capitalize text-xs font-semibold text-slate-700">
                      {u.role}
                    </td>
                    <td className="py-3.5 px-4">
                      {u.proof_image_url ? (
                        <button
                          onClick={() => setProofModalUser(u)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-teal-800 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View Proof
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Pre-seeded</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
                          STATUS_BADGE[u.status] || STATUS_BADGE.pending
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {u.status !== 'active' && (
                          <button
                            disabled={actionId === u.id}
                            onClick={() => handleStatusChange(u.id, 'active')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve
                          </button>
                        )}
                        {u.status !== 'rejected' && u.role !== 'admin' && (
                          <button
                            disabled={actionId === u.id}
                            onClick={() => handleStatusChange(u.id, 'rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Proof Preview Modal */}
      {proofModalUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">
                  BCP Enrollment Proof — {proofModalUser.full_name}
                </h3>
                <p className="text-xs text-slate-500">
                  Student No: {proofModalUser.student_no} · {proofModalUser.email}
                </p>
              </div>
              <button
                onClick={() => setProofModalUser(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 bg-slate-50 flex flex-col items-center justify-center min-h-[260px]">
              {proofModalUser.proof_image_url.toLowerCase().endsWith('.pdf') ? (
                <div className="text-center space-y-3">
                  <FileText className="w-12 h-12 text-teal-700 mx-auto" />
                  <p className="text-sm font-medium text-slate-700">
                    PDF Enrollment Document Uploaded
                  </p>
                  <a
                    href={getFileUrl(proofModalUser.proof_image_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800"
                  >
                    Open PDF in New Tab
                  </a>
                </div>
              ) : (
                <img
                  src={getFileUrl(proofModalUser.proof_image_url)}
                  alt={`Proof for ${proofModalUser.full_name}`}
                  className="max-h-[420px] rounded-xl border border-slate-200 object-contain bg-white"
                />
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2 bg-white">
              {proofModalUser.status !== 'rejected' && (
                <button
                  onClick={async () => {
                    await handleStatusChange(proofModalUser.id, 'rejected');
                    setProofModalUser(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Reject Account
                </button>
              )}
              {proofModalUser.status !== 'active' && (
                <button
                  onClick={async () => {
                    await handleStatusChange(proofModalUser.id, 'active');
                    setProofModalUser(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Approve &amp; Activate
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
