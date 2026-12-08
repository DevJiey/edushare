import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  XCircle,
  BookOpen,
  Tag,
  Upload,
  RefreshCw,
  Award,
  FileText,
  ExternalLink,
  Search,
  ThumbsUp,
  Download,
  Filter,
  RotateCcw,
  Flag,
  Library,
  FolderOpen,
  GraduationCap,
  Plus,
} from 'lucide-react';
import api, { API_ORIGIN, getFileUrl } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import UploadResourceModal from '../components/UploadResourceModal';
import ReportResourceModal from '../components/ReportResourceModal';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
};

export default function DashboardPage({ section = 'library' }) {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [subjects, setSubjects] = useState([]);
  const [tags, setTags] = useState([]);
  const [approvedResources, setApprovedResources] = useState([]);
  const [myResources, setMyResources] = useState([]);
  const [curriculumYearFilter, setCurriculumYearFilter] = useState('all');

  // Hybrid Search & Filter state (initialized from URL params if jumped from Curriculum)
  const [searchQuery, setSearchQuery] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterSubject, setFilterSubject] = useState(() => searchParams.get('subject') || '');
  const [filterTag, setFilterTag] = useState(() => searchParams.get('tag') || '');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('default');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const [bannerMsg, setBannerMsg] = useState(null);
  const [upvotingId, setUpvotingId] = useState(null);
  const [verifyingId, setVerifyingId] = useState(null);

  useEffect(() => {
    const subjParam = searchParams.get('subject');
    const tagParam = searchParams.get('tag');
    if (subjParam) setFilterSubject(subjParam);
    if (tagParam) setFilterTag(tagParam);
  }, [searchParams]);

  const loadMetadataAndMine = useCallback(async () => {
    try {
      const [subjRes, tagRes, mineRes] = await Promise.all([
        api.get('/subjects'),
        api.get('/tags'),
        api.get('/resources/mine'),
      ]);
      setSubjects(subjRes.data.subjects || []);
      setTags(tagRes.data.tags || []);
      setMyResources(mineRes.data.resources || []);
    } catch (err) {
      console.error('Failed to load subjects/tags/submissions:', err);
    }
  }, []);

  const loadLibrary = useCallback(async () => {
    setLoadingLibrary(true);
    try {
      const params = {};
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (filterYear) params.year_level = filterYear;
      if (filterSubject) params.subject_id = filterSubject;
      if (filterTag) params.tag_id = filterTag;
      if (verifiedOnly) params.verified_only = 'true';
      if (sortBy !== 'default') params.sort = sortBy;

      const { data } = await api.get('/resources', { params });
      setApprovedResources(data.resources || []);
    } catch (err) {
      console.error('Failed to load library:', err);
    } finally {
      setLoadingLibrary(false);
    }
  }, [searchQuery, filterYear, filterSubject, filterTag, verifiedOnly, sortBy]);

  useEffect(() => {
    loadMetadataAndMine();
  }, [loadMetadataAndMine]);

  useEffect(() => {
    const onRefresh = () => {
      loadMetadataAndMine();
      loadLibrary();
    };
    window.addEventListener('edushare:refresh', onRefresh);
    return () => window.removeEventListener('edushare:refresh', onRefresh);
  }, [loadMetadataAndMine, loadLibrary]);

  useEffect(() => {
    if (section !== 'library') return;
    const t = setTimeout(loadLibrary, 150);
    return () => clearTimeout(t);
  }, [loadLibrary, section]);

  const handleRefreshStatus = async () => {
    setRefreshing(true);
    await refreshUser();
    await Promise.all([loadMetadataAndMine(), loadLibrary()]);
    setRefreshing(false);
  };

  const rolePrefix =
    user?.role === 'instructor'
      ? '/instructor'
      : user?.role === 'admin'
      ? '/admin'
      : '/student';

  const handleUploaded = async (data) => {
    setBannerMsg({
      type: data.resource?.status === 'approved' ? 'success' : 'pending',
      text: data.message,
    });
    await Promise.all([loadMetadataAndMine(), loadLibrary()]);
    if (data.resource?.status !== 'approved' && user?.role !== 'admin') {
      navigate(`${rolePrefix}/submissions`);
    }
  };

  const handleUpvote = async (resourceId) => {
    if (user?.status !== 'active') {
      setBannerMsg({
        type: 'pending',
        text: 'Your account must be approved by an Admin before you can upvote resources.',
      });
      return;
    }
    setUpvotingId(resourceId);
    try {
      const { data } = await api.post(`/resources/${resourceId}/upvote`);
      setApprovedResources((prev) =>
        prev.map((item) =>
          item.id === resourceId
            ? {
                ...item,
                upvote_count: data.upvote_count,
                user_upvoted: data.upvoted,
              }
            : item
        )
      );
    } catch (err) {
      setBannerMsg({
        type: 'pending',
        text: err.response?.data?.error || 'Could not update upvote.',
      });
    } finally {
      setUpvotingId(null);
    }
  };

  const handleToggleInstructorVerify = async (resourceId) => {
    setVerifyingId(resourceId);
    try {
      const { data } = await api.patch(`/resources/${resourceId}/verify`);
      setApprovedResources((prev) =>
        prev.map((item) =>
          item.id === resourceId
            ? {
                ...item,
                is_verified_instructor: data.resource.is_verified_instructor,
                verified_by: data.resource.verified_by,
                verifier: data.resource.verifier,
              }
            : item
        )
      );
      setBannerMsg({ type: 'success', text: data.message });
    } catch (err) {
      setBannerMsg({
        type: 'pending',
        text: err.response?.data?.error || 'Could not toggle verification badge.',
      });
    } finally {
      setVerifyingId(null);
    }
  };

  const handleOfflineDownload = (resource) => {
    const downloadUrl = `${API_ORIGIN}/api/resources/${resource.id}/download`;
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', '');
    document.body.appendChild(link);
    link.click();
    link.remove();

    setApprovedResources((prev) =>
      prev.map((item) =>
        item.id === resource.id
          ? { ...item, download_count: (item.download_count || 0) + 1 }
          : item
      )
    );
  };

  const activeDropdownCount =
    (filterYear ? 1 : 0) +
    (filterSubject ? 1 : 0) +
    (filterTag ? 1 : 0) +
    (sortBy !== 'default' ? 1 : 0);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || activeDropdownCount > 0 || verifiedOnly;

  const clearFilters = () => {
    setSearchQuery('');
    setFilterYear('');
    setFilterSubject('');
    setFilterTag('');
    setVerifiedOnly(false);
    setSortBy('default');
  };

  const subjectsForFilterDropdown = filterYear
    ? subjects.filter((s) => String(s.year_level) === filterYear)
    : subjects;

  const filteredCurriculumSubjects =
    curriculumYearFilter === 'all'
      ? subjects
      : subjects.filter((s) => String(s.year_level) === curriculumYearFilter);

  const canUpload = user?.status === 'active';

  const pageMeta = {
    library: {
      icon: Library,
      title: 'BSIT Resource Library',
      subtitle:
        'Search curriculum-aligned reviewers by BCP subject or IT topic tag and download lightweight files for offline study.',
    },
    submissions: {
      icon: FolderOpen,
      title: user?.role === 'instructor' ? 'My Published Guides' : 'My Submissions',
      subtitle:
        user?.role === 'instructor'
          ? 'Official study guides you have direct-published to the EduShare library.'
          : 'Track the moderation status of your uploaded reviewers, cheatsheets, and code templates.',
    },
    curriculum: {
      icon: GraduationCap,
      title: 'BCP BSIT Curriculum & IT Tags',
      subtitle:
        'Select any 1st–4th Year BCP BSIT subject or cross-cutting IT topic tag to filter matching study materials.',
    },
  }[section];

  const HeaderIcon = pageMeta.icon;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Pending / Rejected Account Banners */}
      {user?.status === 'pending' && (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Clock className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-amber-900">Account Pending Admin Verification</h2>
              <p className="text-sm text-amber-800 mt-1">
                Your BCP enrollment/ID proof is under review. You can browse and download
                approved materials, but <strong>uploads and upvotes are locked</strong> until approved.
              </p>
            </div>
          </div>
          <button
            onClick={handleRefreshStatus}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Check Status
          </button>
        </div>
      )}

      {user?.status === 'rejected' && (
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
          <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-rose-900">Account Verification Rejected</h2>
            <p className="text-sm text-rose-800 mt-1">
              Your submitted BCP enrollment proof could not be verified. Please contact the
              BSIT department moderator to resolve your registration.
            </p>
          </div>
        </div>
      )}

      {/* Action Feedback Banner */}
      {bannerMsg && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            bannerMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {bannerMsg.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            ) : (
              <Clock className="w-5 h-5 shrink-0 text-amber-600" />
            )}
            <span>{bannerMsg.text}</span>
          </div>
          <button
            onClick={() => setBannerMsg(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Clean Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <HeaderIcon className="w-6 h-6 text-teal-700 shrink-0" />
            {pageMeta.title}
          </h1>
        </div>

        <button
          disabled={!canUpload}
          onClick={() => setUploadModalOpen(true)}
          title={
            canUpload
              ? 'Upload a reviewer, cheatsheet, or code snippet'
              : 'Account must be approved by Admin before uploading'
          }
          className="hidden sm:inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Upload className="w-4 h-4" />
          {user?.role === 'instructor' ? 'Direct-Publish Guide' : 'Upload Resource'}
        </button>
      </div>

      {/* SECTION 1: Hybrid Search & Approved Library */}
      {section === 'library' && (
        <section className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-sm space-y-2.5">
            {/* Row 1: Compact Search + Action Pills */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, course code, or tag..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  className={`md:hidden flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    mobileFiltersOpen || activeDropdownCount > 0
                      ? 'bg-teal-50 text-teal-800 border-teal-300'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  Filters
                  {activeDropdownCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-teal-700 text-white text-[10px]">
                      {activeDropdownCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setVerifiedOnly((v) => !v)}
                  className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                    verifiedOnly
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50 hover:border-blue-300'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  Verified
                </button>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    title="Reset all filters"
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Smooth Collapsible 2-col Grid on Mobile, Always-Visible 4-col Grid on Desktop */}
            <div
              className={`grid transition-all duration-300 ease-out md:grid-rows-[1fr] md:opacity-100 ${
                mobileFiltersOpen
                  ? 'grid-rows-[1fr] opacity-100 pt-1'
                  : 'grid-rows-[0fr] opacity-0 md:pt-1'
              }`}
            >
              <div className="overflow-hidden">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <select
                    value={filterYear}
                    onChange={(e) => {
                      setFilterYear(e.target.value);
                      setFilterSubject('');
                    }}
                    className="w-full px-2.5 py-1.5 sm:py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 truncate"
                  >
                    <option value="">All Years</option>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>

                  <select
                    value={filterSubject}
                    onChange={(e) => setFilterSubject(e.target.value)}
                    className="w-full px-2.5 py-1.5 sm:py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 truncate"
                  >
                    <option value="">All Subjects</option>
                    {subjectsForFilterDropdown.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.course_code} — {s.subject_name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterTag}
                    onChange={(e) => setFilterTag(e.target.value)}
                    className="w-full px-2.5 py-1.5 sm:py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 truncate"
                  >
                    <option value="">All IT Tags</option>
                    {tags.map((t) => (
                      <option key={t.id} value={t.id}>
                        #{t.tag_name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full px-2.5 py-1.5 sm:py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 truncate"
                  >
                    <option value="default">Sort: Verified</option>
                    <option value="popular">Sort: Upvoted</option>
                    <option value="downloads">Sort: Downloads</option>
                    <option value="newest">Sort: Newest</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs font-semibold text-slate-500">
            Showing {approvedResources.length} approved study{' '}
            {approvedResources.length === 1 ? 'material' : 'materials'}
          </p>

          {loadingLibrary ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              Searching EduShare library...
            </div>
          ) : approvedResources.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <FileText className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-800">
                {hasActiveFilters
                  ? 'No resources match your current filters'
                  : 'No approved resources yet'}
              </p>
              <p className="text-sm text-slate-500">
                Try clearing a filter or searching with another IT topic tag.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {approvedResources.map((res) => (
                <div
                  key={res.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-teal-300 transition-colors p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFilterSubject(String(res.subject_id))}
                        className="px-2.5 py-0.5 rounded-md bg-teal-100 hover:bg-teal-200 text-teal-800 text-xs font-bold cursor-pointer"
                      >
                        {res.subject?.course_code}
                      </button>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">
                        Year {res.subject?.year_level}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium capitalize">
                        {res.resource_type.replace('_', ' ')}
                      </span>
                      {res.is_verified_instructor && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 text-xs font-semibold">
                          <Award className="w-3.5 h-3.5" />
                          Verified by Instructor
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {res.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {res.subject?.subject_name} · By{' '}
                        <strong className="text-slate-700">{res.uploader?.full_name}</strong>
                      </p>
                    </div>

                    <p className="text-sm text-slate-600 line-clamp-3">{res.description}</p>

                    {res.resource_tags?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {res.resource_tags.map(({ tag }) => (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => setFilterTag(String(tag.id))}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                              filterTag === String(tag.id)
                                ? 'bg-teal-700 text-white'
                                : 'bg-slate-100 hover:bg-teal-50 text-slate-600 hover:text-teal-800'
                            }`}
                          >
                            #{tag.tag_name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={upvotingId === res.id}
                        onClick={() => handleUpvote(res.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          res.user_upvoted
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400 hover:text-emerald-700'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>{res.upvote_count ?? res._count?.upvotes ?? 0}</span>
                      </button>

                      {user?.role === 'instructor' && user?.status === 'active' && (
                        <button
                          type="button"
                          disabled={verifyingId === res.id}
                          onClick={() => handleToggleInstructorVerify(res.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            res.is_verified_instructor
                              ? 'bg-blue-50 text-blue-800 border-blue-300 hover:bg-blue-100'
                              : 'bg-white text-blue-700 border-blue-200 hover:bg-blue-50'
                          }`}
                        >
                          <Award className="w-3.5 h-3.5" />
                          {res.is_verified_instructor ? 'Revoke' : 'Verify'}
                        </button>
                      )}

                      {user?.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => setReportTarget(res)}
                          title="Flag copyright or inaccuracy"
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={getFileUrl(res.file_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Preview
                      </a>
                      <button
                        type="button"
                        onClick={() => handleOfflineDownload(res)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow-xs cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download ({res.download_count || 0})
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: My Submissions */}
      {section === 'submissions' && (
        <section className="space-y-3">
          {myResources.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <Upload className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-800">
                You have not uploaded any resources yet
              </p>
              <p className="text-sm text-slate-500">
                Click the upload button above to share a reviewer, cheatsheet, or code template.
              </p>
            </div>
          ) : (
            myResources.map((res) => (
              <div
                key={res.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-teal-100 text-teal-800 text-xs font-bold">
                      {res.subject?.course_code}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
                        STATUS_BADGE[res.status] || STATUS_BADGE.pending
                      }`}
                    >
                      {res.status === 'pending' ? 'Pending Admin Approval' : res.status}
                    </span>
                    {res.is_verified_instructor && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold">
                        <Award className="w-3.5 h-3.5" />
                        Verified by Instructor
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{res.title}</h3>
                  <p className="text-xs text-slate-500">
                    {res.subject?.subject_name} · Downloads: {res.download_count || 0} · Uploaded{' '}
                    {new Date(res.created_at).toLocaleString()}
                  </p>
                </div>

                <a
                  href={getFileUrl(res.file_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  View File
                </a>
              </div>
            ))
          )}
        </section>
      )}

      {/* SECTION 3: BCP BSIT Curriculum & Tags */}
      {section === 'curriculum' && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-teal-700" />
                <h2 className="text-base font-bold text-slate-900">
                  BCP BSIT Subjects ({subjects.length})
                </h2>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                {['all', '1', '2', '3', '4'].map((yr) => (
                  <button
                    key={yr}
                    onClick={() => setCurriculumYearFilter(yr)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      curriculumYearFilter === yr
                        ? 'bg-white text-teal-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {yr === 'all' ? 'All Years' : `Year ${yr}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredCurriculumSubjects.map((subj) => (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => navigate(`${rolePrefix}/library?subject=${subj.id}`)}
                  className="text-left p-4 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-teal-100 text-teal-800 text-xs font-bold">
                      {subj.course_code}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      Year {subj.year_level} · Sem {subj.semester}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-800 mt-2 leading-snug">
                    {subj.subject_name}
                  </p>
                </button>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Tag className="w-4 h-4 text-teal-700" />
              <h2 className="text-base font-bold text-slate-900">
                Cross-Cutting IT Topic Tags ({tags.length})
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => navigate(`${rolePrefix}/library?tag=${tag.id}`)}
                  className="px-3 py-1 rounded-full bg-slate-100 hover:bg-teal-100 text-slate-700 hover:text-teal-800 text-xs font-medium border border-slate-200 transition-colors cursor-pointer"
                >
                  #{tag.tag_name}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      <UploadResourceModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        subjects={subjects}
        tags={tags}
        onUploaded={handleUploaded}
      />

      <ReportResourceModal
        resource={reportTarget}
        onClose={() => setReportTarget(null)}
        onReported={(msg) => setBannerMsg({ type: 'success', text: msg })}
      />
    </main>
  );
}
