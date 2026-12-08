import { useState, useRef, useEffect, useCallback } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Library,
  FolderOpen,
  GraduationCap,
  Award,
  BarChart3,
  Users,
  FileCheck2,
  LogOut,
  ShieldCheck,
  Plus,
  User as UserIcon,
  Tag,
  X,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import UploadResourceModal from './UploadResourceModal';

const ROLE_CONFIG = {
  student: {
    portalLabel: 'BSIT Student Portal',
    shortLabel: 'Student',
    accentBg: 'bg-teal-700',
    fabBg: 'bg-gradient-to-tr from-[#0F2B5B] to-[#00AEEF] hover:brightness-110 shadow-[#0F2B5B]/30',
    badgeClass: 'bg-sky-400/15 text-sky-200 border-sky-400/30',
    desktopNav: [
      { to: '/student/library', label: 'Resource Library', icon: Library },
      { to: '/student/submissions', label: 'My Submissions', icon: FolderOpen },
      { to: '/student/curriculum', label: 'BSIT Curriculum', icon: GraduationCap },
      { to: '/student/account', label: 'Account Settings', icon: UserIcon },
    ],
    mobileLeft: [
      { to: '/student/library', short: 'Library', icon: Library },
      { to: '/student/curriculum', short: 'Subjects', icon: GraduationCap },
    ],
    mobileRight: [
      { to: '/student/submissions', short: 'Uploads', icon: FolderOpen },
      { to: '/student/account', short: 'Account', icon: UserIcon },
    ],
  },
  instructor: {
    portalLabel: 'Faculty Verifier Portal',
    shortLabel: 'Faculty',
    accentBg: 'bg-blue-700',
    fabBg: 'bg-gradient-to-tr from-[#0F2B5B] to-[#0284C7] hover:brightness-110 shadow-[#0F2B5B]/30',
    badgeClass: 'bg-sky-400/20 text-sky-100 border-sky-300/30',
    desktopNav: [
      { to: '/instructor/dashboard', label: 'Faculty Verification', icon: Award },
      { to: '/instructor/library', label: 'Resource Library', icon: Library },
      { to: '/instructor/submissions', label: 'My Published Guides', icon: FolderOpen },
      { to: '/instructor/curriculum', label: 'BSIT Curriculum', icon: GraduationCap },
    ],
    mobileLeft: [
      { to: '/instructor/dashboard', short: 'Verify', icon: Award },
      { to: '/instructor/library', short: 'Library', icon: Library },
    ],
    mobileRight: [
      { to: '/instructor/submissions', short: 'Guides', icon: FolderOpen },
      { to: '/instructor/curriculum', short: 'Subjects', icon: GraduationCap },
    ],
  },
  admin: {
    portalLabel: 'Admin Control Center',
    shortLabel: 'Admin',
    accentBg: 'bg-slate-800',
    fabBg: 'bg-gradient-to-tr from-[#0F2B5B] to-[#00AEEF] hover:brightness-110 shadow-[#0F2B5B]/30',
    badgeClass: 'bg-amber-400/15 text-amber-200 border-amber-400/30',
    desktopNav: [
      { to: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3 },
      { to: '/admin/users', label: 'Account Approvals', icon: Users },
      { to: '/admin/moderation', label: 'Moderation Queue', icon: FileCheck2 },
      { to: '/admin/library', label: 'Public Library', icon: Library },
    ],
    mobileLeft: [
      { to: '/admin/analytics', short: 'Analytics', icon: BarChart3 },
      { to: '/admin/users', short: 'Accounts', icon: Users },
    ],
    mobileRight: [
      { to: '/admin/moderation', short: 'Queue', icon: FileCheck2 },
      { to: '/admin/library', short: 'Library', icon: Library },
    ],
  },
};

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [adminModal, setAdminModal] = useState(null); // 'subject' | 'tag' | null
  const [subjects, setSubjects] = useState([]);
  const [tags, setTags] = useState([]);
  const [toast, setToast] = useState(null);

  const [newSubj, setNewSubj] = useState({
    course_code: '',
    subject_name: '',
    year_level: '1',
    semester: '1',
  });
  const [newTagName, setNewTagName] = useState('');

  const profileRef = useRef(null);

  const loadCatalog = useCallback(async () => {
    try {
      const [sRes, tRes] = await Promise.all([api.get('/subjects'), api.get('/tags')]);
      setSubjects(sRes.data.subjects || []);
      setTags(tRes.data.tags || []);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    if (user) loadCatalog();
  }, [user, loadCatalog]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  if (!user) return children;

  const config = ROLE_CONFIG[user.role] || ROLE_CONFIG.student;
  const initials = (user.full_name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const showToast = (text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleLogout = () => {
    setProfileMenuOpen(false);
    logout();
    navigate('/login');
  };

  const isAdminNoPlus =
    user.role === 'admin' &&
    (location.pathname === '/admin/users' || location.pathname === '/admin/moderation');
  const isAdminLibrary = user.role === 'admin' && location.pathname === '/admin/library';

  const handleCenterPlusClick = () => {
    if (user.role === 'admin') {
      if (isAdminLibrary) {
        setUploadModalOpen(true);
      } else {
        setAdminMenuOpen((v) => !v);
      }
      return;
    }
    if (user.status !== 'active') {
      showToast('Account must be approved by an Admin before uploading.', 'error');
      return;
    }
    setUploadModalOpen(true);
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/subjects', {
        course_code: newSubj.course_code,
        subject_name: newSubj.subject_name,
        year_level: Number(newSubj.year_level),
        semester: Number(newSubj.semester),
      });
      setNewSubj({ course_code: '', subject_name: '', year_level: '1', semester: '1' });
      setAdminModal(null);
      await loadCatalog();
      window.dispatchEvent(new CustomEvent('edushare:refresh'));
      showToast(`Added ${data.subject.course_code} — ${data.subject.subject_name}.`);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to add subject.', 'error');
    }
  };

  const handleAddTag = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/tags', { tag_name: newTagName });
      setNewTagName('');
      setAdminModal(null);
      await loadCatalog();
      window.dispatchEvent(new CustomEvent('edushare:refresh'));
      showToast(`Added IT topic tag #${data.tag.tag_name}.`);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to add tag.', 'error');
    }
  };

  const renderMobileTab = (item) => {
    const Icon = item.icon;
    if (item.action === 'account') {
      return (
        <button
          key="account"
          type="button"
          onClick={() => setProfileMenuOpen((v) => !v)}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[11px] font-semibold transition-all duration-200 cursor-pointer ${
            profileMenuOpen ? 'text-teal-700 bg-teal-50' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">{item.short}</span>
        </button>
      );
    }

    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={() => setAdminMenuOpen(false)}
        className={({ isActive }) =>
          `flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[11px] font-semibold transition-all duration-200 ${
            isActive
              ? 'text-teal-700 bg-teal-50'
              : 'text-slate-500 hover:text-slate-900'
          }`
        }
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className="truncate max-w-full">{item.short}</span>
      </NavLink>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-x-hidden">
      {/* Desktop Fixed Sidebar (lg and up only) */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 fixed inset-y-0 left-0 z-30 bg-[#0A1E44] text-slate-100">
        <div className="px-5 py-4 border-b border-white/10 flex items-center gap-3">
          <img
            src="/edushare-icon.png"
            alt="EduShare Logo"
            className="w-11 h-11 object-contain shrink-0 drop-shadow-[0_0_8px_rgba(255,255,255,0.28)]"
          />
          <div className="leading-tight">
            <span className="font-extrabold tracking-tight text-lg block">
              <span className="text-white">Edu</span>
              <span className="text-[#00AEEF]">Share</span>
            </span>
            <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider block">
              BCP BSIT
            </span>
          </div>
        </div>

        <div className="px-4 pt-4 pb-2">
          <div
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${config.badgeClass}`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{config.portalLabel}</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {config.desktopNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{user.full_name}</p>
              <p className="text-xs text-slate-400 truncate">
                {user.student_no} · <span className="capitalize">{user.status}</span>
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-rose-600/90 text-slate-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Sticky Top Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/edushare-icon.png"
              alt="EduShare Logo"
              className="w-10 h-10 object-contain shrink-0"
            />
            <div className="leading-tight min-w-0">
              <span className="font-extrabold text-sm block truncate">
                <span className="text-[#0F2B5B]">Edu</span>
                <span className="text-[#00AEEF]">Share</span>
              </span>
              <span className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider block">
                {config.shortLabel} Portal
              </span>
            </div>
          </div>

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              aria-label="Account menu"
              className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
            >
              {initials}
            </button>

            <div
              className={`absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 p-3.5 origin-top-right transition-all duration-200 ease-out ${
                profileMenuOpen
                  ? 'opacity-100 scale-100 pointer-events-auto'
                  : 'opacity-0 scale-95 pointer-events-none'
              }`}
            >
              <div className="pb-3 border-b border-slate-100">
                <p className="text-sm font-bold text-slate-900 truncate">{user.full_name}</p>
                <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-mono font-semibold">
                    {user.student_no}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold capitalize">
                    {user.status}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2.5 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </header>

        {/* Global Floating Toast */}
        {toast && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold border bg-white text-slate-900 border-slate-200 max-w-[90vw] text-center">
            <span className={toast.type === 'error' ? 'text-rose-700' : 'text-teal-800'}>
              {toast.text}
            </span>
          </div>
        )}

        {/* Page Content */}
        <div className="flex-1 pb-24 lg:pb-6">{children}</div>

        {/* Admin Center Speed-Dial Backdrop & Centered Menu (Mobile) */}
        {user.role === 'admin' && adminMenuOpen && (
          <div
            className="lg:hidden fixed inset-0 z-30 bg-slate-900/25 backdrop-blur-[1px]"
            onClick={() => setAdminMenuOpen(false)}
          />
        )}

        {user.role === 'admin' && (
          <div
            className={`lg:hidden fixed bottom-22 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2 transition-all duration-200 ease-out origin-bottom ${
              adminMenuOpen
                ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
                : 'opacity-0 translate-y-3 scale-95 pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setAdminMenuOpen(false);
                setAdminModal('subject');
              }}
              className="inline-flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-full bg-white hover:bg-teal-50 text-slate-800 border border-slate-200 shadow-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center">
                <BookOpen className="w-3.5 h-3.5" />
              </span>
              Add BCP BSIT Subject
            </button>
            <button
              type="button"
              onClick={() => {
                setAdminMenuOpen(false);
                setAdminModal('tag');
              }}
              className="inline-flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-full bg-white hover:bg-teal-50 text-slate-800 border border-slate-200 shadow-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center">
                <Tag className="w-3.5 h-3.5" />
              </span>
              Add General IT Topic Tag
            </button>
          </div>
        )}

        {/* Mobile Bottom Navigation Bar (Route-Aware Center + Button) */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-2 pt-1.5 pb-2 shadow-[0_-6px_20px_rgba(15,23,42,0.08)]">
          <div
            className={`grid items-end gap-1 max-w-md mx-auto ${
              isAdminNoPlus ? 'grid-cols-4' : 'grid-cols-5'
            }`}
          >
            {config.mobileLeft.map(renderMobileTab)}

            {!isAdminNoPlus && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleCenterPlusClick}
                  aria-label={
                    user.role === 'admin' && !isAdminLibrary
                      ? 'Add Subject or Topic Tag'
                      : user.role === 'instructor'
                      ? 'Direct-Publish Guide'
                      : 'Upload Resource'
                  }
                  className={`-mt-7 w-14 h-14 rounded-full ${config.fabBg} text-white ring-4 ring-slate-50 shadow-lg flex items-center justify-center active:scale-95 transition-all duration-200 cursor-pointer`}
                >
                  <Plus
                    className={`w-7 h-7 transition-transform duration-200 ${
                      adminMenuOpen ? 'rotate-45' : 'rotate-0'
                    }`}
                  />
                </button>
              </div>
            )}

            {config.mobileRight.map(renderMobileTab)}
          </div>
        </nav>
      </div>

      {/* Global Upload Modal triggered from Mobile Center (+) Button */}
      <UploadResourceModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        subjects={subjects}
        tags={tags}
        onUploaded={(data) => {
          window.dispatchEvent(new CustomEvent('edushare:refresh'));
          showToast(data.message);
        }}
      />

      {/* Global Admin Add Subject Modal */}
      {adminModal === 'subject' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-teal-700" />
                Add BCP BSIT Subject
              </h2>
              <button
                type="button"
                onClick={() => setAdminModal(null)}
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
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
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
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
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
                  onClick={() => setAdminModal(null)}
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

      {/* Global Admin Add Topic Tag Modal */}
      {adminModal === 'tag' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Tag className="w-4 h-4 text-purple-700" />
                Add General IT Topic Tag
              </h2>
              <button
                type="button"
                onClick={() => setAdminModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddTag} className="p-5 space-y-4">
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
                  onClick={() => setAdminModal(null)}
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
    </div>
  );
}
