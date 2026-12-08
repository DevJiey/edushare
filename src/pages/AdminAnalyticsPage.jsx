import { useEffect, useState, useCallback } from 'react';
import {
  BarChart3,
  Users,
  FileText,
  Award,
  Download,
  ThumbsUp,
  Flag,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Plus,
  BookOpen,
  Tag,
  X,
} from 'lucide-react';
import api from '../api/axios';

const REASON_BADGE = {
  copyright: 'bg-rose-100 text-rose-800 border-rose-200',
  inaccurate: 'bg-amber-100 text-amber-800 border-amber-200',
  spam: 'bg-slate-100 text-slate-700 border-slate-200',
};

const REPORT_STATUS_BADGE = {
  open: 'bg-amber-100 text-amber-800 border-amber-200',
  resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  dismissed: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function AdminAnalyticsPage() {
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [reportCounts, setReportCounts] = useState({
    open: 0,
    resolved: 0,
    dismissed: 0,
    total: 0,
  });
  const [reportFilter, setReportFilter] = useState('open');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Quick Subject & Tag creation modals + Speed-Dial FAB
  const [fabOpen, setFabOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null); // 'subject' | 'tag' | null
  const [newSubj, setNewSubj] = useState({
    course_code: '',
    subject_name: '',
    year_level: '1',
    semester: '1',
  });
  const [newTagName, setNewTagName] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const reportParams = reportFilter !== 'all' ? { status: reportFilter } : {};
      const [statsRes, repRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/reports', { params: reportParams }),
      ]);
      setStats(statsRes.data.stats);
      setReports(repRes.data.reports || []);
      setReportCounts(
        repRes.data.counts || { open: 0, resolved: 0, dismissed: 0, total: 0 }
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to load analytics and reports.',
      });
    } finally {
      setLoading(false);
    }
  }, [reportFilter]);

  useEffect(() => {
    loadAll();
    const onRefresh = () => loadAll();
    window.addEventListener('edushare:refresh', onRefresh);
    return () => window.removeEventListener('edushare:refresh', onRefresh);
  }, [loadAll]);

  const handleReportAction = async (reportId, status, takedownResource = false) => {
    setBusyId(reportId);
    setFeedback(null);
    try {
      const { data } = await api.patch(`/admin/reports/${reportId}/status`, {
        status,
        takedown_resource: takedownResource,
      });
      setFeedback({ type: 'success', text: data.message });
      await loadAll();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to update report.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const { data } = await api.post('/subjects', {
        course_code: newSubj.course_code,
        subject_name: newSubj.subject_name,
        year_level: Number(newSubj.year_level),
        semester: Number(newSubj.semester),
      });
      setFeedback({
        type: 'success',
        text: `Added subject ${data.subject.course_code} — ${data.subject.subject_name}.`,
      });
      setNewSubj({ course_code: '', subject_name: '', year_level: '1', semester: '1' });
      setActiveModal(null);
      await loadAll();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to add subject.',
      });
    }
  };

  const handleAddTag = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const { data } = await api.post('/tags', { tag_name: newTagName });
      setFeedback({ type: 'success', text: `Added IT topic tag #${data.tag.tag_name}.` });
      setNewTagName('');
      setActiveModal(null);
      await loadAll();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to add tag.',
      });
    }
  };

  const maxYearCount = Math.max(
    1,
    ...(stats?.byYearLevel?.map((y) => y.count) || [1])
  );

  return (
    <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6 overflow-x-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-teal-700 shrink-0" />
            SDG 4 Impact Analytics &amp; Reports
          </h1>
        </div>

        {/* Desktop Header Actions (Mobile uses the + Speed-Dial FAB) */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModal('subject')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Add Subject
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('tag')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Tag className="w-3.5 h-3.5 text-purple-700" />
            Add Topic Tag
          </button>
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

      {/* KPI Metrics Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Verified Users
            <Users className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {(stats?.activeStudents || 0) + (stats?.instructors || 0)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {stats?.activeStudents || 0} students · {stats?.instructors || 0} faculty
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Live Resources
            <FileText className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {stats?.approvedResources || 0}
          </p>
          <p className="text-[11px] text-amber-700 mt-0.5">
            {stats?.pendingResources || 0} pending review
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-blue-700">
            Faculty Verified
            <Award className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {stats?.verifiedRatePercent || 0}%
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {stats?.verifiedResources || 0} verified guides
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Offline Downloads
            <Download className="w-4 h-4 text-teal-700" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {stats?.totalDownloads || 0}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">SDG 4 accessible study</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Peer Upvotes
            <ThumbsUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {stats?.totalUpvotes || 0}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Community quality signals</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-rose-700">
            Open Reports
            <Flag className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {stats?.openReports || 0}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Copyright &amp; accuracy</p>
        </div>
      </section>

      {/* Curriculum Coverage + Top Resources */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
        <div className="min-w-0 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Approved Resources by BSIT Year Level
          </h2>
          <div className="space-y-3">
            {(stats?.byYearLevel || []).map((row) => {
              const pct = Math.round((row.count / maxYearCount) * 100);
              return (
                <div key={row.year} className="space-y-1">
                  <div className="flex justify-between gap-2 text-xs font-semibold text-slate-700">
                    <span>Year {row.year} BSIT</span>
                    <span className="shrink-0">{row.count} resources</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-all"
                      style={{ width: `${Math.max(pct, row.count > 0 ? 8 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            Top Downloaded BSIT Study Materials
          </h2>
          <div className="divide-y divide-slate-100">
            {(stats?.topResources || []).map((item, idx) => (
              <div key={item.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                    <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-800 text-[11px] font-bold">
                      {item.course_code}
                    </span>
                    {item.is_verified_instructor && (
                      <Award className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 shrink-0">
                    <span className="inline-flex items-center gap-1">
                      <Download className="w-3.5 h-3.5 text-teal-700" />
                      {item.download_count}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />
                      {item.upvote_count}
                    </span>
                  </div>
                </div>
                <p className="text-sm font-semibold text-slate-800 leading-snug line-clamp-2">
                  {item.title}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Flagged Content / Copyright Reports Queue */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              Flagged Copyright &amp; Accuracy Reports
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {[
              { key: 'open', label: `Open (${reportCounts.open})` },
              { key: 'resolved', label: `Resolved (${reportCounts.resolved})` },
              { key: 'dismissed', label: `Dismissed (${reportCounts.dismissed})` },
              { key: 'all', label: `All (${reportCounts.total})` },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setReportFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  reportFilter === tab.key
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {reports.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            No reports match this filter.
          </p>
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border uppercase ${
                        REASON_BADGE[rep.reason] || REASON_BADGE.spam
                      }`}
                    >
                      {rep.reason}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
                        REPORT_STATUS_BADGE[rep.status] || REPORT_STATUS_BADGE.open
                      }`}
                    >
                      {rep.status}
                    </span>
                    <span className="text-xs font-semibold text-teal-800">
                      [{rep.resource?.subject?.course_code}] {rep.resource?.title}
                    </span>
                  </div>
                  <p className="text-sm text-slate-800">{rep.details}</p>
                  <p className="text-xs text-slate-500">
                    Reported by <strong>{rep.reporter?.full_name}</strong> ({rep.reporter?.student_no}) ·{' '}
                    Resource status: <strong className="capitalize">{rep.resource?.status}</strong>
                  </p>
                </div>

                {rep.status === 'open' && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      disabled={busyId === rep.id}
                      onClick={() => handleReportAction(rep.id, 'resolved', true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Resolve &amp; Takedown
                    </button>
                    <button
                      disabled={busyId === rep.id}
                      onClick={() => handleReportAction(rep.id, 'resolved', false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Resolve Only
                    </button>
                    <button
                      disabled={busyId === rep.id}
                      onClick={() => handleReportAction(rep.id, 'dismissed', false)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add BCP BSIT Subject Modal */}
      {activeModal === 'subject' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-teal-700" />
                Add BCP BSIT Subject
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddSubject} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Course Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. IT401"
                  value={newSubj.course_code}
                  onChange={(e) => setNewSubj((p) => ({ ...p, course_code: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Year Level
                  </label>
                  <select
                    value={newSubj.year_level}
                    onChange={(e) => setNewSubj((p) => ({ ...p, year_level: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Semester
                  </label>
                  <select
                    value={newSubj.semester}
                    onChange={(e) => setNewSubj((p) => ({ ...p, semester: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    <option value="1">1st Semester</option>
                    <option value="2">2nd Semester</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Subject Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cloud Computing & DevOps"
                  value={newSubj.subject_name}
                  onChange={(e) => setNewSubj((p) => ({ ...p, subject_name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Save Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add General IT Topic Tag Modal */}
      {activeModal === 'tag' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Tag className="w-4 h-4 text-purple-700" />
                Add General IT Topic Tag
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddTag} className="p-5 space-y-4">
              <p className="text-xs text-slate-500">
                Tags enable cross-subject discovery across 1st–4th Year BSIT courses.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Topic Tag Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Docker & Containers"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Save Tag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
