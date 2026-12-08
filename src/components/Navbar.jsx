import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ShieldCheck,
  Users,
  LogOut,
  LayoutDashboard,
  FileCheck2,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_STYLES = {
  admin: 'bg-purple-100 text-purple-800 border-purple-200',
  instructor: 'bg-blue-100 text-blue-800 border-blue-200',
  student: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const STATUS_STYLES = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = (path) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'bg-teal-50 text-teal-800'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to={user ? '/dashboard' : '/login'} className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-bold text-slate-900 tracking-tight text-lg block">
                EduShare
              </span>
              <span className="text-[11px] font-medium text-teal-700 uppercase tracking-wider block">
                BCP BSIT Repository
              </span>
            </div>
          </Link>

          {user && (
            <nav className="hidden md:flex items-center gap-1">
              <Link to="/dashboard" className={navLinkClass('/dashboard')}>
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              {user.role === 'admin' && user.status === 'active' && (
                <>
                  <Link to="/admin/users" className={navLinkClass('/admin/users')}>
                    <Users className="w-4 h-4" />
                    Account Approvals
                  </Link>
                  <Link to="/admin/moderation" className={navLinkClass('/admin/moderation')}>
                    <FileCheck2 className="w-4 h-4" />
                    Moderation Queue
                  </Link>
                  <Link to="/admin/analytics" className={navLinkClass('/admin/analytics')}>
                    <BarChart3 className="w-4 h-4" />
                    Analytics &amp; Reports
                  </Link>
                </>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden sm:flex items-center gap-2 text-right">
                <div>
                  <p className="text-sm font-semibold text-slate-800 leading-none">
                    {user.full_name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{user.student_no}</p>
                </div>
                <span
                  className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border capitalize ${
                    ROLE_STYLES[user.role] || ROLE_STYLES.student
                  }`}
                >
                  {user.role}
                </span>
                <span
                  className={`px-2 py-0.5 text-xs font-medium rounded-full border capitalize ${
                    STATUS_STYLES[user.status] || STATUS_STYLES.pending
                  }`}
                >
                  {user.status}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-teal-700 text-white hover:bg-teal-800 transition-colors shadow-sm"
              >
                <ShieldCheck className="w-4 h-4" />
                Register (BCP)
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
