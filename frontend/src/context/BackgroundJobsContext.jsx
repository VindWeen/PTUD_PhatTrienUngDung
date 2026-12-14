import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, XCircle, Loader2, X, Sparkles } from 'lucide-react';
import { api } from '../services/vaultApi';

const BackgroundJobsContext = createContext(null);

const INITIAL_BATCH = { running: false, batch: null, items: [], error: null };
const INITIAL_REG = { running: false, processed: 0, total: 0, awards: [], failures: [] };

export function BackgroundJobsProvider({ children }) {
  const [batchUpload, setBatchUpload] = useState(INITIAL_BATCH);
  const [regIngest, setRegIngest] = useState(INITIAL_REG);
  const [achievementSyncTick, setAchievementSyncTick] = useState(0);
  const [regulationSyncTick, setRegulationSyncTick] = useState(0);
  const [toasts, setToasts] = useState([]);
  const toastIdRef = useRef(0);
  const batchRunningRef = useRef(false);
  const regRunningRef = useRef(false);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast) => {
    const id = ++toastIdRef.current;
    const durationMs = toast.durationMs ?? (toast.action ? 8000 : 5500);
    setToasts((prev) => [...prev.slice(-3), { id, ...toast, durationMs }]);
    if (durationMs > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
    }
  }, []);

  const resetBatchUpload = useCallback(() => {
    if (!batchRunningRef.current) setBatchUpload(INITIAL_BATCH);
  }, []);

  const resetRegIngest = useCallback(() => {
    if (!regRunningRef.current) setRegIngest(INITIAL_REG);
  }, []);

  const startBatchUpload = useCallback(async (fileList) => {
    const files = Array.from(fileList || []).slice(0, 30);
    if (!files.length || batchRunningRef.current) return;
    batchRunningRef.current = true;
    setBatchUpload({ running: true, batch: { processed_files: 0, total_files: files.length, succeeded_files: 0, failed_files: 0, status: 'QUEUED' }, items: [], error: null });
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      const res = await api('/ingest/achievements/batch', 'POST', formData);
      let currentBatch = res.batch;
      let currentItems = res.items || [];
      const isRunning = (b) => b?.status === 'QUEUED' || b?.status === 'PROCESSING';
      setBatchUpload({ running: isRunning(currentBatch), batch: currentBatch, items: currentItems, error: null });

      let attempts = 0;
      while (isRunning(currentBatch) && attempts < 60) {
        await new Promise((r) => setTimeout(r, 1500));
        attempts++;
        const poll = await api('/ingest/batches/' + currentBatch.id);
        currentBatch = poll.batch;
        currentItems = poll.items || [];
        setBatchUpload({ running: isRunning(currentBatch), batch: currentBatch, items: currentItems, error: null });
      }

      const timedOut = isRunning(currentBatch);
      batchRunningRef.current = false;
      setBatchUpload({ running: false, batch: currentBatch, items: currentItems, error: null });
      setAchievementSyncTick((t) => t + 1);

      if (timedOut) {
        pushToast({
          type: 'warning',
          title: 'Đang xử lý lâu hơn dự kiến',
          message: `Đã xử lý ${currentBatch?.processed_files ?? 0}/${currentBatch?.total_files ?? files.length} tệp. Bạn có thể tải lại Kho thành tích sau ít giây.`,
          linkTo: '/achievements',
          linkLabel: 'Mở Kho thành tích',
        });
      } else {
        const succeeded = Number(currentBatch?.succeeded_files || 0);
        const skipped = currentItems.filter((it) => it.status === 'SKIPPED_DUPLICATE').length;
        const failed = Number(currentBatch?.failed_files || 0);
        const hasIssues = failed > 0 || skipped > 0;
        const parts = [`${succeeded} thành công`];
        if (skipped > 0) parts.push(`${skipped} trùng lặp`);
        if (failed > 0) parts.push(`${failed} cần bổ sung`);
        pushToast({
          type: succeeded === 0 && failed > 0 ? 'error' : hasIssues ? 'warning' : 'success',
          title: 'Hoàn tất nhập thành tích AI',
          message: parts.join(' · '),
          linkTo: '/achievements',
          linkLabel: 'Xem Kho thành tích',
        });
      }
    } catch (err) {
      batchRunningRef.current = false;
      setBatchUpload({ running: false, batch: null, items: [], error: err });
      pushToast({
        type: 'error',
        title: 'Lỗi nhập thành tích hàng loạt',
        message: err?.message || 'Không thể xử lý danh sách tệp.',
      });
    }
  }, [pushToast]);

  const startRegIngest = useCallback(async (fileList) => {
    const files = Array.from(fileList || []).slice(0, 10);
    if (!files.length || regRunningRef.current) return;
    regRunningRef.current = true;
    setRegIngest({ running: true, processed: 0, total: files.length, awards: [], failures: [] });
    const awards = [];
    const failures = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
          const fd = new FormData();
          fd.append('file', file);
          const res = await api('/regulations/auto-ingest', 'POST', fd, { timeout: 180000 });
          awards.push(...(res.awardsCreated || []).map((a) => ({ ...a, sourceFilename: res.sourceFilename || file.name })));
        } catch (err) {
          failures.push({ name: file.name, message: err?.message || 'Không thể tách quy chế.' });
        }
        const stillRunning = i + 1 < files.length;
        setRegIngest({ running: stillRunning, processed: i + 1, total: files.length, awards: [...awards], failures: [...failures] });
      }
    } finally {
      regRunningRef.current = false;
      setRegIngest((prev) => ({ ...prev, running: false }));
    }

    if (awards.length) setRegulationSyncTick((t) => t + 1);

    if (awards.length > 0 && failures.length === 0) {
      pushToast({
        type: 'success',
        title: 'Hoàn tất tách quy chế AI',
        message: `Đã tạo ${awards.length} gói danh hiệu sẵn sàng đối chiếu.`,
        linkTo: '/regulations',
        linkLabel: 'Xem Kho quy chế',
      });
    } else if (awards.length > 0 && failures.length > 0) {
      pushToast({
        type: 'warning',
        title: 'Tách quy chế hoàn tất một phần',
        message: `Tạo được ${awards.length} danh hiệu · ${failures.length} tệp lỗi.`,
        linkTo: '/regulations',
        linkLabel: 'Xem Kho quy chế',
      });
    } else {
      pushToast({
        type: 'error',
        title: 'Tách quy chế thất bại',
        message: failures[0]?.message || 'Không thể bóc tách tiêu chí từ tệp đã chọn.',
      });
    }
  }, [pushToast]);

  const value = {
    batchUpload,
    startBatchUpload,
    resetBatchUpload,
    achievementSyncTick,
    regIngest,
    startRegIngest,
    resetRegIngest,
    regulationSyncTick,
    pushToast,
  };

  return (
    <BackgroundJobsContext.Provider value={value}>
      {children}
      <style>{`@keyframes lhuToastCountdown { from { transform: scaleX(1); } to { transform: scaleX(0); } }`}</style>
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 w-80 max-w-[calc(100vw-2rem)] pointer-events-none"
      >
        {batchUpload.running && (
          <div className="pointer-events-auto rounded-xl border border-blue-200 dark:border-blue-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-slate-800 dark:text-slate-100">
            <Loader2 size={16} className="animate-spin text-[#154696] dark:text-blue-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-bold truncate flex items-center gap-1">
                <Sparkles size={12} className="text-amber-500 shrink-0" />
                <span>AI đang đọc thành tích...</span>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {batchUpload.batch?.processed_files ?? 0}/{batchUpload.batch?.total_files ?? 0} tệp · Chạy ngầm
              </p>
            </div>
          </div>
        )}

        {regIngest.running && (
          <div className="pointer-events-auto rounded-xl border border-blue-200 dark:border-blue-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-slate-800 dark:text-slate-100">
            <Loader2 size={16} className="animate-spin text-[#154696] dark:text-blue-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-bold truncate flex items-center gap-1">
                <Sparkles size={12} className="text-amber-500 shrink-0" />
                <span>AI đang tách quy chế...</span>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {regIngest.processed}/{regIngest.total} tệp · Chạy ngầm
              </p>
            </div>
          </div>
        )}

        {toasts.map((toast) => {
          const styleMap = {
            success: 'border-emerald-200 dark:border-emerald-800 bg-white/95 dark:bg-slate-900/95',
            warning: 'border-amber-200 dark:border-amber-800 bg-white/95 dark:bg-slate-900/95',
            error: 'border-rose-200 dark:border-rose-800 bg-white/95 dark:bg-slate-900/95',
            info: 'border-blue-200 dark:border-blue-800 bg-white/95 dark:bg-slate-900/95',
          };
          const barColorMap = {
            success: 'bg-emerald-500',
            warning: 'bg-amber-500',
            error: 'bg-rose-500',
            info: 'bg-[#154696]',
          };
          const Icon = toast.type === 'success' ? CheckCircle2 : toast.type === 'warning' ? AlertTriangle : toast.type === 'info' ? Sparkles : XCircle;
          const iconColor =
            toast.type === 'success'
              ? 'text-emerald-600 dark:text-emerald-400'
              : toast.type === 'warning'
              ? 'text-amber-600 dark:text-amber-400'
              : toast.type === 'info'
              ? 'text-[#154696] dark:text-blue-400'
              : 'text-rose-600 dark:text-rose-400';

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto relative overflow-hidden rounded-xl border backdrop-blur-md shadow-lg px-3.5 pt-3 pb-3.5 flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-100 ${styleMap[toast.type] || styleMap.info}`}
            >
              <Icon size={16} className={`${iconColor} shrink-0 mt-0.5`} />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-bold leading-snug">{toast.title}</p>
                {toast.message && <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{toast.message}</p>}
                {(toast.action || toast.linkTo) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {toast.action && (
                      <button
                        type="button"
                        onClick={async () => {
                          dismissToast(toast.id);
                          await toast.action.onClick?.();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#154696] hover:bg-[#0f3574] text-white text-[11px] font-bold transition"
                      >
                        {toast.action.label}
                      </button>
                    )}
                    {toast.linkTo && (
                      <Link
                        to={toast.linkTo}
                        onClick={() => dismissToast(toast.id)}
                        className="inline-block text-[11px] font-bold text-[#154696] dark:text-blue-300 hover:underline"
                      >
                        {toast.linkLabel || 'Xem chi tiết'} →
                      </Link>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label="Đóng thông báo"
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 shrink-0"
              >
                <X size={14} />
              </button>
              {toast.durationMs > 0 && (
                <div className="absolute inset-x-0 bottom-0 h-1 bg-slate-200/70 dark:bg-slate-800">
                  <div
                    className={`h-full origin-left ${barColorMap[toast.type] || barColorMap.info}`}
                    style={{ animation: `lhuToastCountdown ${toast.durationMs}ms linear forwards` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </BackgroundJobsContext.Provider>
  );
}

export function useBackgroundJobs() {
  const ctx = useContext(BackgroundJobsContext);
  if (!ctx) throw new Error('useBackgroundJobs must be used within BackgroundJobsProvider');
  return ctx;
}
