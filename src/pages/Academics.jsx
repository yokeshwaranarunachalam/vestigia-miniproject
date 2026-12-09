import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getAcademics, saveSemester, deleteSemester } from '../lib/academics';
import { validateFile } from '../lib/fileValidation';
import { supabase } from '../lib/supabase';
import { friendlyError } from '../lib/errors';
import {
  Download,
  Upload,
  BookOpen,
  TrendingUp,
  Plus,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileSpreadsheet,
} from 'lucide-react';

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const GRADE_OPTIONS = ['O', 'A+', 'A', 'B+', 'B', 'C', 'F', 'RA'];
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

function sanitizeSubjectName(name) {
  const cleaned = String(name || '').replace(/^\d+[\s.)-]+/, '').trim();
  return cleaned || String(name || '');
}

function getGradeBadgeClass(grade) {
  const g = String(grade || '').toUpperCase();
  if (g === 'O') return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
  if (g === 'A+') return 'bg-teal-50 text-teal-700 border border-teal-200';
  if (g === 'A') return 'bg-blue-50 text-blue-700 border border-blue-200';
  if (g === 'B+') return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
  if (g === 'B' || g === 'C') return 'bg-amber-50 text-amber-700 border border-amber-200';
  return 'bg-rose-50 text-rose-700 border border-rose-200';
}

function getStandingInfo(cgpaValue) {
  if (cgpaValue == null || isNaN(cgpaValue)) {
    return { label: 'No records yet', cls: 'bg-slate-100 text-slate-500' };
  }
  const num = Number(cgpaValue);
  if (num >= 8.5) {
    return { label: 'First Class with Distinction', cls: 'bg-emerald-50 text-emerald-700' };
  }
  if (num >= 7.5) {
    return { label: 'First Class Standing', cls: 'bg-blue-50 text-blue-700' };
  }
  return { label: 'Good Standing', cls: 'bg-slate-100 text-slate-700' };
}

export default function Academics() {
  const [activeSem, setActiveSem] = useState(1);
  const [semesterData, setSemesterData] = useState({ subjects: [], gpa: null, cgpa: null });
  const [recordedSemesters, setRecordedSemesters] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  // Marksheet Upload Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadSem, setUploadSem] = useState(1);
  const [uploadFile, setUploadFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [subjectRows, setSubjectRows] = useState([
    { id: 1, name: '', credits: 3, grade: 'A' },
  ]);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [deletingSem, setDeletingSem] = useState(false);

  // Refresh which semesters have recorded data
  const refreshRecordedSemesters = useCallback(async () => {
    try {
      const { data: rows } = await supabase
        .from('semesters')
        .select('semester, gpa, subjects');
      if (Array.isArray(rows)) {
        const set = new Set();
        for (const r of rows) {
          if (r.gpa != null || (Array.isArray(r.subjects) && r.subjects.length > 0)) {
            set.add(Number(r.semester));
          }
        }
        setRecordedSemesters(set);
      }
    } catch (_) {
      // Ignore silent indicator refresh errors
    }
  }, []);

  useEffect(() => {
    refreshRecordedSemesters();
  }, [refreshRecordedSemesters]);

  // Load academics data for active semester
  const loadSemesterData = useCallback(async (sem) => {
    setLoading(true);
    setFetchError(null);
    try {
      const data = await getAcademics(sem);
      const subjects = data?.subjects || data?.data?.subjects || (Array.isArray(data) ? data : []);
      const gpa = data?.gpa ?? data?.sgpa ?? data?.data?.gpa ?? null;
      const cgpa = data?.cgpa ?? data?.data?.cgpa ?? null;

      setSemesterData({
        subjects,
        gpa,
        cgpa,
      });

      setRecordedSemesters((prev) => {
        const next = new Set(prev);
        if (gpa != null || subjects.length > 0) {
          next.add(Number(sem));
        } else {
          next.delete(Number(sem));
        }
        return next;
      });
    } catch (err) {
      console.warn(`[Academics] Failed to load data for semester ${sem}:`, err);
      setSemesterData({ subjects: [], gpa: null, cgpa: null });
      setFetchError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSemesterData(activeSem);
  }, [activeSem, loadSemesterData]);

  // Handle Download Report (window.print())
  const handleDownloadReport = () => {
    // TODO: Replace window.print() with a dedicated PDF export library (e.g. jsPDF / html2pdf) later
    window.print();
  };

  const handleDeleteSemester = async () => {
    const confirmed = window.confirm(`Are you sure you want to delete all marks for Semester ${activeSem}?`);
    if (!confirmed) return;

    setDeletingSem(true);
    try {
      await deleteSemester(activeSem);
      await Promise.all([loadSemesterData(activeSem), refreshRecordedSemesters()]);
    } catch (err) {
      alert(`Failed to delete semester records: ${friendlyError(err)}`);
    } finally {
      setDeletingSem(false);
    }
  };

  // Open Upload Modal
  const openUploadModal = () => {
    setUploadSem(activeSem);
    setSubjectRows([
      { id: Date.now(), name: '', credits: 3, grade: 'A' },
    ]);
    setUploadFile(null);
    setFileError(null);
    setFormError(null);
    setSubmitSuccess(false);
    setIsModalOpen(true);
  };

  // Subject rows manipulation in modal
  const handleAddSubjectRow = () => {
    setSubjectRows((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), name: '', credits: 3, grade: 'A' },
    ]);
  };

  const handleRemoveSubjectRow = (id) => {
    if (subjectRows.length <= 1) {
      setFormError('You must include at least one subject row.');
      return;
    }
    setSubjectRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleSubjectChange = (id, field, value) => {
    setSubjectRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
    if (formError) setFormError(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setUploadFile(null);
      setFileError(null);
      return;
    }

    const validation = validateFile(file);
    if (!validation.valid) {
      setFileError(validation.error);
      setUploadFile(null);
      e.target.value = '';
    } else {
      setFileError(null);
      setUploadFile(file);
    }
  };

  // Client-side validation & submission
  const handleSubmitMarksheet = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (uploadFile) {
      const validation = validateFile(uploadFile);
      if (!validation.valid) {
        setFormError(validation.error);
        return;
      }
    }

    if (!subjectRows || subjectRows.length === 0) {
      setFormError('Please add at least one subject.');
      return;
    }

    const trimmedNames = [];
    for (let i = 0; i < subjectRows.length; i++) {
      const row = subjectRows[i];
      const name = (row.name || '').trim();
      const credits = Number(row.credits);

      if (!name) {
        setFormError(`Subject name in row ${i + 1} cannot be empty.`);
        return;
      }

      if (!Number.isInteger(credits) || credits <= 0) {
        setFormError(`Credits for "${name}" must be a positive whole number.`);
        return;
      }

      if (!GRADE_OPTIONS.includes(row.grade)) {
        setFormError(`Please select a valid grade for "${name}".`);
        return;
      }

      const lowerName = name.toLowerCase();
      if (trimmedNames.includes(lowerName)) {
        setFormError(`Duplicate subject detected: "${name}". Each subject must be unique.`);
        return;
      }
      trimmedNames.push(lowerName);
    }

    // Format subjects payload (do NOT compute or send gpa/cgpa from client)
    const payloadSubjects = subjectRows.map((row) => ({
      name: row.name.trim(),
      credits: Number(row.credits),
      grade: row.grade,
    }));

    setSubmitting(true);
    try {
      await saveSemester(uploadSem, payloadSubjects);

      if (uploadFile) {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const sanitizedName = uploadFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
            const storagePath = `${user.id}/${Date.now()}-${sanitizedName}`;
            await supabase.storage.from('certificates').upload(storagePath, uploadFile, { upsert: false });
            await supabase.from('uploads').insert({
              user_id: user.id,
              kind: 'marksheet',
              file_name: uploadFile.name,
              file_size_bytes: uploadFile.size,
              storage_path: storagePath,
            });
          }
        } catch (uploadErr) {
          console.warn('[Academics] Failed to record marksheet upload:', uploadErr);
        }
      }

      setSubmitSuccess(true);
      await refreshRecordedSemesters();

      setTimeout(() => {
        setIsModalOpen(false);
        if (activeSem === uploadSem) {
          loadSemesterData(uploadSem);
        } else {
          setActiveSem(uploadSem);
        }
      }, 900);
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const currentSubjects = semesterData.subjects || [];
  const displayGpa = semesterData.gpa != null ? Number(semesterData.gpa).toFixed(2) : '—';
  const displayCgpa = semesterData.cgpa != null ? Number(semesterData.cgpa).toFixed(2) : '—';
  const standing = getStandingInfo(semesterData.cgpa);

  const totalCredits = useMemo(
    () => currentSubjects.reduce((sum, s) => sum + (Number(s.credits) || 0), 0),
    [currentSubjects]
  );

  // Grade & Credit Distribution grouped by tier
  const gradeDistribution = useMemo(() => {
    const tiers = [
      { key: 'O', label: 'O', barClass: 'bg-emerald-500', dotClass: 'bg-emerald-500', credits: 0, count: 0 },
      { key: 'A+', label: 'A+', barClass: 'bg-teal-500', dotClass: 'bg-teal-500', credits: 0, count: 0 },
      { key: 'A', label: 'A', barClass: 'bg-blue-500', dotClass: 'bg-blue-500', credits: 0, count: 0 },
      { key: 'B+', label: 'B+', barClass: 'bg-indigo-500', dotClass: 'bg-indigo-500', credits: 0, count: 0 },
      { key: 'OTHER', label: 'B / C / Other', barClass: 'bg-amber-500', dotClass: 'bg-amber-500', credits: 0, count: 0 },
    ];

    for (const s of currentSubjects) {
      const g = String(s.grade || '').toUpperCase();
      const c = Number(s.credits) || 0;
      let target = tiers[4];
      if (g === 'O') target = tiers[0];
      else if (g === 'A+') target = tiers[1];
      else if (g === 'A') target = tiers[2];
      else if (g === 'B+') target = tiers[3];

      target.credits += c;
      target.count += 1;
    }

    return tiers.filter((t) => t.count > 0);
  }, [currentSubjects]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Sem 1 - Sem 8 Pill Navigation */}
        <div className="flex items-center gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SEMESTERS.map((sem) => {
            const isActive = activeSem === sem;
            const hasData = recordedSemesters.has(sem);
            return (
              <button
                key={sem}
                type="button"
                onClick={() => setActiveSem(sem)}
                className={
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm font-semibold px-4 py-2 rounded-xl text-sm inline-flex items-center gap-2 transition-all whitespace-nowrap'
                    : 'bg-white text-slate-600 border border-slate-200/80 hover:border-indigo-200 hover:bg-indigo-50/40 px-4 py-2 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-all whitespace-nowrap'
                }
              >
                <span>Sem {sem}</span>
                {hasData && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-emerald-500'}`}
                    title="Recorded semester"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openUploadModal}
            className="bg-white border border-slate-200 hover:border-indigo-300 hover:bg-slate-50 text-slate-700 font-medium px-4 py-2 rounded-xl text-sm inline-flex items-center gap-2 shadow-xs transition print:hidden"
          >
            <Upload className="w-4 h-4 text-indigo-600" />
            <span>Upload Marksheet</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadReport}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl text-sm inline-flex items-center gap-2 shadow-sm transition print:hidden"
          >
            <Download className="w-4 h-4" />
            <span>Download Report</span>
          </button>
        </div>
      </div>

      {/* Fetch Error Banner */}
      {fetchError && (
        <div className="flex items-center gap-2.5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      {/* 3-Column Academic Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Selected Semester SGPA */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm print:shadow-none print:border-slate-300">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Semester {activeSem} GPA
              </p>
              <p className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums mt-1">
                {displayGpa}
              </p>
              <p className="mt-2 text-xs text-slate-500 tabular-nums">
                {totalCredits} Credits • {currentSubjects.length} {currentSubjects.length === 1 ? 'Subject' : 'Subjects'}
              </p>
            </div>
          </div>
        </div>

        {/* Card 2: Cumulative Overall CGPA */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm print:shadow-none print:border-slate-300">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Overall CGPA
              </p>
              <p className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums mt-1">
                {displayCgpa}
              </p>
              <div className="mt-2">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${standing.cls}`}>
                  {standing.label}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Grade & Credit Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm print:shadow-none print:border-slate-300 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Grade Distribution
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold tabular-nums">
              {totalCredits} Total Credits
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex gap-0.5 my-3.5">
            {totalCredits > 0 ? (
              gradeDistribution.map((tier) => {
                const pct = (tier.credits / totalCredits) * 100;
                return (
                  <div
                    key={tier.key}
                    className={`${tier.barClass} h-full transition-all duration-300`}
                    style={{ width: `${pct}%` }}
                    title={`${tier.label}: ${tier.credits} credits (${pct.toFixed(1)}%)`}
                  />
                );
              })
            ) : (
              <div className="h-full w-0" />
            )}
          </div>

          {gradeDistribution.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              {gradeDistribution.map((tier) => (
                <span key={tier.key} className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${tier.dotClass}`} />
                  <span>
                    {tier.label} ({tier.count})
                  </span>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No credit distribution for Semester {activeSem}</p>
          )}
        </div>
      </div>

      {/* Academic Transcript Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden print:shadow-none print:border-slate-300">
        {/* Card Header Bar */}
        <div className="px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-bold text-slate-900">
              Academic Record — Semester {activeSem}
            </h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Credit-weighted calculation
            </span>
          </div>

          {currentSubjects.length > 0 && !loading && (
            <button
              type="button"
              onClick={handleDeleteSemester}
              disabled={deletingSem}
              className="border border-rose-200 bg-rose-50/60 hover:bg-rose-100 text-rose-600 text-xs font-semibold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 transition print:hidden disabled:opacity-50"
              title={`Delete Semester ${activeSem} Marks`}
            >
              {deletingSem ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              <span>Delete Semester Marks</span>
            </button>
          )}
        </div>

        {/* Loading Skeletons / Transcript Table / Empty State */}
        {loading ? (
          <div className="overflow-x-auto animate-pulse">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Subject Name</th>
                  <th className="py-3.5 px-4 text-center">Type</th>
                  <th className="py-3.5 px-4 text-center">Credits</th>
                  <th className="py-3.5 px-4 text-center">Grade</th>
                  <th className="py-3.5 px-6 text-right">Grade Point</th>
                </tr>
              </thead>
              <tbody>
                {[0, 1, 2, 3, 4].map((row) => (
                  <tr key={row} className="border-b border-slate-100 last:border-b-0">
                    <td className="py-4 px-6"><div className="h-4 w-48 bg-slate-200 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-5 w-14 bg-slate-100 rounded-md mx-auto" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-6 bg-slate-100 rounded mx-auto" /></td>
                    <td className="py-4 px-4"><div className="h-6 w-9 bg-slate-100 rounded-lg mx-auto" /></td>
                    <td className="py-4 px-6"><div className="h-4 w-10 bg-slate-200 rounded ml-auto" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : currentSubjects.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="text-left py-3.5 px-6">Subject Name</th>
                  <th className="text-center py-3.5 px-4">Type</th>
                  <th className="text-center py-3.5 px-4 tabular-nums">Credits</th>
                  <th className="text-center py-3.5 px-4">Grade</th>
                  <th className="text-right py-3.5 px-6 tabular-nums">Grade Point</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {currentSubjects.map((subject, idx) => {
                  const cleanName = sanitizeSubjectName(subject.name);
                  const isLab = /lab|laboratory/i.test(cleanName);
                  const gradePoint =
                    subject.grade_point ?? subject.gradePoint ?? GRADE_POINTS[subject.grade] ?? 0;

                  return (
                    <tr
                      key={idx}
                      className="hover:bg-slate-50/80 transition-colors border-b border-slate-100 last:border-b-0"
                    >
                      <td className="py-3.5 px-6 font-medium text-slate-900">{cleanName}</td>
                      <td className="py-3.5 px-4 text-center">
                        {isLab ? (
                          <span className="bg-violet-50 text-violet-700 border border-violet-200/70 text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                            Lab
                          </span>
                        ) : (
                          <span className="bg-slate-100 text-slate-600 text-[11px] font-medium px-2.5 py-0.5 rounded-md">
                            Theory
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center text-slate-700 tabular-nums">
                        {parseInt(subject.credits, 10) || 0}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center justify-center min-w-[2.25rem] h-7 px-2 rounded-lg text-xs font-bold ${getGradeBadgeClass(
                            subject.grade
                          )}`}
                        >
                          {subject.grade}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right font-semibold text-slate-800 tabular-nums">
                        {Number(gradePoint).toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50/80 border-t border-slate-200/80 text-sm font-semibold text-slate-900">
                <tr>
                  <td className="py-3.5 px-6" colSpan={2}>
                    Semester {activeSem} Summary
                  </td>
                  <td className="py-3.5 px-4 text-center tabular-nums">{totalCredits}</td>
                  <td className="py-3.5 px-4" />
                  <td className="py-3.5 px-6 text-right text-indigo-700 tabular-nums">
                    {displayGpa}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 mx-auto mb-3 flex items-center justify-center">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              No subjects recorded for Semester {activeSem}
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              Upload your university marksheet (PDF, JPG, or PNG up to 2 MB) to automatically calculate SGPA and update your CGPA.
            </p>
            <button
              type="button"
              onClick={openUploadModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm print:hidden"
            >
              <Upload className="w-4 h-4" /> Upload Semester {activeSem} Marksheet
            </button>
          </div>
        )}
      </div>

      {/* Upload Marksheet Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto print:hidden">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Upload Marksheet</h3>
                <p className="text-xs text-slate-500">Record semester grades and subjects</p>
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

            {/* Modal Form */}
            <form onSubmit={handleSubmitMarksheet} className="p-6 space-y-6">
              {formError && (
                <div className="flex items-center gap-2.5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {submitSuccess && (
                <div className="flex items-center gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-xl">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>Marksheet saved successfully! Updating records...</span>
                </div>
              )}

              {/* Semester & File selection grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Select Semester
                  </label>
                  <select
                    value={uploadSem}
                    onChange={(e) => setUploadSem(Number(e.target.value))}
                    disabled={submitting}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  >
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Marksheet File (Optional)
                  </label>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                    onChange={handleFileChange}
                    disabled={submitting}
                    className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer border border-slate-300 rounded-xl p-1"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">JPG, PNG, or PDF (max 2 MB)</p>
                  {fileError && (
                    <p className="text-xs text-rose-600 mt-1 font-medium">{fileError}</p>
                  )}
                </div>
              </div>

              {/* Subjects Table Editor */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Subjects &amp; Grades
                  </label>
                  <button
                    type="button"
                    onClick={handleAddSubjectRow}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Subject Row
                  </button>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {subjectRows.map((row, index) => (
                    <div
                      key={row.id}
                      className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      <span className="text-xs font-semibold text-slate-400 w-5 text-center tabular-nums">
                        {index + 1}
                      </span>

                      <input
                        type="text"
                        placeholder="Subject Name (e.g. Mathematics-I)"
                        value={row.name}
                        onChange={(e) => handleSubjectChange(row.id, 'name', e.target.value)}
                        disabled={submitting}
                        className="flex-1 min-w-0 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        required
                      />

                      <div className="w-20">
                        <input
                          type="number"
                          placeholder="Credits"
                          min="1"
                          max="20"
                          value={row.credits}
                          onChange={(e) => handleSubjectChange(row.id, 'credits', e.target.value)}
                          disabled={submitting}
                          title="Credits (positive integer)"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-sm text-center text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          required
                        />
                      </div>

                      <div className="w-24">
                        <select
                          value={row.grade}
                          onChange={(e) => handleSubjectChange(row.id, 'grade', e.target.value)}
                          disabled={submitting}
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        >
                          {GRADE_OPTIONS.map((g) => (
                            <option key={g} value={g}>{g}</option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveSubjectRow(row.id)}
                        disabled={submitting || subjectRows.length <= 1}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg disabled:opacity-30 disabled:hover:text-slate-400"
                        title="Delete row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Form Actions */}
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
                    'Submit Marksheet'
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
