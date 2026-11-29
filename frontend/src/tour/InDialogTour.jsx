import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export default function InDialogTour({ dialogRef, steps = [], active, onClose }) {
  const [index, setIndex] = useState(0);

  const visibleSteps = useMemo(() => {
    if (!active) return [];
    const root = dialogRef?.current;
    if (!root) return steps;
    const filtered = steps.filter(step => !step.element || Boolean(root.querySelector(step.element)));
    return filtered.length ? filtered : steps;
  }, [active, dialogRef, steps]);

  useEffect(() => {
    if (active) setIndex(0);
  }, [active, steps]);

  const currentStep = visibleSteps[index] || null;

  useEffect(() => {
    if (!active || !currentStep) return undefined;
    const root = dialogRef?.current;
    if (!root || !currentStep.element) return undefined;
    const target = root.querySelector(currentStep.element);
    if (!target) return undefined;

    target.classList.add('lhu-dialog-tour-highlight');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return () => {
      target.classList.remove('lhu-dialog-tour-highlight');
    };
  }, [active, currentStep, dialogRef]);

  useEffect(() => {
    if (!active) return undefined;
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (index < visibleSteps.length - 1) setIndex(prev => prev + 1);
        else onClose();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (index > 0) setIndex(prev => prev - 1);
      }
    };
    const root = dialogRef?.current || document;
    root.addEventListener('keydown', onKeyDown, true);
    return () => root.removeEventListener('keydown', onKeyDown, true);
  }, [active, dialogRef, index, onClose, visibleSteps.length]);

  if (!active || !currentStep) return null;

  const isFirst = index === 0;
  const isLast = index >= visibleSteps.length - 1;

  return (
    <aside className="lhu-dialog-tour-card" role="region" aria-label="Hướng dẫn trong khung">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-[#eaf1fb] px-2.5 py-0.5 text-[11px] font-bold text-[#154696] dark:bg-blue-950 dark:text-blue-200">
            Bước {index + 1} / {visibleSteps.length}
          </span>
          <h3 className="mt-1.5 text-sm font-extrabold text-[#154696] dark:text-blue-300">
            {currentStep.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hướng dẫn"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <X size={16} />
        </button>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        {currentStep.description}
      </p>
      <div className="mt-3 flex items-center justify-end gap-2">
        {!isFirst && (
          <button
            type="button"
            onClick={() => setIndex(prev => Math.max(0, prev - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
          >
            <ChevronLeft size={14} /> Quay lại
          </button>
        )}
        <button
          type="button"
          onClick={() => (isLast ? onClose() : setIndex(prev => prev + 1))}
          className="inline-flex items-center gap-1 rounded-lg bg-[#154696] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0f3573] dark:bg-blue-600"
        >
          <span>{isLast ? 'Hoàn tất' : 'Tiếp theo'}</span>
          {!isLast && <ChevronRight size={14} />}
        </button>
      </div>
    </aside>
  );
}
