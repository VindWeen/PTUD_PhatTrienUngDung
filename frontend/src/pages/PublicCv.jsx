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
      <div className="mx-auto max-w-[840px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <span className="text-xs font-medium text-slate-500">CV công khai · Hồ sơ trực tuyến</span>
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

        {state.loading ? (
          <Load state={state} />
        ) : state.error ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-slate-800">CV này hiện không khả dụng</h1>
            <p className="mt-2 text-sm text-slate-600">Chủ sở hữu đã tạm ẩn liên kết chia sẻ hoặc đường dẫn không tồn tại.</p>
          </div>
        ) : state.data && (
          <div className="overflow-x-auto flex justify-center print:overflow-visible">
            <CvDocument
              fullName={state.data.contact?.fullName || 'CV cá nhân'}
              headline={state.data.headline}
              bio={state.data.bio}
              templateId={state.data.templateId}
              customTemplateConfig={state.data.customTemplateConfig}
              email={state.data.contact?.email}
              phone={state.data.contact?.phone}
              birthDate={state.data.contact?.birthDate}
              address={state.data.contact?.address}
              website={state.data.contact?.website}
              avatarStorageKey={state.data.contact?.avatarStorageKey}
              showAvatar={state.data.showAvatar !== false}
              profileAttributes={state.data.profileAttributes || {}}
              achievements={state.data.achievements || []}
              layout={state.data.layout}
            />
          </div>
        )}
      </div>
    </main>
  );
}
