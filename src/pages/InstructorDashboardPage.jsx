import { useEffect, useState, useCallback } from 'react';
import {
  Award,
  Upload,
  CheckCircle2,
  Clock,
  ExternalLink,
  BookOpen,
  Download,
  Plus,
} from 'lucide-react';
import api, { getFileUrl } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import UploadResourceModal from '../components/UploadResourceModal';

export default function InstructorDashboardPage() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [tags, setTags] = useState([]);
  const [approvedResources, setApprovedResources] = useState([]);
  const [myResources, setMyResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [banner, setBanner] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [subjRes, tagRes, libRes, mineRes] = await Promise.all([
        api.get('/subjects'),
        api.get('/tags'),
        api.get('/resources'),
        api.get('/resources/mine'),
      ]);
      setSubjects(subjRes.data.subjects || []);
      setTags(tagRes.data.tags || []);
      setApprovedResources(libRes.data.resources || []);
      setMyResources(mineRes.data.resources || []);
    } catch (err) {
      console.error('Failed to load instructor dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const onRefresh = () => loadData();
    window.addEventListener('edushare:refresh', onRefresh);
    return () => window.removeEventListener('edushare:refresh', onRefresh);
  }, [loadData]);

  const handleToggleVerify = async (resourceId) => {
    setBusyId(resourceId);
    setBanner(null);
    try {
      const { data } = await api.patch(`/resources/${resourceId}/verify`);
      setBanner({ type: 'success', text: data.message });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.error || 'Failed to update verification badge.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const unverifiedQueue = approvedResources.filter((r) => !r.is_verified_instructor);
  const verifiedList = approvedResources.filter((r) => r.is_verified_instructor);
  const myTotalDownloads = myResources.reduce((sum, r) => sum + (r.download_count || 0), 0);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Faculty Hero Banner */}
      <section className="bg-gradient-to-r from-blue-800 via-blue-700 to-indigo-700 text-white rounded-2xl p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-xs font-semibold">
            <Award className="w-3.5 h-3.5" />
            BSIT Faculty Verifier Portal
          </div>
          <h1 className="text-xl sm:text-2xl font-bold mt-2">Welcome, {user?.full_name}</h1>
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <button
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-800 hover:bg-blue-50 text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Direct-Publish Guide
          </button>
        </div>
      </section>

      {banner && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
            banner.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-blue-50 border-blue-200 text-blue-900'
          }`}
        >
          <span>{banner.text}</span>
          <button
            onClick={() => setBanner(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Faculty Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-amber-700">
            Awaiting Faculty Endorsement
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{unverifiedQueue.length}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Approved student guides</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-blue-700">
            Instructor Verified
            <Award className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{verifiedList.length}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Endorsed in library</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-teal-700">
            My Published Guides
            <BookOpen className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{myResources.length}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Direct-published materials</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-emerald-700">
            Downloads of My Guides
            <Download className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{myTotalDownloads}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Student offline reach</p>
        </div>
      </section>

      {/* Unverified Student Guides Queue */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-blue-700" />
            Student Guides Awaiting Faculty Verification ({unverifiedQueue.length})
          </h2>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 py-6 text-center">Loading guides...</p>
        ) : unverifiedQueue.length === 0 ? (
          <div className="p-8 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-sm text-emerald-800">
            <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-600" />
            All approved student resources in the library are already Instructor-Verified!
          </div>
        ) : (
          <div className="space-y-3">
            {unverifiedQueue.map((res) => (
              <div
                key={res.id}
                className="p-4 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50/50 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-teal-100 text-teal-800 text-xs font-bold">
                      {res.subject?.course_code}
                    </span>
                    <span className="text-xs text-slate-500 capitalize">
                      {res.resource_type.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-slate-500">
                      · By <strong className="text-slate-700">{res.uploader?.full_name}</strong>
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{res.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{res.description}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={getFileUrl(res.file_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Inspect PDF
                  </a>
                  <button
                    disabled={busyId === res.id}
                    onClick={() => handleToggleVerify(res.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold shadow-xs cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5" />
                    Grant Verified Badge
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <UploadResourceModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        subjects={subjects}
        tags={tags}
        onUploaded={async (data) => {
          setBanner({ type: 'success', text: data.message });
          await loadData();
        }}
      />
    </main>
  );
}
