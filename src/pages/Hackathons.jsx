import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  listHackathons,
  addHackathon,
  updateHackathon,
  deleteHackathon,
} from '../lib/hackathons';
import { friendlyError } from '../lib/errors';
import {
  Award,
  Calendar,
  CheckCircle2,
  Code2,
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Trophy,
  Users,
  X,
  AlertCircle,
} from 'lucide-react';

const WINNER_REGEX = /winner|1st|first|2nd|second|3rd|third|finalist|runner|best|award|rank/i;

function normalizeTechStack(techStack) {
  if (Array.isArray(techStack)) {
    return techStack.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof techStack === 'string') {
    return techStack
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

function formatEventDate(dateStr) {
  if (!dateStr) return '—';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const d = new Date(Date.UTC(year, month, day));
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      });
    }
  }
  const d = new Date(dateStr);
  return isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function Hackathons() {
  const [hackathons, setHackathons] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('all'); // 'all' | 'winners' | 'participants'
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest'
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);

  // Modal State (Used for both Add and Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHackathon, setEditingHackathon] = useState(null);
  const [formData, setFormData] = useState({
    eventName: '',
    projectName: '',
    eventDate: '',
    location: '',
    teamSize: 1,
    prize: '',
    techStack: '',
    projectUrl: '',
  });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Fetch hackathons from backend
  const fetchHackathons = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const data = await listHackathons();
      setHackathons(data);
    } catch (err) {
      console.error('[Hackathons] Failed to list hackathons:', err);
      setListError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHackathons();
  }, [fetchHackathons]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setOutcomeFilter('all');
    setSortOrder('newest');
  };

  // Open modal for Add
  const handleOpenAddModal = () => {
    setEditingHackathon(null);
    setFormData({
      eventName: '',
      projectName: '',
      eventDate: '',
      location: '',
      teamSize: 1,
      prize: '',
      techStack: '',
      projectUrl: '',
    });
    setFormError(null);
    setSubmitSuccess(false);
    setIsModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEditModal = (hackathon) => {
    setEditingHackathon(hackathon);
    const stackList = normalizeTechStack(hackathon.tech_stack);
    setFormData({
      eventName: hackathon.event_name || '',
      projectName: hackathon.project_name || '',
      eventDate: hackathon.event_date || '',
      location: hackathon.location || '',
      teamSize: hackathon.team_size || 1,
      prize: hackathon.prize || '',
      techStack: stackList.join(', '),
      projectUrl: hackathon.project_url || '',
    });
    setFormError(null);
    setSubmitSuccess(false);
    setIsModalOpen(true);
  };

  // Submit handler (Add or Update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.eventName.trim()) {
      setFormError('Please enter the hackathon event name.');
      return;
    }
    if (formData.eventName.trim().length > 200) {
      setFormError('Event name cannot exceed 200 characters.');
      return;
    }

    if (formData.teamSize) {
      const size = Number(formData.teamSize);
      if (!Number.isInteger(size) || size < 1 || size > 50) {
        setFormError('Team size must be between 1 and 50.');
        return;
      }
    }

    if (formData.projectUrl && !/^https?:\/\//i.test(formData.projectUrl.trim())) {
      setFormError('Project URL must start with http:// or https://');
      return;
    }

    setSubmitting(true);
    try {
      if (editingHackathon) {
        await updateHackathon(editingHackathon.id, {
          eventName: formData.eventName,
          projectName: formData.projectName,
          eventDate: formData.eventDate,
          location: formData.location,
          teamSize: formData.teamSize,
          prize: formData.prize,
          techStack: formData.techStack,
          projectUrl: formData.projectUrl,
        });
      } else {
        await addHackathon({
          eventName: formData.eventName,
          projectName: formData.projectName,
          eventDate: formData.eventDate,
          location: formData.location,
          teamSize: formData.teamSize,
          prize: formData.prize,
          techStack: formData.techStack,
          projectUrl: formData.projectUrl,
        });
      }

      setSubmitSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
        fetchHackathons();
      }, 700);
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Delete handler with confirmation
  const handleDelete = async (hackathon) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${hackathon.event_name}"?`);
    if (!confirmed) return;

    setDeletingId(hackathon.id);
    try {
      await deleteHackathon(hackathon.id);
      await fetchHackathons();
    } catch (err) {
      alert(`Failed to delete hackathon: ${friendlyError(err)}`);
    } finally {
      setDeletingId(null);
    }
  };

  // Filtered and sorted hackathons
  const visibleHackathons = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const filtered = hackathons.filter((h) => {
      const isWinner = WINNER_REGEX.test(String(h.prize || ''));
      if (outcomeFilter === 'winners' && !isWinner) return false;
      if (outcomeFilter === 'participants' && isWinner) return false;

      if (!q) return true;
      const stack = normalizeTechStack(h.tech_stack).join(' ').toLowerCase();
      return (
        String(h.event_name || '').toLowerCase().includes(q) ||
        String(h.project_name || '').toLowerCase().includes(q) ||
        String(h.location || '').toLowerCase().includes(q) ||
        stack.includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      const timeA = new Date(a.event_date || a.created_at || 0).getTime();
      const timeB = new Date(b.event_date || b.created_at || 0).getTime();
      return sortOrder === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [hackathons, searchTerm, outcomeFilter, sortOrder]);

  const hasActiveFilter = Boolean(searchTerm.trim()) || outcomeFilter !== 'all';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 hidden">Hackathons</h1>
          <p className="text-sm text-slate-600 font-medium">
            You have participated in{' '}
            <span className="font-bold text-indigo-600 tabular-nums">
              {hackathons.length}
            </span>{' '}
            {hackathons.length === 1 ? 'hackathon' : 'hackathons'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 rounded-xl text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Hackathon</span>
        </button>
      </div>

      {/* Search & Outcome Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search hackathons by event, project, location, or tech stack..."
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
            aria-label="Filter by outcome"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="bg-white border border-slate-200/90 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="all">All Hackathons</option>
            <option value="winners">Winners &amp; Finalists</option>
            <option value="participants">Participants</option>
          </select>

          <select
            aria-label="Sort hackathons"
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

      {/* Loading Skeletons / Showcase Grid / Dual Empty States */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <div className="h-24 bg-slate-200" />
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-4 bg-slate-100 rounded" />
                  <div className="h-4 bg-slate-100 rounded" />
                  <div className="h-4 bg-slate-100 rounded" />
                  <div className="h-4 bg-slate-100 rounded" />
                </div>
                <div className="pt-3.5 border-t border-slate-100 flex gap-1.5">
                  <div className="h-5 w-14 bg-slate-100 rounded-md" />
                  <div className="h-5 w-16 bg-slate-100 rounded-md" />
                  <div className="h-5 w-12 bg-slate-100 rounded-md" />
                </div>
              </div>
              <div className="px-5 pb-5 flex items-center gap-2">
                <div className="flex-1 h-9 bg-slate-100 rounded-xl" />
                <div className="w-9 h-9 bg-slate-100 rounded-xl" />
                <div className="w-9 h-9 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleHackathons.length === 0 ? (
        hasActiveFilter ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mx-auto mb-3 flex items-center justify-center">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No matching hackathons</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              {searchTerm
                ? `We couldn't find any hackathons matching "${searchTerm}".`
                : 'No hackathons match the selected outcome filter.'}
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
            <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 mx-auto mb-3 flex items-center justify-center">
              <Code2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No hackathons logged yet</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              Document your 24-hour sprints, national hackathons (SIH, TN Skills, Megathon), team sizes, tech stacks, and project demos.
            </p>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" /> Log First Hackathon
            </button>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleHackathons.map((hackathon) => {
            const stackTags = normalizeTechStack(hackathon.tech_stack);
            const visibleTags = stackTags.slice(0, 5);
            const extraCount = stackTags.length - visibleTags.length;

            const isWinner = WINNER_REGEX.test(String(hackathon.prize || ''));
            const outcomeLabel = hackathon.prize || 'Participant';
            const teamCount = Number(hackathon.team_size) || 1;
            const isDeleting = deletingId === hackathon.id;

            return (
              <div
                key={hackathon.id}
                className="group flex flex-col justify-between bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all duration-200 overflow-hidden"
              >
                <div>
                  {/* Signature Indigo-to-Violet Header */}
                  <div className="relative p-5 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 text-white overflow-hidden">
                    <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:14px_14px] pointer-events-none" />

                    <div className="relative z-10 pr-24">
                      <h3
                        className="text-lg font-bold tracking-tight text-white leading-snug line-clamp-1"
                        title={hackathon.event_name}
                      >
                        {hackathon.event_name}
                      </h3>
                      <div
                        className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-100 max-w-full"
                        title={hackathon.project_name || 'Project Submission'}
                      >
                        <Layers className="w-[13px] h-[13px] shrink-0" />
                        <span className="truncate">
                          {hackathon.project_name || 'Project Submission'}
                        </span>
                      </div>
                    </div>

                    <div className="relative z-10 absolute top-5 right-5">
                      {isWinner ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/25 backdrop-blur-xs border border-amber-300/40 text-amber-100 text-[11px] font-bold shadow-2xs">
                          <Trophy className="w-3 h-3 shrink-0" />
                          <span className="max-w-[96px] truncate">{outcomeLabel}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-xs border border-white/20 text-white text-[11px] font-semibold">
                          <Award className="w-3 h-3 shrink-0" />
                          <span className="max-w-[96px] truncate">{outcomeLabel}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Structured Metadata Grid & Tech Stack Chips */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div className="grid grid-cols-2 gap-y-3 gap-x-3 text-xs text-slate-600">
                      <div className="flex items-center gap-2 min-w-0">
                        <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="truncate tabular-nums">
                          {formatEventDate(hackathon.event_date)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-4 h-4 text-violet-500 shrink-0" />
                        <span
                          className="truncate"
                          title={hackathon.location || 'Online'}
                        >
                          {hackathon.location || 'Online'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <Users className="w-4 h-4 text-blue-500 shrink-0" />
                        <span className="truncate">
                          {teamCount === 1 ? 'Solo Entry' : `Team of ${teamCount}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span className="truncate">
                          {hackathon.project_url ? 'Project Linked' : 'Prototype Logged'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                      {visibleTags.length > 0 ? (
                        <>
                          {visibleTags.map((tag, idx) => (
                            <span
                              key={`${tag}-${idx}`}
                              className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-violet-50/80 text-violet-700 border border-violet-100 text-xs font-medium"
                            >
                              {tag}
                            </span>
                          ))}
                          {extraCount > 0 && (
                            <span className="bg-slate-100 text-slate-600 text-xs font-medium px-2 py-0.5 rounded-md">
                              +{extraCount}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">No tech stack specified</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Pinned Action Footer */}
                <div className="px-5 pb-5 pt-0 flex items-center gap-2">
                  {hackathon.project_url ? (
                    <a
                      href={hackathon.project_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white text-xs font-semibold transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View Project Details</span>
                    </a>
                  ) : (
                    <span className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-400 text-xs font-medium cursor-default">
                      No Project Link
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(hackathon)}
                    disabled={isDeleting}
                    className="w-9 h-9 rounded-xl border border-slate-200/90 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-slate-600 hover:text-indigo-600 inline-flex items-center justify-center transition shrink-0 disabled:opacity-50"
                    title="Edit hackathon"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(hackathon)}
                    disabled={isDeleting}
                    className="w-9 h-9 rounded-xl border border-rose-200/80 bg-rose-50/40 hover:bg-rose-100 text-rose-600 inline-flex items-center justify-center transition shrink-0 disabled:opacity-50"
                    title="Delete hackathon"
                  >
                    {isDeleting ? (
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

      {/* Add / Edit Hackathon Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingHackathon ? 'Edit Hackathon' : 'Add Hackathon'}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingHackathon
                    ? 'Update your hackathon submission details'
                    : 'Record a hackathon event and your project submission'}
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
                  <span>Hackathon saved successfully! Updating list...</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Event Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    placeholder="e.g. Smart India Hackathon 2024"
                    value={formData.eventName}
                    onChange={(e) => setFormData({ ...formData, eventName: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Project Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. EcoRoute Planner"
                    value={formData.projectName}
                    onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Event Date
                  </label>
                  <input
                    type="date"
                    value={formData.eventDate}
                    onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Online, IIT Madras"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Team Size (1–50)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={formData.teamSize}
                    onChange={(e) => setFormData({ ...formData, teamSize: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Prize / Outcome
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 1st Place, Finalist, Special Mention"
                    value={formData.prize}
                    onChange={(e) => setFormData({ ...formData, prize: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Tech Stack (comma-separated, max 20)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. React, Node.js, OpenCV, Docker"
                    value={formData.techStack}
                    onChange={(e) => setFormData({ ...formData, techStack: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Project URL / Repository
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.projectUrl}
                  onChange={(e) => setFormData({ ...formData, projectUrl: e.target.value })}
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
                  ) : editingHackathon ? (
                    'Save Changes'
                  ) : (
                    'Add Hackathon'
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
