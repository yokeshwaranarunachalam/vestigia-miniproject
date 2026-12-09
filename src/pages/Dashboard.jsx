import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Award,
  FolderGit2,
  Code2,
  TrendingUp,
  TrendingDown,
  Plus,
} from 'lucide-react';
import { getDashboard } from '../lib/dashboard';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import KpiCard from '../components/dashboard/KpiCard';
import GpaTrajectoryChart from '../components/dashboard/GpaTrajectoryChart';
import PortfolioReadinessCard from '../components/dashboard/PortfolioReadinessCard';
import RecentUploadsCard from '../components/dashboard/RecentUploadsCard';

function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 bg-slate-200 rounded-lg" />
          <div className="h-4 w-72 bg-slate-100 rounded-lg" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-36 bg-slate-200 rounded-xl" />
          <div className="h-9 w-28 bg-slate-200 rounded-xl" />
        </div>
      </div>

      {/* KPI Skeletons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200/80 p-5 h-36 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 bg-slate-200 rounded" />
              <div className="w-10 h-10 bg-slate-100 rounded-xl" />
            </div>
            <div className="h-8 w-20 bg-slate-200 rounded-lg" />
            <div className="h-3.5 w-32 bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      {/* Main Grid Skeletons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 h-[340px] flex flex-col justify-between">
          <div className="flex justify-between">
            <div className="space-y-2">
              <div className="h-5 w-48 bg-slate-200 rounded" />
              <div className="h-3.5 w-64 bg-slate-100 rounded" />
            </div>
            <div className="h-8 w-32 bg-slate-100 rounded-xl" />
          </div>
          <div className="h-56 w-full bg-slate-50 rounded-xl" />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 h-44 space-y-4">
            <div className="flex justify-between">
              <div className="h-5 w-32 bg-slate-200 rounded" />
              <div className="h-6 w-12 bg-slate-200 rounded" />
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full" />
            <div className="grid grid-cols-2 gap-2.5">
              <div className="h-9 bg-slate-100 rounded-xl" />
              <div className="h-9 bg-slate-100 rounded-xl" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 h-48 space-y-3">
            <div className="h-5 w-32 bg-slate-200 rounded" />
            <div className="h-11 bg-slate-100 rounded-xl" />
            <div className="h-11 bg-slate-100 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [achievementsCount, setAchievementsCount] = useState(0);
  const [profileInfo, setProfileInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadDashboardData = async () => {
      try {
        const [dashRes, achRes, profRes] = await Promise.all([
          getDashboard().catch(() => null),
          supabase
            .from('achievements')
            .select('*', { count: 'exact', head: true })
            .then((r) => r.count || 0)
            .catch(() => 0),
          user?.id
            ? supabase
                .from('profiles')
                .select('full_name, department, college')
                .eq('id', user.id)
                .maybeSingle()
                .then((r) => r.data || null)
                .catch(() => null)
            : Promise.resolve(null),
        ]);

        if (!cancelled) {
          setData(dashRes);
          setAchievementsCount(achRes);
          setProfileInfo(profRes);
        }
      } catch (err) {
        console.warn('[Dashboard] Failed to load dashboard data:', err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboardData();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const rawName =
    profileInfo?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Student';
  const firstName = String(rawName).trim().split(/\s+/)[0] || 'Student';

  const department = profileInfo?.department || user?.user_metadata?.department;
  const college = profileInfo?.college || user?.user_metadata?.college;
  const standingSubtitle =
    department && college
      ? `${department} • ${college}`
      : department || college || 'Here is your verified academic & portfolio snapshot';

  const currentCgpa = data?.current_cgpa != null ? Number(data.current_cgpa).toFixed(2) : '—';
  const certificatesCount = Number(data?.total_certificates) || 0;
  const projectsCount = Number(data?.projects_built) || 0;
  const hackathonsCount = Number(data?.hackathons) || 0;
  const gpaTrend = Array.isArray(data?.gpa_trend) ? data.gpa_trend : [];
  const recentUploads = Array.isArray(data?.recent_uploads) ? data.recent_uploads : [];

  // Compute semester-over-semester SGPA delta from latest two semesters
  const sortedTrend = [...gpaTrend].sort((a, b) => Number(a.semester) - Number(b.semester));
  let cgpaFooter = <span className="text-slate-500">No semesters recorded</span>;

  if (sortedTrend.length === 1) {
    cgpaFooter = <span className="text-slate-500">First semester recorded</span>;
  } else if (sortedTrend.length >= 2) {
    const latest = sortedTrend[sortedTrend.length - 1];
    const prev = sortedTrend[sortedTrend.length - 2];
    const diff = Number(latest.gpa) - Number(prev.gpa);
    const formattedDiff = `${diff >= 0 ? '+' : ''}${diff.toFixed(2)}`;

    if (diff > 0) {
      cgpaFooter = (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold tabular-nums">
          <TrendingUp className="w-3 h-3" />
          {formattedDiff} vs Sem {prev.semester}
        </span>
      );
    } else if (diff < 0) {
      cgpaFooter = (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold tabular-nums">
          <TrendingDown className="w-3 h-3" />
          {formattedDiff} vs Sem {prev.semester}
        </span>
      );
    } else {
      cgpaFooter = (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold tabular-nums">
          0.00 vs Sem {prev.semester}
        </span>
      );
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Welcome & Quick-Action Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{standingSubtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('/academics')}
            className="inline-flex items-center gap-1.5 rounded-xl text-xs font-semibold px-3.5 py-2 transition-all bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 text-indigo-600" />
            Upload Marksheet
          </button>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="inline-flex items-center gap-1.5 rounded-xl text-xs font-semibold px-3.5 py-2 transition-all bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Project
          </button>
        </div>
      </div>

      {/* Top 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          label="Current CGPA"
          value={currentCgpa}
          icon={GraduationCap}
          iconTone="bg-blue-50 text-blue-600"
          footer={cgpaFooter}
          onClick={() => navigate('/academics')}
        />
        <KpiCard
          label="Total Certificates"
          value={certificatesCount}
          icon={Award}
          iconTone="bg-indigo-50 text-indigo-600"
          footer={<span className="text-slate-500">Verified credentials</span>}
          onClick={() => navigate('/certificates')}
        />
        <KpiCard
          label="Projects Built"
          value={projectsCount}
          icon={FolderGit2}
          iconTone="bg-violet-50 text-violet-600"
          footer={<span className="text-slate-500">GitHub &amp; live builds</span>}
          onClick={() => navigate('/projects')}
        />
        <KpiCard
          label="Hackathons"
          value={hackathonsCount}
          icon={Code2}
          iconTone="bg-amber-50 text-amber-600"
          footer={<span className="text-slate-500">Competitions logged</span>}
          onClick={() => navigate('/hackathons')}
        />
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <GpaTrajectoryChart
            gpaTrend={gpaTrend}
            currentCgpa={data?.current_cgpa}
            onAddMarks={() => navigate('/academics')}
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <PortfolioReadinessCard
            hasCgpa={data?.current_cgpa != null}
            certificatesCount={certificatesCount}
            projectsCount={projectsCount}
            hackathonsCount={hackathonsCount}
            achievementsCount={achievementsCount}
          />
          <RecentUploadsCard recentUploads={recentUploads} />
        </div>
      </div>
    </div>
  );
}
