import React, { useEffect, useRef, useState } from 'react';
import { Compass, HelpCircle, MapPin, RotateCcw, Sparkles } from 'lucide-react';
import { useTour } from './TourContext';

export default function TourMenuButton() {
  const tour = useTour();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = event => {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!tour) return null;

  const pageInfo = tour.getCurrentPageInfo();

  const runAction = fn => {
    setOpen(false);
    fn();
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="workspace-icon-button"
        aria-label="Hướng dẫn sử dụng"
        aria-expanded={open}
        aria-haspopup="menu"
        title="Hướng dẫn & Tour"
        onClick={() => setOpen(prev => !prev)}
      >
        <HelpCircle size={18} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Tùy chọn hướng dẫn"
          className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 text-slate-800 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#154696] dark:text-blue-300">
              Hướng dẫn hệ thống
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Xem hướng dẫn theo trang hoặc khám phá toàn bộ quy trình
            </p>
          </div>

          <div className="py-1 space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => runAction(tour.startCurrentPageTour)}
              className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs hover:bg-[#eaf1fb] dark:hover:bg-slate-800 transition-colors"
            >
              <MapPin size={16} className="mt-0.5 shrink-0 text-[#154696] dark:text-blue-400" />
              <span className="min-w-0">
                <strong className="block font-bold">Hướng dẫn trang hiện tại</strong>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {pageInfo.label}
                </span>
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => runAction(tour.startDemoTour)}
              className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs hover:bg-[#eaf1fb] dark:hover:bg-slate-800 transition-colors"
            >
              <Sparkles size={16} className="mt-0.5 shrink-0 text-[#d99b00]" />
              <span>
                <strong className="block font-bold">Khám phá toàn hệ thống</strong>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  7 bước xuyên suốt các phân hệ chính
                </span>
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => runAction(tour.startOverviewTour)}
              className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs hover:bg-[#eaf1fb] dark:hover:bg-slate-800 transition-colors"
            >
              <Compass size={16} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                <strong className="block font-bold">Tour tổng quan Trang chủ</strong>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Giới thiệu bố cục &amp; công cụ chung
                </span>
              </span>
            </button>
          </div>

          <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              role="menuitem"
              onClick={() => runAction(tour.resetAndShowWelcome)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw size={14} className="shrink-0" />
              <span>Đặt lại trạng thái lần đầu</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
