import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useLoad } from '../hooks/useLoad';
import { Load } from '../components/common/VaultPrimitives';
import CvDocument from '../components/cv/CvDocument';

export function PublicCv() {
  const { slug } = useParams();
  const state = useLoad(`/public/cv/${encodeURIComponent(slug)}`);
  const frameRef = useRef(null);
  const sheetRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [sheetHeight, setSheetHeight] = useState(1123);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      const width = frame.clientWidth;
      if (!width) return;
      setScale(Math.max(0.28, Math.min(1, width / 794)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [state.data]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      setSheetHeight(Math.max(1123, sheet.scrollHeight || sheet.offsetHeight || 1123));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, [state.data]);

  return (
    <main className="public-cv min-h-screen bg-slate-100 p-3 sm:p-8 text-slate-800 print:bg-white print:p-0">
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
          <Load state={state} variant="detail" />
        ) : state.error ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-slate-800">CV này hiện không khả dụng</h1>
            <p className="mt-2 text-sm text-slate-600">Chủ sở hữu đã tạm ẩn liên kết chia sẻ hoặc đường dẫn không tồn tại.</p>
          </div>
        ) : state.data && (
          <div ref={frameRef} className="overflow-x-auto print:overflow-visible">
            <div
              className="mx-auto print:!w-auto print:!h-auto"
              style={{
                width: `${Math.round(794 * scale)}px`,
                height: `${Math.round(sheetHeight * scale)}px`,
              }}
            >
              <div
                ref={sheetRef}
                className="origin-top-left print:!transform-none"
                style={{ width: '794px', transform: `scale(${scale})` }}
              >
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
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
