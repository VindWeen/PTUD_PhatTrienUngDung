import React from 'react';
import { useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useLoad } from '../hooks/useLoad';
import { Load } from '../components/common/VaultPrimitives';
import CvDocument from '../components/cv/CvDocument';

export function PublicCv() {
  const { slug } = useParams();
  const state = useLoad(`/public/cv/${encodeURIComponent(slug)}`);

  return (
    <main className="public-cv min-h-screen bg-slate-100 p-4 sm:p-8 text-slate-800 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <span className="text-xs font-medium text-slate-500">CV công khai · Chỉ hiển thị thông tin đã được chủ sở hữu cho phép</span>
          {state.data && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer size={14} /> In / Lưu PDF
            </button>
          )}
        </div>

        <Load state={state}>
          {state.data && (
            <CvDocument
              fullName={state.data.contact?.fullName || 'CV cá nhân'}
              headline={state.data.headline}
              bio={state.data.bio}
              templateId={state.data.templateId}
              email={state.data.contact?.email}
              phone={state.data.contact?.phone}
              achievements={state.data.achievements || []}
            />
          )}
        </Load>
      </div>
    </main>
  );
}
