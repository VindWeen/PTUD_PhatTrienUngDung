import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Modal from '../components/common/VaultDialog';
import NumberedPagination from '../components/common/NumberedPagination';
import { ArrowRight, Plus, Trash2, Pencil, X, CheckCircle2, Link2 } from 'lucide-react';
import { api, array } from '../services/vaultApi';
import { useCollection } from '../hooks/useCollection';
import { useBackgroundJobs } from '../context/BackgroundJobsContext';
import { useLoad } from '../hooks/useLoad';
import { Page } from '../components/common/VaultPage';
import { ErrorMessage, Field, Empty, Load, DateText, StatusBadge, displayLabel } from '../components/common/VaultPrimitives';
import { input, button, secondary, panel } from '../components/common/vaultStyles';
import { localDay } from '../components/calendar/calendarDates';

const emptyGoalForm = { title: '', target_value: '1', measure_unit: '', due_date: '', description: '', progress_source: 'MANUAL' };

export function Goals() {
  const [params, setParams] = useSearchParams();
  const requestedGoal = params.get('goal');
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const state = useLoad('/kpi/goals?page=1&pageSize=100');
  const [form, setForm] = useState(emptyGoalForm);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [progress, setProgress] = useState('');
  const [task, setTask] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(emptyGoalForm);
  const [savingEdit, setSavingEdit] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const { pushToast } = useBackgroundJobs();
  const detailRequest = useRef(0);

  const lecturerPresets = [
    { label: '01 Bài báo Scopus/WoS', title: 'Xuất bản 01 bài báo quốc tế uy tín (Scopus/WoS Q1-Q4)', target: 1, unit: 'bài báo' },
    { label: '02 Bài báo Tạp chí HĐGSNN', title: 'Xuất bản 02 bài báo tạp chí chuyên ngành tính điểm', target: 2, unit: 'bài báo' },
    { label: '01 Đề tài NCKH cấp Trường', title: 'Chủ nhiệm 01 đề tài NCKH cấp cơ sở nghiệm thu đạt', target: 1, unit: 'đề tài' },
    { label: '350 Giờ chuẩn giảng dạy', title: 'Hoàn thành định mức 350 giờ chuẩn giảng dạy trong năm học', target: 350, unit: 'giờ chuẩn' },
    { label: 'Hướng dẫn 02 Khóa luận TN', title: 'Hướng dẫn 02 sinh viên làm khóa luận tốt nghiệp / NCKH', target: 2, unit: 'sinh viên' },
  ];

  const PAGE_SIZE = 10;
  const goalList = array(state.data);
  const today = localDay();
  const dueSoonDays = 30;

  const getDaysLeft = (dueDate) => {
    if (!dueDate) return null;
    const diffTime = new Date(dueDate) - new Date(today);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const isCompletedGoal = g => g.status === 'COMPLETED' || Number(g.completion_percent) >= 100;
  const isOverdueGoal = g => {
    const d = getDaysLeft(g.due_date);
    return d !== null && d < 0 && !['COMPLETED', 'CANCELLED'].includes(g.status);
  };
  const isDueSoonGoal = g => {
    const d = getDaysLeft(g.due_date);
    return d !== null && d >= 0 && d <= dueSoonDays && !['COMPLETED', 'CANCELLED'].includes(g.status);
  };
  const isActiveGoal = g => !isCompletedGoal(g) && g.status !== 'CANCELLED';
  const isFromRegulationGoal = g => Boolean(g.source_result_id);

  const filterTabs = [
    { key: 'all', label: 'Tất cả', count: goalList.length },
    { key: 'active', label: 'Đang thực hiện', count: goalList.filter(isActiveGoal).length },
    { key: 'due_soon', label: 'Sắp đến hạn', count: goalList.filter(isDueSoonGoal).length, tone: 'amber' },
    { key: 'overdue', label: 'Quá hạn', count: goalList.filter(isOverdueGoal).length, tone: 'rose' },
    { key: 'completed', label: 'Hoàn thành', count: goalList.filter(isCompletedGoal).length, tone: 'emerald' },
    { key: 'regulation', label: 'Từ đối chiếu quy chế', count: goalList.filter(isFromRegulationGoal).length },
  ];

  const filteredGoals = goalList.filter(g => {
    if (filter === 'active' && !isActiveGoal(g)) return false;
    if (filter === 'due_soon' && !isDueSoonGoal(g)) return false;
    if (filter === 'overdue' && !isOverdueGoal(g)) return false;
    if (filter === 'completed' && !isCompletedGoal(g)) return false;
    if (filter === 'regulation' && !isFromRegulationGoal(g)) return false;
    const q = search.trim().toLocaleLowerCase('vi');
    if (q && !`${g.title || ''} ${g.measure_unit || ''} ${g.description || ''}`.toLocaleLowerCase('vi').includes(q)) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredGoals.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedGoals = filteredGoals.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const open = useCallback(async id => {
    const requestId = ++detailRequest.current;
    try {
      setError(null);
      setConfirmDelete(false);
      setEditing(false);
      setDetail(old => String(old?.id) === String(id) ? old : null);
      setSelected(id);
      const goal = await api('/kpi/goals/' + id);
      if (requestId === detailRequest.current) setDetail(goal);
    } catch (err) {
      if (requestId === detailRequest.current) {
        setError(err.status === 404 ? new Error('Mục tiêu này không còn trong danh sách của bạn.') : err);
      }
    }
  }, []);

  function closeGoal() {
    detailRequest.current++;
    setSelected(null); setDetail(null); setConfirmDelete(false); setEditing(false); setError(null);
    if (requestedGoal) {
      const next = new URLSearchParams(params);
      next.delete('goal');
      setParams(next, { replace: true });
    }
  }

  function startEdit(goal) {
    setError(null);
    setEditForm({
      title: goal.title || '',
      target_value: String(goal.target_value ?? 1),
      measure_unit: goal.measure_unit || '',
      due_date: goal.due_date ? String(goal.due_date).slice(0, 10) : '',
      description: goal.description || '',
      progress_source: goal.progress_source || 'MANUAL',
    });
    setEditing(true);
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (savingEdit || !detail) return;
    setSavingEdit(true);
    setError(null);
    try {
      await api(`/kpi/goals/${detail.id}`, 'PATCH', {
        title: editForm.title.trim(),
        target_value: Number(editForm.target_value),
        measure_unit: editForm.measure_unit.trim(),
        due_date: editForm.due_date || null,
        description: editForm.description.trim() || null,
        ...(detail.source_result_id ? {} : { progress_source: editForm.progress_source }),
      });
      setEditing(false);
      await open(detail.id);
      await state.reload();
    } catch (err) {
      setError(err);
    } finally {
      setSavingEdit(false);
    }
  }

  async function deleteGoal() {
    if (deleting || !detail || !confirmDelete) return;
    setDeleting(true); setError(null);
    try {
      const deletedTitle = detail.title;
      try { await api('/kpi/goals/' + detail.id, 'DELETE'); }
      catch (err) { if (err.status !== 404) throw err; }
      closeGoal();
      pushToast({ type: 'success', title: 'Đã xóa mục tiêu', message: deletedTitle || '' });
      if (page > 1 && goalList.length <= 1) setPage(page - 1);
      else await state.reload();
    } catch (err) { setError(err); }
    finally { setDeleting(false); }
  }

  useEffect(() => {
    if (/^\d+$/.test(requestedGoal || '')) open(requestedGoal);
  }, [requestedGoal, open]);

  async function create(e) {
    e.preventDefault();
    setError(null);
    try {
      await api('/kpi/goals', 'POST', {
        title: form.title.trim(),
        target_value: Number(form.target_value),
        measure_unit: form.measure_unit.trim(),
        due_date: form.due_date || null,
        description: form.description.trim() || null,
        progress_source: form.progress_source || 'MANUAL',
      });
      setForm(emptyGoalForm);
      setShowForm(false);
      await state.reload();
    } catch (err) {
      setError(err);
    }
  }

  const addButton = (
    <button type="button" data-tour="goals-add" className={button} onClick={() => { setError(null); setShowForm(true); }}>
      <Plus size={16} aria-hidden="true" />
      <span>Tạo mục tiêu mới</span>
    </button>
  );

  return (
    <Page title="Mục tiêu" description="Theo dõi tiến độ hoàn thành các mục tiêu cá nhân và các tiêu chí còn thiếu từ đối chiếu quy chế." actions={addButton}>
      <ErrorMessage error={error} />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4" aria-label="Bộ lọc mục tiêu" data-tour="goals-filters">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map(tab => {
            const active = filter === tab.key;
            const toneClass = active
              ? 'bg-[#154696] text-white border-[#154696]'
              : tab.tone === 'amber' && tab.count > 0
                ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200'
                : tab.tone === 'rose' && tab.count > 0
                  ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'
                  : tab.tone === 'emerald' && tab.count > 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200';
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => { setFilter(tab.key); setPage(1); }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${toneClass}`}
              >
                <span>{tab.label}</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-black/5 dark:bg-white/10'}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
        <div className="w-full sm:w-64">
          <input
            type="search"
            aria-label="Tìm nhanh mục tiêu"
            className={input}
            placeholder="Tìm nhanh mục tiêu..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      <section className={panel} data-tour="goals-list">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Danh sách mục tiêu cá nhân</h2>
            <p className="text-xs text-slate-500">Tiến độ được cập nhật dựa trên giá trị nhập và các thành tích đã liên kết.</p>
          </div>
        </div>

        <Load state={state}>
          {!goalList.length ? (
            <Empty action={addButton}>
              Chưa có mục tiêu. Tạo mục tiêu hoặc bổ sung từ kết quả đối chiếu.
            </Empty>
          ) : !filteredGoals.length ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">Không có mục tiêu nào phù hợp với bộ lọc hiện tại.</p>
              <button type="button" className={secondary} onClick={() => { setFilter('all'); setSearch(''); setPage(1); }}>
                Xem tất cả mục tiêu
              </button>
            </div>
          ) : (
            <>
              {/* Bảng danh sách mục tiêu có tiêu đề cột rõ ràng */}
              <div className="vault-table-wrap">
                <table className="vault-table">
                  <thead>
                    <tr>
                      <th scope="col" style={{ width: '35%' }}>Tên mục tiêu & Nguồn</th>
                      <th scope="col">Thời hạn hoàn thành</th>
                      <th scope="col">Thực tế / Chỉ tiêu</th>
                      <th scope="col" style={{ width: '22%' }}>Tiến độ (%)</th>
                      <th scope="col">Trạng thái</th>
                      <th scope="col" className="text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedGoals.map(item => {
                      const percent = Math.min(100, Math.max(0, Number(item.completion_percent) || 0));
                      const daysLeft = getDaysLeft(item.due_date);
                      const isOverdue = daysLeft !== null && daysLeft < 0 && !['COMPLETED', 'CANCELLED'].includes(item.status);
                      const isDueSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= dueSoonDays && !['COMPLETED', 'CANCELLED'].includes(item.status);

                      return (
                        <tr key={item.id} className="vault-goal-table-row">
                          <td>
                            <button
                              type="button"
                              className="font-bold text-slate-800 dark:text-slate-100 hover:text-brand-600 dark:hover:text-blue-300 text-left transition-colors"
                              onClick={() => open(item.id)}
                            >
                              {item.title}
                            </button>
                            <span className="block text-[11px] text-slate-400 mt-0.5">
                              {item.source_result_id ? 'Tự động đồng bộ từ kho thành tích' : 'Mục tiêu định mức cá nhân'}
                            </span>
                          </td>
                          <td className="text-xs">
                            {item.due_date ? (
                              <div className="space-y-0.5">
                                <span className={isOverdue ? 'text-rose-600 font-bold' : isDueSoon ? 'text-amber-600 font-bold' : 'text-slate-600 dark:text-slate-300'}>
                                  <DateText value={item.due_date} />
                                </span>
                                {isOverdue && (
                                  <span className="block text-[10px] text-rose-600 font-semibold">Đã quá hạn</span>
                                )}
                                {isDueSoon && (
                                  <span className="block text-[10px] text-amber-600 font-semibold">Còn {daysLeft} ngày</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">Không đặt hạn</span>
                            )}
                          </td>
                          <td className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            <strong>{item.current_value ?? 0}</strong> / {item.target_value} {item.measure_unit}
                          </td>
                          <td>
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                                <span>{percent}%</span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden border border-slate-200 dark:border-slate-700">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${percent >= 100 ? 'bg-emerald-500' : 'bg-brand-600'}`}
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td>
                            <StatusBadge value={item.status} />
                          </td>
                          <td className="text-center">
                            <button
                              className="soft-btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1"
                              onClick={() => open(item.id)}
                            >
                              <span>Chi tiết</span>
                              <ArrowRight size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Hiển thị {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredGoals.length)} / {filteredGoals.length} mục tiêu · {PAGE_SIZE} mục/trang
                </p>
                <NumberedPagination
                  page={safePage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              </div>
            </>
          )}
        </Load>
      </section>

      {/* Modal Tạo mục tiêu mới kèm Gợi ý mẫu Giảng viên */}
      <Modal open={showForm} onClose={() => setShowForm(false)} title="Tạo mục tiêu mới">
        <form onSubmit={create} className="space-y-4">
          <ErrorMessage error={error} />

          {/* Gợi ý mục tiêu nhanh chuẩn Giảng viên */}
          <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900 space-y-2">
            <span className="text-xs font-semibold text-brand-700 dark:text-blue-300 block">
              Mẫu gợi ý (bấm để điền nhanh, có thể sửa lại):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {lecturerPresets.map(preset => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setForm({
                    ...form,
                    title: preset.title,
                    target_value: String(preset.target),
                    measure_unit: preset.unit,
                  })}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 hover:border-brand-600 text-brand-700 dark:text-blue-200 hover:bg-blue-50 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <Field label="Tên mục tiêu *">
            <input required className={input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="VD: Xuất bản 01 bài báo Scopus hoặc hoàn thành 350 giờ giảng..." />
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Chỉ tiêu cần đạt *">
              <input required type="number" min="0.01" step="any" className={input} value={form.target_value} onChange={e => setForm({ ...form, target_value: e.target.value })} />
            </Field>
            <Field label="Đơn vị tính *">
              <input required className={input} value={form.measure_unit} onChange={e => setForm({ ...form, measure_unit: e.target.value })} placeholder="bài báo, giờ chuẩn..." />
            </Field>
            <Field label="Hạn hoàn thành">
              <input type="date" className={input} value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
            </Field>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">Cách tính tiến độ</span>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, progress_source: 'MANUAL' })}
                className={`text-left p-2.5 rounded-xl border transition-colors ${
                  form.progress_source === 'MANUAL'
                    ? 'border-[#154696] bg-[#eaf1fb]/70 dark:bg-blue-950/40 dark:border-blue-500'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'
                }`}
              >
                <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">Tự nhập tiến độ</span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Bạn tự cập nhật con số đã đạt bất cứ lúc nào.</span>
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, progress_source: 'ACHIEVEMENTS' })}
                className={`text-left p-2.5 rounded-xl border transition-colors ${
                  form.progress_source === 'ACHIEVEMENTS'
                    ? 'border-[#154696] bg-[#eaf1fb]/70 dark:bg-blue-950/40 dark:border-blue-500'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'
                }`}
              >
                <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">Cộng từ thành tích gắn kết</span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Tự động cộng khi bạn gắn thành tích từ kho vào mục tiêu.</span>
              </button>
            </div>
          </div>

          <Field label="Ghi chú / mô tả (không bắt buộc)">
            <textarea rows={2} className={input} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Ghi chú thêm tiêu chí cụ thể hoặc kế hoạch thực hiện..." />
          </Field>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button type="button" className={secondary} onClick={() => setShowForm(false)}>Hủy</button>
            <button className={button}>Lưu mục tiêu</button>
          </div>
        </form>
      </Modal>

      {/* Modal Chi tiết mục tiêu */}
      <Modal open={selected !== null && !!detail} onClose={() => { if (!deleting) closeGoal(); }} title={detail?.title || 'Chi tiết mục tiêu'}>
        <ErrorMessage error={error} />
        {detail && (confirmDelete ? <section className="space-y-4" aria-label="Xác nhận xóa mục tiêu">
          <h3 className="text-lg font-semibold">Xóa mục tiêu này?</h3>
          <p>Tiến độ và việc cần làm sẽ không còn truy cập được từ danh sách mục tiêu. Hiện chưa có nút khôi phục.</p>
          <p className="vault-meta">Thành tích, minh chứng, kết quả đối chiếu và sự kiện lịch vẫn còn. Sự kiện lịch sẽ được gỡ liên kết với mục tiêu này.</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={secondary} disabled={deleting} onClick={() => { setConfirmDelete(false); setError(null); }}>Giữ mục tiêu</button>
            <button type="button" className="soft-btn-danger" disabled={deleting} onClick={deleteGoal}>{deleting ? 'Đang xóa…' : 'Xóa mục tiêu'}</button>
          </div>
        </section> :
          <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
            {/* Thanh thông tin chung + Chỉnh sửa / Xóa */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span className={`px-2 py-0.5 rounded-md font-semibold ${detail.source_result_id ? 'bg-[#eaf1fb] text-[#154696] dark:bg-blue-950/60 dark:text-blue-200' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
                  {detail.source_result_id ? 'Đồng bộ từ đối chiếu quy chế' : 'Mục tiêu cá nhân'}
                </span>
                <span>·</span>
                <span>{detail.due_date ? <>Hạn: <strong><DateText value={detail.due_date} /></strong></> : 'Không đặt hạn'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {!editing && (
                  <button type="button" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors" onClick={() => startEdit(detail)}>
                    <Pencil size={13} /> Chỉnh sửa
                  </button>
                )}
                <button type="button" className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 transition-colors" onClick={() => { setConfirmDelete(true); setError(null); }}>
                  <Trash2 size={13} /> Xóa
                </button>
              </div>
            </div>

            {detail.description && !editing && (
              <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 rounded-xl px-3 py-2 border border-slate-100 dark:border-slate-800">
                {detail.description}
              </p>
            )}

            {/* Form chỉnh sửa thông tin mục tiêu */}
            {editing && (
              <form onSubmit={saveEdit} className="p-3.5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-blue-300">Chỉnh sửa thông tin mục tiêu</span>
                </div>
                <Field label="Tên mục tiêu *">
                  <input required className={input} value={editForm.title} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
                </Field>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Chỉ tiêu cần đạt *">
                    <input required type="number" min="0.01" step="any" className={input} value={editForm.target_value} onChange={e => setEditForm({ ...editForm, target_value: e.target.value })} />
                  </Field>
                  <Field label="Đơn vị tính *">
                    <input required className={input} value={editForm.measure_unit} onChange={e => setEditForm({ ...editForm, measure_unit: e.target.value })} />
                  </Field>
                  <Field label="Hạn hoàn thành">
                    <input type="date" className={input} value={editForm.due_date} onChange={e => setEditForm({ ...editForm, due_date: e.target.value })} />
                  </Field>
                </div>
                {!detail.source_result_id && (
                  <Field label="Cách tính tiến độ">
                    <select className={input} value={editForm.progress_source} onChange={e => setEditForm({ ...editForm, progress_source: e.target.value })}>
                      <option value="MANUAL">Tự nhập tiến độ thủ công</option>
                      <option value="ACHIEVEMENTS">Tự động cộng từ thành tích gắn kết</option>
                    </select>
                  </Field>
                )}
                <Field label="Ghi chú / mô tả">
                  <textarea rows={2} className={input} value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                </Field>
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" className={secondary} disabled={savingEdit} onClick={() => setEditing(false)}>Hủy</button>
                  <button className={button} disabled={savingEdit}>{savingEdit ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
                </div>
              </form>
            )}

            {/* Khối 1: Tiến độ & Trạng thái */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400">
                    Tiến độ thực hiện
                  </h3>
                  <p className="text-base font-extrabold text-slate-800 dark:text-slate-100 mt-0.5">
                    {detail.current_value ?? 0} / {detail.target_value} {detail.measure_unit} ({Math.min(100, Math.round(Number(detail.completion_percent) || 0))}%)
                  </p>
                </div>
                <select
                  aria-label="Trạng thái mục tiêu"
                  disabled={savingStatus}
                  value={detail.status}
                  onChange={async e => {
                    const nextStatus = e.target.value;
                    setSavingStatus(true);
                    setError(null);
                    try {
                      await api(`/kpi/goals/${detail.id}`, 'PATCH', { status: nextStatus });
                      await open(detail.id);
                      await state.reload();
                    } catch (err) {
                      setError(err);
                    } finally {
                      setSavingStatus(false);
                    }
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#154696] focus:border-[#154696] focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                >
                  {['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map(status => (
                    <option key={status} value={status}>{displayLabel(status)}</option>
                  ))}
                </select>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-brand-600 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, Number(detail.completion_percent) || 0))}%` }}
                />
              </div>

              {detail.source_result_id ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3 py-2 text-xs text-brand-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
                  <span>Tiến độ tự động đồng bộ khi bạn thêm, sửa hoặc xóa thành tích phù hợp trong kho.</span>
                  <Link className="inline-flex items-center gap-1 font-semibold underline shrink-0" to="/achievements?add=1">
                    <Plus size={13} /> Bổ sung thành tích
                  </Link>
                </div>
              ) : detail.progress_source === 'ACHIEVEMENTS' ? (
                <p className="text-xs text-brand-700 dark:text-blue-300">
                  Tiến độ tự động cộng từ các thành tích bạn gắn kết ở mục bên dưới.
                </p>
              ) : (
                <form
                  className="flex items-end gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-700"
                  onSubmit={async e => {
                    e.preventDefault();
                    try {
                      await api(`/kpi/goals/${detail.id}/progress`, 'POST', { current_value: Number(progress) });
                      setProgress('');
                      await open(detail.id);
                      await state.reload();
                    } catch (err) {
                      setError(err);
                    }
                  }}
                >
                  <div className="flex-1">
                    <Field label="Cập nhật tổng số đã đạt">
                      <input
                        required
                        type="number"
                        step="any"
                        min="0"
                        className={input}
                        placeholder={`Hiện có ${detail.current_value ?? 0} — nhập tổng mới (${detail.measure_unit})...`}
                        value={progress}
                        onChange={e => setProgress(e.target.value)}
                      />
                    </Field>
                  </div>
                  <button className={button}>Cập nhật</button>
                </form>
              )}

              {detail.source_result_id && Number(detail.completion_percent) >= 100 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <span><strong>Đã đủ tiến độ 100%!</strong> Hãy kiểm tra lại danh hiệu để xác nhận đạt và xuất hồ sơ minh chứng (.zip).</span>
                  <Link className={button} to="/me/ai-forecast">Đối chiếu lại ngay <ArrowRight size={14} /></Link>
                </div>
              )}
            </div>

            {/* Khối 2: Công việc cần làm (Checklist) */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400 flex items-center gap-1.5">
                  <CheckCircle2 size={14} /> Công việc cần làm ({(detail.tasks || []).filter(t => t.status === 'DONE').length}/{(detail.tasks || []).length})
                </h3>
                <span className="text-[11px] text-slate-400">Theo dõi đầu việc nhỏ, không tự cộng % tiến độ</span>
              </div>

              <div className="space-y-1">
                {!(detail.tasks || []).length ? (
                  <p className="text-xs text-slate-400 italic">Chưa có đầu việc nào.</p>
                ) : (
                  detail.tasks.map(t => {
                    const isDone = t.status === 'DONE';
                    return (
                      <div key={t.id} className="flex items-center gap-2 rounded-xl px-2 py-1 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                        <label
                          className={`flex flex-1 items-center gap-2.5 py-1 text-xs cursor-pointer transition-colors ${
                            isDone ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="rounded text-brand-600"
                            checked={isDone}
                            onChange={async e => {
                              try {
                                await api(`/kpi/goals/${detail.id}/tasks/${t.id}`, 'PATCH', { status: e.target.checked ? 'DONE' : 'TODO' });
                                await open(detail.id);
                              } catch (err) {
                                setError(err);
                              }
                            }}
                          />
                          <span className="flex-1">{t.title}</span>
                        </label>
                        <button
                          type="button"
                          aria-label={`Xóa đầu việc ${t.title}`}
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                          onClick={async () => {
                            try {
                              await api(`/kpi/goals/${detail.id}/tasks/${t.id}`, 'DELETE');
                              await open(detail.id);
                            } catch (err) { setError(err); }
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-700"
                onSubmit={async e => {
                  e.preventDefault();
                  try {
                    await api(`/kpi/goals/${detail.id}/tasks`, 'POST', { title: task });
                    setTask('');
                    await open(detail.id);
                  } catch (err) {
                    setError(err);
                  }
                }}
              >
                <input
                  required
                  aria-label="Thêm đầu việc mới"
                  className={input + ' flex-1'}
                  placeholder="Thêm đầu việc cần làm..."
                  value={task}
                  onChange={e => setTask(e.target.value)}
                />
                <button className={secondary + ' shrink-0'}>Thêm</button>
              </form>
            </div>

            {/* Khối 3: Thành tích gắn kết */}
            <GoalCompletion
              key={detail.id}
              detail={detail}
              onReload={async () => {
                await open(detail.id);
                await state.reload();
              }}
            />
          </div>
        )}
      </Modal>
    </Page>
  );
}

function GoalCompletion({ detail, onReload }) {
  const achievements = useCollection('/achievements');
  const [error, setError] = useState(null), [busy, setBusy] = useState(false);

  async function linkAchievement(event) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const fields = new FormData(event.currentTarget);
    try {
      await api('/kpi/goals/' + detail.id + '/achievements', 'POST', {
        achievement_id: Number(fields.get('achievement')),
        contribution_value: Number(fields.get('contribution') || 1),
      });
      await onReload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function unlinkAchievement(achievementId) {
    setError(null);
    setBusy(true);
    try {
      await api(`/kpi/goals/${detail.id}/achievements/${achievementId}`, 'DELETE');
      await onReload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
      <h3 className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400 flex items-center gap-1.5">
        <Link2 size={14} /> Thành tích gắn kết ({(detail.achievements || []).length})
      </h3>
      <ErrorMessage error={error} />

      {!(detail.achievements || []).length ? (
        <p className="text-xs text-slate-400 italic">Chưa gắn thành tích nào từ kho.</p>
      ) : (
        <div className="space-y-1.5">
          {detail.achievements.map(item => (
            <div key={item.achievement_id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-blue-50/60 dark:bg-blue-950/30 text-xs text-brand-700 dark:text-blue-200 border border-blue-200/60 dark:border-blue-900">
              <span className="font-semibold truncate">{item.title}</span>
              <div className="flex items-center gap-2 shrink-0">
                {detail.progress_source === 'ACHIEVEMENTS' && (
                  <span className="font-bold">+{item.contribution_value} {detail.measure_unit}</span>
                )}
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Gỡ thành tích ${item.title}`}
                  onClick={() => unlinkAchievement(item.achievement_id)}
                  className="p-0.5 text-slate-400 hover:text-rose-600 transition-colors"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Load state={achievements}>
        <form onSubmit={linkAchievement} className="flex flex-wrap items-end gap-2 pt-1">
          <div className="flex-1 min-w-[180px]">
            <select aria-label="Chọn thành tích trong kho" className={input} name="achievement" required disabled={busy} defaultValue="">
              <option value="">Chọn thành tích trong kho để gắn...</option>
              {array(achievements.data)
                .filter(item => !(detail.achievements || []).some(link => link.achievement_id === item.id))
                .map(item => (
                  <option key={item.id} value={item.id}>{item.title}</option>
                ))}
            </select>
          </div>
          {detail.progress_source === 'ACHIEVEMENTS' && (
            <div className="w-24">
              <input aria-label="Đóng góp" name="contribution" type="number" required min="0.01" step="any" className={input} defaultValue="1" disabled={busy} title="Giá trị đóng góp" />
            </div>
          )}
          <button className={secondary} disabled={busy}>Gắn kết</button>
        </form>
      </Load>
    </div>
  );
}
