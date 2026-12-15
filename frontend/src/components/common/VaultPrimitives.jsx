import React from 'react';
import { FolderOpen } from 'lucide-react';
import { secondary } from './vaultStyles';

function friendlyErrorMessage(error) {
  const raw = error?.message || String(error || '');
  if (!raw || /network error|err_network|failed to fetch/i.test(raw)) return 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.';
  if (/timeout|aborted/i.test(raw)) return 'Hệ thống phản hồi quá lâu. Vui lòng thử lại sau ít giây.';
  if (/request failed with status code 5\d\d/i.test(raw)) return 'Máy chủ đang bận hoặc gặp sự cố tạm thời. Vui lòng thử lại.';
  return raw;
}

export function ErrorMessage({ error }) {
  return error ? (
    <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-800 border border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-900 text-sm">
      {friendlyErrorMessage(error)}
    </p>
  ) : null;
}

export function Field({ label, children }) {
  return (
    <label className="vault-field block space-y-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Empty({ children, action }) {
  return (
    <div className="vault-empty">
      <span className="vault-empty-icon">
        <FolderOpen size={24} aria-hidden="true" />
      </span>
      <p>{children}</p>
      {action}
    </div>
  );
}

export function SkeletonBlock({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-700/60 ${className}`} />;
}

export function SkeletonCards({ count = 3 }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3 dark:border-slate-700/80 dark:bg-slate-800/70">
          <div className="flex items-center justify-between gap-2">
            <SkeletonBlock className="h-4 w-24 rounded-full" />
            <SkeletonBlock className="h-5 w-20 rounded-full" />
          </div>
          <SkeletonBlock className="h-5 w-4/5" />
          <div className="space-y-1.5 pt-1">
            <SkeletonBlock className="h-3.5 w-3/4" />
            <SkeletonBlock className="h-3.5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonList({ rows = 3 }) {
  return (
    <div className="space-y-2.5" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="rounded-xl border border-slate-200/80 bg-white p-3.5 space-y-2.5 dark:border-slate-700/80 dark:bg-slate-800/70">
          <div className="flex items-center justify-between gap-3">
            <SkeletonBlock className="h-4 w-3/5" />
            <SkeletonBlock className="h-5 w-16 rounded-full shrink-0" />
          </div>
          <SkeletonBlock className="h-3.5 w-2/5" />
          <SkeletonBlock className="h-2 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonDetail() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2 flex-1 min-w-[200px]">
          <SkeletonBlock className="h-6 w-2/3" />
          <SkeletonBlock className="h-3.5 w-1/2" />
        </div>
        <SkeletonBlock className="h-10 w-32 rounded-xl shrink-0" />
      </div>
      <div className="grid gap-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-2.5 dark:border-slate-700/80 dark:bg-slate-800/70">
            <SkeletonBlock className="h-4 w-3/4" />
            <SkeletonBlock className="h-3.5 w-1/2" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Load({ state, children, variant = 'list', skeleton }) {
  if (state.loading) {
    return (
      <div className="py-2" role="status" aria-busy="true">
        {skeleton || (
          variant === 'cards' ? <SkeletonCards /> :
          variant === 'detail' ? <SkeletonDetail /> :
          variant === 'compact' ? (
            <div className="space-y-2.5 py-2" aria-hidden="true">
              <SkeletonBlock className="h-4 w-full max-w-md" />
              <SkeletonBlock className="h-3.5 w-2/3 max-w-xs" />
            </div>
          ) : <SkeletonList />
        )}
        <span className="sr-only">Đang tải dữ liệu…</span>
      </div>
    );
  }
  if (state.error) return <div className="space-y-2">
    <ErrorMessage error={state.error} />
    {state.reload && <button type="button" className={secondary} onClick={() => state.reload({ fresh: true })}>Thử tải lại</button>}
  </div>;
  return children;
}

export function Item({ children }) { return <div className="vault-item">{children}</div>; }

export function DateText({ value }) {
  const date = String(value || '').slice(0, 10);
  return date ? <time dateTime={date}>{date.split('-').reverse().join('/')}</time> : null;
}

export const conclusionLabel = value => ({
  MET: 'Đạt theo hồ sơ',
  NOT_MET: 'Chưa đạt',
  INSUFFICIENT_DATA: 'Chưa đủ dữ liệu',
  NOT_APPLICABLE: 'Không áp dụng'
}[value] || value);

export const displayLabel = value => ({
  PLANNED: 'Đã lên kế hoạch', IN_PROGRESS: 'Đang thực hiện', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã hủy',
  TODO: 'Cần thực hiện', DONE: 'Hoàn thành', SCHEDULED: 'Đã lên lịch',
  DRAFT: 'Bản nháp', PUBLISHED: 'Đã công bố', PENDING: 'Đang chờ phản hồi', ACCEPTED: 'Đã đồng ý', DECLINED: 'Đã từ chối', REVOKED: 'Đã thu hồi', EXPIRED: 'Đã hết hạn',
  ACTIVE: 'Đang hoạt động', DISABLED: 'Đã vô hiệu hóa',
  UNIVERSITY: 'Trường', FACULTY: 'Khoa', DEPARTMENT: 'Bộ môn', CLASS: 'Lớp', COMPANY: 'Doanh nghiệp', TEAM: 'Nhóm', OTHER: 'Khác',
  STUDENT: 'Sinh viên', LECTURER: 'Giảng viên', STAFF: 'Nhân viên',
  SYSTEM_ADMIN: 'Quản trị hệ thống', REGULATION_MANAGER: 'Quản lý quy chế',
  Modern: 'Hiện đại', Academic: 'Học thuật', Minimalist: 'Tối giản',
}[value] || conclusionLabel(value));

export function StatusBadge({ value }) {
  return (
    <span className={`vault-status ${['COMPLETED', 'DONE', 'PUBLISHED', 'ACCEPTED', 'ACTIVE', 'MET'].includes(value) ? 'is-positive' : ['CANCELLED', 'DECLINED', 'DISABLED', 'NOT_MET', 'EXPIRED', 'REVOKED'].includes(value) ? 'is-muted' : ''}`}>
      {displayLabel(value)}
    </span>
  );
}
