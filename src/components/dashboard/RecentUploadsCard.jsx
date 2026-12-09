import React from 'react';
import { Link } from 'react-router-dom';
import { Award, FileText, UploadCloud } from 'lucide-react';

function formatFileSize(bytes) {
  if (!bytes) return '< 1 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${mb.toFixed(1)} MB`;
}

function formatRelativeTime(dateStr) {
  if (!dateStr) return 'Recently';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins <= 1 ? 'Just now' : `${mins}m ago`}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function sanitizeFileName(name) {
  if (!name) return 'Untitled document';
  return String(name).replace(/^[_-]+/, '') || String(name);
}

export default function RecentUploadsCard({ recentUploads = [] }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">Recent Uploads</h2>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold tabular-nums">
            {recentUploads.length}
          </span>
        </div>
        <Link
          to="/certificates"
          className="p-1.5 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
          title="Upload certificate"
        >
          <UploadCloud className="w-4 h-4" />
        </Link>
      </div>

      {recentUploads.length > 0 ? (
        <div className="flex flex-col gap-1">
          {recentUploads.map((item) => {
            const kindLower = String(item.kind || 'other').toLowerCase();
            const isCertificate = kindLower === 'certificate';
            const isMarksheet = kindLower === 'marksheet';

            const iconBoxClass = isCertificate
              ? 'bg-blue-50 text-blue-600'
              : isMarksheet
              ? 'bg-emerald-50 text-emerald-600'
              : 'bg-indigo-50 text-indigo-600';

            const badgeClass = isCertificate
              ? 'bg-blue-50 text-blue-700'
              : isMarksheet
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-slate-100 text-slate-700';

            const badgeLabel = isCertificate
              ? 'Certificate'
              : isMarksheet
              ? 'Marksheet'
              : 'Document';

            const cleanName = sanitizeFileName(item.file_name);

            return (
              <div
                key={item.id}
                className="flex items-center gap-3 hover:bg-slate-50 rounded-xl p-2 -mx-2 transition-colors"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBoxClass}`}>
                  {isCertificate ? (
                    <Award className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p
                    className="text-sm font-medium text-slate-900 truncate"
                    title={item.file_name}
                  >
                    {cleanName}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                    <span className={`px-1.5 py-0.5 rounded-md font-semibold ${badgeClass}`}>
                      {badgeLabel}
                    </span>
                    <span className="tabular-nums">{formatFileSize(item.file_size_bytes)}</span>
                    <span>•</span>
                    <span>{formatRelativeTime(item.created_at)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 rounded-xl bg-slate-50/40">
          <FileText className="w-8 h-8 text-slate-300 mb-2" />
          <p className="text-sm font-medium text-slate-700">No recent uploads</p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Uploaded marksheets and certificates will appear here.
          </p>
        </div>
      )}
    </div>
  );
}
