import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await login(identifier, password);
      if (data.user.role === 'admin') {
        navigate('/admin/analytics');
      } else if (data.user.role === 'instructor') {
        navigate('/instructor/dashboard');
      } else {
        navigate('/student/library');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid md:grid-cols-5 bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        {/* Left Branding Panel */}
        <div className="md:col-span-2 bg-gradient-to-br from-[#0A1E44] via-[#0F3B7A] to-[#0284C7] text-white p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3.5 mb-5">
              <img
                src="/edushare-icon.png"
                alt="EduShare Logo"
                className="w-16 h-16 object-contain shrink-0 drop-shadow-[0_0_10px_rgba(255,255,255,0.35)]"
              />
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30 text-[11px] font-semibold">
                  <ShieldCheck className="w-3 h-3" />
                  UN SDG 4
                </div>
                <p className="text-lg font-extrabold tracking-tight mt-0.5">
                  <span className="text-white">Edu</span>
                  <span className="text-sky-300">Share</span>
                </p>
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-snug">
              BSIT Learning Repository
            </h1>
          </div>

          <div className="mt-6 pt-5 border-t border-white/20 space-y-2.5 text-xs text-sky-50">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>Verified BCP BSIT student &amp; faculty access only</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>Instructor-endorsed study guides &amp; peer upvote ranking</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>Lightweight single-click offline downloads for mobile data</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-3 p-6 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-teal-700 font-semibold text-sm mb-2">
            <BookOpen className="w-4 h-4" />
            Welcome Back
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Sign in to EduShare</h2>
          <p className="text-sm text-slate-500 mt-1">
            Use your registered BCP email address or Student Number.
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Email or BCP Student Number
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. juan.delacruz@bcp.edu.ph or 2024-10001"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-sm text-slate-600 mt-6 text-center">
            New BCP BSIT student?{' '}
            <Link to="/register" className="font-semibold text-teal-700 hover:text-teal-800">
              Register with Enrollment Proof
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
