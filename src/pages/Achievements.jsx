import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  listAchievements,
  addAchievement,
  updateAchievement,
  deleteAchievement,
} from '../lib/achievements';
import { friendlyError } from '../lib/errors';
import {
  Trophy,
  Building2,
  Calendar,
  Pencil,
  Trash2,
  Plus,
  Search,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

/**
 * Format YYYY-MM-DD string to "Mon YYYY" (e.g. "Mar 2024")
 * Uses UTC to prevent time zone shifts on raw date strings.
 */
function formatAchievedDate(dateStr) {
  if (!dateStr) return '—';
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
    ? '—'
    : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export default function Achievements() {
  const [achievements, setAchievements] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest'
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);

  // Modal State (Used for both Add and Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAchievement, setEditingAchievement] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    organization: '',
    achievedOn: '',
    description: '',
  });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Fetch achievements from backend
  const fetchAchievements = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const data = await listAchievements();
      setAchievements(data);
    } catch (err) {
      console.error('[Achievements] Failed to list achievements:', err);
      setListError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAchievements();
  }, [fetchAchievements]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedYear('all');
    setSortOrder('newest');
  };

  // Open modal for Add
  const handleOpenAddModal = () => {
    setEditingAchievement(null);
    setFormData({
      title: '',
      organization: '',
      achievedOn: '',
      description: '',
    });
    setFormError(null);
    setSubmitSuccess(false);
    setIsModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEditModal = (achievement) => {
    setEditingAchievement(achievement);
    setFormData({
      title: achievement.title || '',
      organization: achievement.organization || '',
      achievedOn: achievement.achieved_on || '',
      description: achievement.description || '',
    });
    setFormError(null);
    setSubmitSuccess(false);
    setIsModalOpen(true);
  };

  // Submit handler (Add or Update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.title.trim()) {
      setFormError('Please enter an achievement title.');
      return;
    }
    if (formData.title.trim().length > 200) {
      setFormError('Achievement title cannot exceed 200 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingAchievement) {
        await updateAchievement(editingAchievement.id, {
          title: formData.title,
          organization: formData.organization,
          achievedOn: formData.achievedOn,
          description: formData.description,
        });
      } else {
        await addAchievement({
          title: formData.title,
          organization: formData.organization,
          achievedOn: formData.achievedOn,
          description: formData.description,
        });
      }

      setSubmitSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
        fetchAchievements();
      }, 700);
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Delete handler with confirmation
  const handleDelete = async (achievement) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${achievement.title}"?`);
    if (!confirmed) return;

    setDeletingId(achievement.id);
    try {
      await deleteAchievement(achievement.id);
      await fetchAchievements();
    } catch (err) {
      alert(`Failed to delete achievement: ${friendlyError(err)}`);
    } finally {
      setDeletingId(null);
    }
  };

  // Distinct years extracted from achieved_on
  const availableYears = useMemo(() => {
    const years = new Set();
    for (const a of achievements) {
      if (a.achieved_on) {
        const y = String(a.achieved_on).slice(0, 4);
        if (/^\d{4}$/.test(y)) years.add(y);
      }
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [achievements]);

  // Filtered and sorted achievements
  const visibleAchievements = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const filtered = achievements.filter((a) => {
      if (selectedYear !== 'all') {
        const y = a.achieved_on ? String(a.achieved_on).slice(0, 4) : '';
        if (y !== selectedYear) return false;
      }
      if (!q) return true;
      return (
        String(a.title || '').toLowerCase().includes(q) ||
        String(a.organization || '').toLowerCase().includes(q) ||
        String(a.description || '').toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      const timeA = new Date(a.achieved_on || a.created_at || 0).getTime();
      const timeB = new Date(b.achieved_on || b.created_at || 0).getTime();
      return sortOrder === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [achievements, searchTerm, selectedYear, sortOrder]);

  const hasActiveFilter = Boolean(searchTerm.trim()) || selectedYear !== 'all';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 hidden">Achievements</h1>
          <p className="text-sm text-slate-600 font-medium">
            You have{' '}
            <span className="font-bold text-indigo-600 tabular-nums">
              {achievements.length}
            </span>{' '}
            recognized {achievements.length === 1 ? 'achievement' : 'achievements'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 rounded-xl text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Achievement</span>
        </button>
      </div>

      {/* Search & Year Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search achievements by title, organization, or highlights..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <select
            aria-label="Filter by year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-white border border-slate-200/90 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="all">All Years</option>
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort achievements"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="bg-white border border-slate-200/90 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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

      {/* Loading Skeletons / Milestone Card Grid / Dual Empty States */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-pulse">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200/80 border-l-4 border-l-slate-200 p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
                  <div className="space-y-2">
                    <div className="h-3 w-24 bg-slate-100 rounded" />
                    <div className="h-5 w-48 bg-slate-200 rounded" />
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-100" />
                  <div className="w-8 h-8 rounded-lg bg-slate-100" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-full bg-slate-100 rounded" />
                <div className="h-3.5 w-4/5 bg-slate-100 rounded" />
              </div>
              <div className="pt-3.5 border-t border-slate-100 flex justify-between">
                <div className="h-6 w-40 bg-slate-100 rounded-lg" />
                <div className="h-6 w-20 bg-slate-100 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleAchievements.length === 0 ? (
        hasActiveFilter ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mx-auto mb-3 flex items-center justify-center">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No matching achievements</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              {searchTerm
                ? `We couldn't find any achievements matching "${searchTerm}".`
                : `No achievements recorded in ${selectedYear}.`}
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
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 mx-auto mb-3 flex items-center justify-center">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No achievements recorded yet</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              Showcase competition wins, symposium awards, paper presentations, leadership roles, and departmental honors.
            </p>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" /> Add First Achievement
            </button>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleAchievements.map((achievement) => {
            const isDeleting = deletingId === achievement.id;

            return (
              <div
                key={achievement.id}
                className="group relative flex flex-col justify-between bg-white rounded-2xl border border-slate-200/80 border-l-4 border-l-amber-500 p-5 sm:p-6 shadow-sm hover:shadow-md hover:border-amber-200/90 transition-all duration-200"
              >
                <div>
                  {/* Top Header Row */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Trophy className="w-5 h-5" />
                      </div>

                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 block">
                          Verified Milestone
                        </span>
                        <h3
                          className="text-base sm:text-lg font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-amber-900 transition-colors"
                          title={achievement.title}
                        >
                          {achievement.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(achievement)}
                        disabled={isDeleting}
                        className="w-8 h-8 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-slate-500 hover:text-indigo-600 inline-flex items-center justify-center transition disabled:opacity-50"
                        title="Edit achievement"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(achievement)}
                        disabled={isDeleting}
                        className="w-8 h-8 rounded-lg border border-rose-200/70 bg-rose-50/40 hover:bg-rose-100 text-rose-500 hover:text-rose-600 inline-flex items-center justify-center transition disabled:opacity-50"
                        title="Delete achievement"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Middle Description Body */}
                  <div className="mt-3.5 flex-1">
                    {achievement.description ? (
                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {achievement.description}
                      </p>
                    ) : (
                      <p className="text-xs italic text-slate-400">
                        Recognized academic or co-curricular achievement.
                      </p>
                    )}
                  </div>
                </div>

                {/* Pinned Footer Bar */}
                <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50/80 text-amber-900 border border-amber-200/60 text-xs font-medium max-w-full sm:max-w-[72%]"
                    title={achievement.organization || 'Institutional'}
                  >
                    <Building2 className="w-3.5 h-3.5 shrink-0 text-amber-700" />
                    <span className="truncate">
                      {achievement.organization || 'Institutional'}
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold shrink-0 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>{formatAchievedDate(achievement.achieved_on)}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Achievement Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingAchievement ? 'Edit Achievement' : 'Add Achievement'}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingAchievement
                    ? 'Update details of your achievement'
                    : 'Record an award, honor, or milestone'}
                </p>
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
                  <span>Achievement saved successfully! Updating list...</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Achievement Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="e.g., 1st Place — IPL Auction"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Organization / Event
                </label>
                <input
                  type="text"
                  placeholder="e.g., Techritz — Rajalakshmi Institute of Technology"
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Date Achieved
                </label>
                <input
                  type="date"
                  value={formData.achievedOn}
                  onChange={(e) => setFormData({ ...formData, achievedOn: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Description / Highlights
                </label>
                <textarea
                  rows="3"
                  maxLength={2000}
                  placeholder="Describe your achievement, competition scale, or key contribution..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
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
                  ) : editingAchievement ? (
                    'Save Changes'
                  ) : (
                    'Add Achievement'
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
