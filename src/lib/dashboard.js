import { supabase } from './supabase';

/**
 * Format CGPA change percentage with explicit sign (+ or -)
 * @param {number|null} percent
 * @returns {string}
 */
export function formatCgpaChange(percent) {
  if (percent === null || percent === undefined || isNaN(percent)) {
    return '';
  }
  const num = Number(percent);
  if (num > 0) {
    return `+${num.toFixed(1)}%`;
  }
  if (num < 0) {
    return `${num.toFixed(1)}%`;
  }
  return '0.0%';
}

/**
 * Fetch complete dashboard metrics, counts, GPA trend, and recent uploads.
 * Tries the get_dashboard RPC first; gracefully falls back to direct queries if needed.
 * @returns {Promise<{
 *   current_cgpa: number|null,
 *   previous_cgpa: number|null,
 *   cgpa_change_percent: number|null,
 *   total_certificates: number,
 *   projects_built: number,
 *   hackathons: number,
 *   gpa_trend: Array<{ semester: number, gpa: number }>,
 *   recent_uploads: Array<{ id: string, kind: string, file_name: string, file_size_bytes: number, storage_path: string, created_at: string }>
 * }>}
 */
export async function getDashboard() {
  // 1. Try RPC get_dashboard
  try {
    const { data, error } = await supabase.rpc('get_dashboard');
    if (!error && data) {
      return data;
    }
  } catch (rpcErr) {
    console.warn('[getDashboard] RPC failed, falling back to direct queries:', rpcErr);
  }

  // 2. Direct Queries Fallback
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return {
        current_cgpa: null,
        previous_cgpa: null,
        cgpa_change_percent: null,
        total_certificates: 0,
        projects_built: 0,
        hackathons: 0,
        gpa_trend: [],
        recent_uploads: [],
      };
    }

    const [
      { data: semesters },
      { count: certCount },
      { count: projCount },
      { count: hackCount },
      { data: recentUploads },
    ] = await Promise.all([
      supabase
        .from('semesters')
        .select('semester, gpa, cgpa, subjects')
        .eq('user_id', user.id)
        .order('semester', { ascending: true }),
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
        .from('uploads')
        .select('id, kind, file_name, file_size_bytes, storage_path, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(3),
    ]);

    const sems = semesters || [];
    const highestSem = sems.length > 0 ? sems[sems.length - 1] : null;
    const secondHighestSem = sems.length > 1 ? sems[sems.length - 2] : null;

    let cgpaChangePercent = null;
    if (highestSem?.cgpa != null && secondHighestSem?.cgpa != null && secondHighestSem.cgpa > 0) {
      cgpaChangePercent = Number(
        (((highestSem.cgpa - secondHighestSem.cgpa) / secondHighestSem.cgpa) * 100).toFixed(1)
      );
    }

    const GRADE_MAP = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'F': 0, 'RA': 0 };
    const gpaTrend = sems.map((s) => {
      let gpaVal = s.gpa != null ? Number(s.gpa) : null;
      if ((gpaVal == null || isNaN(gpaVal)) && Array.isArray(s.subjects) && s.subjects.length > 0) {
        let pts = 0;
        let crs = 0;
        for (const sub of s.subjects) {
          const c = Number(sub.credits) || 0;
          const gp = GRADE_MAP[sub.grade] ?? 0;
          pts += c * gp;
          crs += c;
        }
        gpaVal = crs > 0 ? Number((pts / crs).toFixed(2)) : 0;
      }
      return { semester: s.semester, gpa: gpaVal != null && !isNaN(gpaVal) ? gpaVal : 0 };
    });

    return {
      current_cgpa: highestSem?.cgpa ?? null,
      previous_cgpa: secondHighestSem?.cgpa ?? null,
      cgpa_change_percent: cgpaChangePercent,
      total_certificates: certCount || 0,
      projects_built: projCount || 0,
      hackathons: hackCount || 0,
      gpa_trend: gpaTrend,
      recent_uploads: recentUploads || [],
    };
  } catch (err) {
    console.error('[getDashboard] Direct query fallback error:', err);
    return {
      current_cgpa: null,
      previous_cgpa: null,
      cgpa_change_percent: null,
      total_certificates: 0,
      projects_built: 0,
      hackathons: 0,
      gpa_trend: [],
      recent_uploads: [],
    };
  }
}

/**
 * Search across all portfolio collections
 * @param {string} q
 * @returns {Promise<{ certificates: Array, projects: Array, achievements: Array, hackathons: Array }>}
 */
export async function searchAll(q) {
  const query = (q || '').trim();
  if (query.length < 2) {
    return {
      certificates: [],
      projects: [],
      achievements: [],
      hackathons: [],
    };
  }

  // 1. Try RPC
  try {
    const { data, error } = await supabase.rpc('search_all', { q: query });
    if (!error && data) {
      return data;
    }
  } catch (rpcErr) {
    console.warn('[searchAll] RPC failed, falling back to direct queries:', rpcErr);
  }

  // 2. Direct Query Fallback
  const [certs, projs, achs, hacks] = await Promise.all([
    supabase
      .from('certificates')
      .select('id, title, provider, issued_on')
      .or(`title.ilike.%${query}%,provider.ilike.%${query}%`)
      .limit(5),
    supabase
      .from('projects')
      .select('id, title, description, tech_stack, project_url, github_url')
      .ilike('title', `%${query}%`)
      .limit(5),
    supabase
      .from('achievements')
      .select('id, title, organization, achieved_on')
      .ilike('title', `%${query}%`)
      .limit(5),
    supabase
      .from('hackathons')
      .select('id, event_name, project_name, event_date, location, prize')
      .or(`event_name.ilike.%${query}%,project_name.ilike.%${query}%`)
      .limit(5),
  ]);

  return {
    certificates: certs.data || [],
    projects: projs.data || [],
    achievements: achs.data || [],
    hackathons: hacks.data || [],
  };
}
