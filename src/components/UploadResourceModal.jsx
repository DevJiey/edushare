import { useState } from 'react';
import {
  X,
  Upload,
  FileCheck2,
  ShieldCheck,
  Clock,
  AlertCircle,
  CheckSquare,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const RESOURCE_TYPES = [
  { value: 'reviewer', label: 'Exam Reviewer / Study Notes' },
  { value: 'cheatsheet', label: 'Quick Cheatsheet' },
  { value: 'code_snippet', label: 'Code Template / Snippet (ZIP/PDF)' },
  { value: 'lab_guide', label: 'Lab Exercise / Debugging Guide' },
  { value: 'oer_guide', label: 'Curated OER Study Guide' },
];

export default function UploadResourceModal({
  isOpen,
  onClose,
  subjects,
  tags,
  onUploaded,
}) {
  const { user } = useAuth();
  const isDirectPublish = user?.role === 'instructor' || user?.role === 'admin';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [resourceType, setResourceType] = useState('reviewer');
  const [selectedTags, setSelectedTags] = useState([]);
  const [file, setFile] = useState(null);
  const [copyrightCertified, setCopyrightCertified] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const toggleTag = (tagId) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;

    const ext = picked.name.toLowerCase().slice(picked.name.lastIndexOf('.'));
    if (!['.pdf', '.docx', '.zip'].includes(ext)) {
      setError('Invalid file type. Only PDF, DOCX, or ZIP files are allowed.');
      return;
    }
    if (picked.size > 15 * 1024 * 1024) {
      setError('File exceeds the 15 MB size limit.');
      return;
    }
    setError('');
    setFile(picked);
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setSubjectId('');
    setResourceType('reviewer');
    setSelectedTags([]);
    setFile(null);
    setCopyrightCertified(false);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!subjectId) {
      setError('Please select a BCP BSIT subject.');
      return;
    }
    if (!file) {
      setError('Please attach a PDF, DOCX, or ZIP file.');
      return;
    }
    if (!copyrightCertified) {
      setError(
        'You must check the Originality / OER Copyright certification before uploading.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('subject_id', subjectId);
      formData.append('resource_type', resourceType);
      formData.append('tag_ids', JSON.stringify(selectedTags));
      formData.append('copyright_certified', 'true');
      formData.append('file', file);

      const { data } = await api.post('/resources', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      resetForm();
      onUploaded?.(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const subjectsByYear = [1, 2, 3, 4].map((yr) => ({
    year: yr,
    items: subjects.filter((s) => s.year_level === yr),
  }));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Upload Learning Resource</h2>
            <p className="text-xs text-slate-500">
              Share reviewers, cheatsheets, or code templates with BCP BSIT peers.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {/* Publishing Mode Notice */}
          {isDirectPublish ? (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-700" />
              <span>
                <strong>Direct-Publish Enabled ({user?.role}):</strong> Your upload bypasses
                the moderation queue and publishes immediately
                {user?.role === 'instructor' ? ' with the Verified by Instructor badge.' : '.'}
              </span>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>
                <strong>Admin Moderation Queue:</strong> Student uploads remain hidden in{' '}
                <code>pending</code> status until reviewed and approved by a moderator.
              </span>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Resource Title *
            </label>
            <input
              type="text"
              required
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. IM101 3NF Database Normalization Complete Reviewer"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                BCP BSIT Subject *
              </label>
              <select
                required
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">Select subject...</option>
                {subjectsByYear.map(
                  (grp) =>
                    grp.items.length > 0 && (
                      <optgroup key={grp.year} label={`Year ${grp.year} BSIT`}>
                        {grp.items.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.course_code} — {s.subject_name}
                          </option>
                        ))}
                      </optgroup>
                    )
                )}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Resource Type *
              </label>
              <select
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {RESOURCE_TYPES.map((rt) => (
                  <option key={rt.value} value={rt.value}>
                    {rt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description / Study Coverage *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe topics covered, exam period (Prelim/Midterm/Finals), or how to use this material..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {/* IT Topic Tags */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              IT Topic Tags (optional — helps cross-batch discovery)
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2.5 rounded-xl border border-slate-200 bg-slate-50">
              {tags.map((tag) => {
                const active = selectedTags.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                    }`}
                  >
                    #{tag.tag_name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* File Picker */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Study File (PDF, DOCX, or ZIP · Max 15 MB) *
            </label>
            <label className="flex flex-col items-center justify-center w-full p-5 border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-xl bg-slate-50 hover:bg-teal-50/30 transition-colors cursor-pointer">
              {file ? (
                <div className="flex flex-col items-center text-center">
                  <FileCheck2 className="w-8 h-8 text-teal-700 mb-1.5" />
                  <span className="text-sm font-semibold text-slate-800">{file.name}</span>
                  <span className="text-xs text-slate-500 mt-0.5">
                    {(file.size / 1024).toFixed(1)} KB · Click to change file
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center">
                  <Upload className="w-7 h-7 text-slate-400 mb-1.5" />
                  <span className="text-sm font-medium text-slate-700">
                    Click to select PDF, DOCX, or ZIP file
                  </span>
                  <span className="text-xs text-slate-500 mt-0.5">
                    Lightweight files recommended for mobile-data offline study
                  </span>
                </div>
              )}
              <input
                type="file"
                accept=".pdf,.docx,.zip,application/pdf,application/zip"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Mandatory Copyright / OER Certification Checkbox */}
          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={copyrightCertified}
              onChange={(e) => setCopyrightCertified(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-teal-700 rounded cursor-pointer"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              <strong className="text-slate-900 inline-flex items-center gap-1">
                <CheckSquare className="w-3.5 h-3.5 text-teal-700" />
                Originality &amp; OER Copyright Certification (Required):
              </strong>{' '}
              I certify that this material is my own student/faculty-authored reviewer,
              code snippet, or an Open Educational Resource (OER), and does not contain
              pirated commercial textbooks or copyrighted exam answer keys.
            </span>
          </label>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-200">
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
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              {submitting
                ? 'Uploading...'
                : isDirectPublish
                ? 'Publish Resource Now'
                : 'Submit for Moderation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
