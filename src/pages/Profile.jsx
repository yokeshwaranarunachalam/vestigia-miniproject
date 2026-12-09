import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BadgeCheck,
  Building2,
  CalendarRange,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  FolderGit2,
  Globe,
  GraduationCap,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Trophy,
  X,
} from 'lucide-react';

function ProfileSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-pulse">
      <div>
        <div className="h-36 sm:h-40 rounded-t-2xl bg-slate-200" />
        <div className="bg-white rounded-b-2xl border border-t-0 border-slate-200/80 px-6 pb-6 shadow-sm">
          <div className="w-24 h-24 rounded-2xl bg-slate-100 border-4 border-white -mt-12 relative z-10" />
          <div className="pt-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-7 w-56 bg-slate-200 rounded-lg" />
              <div className="h-4 w-72 bg-slate-100 rounded" />
            </div>
            <div className="flex gap-2.5">
              <div className="h-9 w-36 bg-slate-100 rounded-xl" />
              <div className="h-9 w-28 bg-slate-200 rounded-xl" />
              <div className="h-9 w-24 bg-slate-100 rounded-xl" />
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-slate-50 border border-slate-200/70 rounded-xl" />
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between">
          <div className="h-5 w-36 bg-slate-200 rounded" />
          <div className="h-4 w-48 bg-slate-100 rounded" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200/80 p-5 h-36" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [counts, setCounts] = useState({
    certificates: 0,
    projects: 0,
    hackathons: 0,
    achievements: 0,
  });
  const [loading, setLoading] = useState(true);
  const [togglingPublic, setTogglingPublic] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: '',
    rollNumber: '',
    department: '',
    college: '',
    joiningYear: 'August 2022',
    graduatingYear: 'May 2026',
  });

  const loadProfileData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data: profData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      const resolvedName =
        profData?.full_name ||
        user.user_metadata?.full_name ||
        user.email?.split('@')[0] ||
        'Student';

      const resolvedProfile = {
        id: user.id,
        full_name: resolvedName,
        roll_number: profData?.roll_number || user.user_metadata?.roll_number || '',
        department:
          profData?.department ||
          user.user_metadata?.department ||
          'Computer Science Student',
        college:
          profData?.college ||
          user.user_metadata?.college ||
          'Rajalakshmi Institute of Technology',
        joining_year:
          profData?.joining_year || user.user_metadata?.joining_year || 'August 2022',
        graduating_year:
          profData?.graduating_year || user.user_metadata?.graduating_year || 'May 2026',
        is_public: Boolean(profData?.is_public),
      };

      setProfile(resolvedProfile);
      setEditForm({
        fullName: resolvedProfile.full_name,
        rollNumber: resolvedProfile.roll_number,
        department: resolvedProfile.department,
        college: resolvedProfile.college,
        joiningYear: resolvedProfile.joining_year,
        graduatingYear: resolvedProfile.graduating_year,
      });

      if (!profData) {
        await supabase.from('profiles').upsert(
          {
            id: user.id,
            full_name: resolvedName,
          },
          { onConflict: 'id' }
        );
      }

      const [
        { count: certCount },
        { count: projCount },
        { count: hackCount },
        { count: achCount },
      ] = await Promise.all([
        supabase
          .from('certificates')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id),
        supabase
          .from('projects')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id),
        supabase
          .from('hackathons')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id),
        supabase
          .from('achievements')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id),
      ]);

      setCounts({
        certificates: certCount || 0,
        projects: projCount || 0,
        hackathons: hackCount || 0,
        achievements: achCount || 0,
      });
    } catch (err) {
      console.warn('[Profile] Error loading profile data:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const handleTogglePublic = async () => {
    if (!profile?.id || togglingPublic) return;
    const nextPublic = !profile.is_public;
    setTogglingPublic(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_public: nextPublic })
        .eq('id', profile.id);

      if (error) throw error;
      setProfile((prev) => (prev ? { ...prev, is_public: nextPublic } : prev));
    } catch (err) {
      alert(`Failed to update portfolio visibility: ${err.message}`);
    } finally {
      setTogglingPublic(false);
    }
  };

  const handleCopyShareLink = async () => {
    if (!profile?.id) return;
    const shareUrl = `${window.location.origin}/u/${profile.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (_) {
      // Fallback for clipboard restrictions
      window.prompt('Copy your public portfolio link:', shareUrl);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    try {
      try {
        await supabase.auth.updateUser({
          data: {
            full_name: editForm.fullName.trim(),
            roll_number: editForm.rollNumber.trim(),
            department: editForm.department.trim(),
            college: editForm.college.trim(),
            joining_year: editForm.joiningYear.trim(),
            graduating_year: editForm.graduatingYear.trim(),
          },
        });
      } catch (authMetaErr) {
        console.warn('[Profile] Auth metadata update notice:', authMetaErr);
      }

      try {
        const fullUpdates = {
          id: user.id,
          full_name: editForm.fullName.trim(),
          roll_number: editForm.rollNumber.trim(),
          department: editForm.department.trim(),
          college: editForm.college.trim(),
          joining_year: editForm.joiningYear.trim(),
          graduating_year: editForm.graduatingYear.trim(),
        };

        const { error: fullErr } = await supabase
          .from('profiles')
          .upsert(fullUpdates, { onConflict: 'id' });

        if (fullErr) {
          const standardUpdates = {
            id: user.id,
            full_name: editForm.fullName.trim(),
            roll_number: editForm.rollNumber.trim(),
            department: editForm.department.trim(),
          };
          await supabase
            .from('profiles')
            .upsert(standardUpdates, { onConflict: 'id' });
        }
      } catch (dbErr) {
        console.warn('[Profile] DB upsert fallback applied:', dbErr);
      }

      setProfile((prev) => ({
        ...prev,
        id: user.id,
        full_name: editForm.fullName.trim(),
        roll_number: editForm.rollNumber.trim(),
        department: editForm.department.trim(),
        college: editForm.college.trim(),
        joining_year: editForm.joiningYear.trim(),
        graduating_year: editForm.graduatingYear.trim(),
      }));
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        setIsEditModalOpen(false);
      }, 700);
    } catch (err) {
      alert(`Failed to save profile: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  if (loading) {
    return <ProfileSkeleton />;
  }

  const initials = (profile?.full_name || user?.email || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const shareUrl = profile?.id ? `${window.location.origin}/u/${profile.id}` : '';

  const activityCards = [
    {
      label: 'CERTIFICATES',
      count: counts.certificates,
      icon: Award,
      iconTone: 'bg-blue-50 text-blue-600',
      route: '/certificates',
    },
    {
      label: 'PROJECTS',
      count: counts.projects,
      icon: FolderGit2,
      iconTone: 'bg-indigo-50 text-indigo-600',
      route: '/projects',
    },
    {
      label: 'HACKATHONS',
      count: counts.hackathons,
      icon: Code2,
      iconTone: 'bg-violet-50 text-violet-600',
      route: '/hackathons',
    },
    {
      label: 'ACHIEVEMENTS',
      count: counts.achievements,
      icon: Trophy,
      iconTone: 'bg-amber-50 text-amber-600',
      route: '/achievements',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Cover Banner + Profile Identity Card */}
      <div>
        <div className="relative h-36 sm:h-40 rounded-t-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 overflow-hidden">
          <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        </div>

        <div className="bg-white rounded-b-2xl border border-t-0 border-slate-200/80 px-6 pb-6 shadow-sm">
          {/* Avatar overlapping bottom edge of cover */}
          <div className="w-24 h-24 rounded-2xl bg-white p-1.5 shadow-md border border-slate-100 -mt-12 relative z-10">
            <div className="w-full h-full rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 text-indigo-700 flex items-center justify-center text-3xl font-bold select-none">
              {initials}
            </div>
          </div>

          {/* Clean Below-Banner Typography & Action Row */}
          <div className="pt-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {profile?.full_name || 'Student'}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-semibold">
                  <BadgeCheck className="w-[13px] h-[13px]" />
                  <span>Verified Student</span>
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                {profile?.department || 'Computer Science Student'}
                {profile?.roll_number ? ` • ${profile.roll_number}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleTogglePublic}
                disabled={togglingPublic}
                className={
                  profile?.is_public
                    ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition disabled:opacity-60'
                    : 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition disabled:opacity-60'
                }
              >
                {togglingPublic ? (
                  <Loader2 className="w-[15px] h-[15px] animate-spin" />
                ) : profile?.is_public ? (
                  <Globe className="w-[15px] h-[15px]" />
                ) : (
                  <Lock className="w-[15px] h-[15px]" />
                )}
                <span>
                  {profile?.is_public ? 'Public Portfolio: ON' : 'Private Portfolio'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-2xs transition"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-rose-200/90 bg-rose-50/40 hover:bg-rose-100 text-rose-600 text-xs font-semibold transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>

          {/* Conditional Shareable Portfolio Link Bar */}
          {profile?.is_public && (
            <div className="mt-5 p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <Globe className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="text-xs font-medium text-indigo-900">
                  Your public portfolio is active and shareable with recruiters
                </span>
                <code className="px-2 py-0.5 rounded-md bg-white/90 border border-indigo-100 text-[11px] text-indigo-700 font-mono truncate max-w-full sm:max-w-xs">
                  {shareUrl}
                </code>
              </div>

              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0 transition"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Share Link</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Structured Academic Identity Grid */}
          <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-4 flex items-center gap-3.5 hover:border-slate-300/80 transition">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Email Address
                </p>
                <p className="text-sm font-semibold text-slate-800 truncate" title={user?.email}>
                  {user?.email || 'student@vestigia.app'}
                </p>
              </div>
            </div>

            <div className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-4 flex items-center gap-3.5 hover:border-slate-300/80 transition">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Institution
                </p>
                <p className="text-sm font-semibold text-slate-800 truncate" title={profile?.college}>
                  {profile?.college || 'Rajalakshmi Institute of Technology'}
                </p>
              </div>
            </div>

            <div className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-4 flex items-center gap-3.5 hover:border-slate-300/80 transition">
              <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Program &amp; Register No.
                </p>
                <p className="text-sm font-semibold text-slate-800 truncate">
                  {profile?.department || 'Computer Science Student'}
                  {profile?.roll_number ? ` • ${profile.roll_number}` : ''}
                </p>
              </div>
            </div>

            <div className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-4 flex items-center gap-3.5 hover:border-slate-300/80 transition">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CalendarRange className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Academic Timeline
                </p>
                <p className="text-sm font-semibold text-slate-800 truncate">
                  Joined {profile?.joining_year || 'August 2022'} • Graduating{' '}
                  {profile?.graduating_year || 'May 2026'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded 4-Card Activity Overview Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Activity Overview</h2>
          <span className="text-xs text-slate-500">Click any category to manage records</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {activityCards.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                role="button"
                tabIndex={0}
                onClick={() => navigate(item.route)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(item.route);
                  }
                }}
                className="group bg-white rounded-2xl border border-slate-200/80 p-5 text-center shadow-sm hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <div
                  className={`w-11 h-11 rounded-xl mx-auto flex items-center justify-center group-hover:scale-105 transition-transform ${item.iconTone}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-2xl font-bold text-slate-900 tabular-nums mt-3">
                  {item.count}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mt-1">
                  {item.label}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Edit Profile</h3>
                <p className="text-xs text-slate-500">Update your academic identity and timeline</p>
              </div>
              <button
                type="button"
                onClick={() => !saving && setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
                disabled={saving}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.fullName}
                    onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                    disabled={saving}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    placeholder="Your Full Name"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Roll / Register Number
                  </label>
                  <input
                    type="text"
                    value={editForm.rollNumber}
                    onChange={(e) => setEditForm({ ...editForm, rollNumber: e.target.value })}
                    disabled={saving}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    placeholder="e.g. 2117250020528"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    disabled={saving}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    placeholder="e.g. Computer Science and Engineering"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    College / Institution
                  </label>
                  <input
                    type="text"
                    value={editForm.college}
                    onChange={(e) => setEditForm({ ...editForm, college: e.target.value })}
                    disabled={saving}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    placeholder="e.g. Rajalakshmi Institute of Technology"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Joining Year
                  </label>
                  <input
                    type="text"
                    value={editForm.joiningYear}
                    onChange={(e) => setEditForm({ ...editForm, joiningYear: e.target.value })}
                    disabled={saving}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    placeholder="e.g. August 2025"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Graduating Year
                  </label>
                  <input
                    type="text"
                    value={editForm.graduatingYear}
                    onChange={(e) => setEditForm({ ...editForm, graduatingYear: e.target.value })}
                    disabled={saving}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    placeholder="e.g. May 2029"
                  />
                </div>
              </div>

              {saveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Profile updated successfully!</span>
                </div>
              )}

              <div className="flex gap-2.5 justify-end pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || saveSuccess}
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
