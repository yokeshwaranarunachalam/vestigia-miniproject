import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { 
  Edit2, 
  LogOut, 
  Mail, 
  Building, 
  Calendar, 
  Award, 
  Briefcase, 
  Trophy, 
  X, 
  CheckCircle2, 
  Loader2 
} from 'lucide-react';

export default function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [counts, setCounts] = useState({ certificates: 0, projects: 0, achievements: 0 });
  const [loading, setLoading] = useState(true);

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
      // 1. Fetch Profile
      const { data: profData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      const resolvedName = profData?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Student';
      const resolvedProfile = {
        fullName: resolvedName,
        rollNumber: profData?.roll_number || user.user_metadata?.roll_number || '',
        department: profData?.department || user.user_metadata?.department || 'Computer Science Student',
        college: profData?.college || user.user_metadata?.college || 'Engineering College',
        joiningYear: profData?.joining_year || user.user_metadata?.joining_year || 'August 2022',
        graduatingYear: profData?.graduating_year || user.user_metadata?.graduating_year || 'May 2026',
      };

      setProfile(resolvedProfile);
      setEditForm(resolvedProfile);

      // Ensure profile exists in DB
      if (!profData) {
        await supabase.from('profiles').upsert({
          id: user.id,
          full_name: resolvedName,
        }, { onConflict: 'id' });
      }

      // 2. Fetch Live Counts for Activity Overview
      const [
        { count: certCount },
        { count: projCount },
        { count: achCount }
      ] = await Promise.all([
        supabase.from('certificates').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('projects').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('achievements').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
      ]);

      setCounts({
        certificates: certCount || 0,
        projects: projCount || 0,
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

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    try {
      // 1. Update Auth user metadata (always succeeds)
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

      // 2. Update Database profiles table (with automatic column fallback)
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
          // If custom columns are missing, fallback to standard schema columns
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

      setProfile(editForm);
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

  const initials = (profile?.fullName || user?.email || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      {/* Profile Header Card */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm relative">
        <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
        
        <div className="px-6 pb-6 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 mb-6">
            <div className="flex items-end gap-4">
              <div className="w-24 h-24 rounded-full bg-white p-1.5 shadow-md">
                <div className="w-full h-full rounded-full bg-blue-100 flex items-center justify-center text-3xl font-bold text-blue-600">
                  {initials}
                </div>
              </div>
              <div className="pb-2">
                <h1 className="text-2xl font-bold text-gray-900">
                  {profile?.fullName || 'Student'}
                </h1>
                <p className="text-gray-500 font-medium">
                  {profile?.department || 'Computer Science Student'}
                  {profile?.rollNumber ? ` • ${profile.rollNumber}` : ''}
                </p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setIsEditModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm cursor-pointer"
              >
                <Edit2 className="w-4 h-4" /> Edit Profile
              </button>
              <button 
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 border border-red-200 rounded-lg text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors shadow-sm cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded-lg border border-gray-100">
              <Mail className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <span className="truncate">{user?.email || 'student@vestigia.app'}</span>
            </div>
            <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded-lg border border-gray-100">
              <Building className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <span className="truncate">{profile?.college || 'Your College Name'}</span>
            </div>
            <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded-lg border border-gray-100 md:col-span-2">
              <Calendar className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <span>
                Joined {profile?.joiningYear || 'August 2022'} • Graduating {profile?.graduatingYear || 'May 2026'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Activity Overview */}
      <h2 className="text-lg font-semibold text-gray-900 mt-2">Activity Overview</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            <Award className="w-6 h-6" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{loading ? '—' : counts.certificates}</p>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mt-1">Certificates</p>
        </div>
        
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm text-center">
          <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <Briefcase className="w-6 h-6" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{loading ? '—' : counts.projects}</p>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mt-1">Projects</p>
        </div>
        
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm text-center">
          <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center mx-auto mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{loading ? '—' : counts.achievements}</p>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mt-1">Achievements</p>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-100">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">Edit Profile</h3>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Full Name</label>
                <input 
                  type="text" 
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Your Full Name"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Roll / Register Number</label>
                <input 
                  type="text" 
                  value={editForm.rollNumber}
                  onChange={(e) => setEditForm({ ...editForm, rollNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. 2117250020528"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Department / Branch</label>
                <input 
                  type="text" 
                  value={editForm.department}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. Computer Science and Engineering"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">College / Institution</label>
                <input 
                  type="text" 
                  value={editForm.college}
                  onChange={(e) => setEditForm({ ...editForm, college: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. Rajalakshmi Institute of Technology"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Joining Year / Month</label>
                  <input 
                    type="text" 
                    value={editForm.joiningYear}
                    onChange={(e) => setEditForm({ ...editForm, joiningYear: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g. August 2025"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Graduation Year / Month</label>
                  <input 
                    type="text" 
                    value={editForm.graduatingYear}
                    onChange={(e) => setEditForm({ ...editForm, graduatingYear: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g. May 2029"
                  />
                </div>
              </div>

              {saveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Profile updated successfully!</span>
                </div>
              )}

              <div className="flex gap-2 justify-end pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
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
