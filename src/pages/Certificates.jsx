import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  listCertificates,
  addCertificate,
  deleteCertificate,
  getCertificateFileUrl,
} from '../lib/certificates';
import {
  Award,
  BadgeCheck,
  Building2,
  Download,
  ExternalLink,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { friendlyError } from '../lib/errors';

function formatFileSize(bytes) {
  if (!bytes) return null;
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatIssuedDate(dateStr) {
  if (!dateStr) return 'Date N/A';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const d = new Date(Date.UTC(year, month, day));
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
    }
  }
  const d = new Date(dateStr);
  return isNaN(d.getTime())
    ? 'Date N/A'
    : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function getFileFormatLabel(cert) {
  const type = String(cert.file_type || '').toLowerCase();
  const name = String(cert.file_name || '').toLowerCase();
  if (type.includes('pdf') || name.endsWith('.pdf')) return 'PDF';
  if (type.includes('png') || name.endsWith('.png')) return 'PNG';
  if (type.includes('jpeg') || type.includes('jpg') || name.endsWith('.jpg') || name.endsWith('.jpeg')) {
    return 'JPG';
  }
  return cert.file_path ? 'FILE' : 'RECORD';
}

export default function Certificates() {
  const [certificates, setCertificates] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [formatFilter, setFormatFilter] = useState('all'); // 'all' | 'pdf' | 'images'
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest'
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);

  // Add Certificate Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    provider: '',
    issuedOn: '',
    credentialUrl: '',
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Action loading states
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const debounceTimerRef = useRef(null);

  // Load certificates from backend
  const fetchCertificates = useCallback(async (searchQuery = '') => {
    setLoading(true);
    setListError(null);
    try {
      const data = await listCertificates({ search: searchQuery });
      setCertificates(data);
    } catch (err) {
      console.error('[Certificates] Failed to list certificates:', err);
      setListError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCertificates('');
  }, [fetchCertificates]);

  // Debounced search (300 ms)
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      fetchCertificates(val);
    }, 300);
  };

  const handleClearSearch = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setSearchTerm('');
    fetchCertificates('');
  };

  const handleResetFilters = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setSearchTerm('');
    setFormatFilter('all');
    setSortOrder('newest');
    fetchCertificates('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      setFileError(null);
      return;
    }

    const allowed = ['application/pdf', 'image/jpeg', 'image/png'];
    const validExt = ['.pdf', '.jpg', '.jpeg', '.png'].some((ext) =>
      file.name.toLowerCase().endsWith(ext)
    );

    if (!allowed.includes(file.type) && !validExt) {
      setFileError('Invalid file type. Only PDF, JPG, and PNG are allowed.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setFileError('File size exceeds the 2 MB limit.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    setFileError(null);
    setSelectedFile(file);
  };

  const handleOpenModal = () => {
    setFormData({ title: '', provider: '', issuedOn: '', credentialUrl: '' });
    setSelectedFile(null);
    setFileError(null);
    setFormError(null);
    setSubmitSuccess(false);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.title.trim()) {
      setFormError('Please enter a certificate title.');
      return;
    }

    setSubmitting(true);
    try {
      await addCertificate({
        title: formData.title,
        provider: formData.provider,
        issuedOn: formData.issuedOn,
        file: selectedFile,
        credentialUrl: formData.credentialUrl,
      });

      setSubmitSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
        fetchCertificates(searchTerm);
      }, 700);
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // View certificate file via 300s signed URL
  const handleView = async (cert) => {
    if (!cert.file_path) return;
    setActionLoadingId(cert.id);
    try {
      const url = await getCertificateFileUrl(cert);
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        alert('File could not be found.');
      }
    } catch (err) {
      alert(`Error opening file: ${friendlyError(err)}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Download certificate file via 300s signed URL
  const handleDownload = async (cert) => {
    if (!cert.file_path) return;
    setActionLoadingId(cert.id);
    try {
      const url = await getCertificateFileUrl(cert);
      if (url) {
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = cert.file_name || `${cert.title || 'certificate'}.pdf`;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      } else {
        alert('File could not be found.');
      }
    } catch (err) {
      alert(`Error downloading file: ${friendlyError(err)}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Delete certificate with confirmation & storage cleanup
  const handleDelete = async (cert) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${cert.title}"?`);
    if (!confirmed) return;

    setActionLoadingId(cert.id);
    try {
      await deleteCertificate(cert);
      await fetchCertificates(searchTerm);
    } catch (err) {
      alert(`Failed to delete certificate: ${friendlyError(err)}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Apply client-side format filter & sort order
  const visibleCertificates = useMemo(() => {
    const filtered = certificates.filter((cert) => {
      if (formatFilter === 'all') return true;
      const fmt = getFileFormatLabel(cert);
      if (formatFilter === 'pdf') return fmt === 'PDF';
      if (formatFilter === 'images') return fmt === 'PNG' || fmt === 'JPG';
      return true;
    });

    return [...filtered].sort((a, b) => {
      const timeA = new Date(a.issued_on || a.created_at || 0).getTime();
      const timeB = new Date(b.issued_on || b.created_at || 0).getTime();
      return sortOrder === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [certificates, formatFilter, sortOrder]);

  const hasActiveFilter = Boolean(searchTerm.trim()) || formatFilter !== 'all';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 hidden">Certificates</h1>
          <p className="text-sm text-slate-600 font-medium">
            You have earned{' '}
            <span className="font-bold text-indigo-600 tabular-nums">
              {certificates.length}
            </span>{' '}
            {certificates.length === 1 ? 'certificate' : 'certificates'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 rounded-xl text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Certificate</span>
        </button>
      </div>

      {/* Search & Interactive Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search certificates by title or provider..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* Format Filter Pills */}
          <div className="inline-flex items-center p-1 bg-white border border-slate-200/90 rounded-xl">
            {[
              { id: 'all', label: 'All' },
              { id: 'pdf', label: 'PDF' },
              { id: 'images', label: 'Images' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFormatFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  formatFilter === opt.id
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Sort Dropdown */}
          <select
            aria-label="Sort certificates"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="px-3 py-2.5 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      {/* List Error Banner */}
      {listError && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{listError}</span>
        </div>
      )}

      {/* Loading Skeletons / Credential Grid / Dual Empty States */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <div className="h-24 bg-slate-100 border-b border-slate-100" />
              <div className="p-5 space-y-3">
                <div className="h-5 w-3/4 bg-slate-200 rounded" />
                <div className="h-6 w-32 bg-slate-100 rounded-md" />
                <div className="pt-3 border-t border-slate-100 flex justify-between">
                  <div className="h-3.5 w-24 bg-slate-100 rounded" />
                  <div className="h-3.5 w-12 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="px-5 pb-5 flex gap-2">
                <div className="flex-1 h-9 bg-slate-100 rounded-xl" />
                <div className="flex-1 h-9 bg-slate-200 rounded-xl" />
                <div className="w-9 h-9 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleCertificates.length === 0 ? (
        hasActiveFilter ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mx-auto mb-3 flex items-center justify-center">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No matching certificates</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              {searchTerm
                ? `We couldn't find any certificates matching "${searchTerm}".`
                : 'No certificates match the selected file format filter.'}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 mx-auto mb-3 flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No certificates uploaded yet</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              Upload course completions, workshop credentials, or technical certifications (PDF, JPG, or PNG up to 2 MB).
            </p>
            <button
              type="button"
              onClick={handleOpenModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" /> Upload First Certificate
            </button>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleCertificates.map((cert) => {
            const hasFile = Boolean(cert.file_path);
            const formatLabel = getFileFormatLabel(cert);
            const issuedYear = cert.issued_on ? String(cert.issued_on).slice(0, 4) : null;
            const headerBadgeText = issuedYear ? `${formatLabel} • ${issuedYear}` : formatLabel;
            const sizeLabel = formatFileSize(cert.file_size_bytes);
            const isBusy = actionLoadingId === cert.id;

            return (
              <div
                key={cert.id}
                className="group flex flex-col justify-between bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all duration-200 overflow-hidden"
              >
                {/* Compact Branded Header Banner */}
                <div>
                  <div className="relative h-24 px-5 flex items-center justify-between bg-gradient-to-br from-blue-50 via-indigo-50/80 to-slate-100 border-b border-slate-100 overflow-hidden">
                    <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:14px_14px] pointer-events-none" />

                    <div className="relative z-10 w-11 h-11 rounded-xl bg-white shadow-sm border border-blue-100/90 flex items-center justify-center text-indigo-600 group-hover:scale-105 transition-transform">
                      <BadgeCheck className="w-[22px] h-[22px]" />
                    </div>

                    <span className="relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-xs border border-slate-200/70 text-[11px] font-semibold uppercase tracking-wide text-slate-700 shadow-2xs tabular-nums">
                      {headerBadgeText}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col">
                    <h3
                      className="text-base font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-indigo-700 transition-colors"
                      title={cert.title}
                    >
                      {cert.title}
                    </h3>

                    <div className="mt-2.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium w-fit">
                        <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{cert.provider || 'Independent'}</span>
                      </span>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-100/80 flex items-center justify-between text-xs text-slate-500">
                      <span>Issued {formatIssuedDate(cert.issued_on)}</span>
                      <span className="tabular-nums font-medium">
                        {sizeLabel || 'No file'}
                      </span>
                    </div>

                    {cert.credential_url && (
                      <a
                        href={cert.credential_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline w-fit"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Verify Credential ID</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Pinned Action Footer */}
                <div className="px-5 pb-5 pt-0 flex items-center gap-2">
                  {hasFile && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleView(cert)}
                        disabled={isBusy}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 text-xs font-semibold transition disabled:opacity-50"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownload(cert)}
                        disabled={isBusy}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-2xs transition disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(cert)}
                    disabled={isBusy}
                    className={`w-9 h-9 rounded-xl border border-rose-200/80 bg-rose-50/40 hover:bg-rose-100 text-rose-600 inline-flex items-center justify-center transition shrink-0 disabled:opacity-50 ${
                      !hasFile ? 'ml-auto' : ''
                    }`}
                    title="Delete certificate"
                  >
                    {isBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Certificate Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Add Certificate</h3>
                <p className="text-xs text-slate-500">Upload and record a new certification</p>
              </div>
              <button
                type="button"
                onClick={() => !submitting && setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
                disabled={submitting}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="flex items-center gap-2.5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {submitSuccess && (
                <div className="flex items-center gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-xl">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>Certificate added successfully! Updating records...</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Certificate Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="e.g. AWS Certified Solutions Architect"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Issuing Organization / Provider
                </label>
                <input
                  type="text"
                  placeholder="e.g. Amazon Web Services, Coursera, Meta"
                  value={formData.provider}
                  onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Issued On (Date)
                  </label>
                  <input
                    type="date"
                    value={formData.issuedOn}
                    onChange={(e) => setFormData({ ...formData, issuedOn: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Credential URL (Optional)
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={formData.credentialUrl}
                    onChange={(e) => setFormData({ ...formData, credentialUrl: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Certificate Document / Image (Optional)
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={handleFileChange}
                  disabled={submitting}
                  className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer border border-slate-300 rounded-xl p-1"
                />
                <p className="text-[11px] text-slate-400 mt-1">PDF, JPG, or PNG (max 2 MB)</p>
                {fileError && (
                  <p className="text-xs text-rose-600 mt-1 font-medium">{fileError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={submitting}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || submitSuccess}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm disabled:opacity-50 transition-colors"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    'Add Certificate'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
