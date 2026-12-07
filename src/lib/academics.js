import { supabase } from './supabase';

const GRADE_POINTS = {
  'O': 10,
  'A+': 9,
  'A': 8,
  'B+': 7,
  'B': 6,
  'C': 5,
  'F': 0,
  'RA': 0,
};

/**
 * Fetch academic records for a given semester.
 * Tries the get-academics Edge Function first; gracefully falls back to direct DB queries.
 * @param {number|string} semester
 * @returns {Promise<{ subjects: Array, gpa?: number, cgpa?: number }>}
 */
export async function getAcademics(semester) {
  const semNumber = Number(semester);

  // 1. Attempt via Edge Function
  try {
    const { data, error } = await supabase.functions.invoke('get-academics', {
      body: { semester: semNumber },
    });
    if (!error && data) {
      return data;
    }
  } catch (fnErr) {
    console.warn('[getAcademics] Edge Function not reachable, falling back to direct database:', fnErr);
  }

  // 2. Direct Database Fallback
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { subjects: [], gpa: null, cgpa: null };
  }

  const { data: semRow, error: semErr } = await supabase
    .from('semesters')
    .select('*')
    .eq('user_id', user.id)
    .eq('semester', semNumber)
    .maybeSingle();

  if (semErr) {
    console.error(`[getAcademics] DB query error for semester ${semNumber}:`, semErr);
    throw semErr;
  }

  // Re-calculate cumulative CGPA across all uploaded semesters
  const { data: allSems } = await supabase
    .from('semesters')
    .select('subjects')
    .eq('user_id', user.id);

  let totalPoints = 0;
  let totalCredits = 0;
  if (allSems && allSems.length > 0) {
    for (const s of allSems) {
      const subs = Array.isArray(s.subjects) ? s.subjects : [];
      for (const sub of subs) {
        const creds = Number(sub.credits) || 0;
        const gradePoint = GRADE_POINTS[sub.grade] ?? 0;
        totalPoints += creds * gradePoint;
        totalCredits += creds;
      }
    }
  }
  const calculatedCgpa = totalCredits > 0 ? Number((totalPoints / totalCredits).toFixed(2)) : (semRow?.cgpa ?? null);

  return {
    subjects: semRow?.subjects || [],
    gpa: semRow?.gpa ?? null,
    cgpa: calculatedCgpa ?? semRow?.cgpa ?? null,
  };
}

/**
 * Save marks/subjects for a semester.
 * Tries the save-semester Edge Function first; gracefully falls back to direct DB upsert.
 * @param {number|string} semester
 * @param {Array<{ name: string, credits: number, grade: string }>} subjects
 * @returns {Promise<any>}
 */
export async function saveSemester(semester, subjects) {
  const semNumber = Number(semester);

  // 1. Attempt via Edge Function
  try {
    const { data, error } = await supabase.functions.invoke('save-semester', {
      body: {
        semester: semNumber,
        subjects,
      },
    });
    if (!error && data) {
      return data;
    }
  } catch (fnErr) {
    console.warn('[saveSemester] Edge Function not reachable, falling back to direct database:', fnErr);
  }

  // 2. Direct Database Fallback
  const { data: { user }, error: userErr } = await supabase.auth.getUser();
  if (userErr || !user) {
    throw new Error('You must be logged in to save marks.');
  }

  // Ensure user profile exists to satisfy foreign key (semesters_user_id_fkey)
  try {
    await supabase.from('profiles').upsert({
      id: user.id,
      full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Student',
    }, { onConflict: 'id' });
  } catch (pErr) {
    console.warn('[saveSemester] Note on profile upsert:', pErr);
  }

  // Compute SGPA for current semester
  let semPoints = 0;
  let semCredits = 0;
  for (const s of subjects) {
    const c = Number(s.credits) || 0;
    const gp = GRADE_POINTS[s.grade] ?? 0;
    semPoints += c * gp;
    semCredits += c;
  }
  const gpa = semCredits > 0 ? Number((semPoints / semCredits).toFixed(2)) : 0;

  // Upsert current semester
  const { error: upsertErr } = await supabase
    .from('semesters')
    .upsert({
      user_id: user.id,
      semester: semNumber,
      subjects,
      gpa,
      cgpa: gpa,
    }, { onConflict: 'user_id,semester' });

  if (upsertErr) throw upsertErr;

  // Recompute cumulative CGPA
  const { data: allSems } = await supabase
    .from('semesters')
    .select('subjects')
    .eq('user_id', user.id);

  let totalPts = 0;
  let totalCreds = 0;
  for (const s of (allSems || [])) {
    const subs = Array.isArray(s.subjects) ? s.subjects : [];
    for (const sub of subs) {
      const c = Number(sub.credits) || 0;
      const gp = GRADE_POINTS[sub.grade] ?? 0;
      totalPts += c * gp;
      totalCreds += c;
    }
  }
  const cgpa = totalCreds > 0 ? Number((totalPts / totalCreds).toFixed(2)) : gpa;

  // Update CGPA on the row
  await supabase
    .from('semesters')
    .update({ cgpa })
    .eq('user_id', user.id)
    .eq('semester', semNumber);

  return { success: true, semester: semNumber, gpa, cgpa, subjects };
}

/**
 * Delete a semester's academic record and recalculate CGPA.
 * @param {number|string} semester
 * @returns {Promise<{ success: boolean }>}
 */
export async function deleteSemester(semester) {
  const semNumber = Number(semester);
  const { data: { user }, error: userErr } = await supabase.auth.getUser();
  if (userErr || !user) {
    throw new Error('You must be logged in to delete semester marks.');
  }

  const { error: deleteErr } = await supabase
    .from('semesters')
    .delete()
    .eq('user_id', user.id)
    .eq('semester', semNumber);

  if (deleteErr) throw deleteErr;

  // Recompute cumulative CGPA for remaining semesters
  const { data: remainingSems } = await supabase
    .from('semesters')
    .select('subjects')
    .eq('user_id', user.id);

  if (remainingSems && remainingSems.length > 0) {
    let totalPts = 0;
    let totalCreds = 0;
    for (const s of remainingSems) {
      const subs = Array.isArray(s.subjects) ? s.subjects : [];
      for (const sub of subs) {
        const c = Number(sub.credits) || 0;
        const gp = GRADE_POINTS[sub.grade] ?? 0;
        totalPts += c * gp;
        totalCreds += c;
      }
    }
    const newCgpa = totalCreds > 0 ? Number((totalPts / totalCreds).toFixed(2)) : 0;
    await supabase
      .from('semesters')
      .update({ cgpa: newCgpa })
      .eq('user_id', user.id);
  }

  return { success: true, semester: semNumber };
}
