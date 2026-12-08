import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  UserPlus,
  Upload,
  FileCheck2,
  AlertCircle,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    student_no: '',
    full_name: '',
    email: '',
    year_level: '1',
    password: '',
    confirmPassword: '',
  });
  const [proofFile, setProofFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Proof file must be 5 MB or smaller.');
      return;
    }
    setError('');
    setProofFile(file);
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (!proofFile) {
      setError('Please upload your BCP Enrollment Form or Student ID proof.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('student_no', form.student_no.trim());
      formData.append('full_name', form.full_name.trim());
      formData.append('email', form.email.trim());
      formData.append('year_level', form.year_level);
      formData.append('password', form.password);
      formData.append('proof', proofFile);

      await register(formData);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-10">
        <div className="flex items-center gap-3.5 mb-4">
          <img
            src="/edushare-icon.png"
            alt="EduShare Logo"
            className="w-14 h-14 object-contain shrink-0"
          />
          <div>
            <div className="flex items-center gap-1.5 text-teal-700 font-semibold text-xs">
              <UserPlus className="w-3.5 h-3.5" />
              BCP BSIT Student Verification
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Create your <span className="text-[#0F2B5B]">Edu</span>
              <span className="text-[#00AEEF]">Share</span> account
            </h1>
          </div>
        </div>
        <p className="text-sm text-slate-500 mt-1">
          Registration is restricted to Bestlink College of the Philippines BSIT students.
          An Admin will verify your enrollment proof before upload privileges are unlocked.
        </p>

        <div className="mt-4 p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-teal-700" />
          <span>
            New accounts start in <strong>Pending</strong> status until your BCP Student ID
            or Certificate of Registration (COR) is approved by a moderator.
          </span>
        </div>

        {error && (
          <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                BCP Student Number
              </label>
              <input
                type="text"
                name="student_no"
                required
                value={form.student_no}
                onChange={handleChange}
                placeholder="e.g. 2024-10452"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Year Level (BSIT)
              </label>
              <select
                name="year_level"
                value={form.year_level}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              >
                <option value="1">1st Year BSIT</option>
                <option value="2">2nd Year BSIT</option>
                <option value="3">3rd Year BSIT</option>
                <option value="4">4th Year BSIT</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                name="full_name"
                required
                value={form.full_name}
                onChange={handleChange}
                placeholder="Juan Dela Cruz"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="juan.delacruz@bcp.edu.ph"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Password (min. 8 chars)
              </label>
              <input
                type="password"
                name="password"
                required
                minLength={8}
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                required
                minLength={8}
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>
          </div>

          {/* Proof Upload */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              BCP Enrollment Proof / Student ID (JPG, PNG, WEBP, or PDF · Max 5 MB)
            </label>
            <label className="flex flex-col items-center justify-center w-full p-5 border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-xl bg-slate-50 hover:bg-teal-50/30 transition-colors cursor-pointer">
              {proofFile ? (
                <div className="flex flex-col items-center text-center">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Proof preview"
                      className="max-h-36 rounded-lg border border-slate-200 mb-2 object-contain"
                    />
                  ) : (
                    <FileCheck2 className="w-8 h-8 text-teal-700 mb-2" />
                  )}
                  <span className="text-sm font-semibold text-slate-800">{proofFile.name}</span>
                  <span className="text-xs text-slate-500 mt-0.5">
                    {(proofFile.size / 1024).toFixed(1)} KB · Click to replace
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center">
                  <Upload className="w-7 h-7 text-slate-400 mb-2" />
                  <span className="text-sm font-medium text-slate-700">
                    Click to upload your BCP ID or Enrollment Form
                  </span>
                  <span className="text-xs text-slate-500 mt-0.5">
                    Used strictly for cross-school student verification
                  </span>
                </div>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer"
          >
            {submitting ? 'Submitting Registration...' : 'Submit Registration for Approval'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-sm text-slate-600 mt-6 text-center">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-teal-700 hover:text-teal-800">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
