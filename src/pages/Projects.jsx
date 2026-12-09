import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  listProjects,
  addProject,
  updateProject,
  deleteProject,
} from '../lib/projects';
import {
  FolderGit2,
  GitBranch,
  ExternalLink,
  Pencil,
  Trash2,
  Plus,
  Search,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { friendlyError } from '../lib/errors';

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

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTech, setSelectedTech] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'az'
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);

  // Modal State (Used for both Add and Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    techStack: '',
    projectUrl: '',
    githubUrl: '',
  });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const debounceTimerRef = useRef(null);

  // Fetch projects from backend
  const fetchProjects = useCallback(async (query = '') => {
    setLoading(true);
    setListError(null);
    try {
      const data = await listProjects({ search: query });
      setProjects(data);
    } catch (err) {
      console.error('[Projects] Failed to list projects:', err);
      setListError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects('');
  }, [fetchProjects]);

  // Debounced search (300 ms)
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      fetchProjects(val);
    }, 300);
  };

  const handleClearSearch = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setSearchTerm('');
    fetchProjects('');
  };

  const handleResetFilters = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setSearchTerm('');
    setSelectedTech('all');
    setSortOrder('newest');
    fetchProjects('');
  };

  // Open modal for Add
  const handleOpenAddModal = () => {
    setEditingProject(null);
    setFormData({
      title: '',
      description: '',
      techStack: '',
      projectUrl: '',
      githubUrl: '',
    });
    setFormError(null);
    setSubmitSuccess(false);
    setIsModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEditModal = (project) => {
    setEditingProject(project);
    const stackList = normalizeTechStack(project.tech_stack);
    setFormData({
      title: project.title || '',
      description: project.description || '',
      techStack: stackList.join(', '),
      projectUrl: project.project_url || '',
      githubUrl: project.github_url || '',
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
      setFormError('Please enter a project title.');
      return;
    }
    if (formData.title.trim().length > 200) {
      setFormError('Project title cannot exceed 200 characters.');
      return;
    }
    if (formData.projectUrl && !/^https?:\/\//i.test(formData.projectUrl.trim())) {
      setFormError('Project URL must start with http:// or https://');
      return;
    }
    if (formData.githubUrl && !/^https?:\/\//i.test(formData.githubUrl.trim())) {
      setFormError('GitHub URL must start with http:// or https://');
      return;
    }

    setSubmitting(true);
    try {
      if (editingProject) {
        await updateProject(editingProject.id, {
          title: formData.title,
          description: formData.description,
          techStack: formData.techStack,
          projectUrl: formData.projectUrl,
          githubUrl: formData.githubUrl,
        });
      } else {
        await addProject({
          title: formData.title,
          description: formData.description,
          techStack: formData.techStack,
          projectUrl: formData.projectUrl,
          githubUrl: formData.githubUrl,
        });
      }

      setSubmitSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
        fetchProjects(searchTerm);
      }, 700);
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Delete handler with confirmation
  const handleDelete = async (project) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${project.title}"?`);
    if (!confirmed) return;

    setDeletingId(project.id);
    try {
      await deleteProject(project.id);
      await fetchProjects(searchTerm);
    } catch (err) {
      alert(`Failed to delete project: ${friendlyError(err)}`);
    } finally {
      setDeletingId(null);
    }
  };

  // Unique tech stack tags across loaded projects
  const availableTechTags = useMemo(() => {
    return Array.from(
      new Set(projects.flatMap((p) => normalizeTechStack(p.tech_stack)))
    ).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  // Filtered and sorted projects
  const visibleProjects = useMemo(() => {
    const filtered = projects.filter((p) => {
      if (selectedTech === 'all') return true;
      const tags = normalizeTechStack(p.tech_stack);
      return tags.some((t) => t.toLowerCase() === selectedTech.toLowerCase());
    });

    if (sortOrder === 'az') {
      return [...filtered].sort((a, b) =>
        String(a.title || '').localeCompare(String(b.title || ''))
      );
    }
    return [...filtered].sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  }, [projects, selectedTech, sortOrder]);

  const hasActiveFilter = Boolean(searchTerm.trim()) || selectedTech !== 'all';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 hidden">Projects</h1>
          <p className="text-sm text-slate-600 font-medium">
            You have built{' '}
            <span className="font-bold text-indigo-600 tabular-nums">
              {projects.length}
            </span>{' '}
            {projects.length === 1 ? 'project' : 'projects'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 rounded-xl text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Project</span>
        </button>
      </div>

      {/* Search & Interactive Tech-Stack Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search projects by title or description..."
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

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by technology stack"
            value={selectedTech}
            onChange={(e) => setSelectedTech(e.target.value)}
            className="px-3 py-2.5 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition"
          >
            <option value="all">All Stacks</option>
            {availableTechTags.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort projects"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="px-3 py-2.5 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition"
          >
            <option value="newest">Newest First</option>
            <option value="az">A–Z</option>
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

      {/* Loading Skeletons / Project Grid / Dual Empty States */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <div className="h-20 bg-slate-200" />
              <div className="p-5 space-y-3">
                <div className="h-5 w-2/3 bg-slate-200 rounded" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-full bg-slate-100 rounded" />
                  <div className="h-3.5 w-4/5 bg-slate-100 rounded" />
                </div>
                <div className="pt-3 border-t border-slate-100 flex gap-1.5">
                  <div className="h-5 w-14 bg-slate-100 rounded-md" />
                  <div className="h-5 w-16 bg-slate-100 rounded-md" />
                  <div className="h-5 w-12 bg-slate-100 rounded-md" />
                </div>
              </div>
              <div className="px-5 pb-5 flex items-center justify-between gap-2">
                <div className="flex gap-2">
                  <div className="h-9 w-20 bg-slate-100 rounded-xl" />
                  <div className="h-9 w-24 bg-slate-200 rounded-xl" />
                </div>
                <div className="flex gap-1.5">
                  <div className="w-9 h-9 bg-slate-100 rounded-xl" />
                  <div className="w-9 h-9 bg-slate-100 rounded-xl" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : visibleProjects.length === 0 ? (
        hasActiveFilter ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mx-auto mb-3 flex items-center justify-center">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No matching projects</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              {searchTerm
                ? `We couldn't find any projects matching "${searchTerm}".`
                : `No projects found using "${selectedTech}".`}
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
              <FolderGit2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No projects showcased yet</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              Showcase your full-stack web apps, IoT prototypes, hackathon builds, and open-source repositories with tech stack tags and GitHub links.
            </p>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" /> Add First Project
            </button>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleProjects.map((project) => {
            const stackTags = normalizeTechStack(project.tech_stack);
            const visibleTags = stackTags.slice(0, 5);
            const extraCount = stackTags.length - visibleTags.length;

            const hasProjectUrl = Boolean(project.project_url);
            const hasGithubUrl = Boolean(project.github_url);
            const statusLabel =
              hasProjectUrl && hasGithubUrl
                ? 'Live & Repo'
                : hasGithubUrl
                ? 'Open Source'
                : 'Portfolio Build';

            const isDeleting = deletingId === project.id;

            return (
              <div
                key={project.id}
                className="group flex flex-col justify-between bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all duration-200 overflow-hidden"
              >
                <div>
                  {/* Dark Developer Accent Header Banner */}
                  <div className="relative h-20 px-5 flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 overflow-hidden">
                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#818cf8_1px,transparent_1px)] [background-size:14px_14px] pointer-events-none" />

                    <div className="relative z-10 w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <FolderGit2 className="w-5 h-5" />
                    </div>

                    <span className="relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 backdrop-blur-xs border border-white/15 text-[11px] font-medium text-indigo-100">
                      {statusLabel}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col">
                    <h3
                      className="text-lg font-bold text-slate-900 leading-snug line-clamp-1 group-hover:text-indigo-700 transition-colors"
                      title={project.title}
                    >
                      {project.title}
                    </h3>

                    {project.description ? (
                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 mt-1.5">
                        {project.description}
                      </p>
                    ) : (
                      <p className="text-sm italic text-slate-400 leading-relaxed mt-1.5">
                        No description provided.
                      </p>
                    )}

                    {/* Tech Stack Chips */}
                    <div className="mt-4 pt-3 border-t border-slate-100/80 flex flex-wrap items-center gap-1.5">
                      {visibleTags.length > 0 ? (
                        <>
                          {visibleTags.map((tag, idx) => (
                            <span
                              key={`${tag}-${idx}`}
                              className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-indigo-50/80 text-indigo-700 border border-indigo-100 text-xs font-medium"
                            >
                              {tag}
                            </span>
                          ))}
                          {extraCount > 0 && (
                            <span className="bg-slate-100 text-slate-600 text-xs font-medium px-2 py-0.5 rounded-md">
                              +{extraCount} more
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
                <div className="px-5 pb-5 pt-0 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {hasGithubUrl && (
                      <a
                        href={project.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-900 hover:text-white hover:border-slate-900 text-slate-700 text-xs font-semibold transition-colors"
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>GitHub</span>
                      </a>
                    )}

                    {hasProjectUrl && (
                      <a
                        href={project.project_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-2xs transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Live Demo</span>
                      </a>
                    )}

                    {!hasGithubUrl && !hasProjectUrl && (
                      <span className="text-xs text-slate-400 italic">No external links</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(project)}
                      disabled={isDeleting}
                      className="w-9 h-9 rounded-xl border border-slate-200/90 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-slate-600 hover:text-indigo-600 inline-flex items-center justify-center transition disabled:opacity-50"
                      title="Edit project"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(project)}
                      disabled={isDeleting}
                      className="w-9 h-9 rounded-xl border border-rose-200/80 bg-rose-50/40 hover:bg-rose-100 text-rose-600 inline-flex items-center justify-center transition disabled:opacity-50"
                      title="Delete project"
                    >
                      {isDeleting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Project Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingProject ? 'Edit Project' : 'Add Project'}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingProject ? 'Update project details and links' : 'Showcase a new project you built'}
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
                  <span>Project saved successfully! Updating list...</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Project Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="e.g. Student Skill Tracker"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Description (max 2000 chars)
                </label>
                <textarea
                  rows="3"
                  maxLength={2000}
                  placeholder="Short description of what the project does, key architecture, or goals..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Tech Stack (comma-separated, max 20 items)
                </label>
                <input
                  type="text"
                  placeholder="e.g. React, Node.js, PostgreSQL, Tailwind"
                  value={formData.techStack}
                  onChange={(e) => setFormData({ ...formData, techStack: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Live Demo / Project URL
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

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    GitHub Repository URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://github.com/..."
                    value={formData.githubUrl}
                    onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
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
                  ) : editingProject ? (
                    'Save Changes'
                  ) : (
                    'Add Project'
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
