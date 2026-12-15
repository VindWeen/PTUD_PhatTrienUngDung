import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CalendarRange, FileCheck2, Layers } from 'lucide-react';
import { array } from '../services/vaultApi';
import { useCollection } from '../hooks/useCollection';
import { Page } from '../components/common/VaultPage';
import { Empty, Load } from '../components/common/VaultPrimitives';
import { button, secondary, panel } from '../components/common/vaultStyles';

export function Reports() {
  const state = useCollection('/achievements');
  const [yearFilter, setYearFilter] = useState('all');
  const allItems = array(state.data);

  const allYearsMap = new Map();
  for (const item of allItems) {
    const year = String(item.achievedAt || '').slice(0, 4) || 'Chưa rõ';
    allYearsMap.set(year, (allYearsMap.get(year) || 0) + 1);
  }
  const allYearsDesc = [...allYearsMap.entries()].sort(([a], [b]) => b.localeCompare(a));

  const filtered = yearFilter === 'all'
    ? allItems
    : allItems.filter(item => (String(item.achievedAt || '').slice(0, 4) || 'Chưa rõ') === yearFilter);

  const years = new Map();
  const types = new Map();
  let withEvidence = 0;
  for (const item of filtered) {
    const year = String(item.achievedAt || '').slice(0, 4) || 'Chưa rõ';
    const type = item.typeName || 'Chưa phân loại';
    years.set(year, (years.get(year) || 0) + 1);
    types.set(type, (types.get(type) || 0) + 1);
    if (Number(item.evidenceCount) > 0) withEvidence++;
  }

  const yearly = [...years].sort(([a], [b]) => b.localeCompare(a));
  const categories = [...types].sort(([a, ac], [b, bc]) => bc - ac || a.localeCompare(b, 'vi'));
  const maxAnnual = Math.max(1, ...allYearsMap.values());
  const topCategory = categories[0];
  const numericYears = [...years.keys()].filter(y => /^\d{4}$/.test(y)).map(Number);
  const yearRange = numericYears.length
    ? (Math.min(...numericYears) === Math.max(...numericYears)
      ? `${Math.min(...numericYears)}`
      : `${Math.min(...numericYears)} – ${Math.max(...numericYears)}`)
    : 'Chưa rõ';
  const evidencePercent = filtered.length ? Math.round((withEvidence / filtered.length) * 100) : 0;

  return (
    <Page
      title="Thống kê & Báo cáo"
      description="Tổng hợp thành tích trong kho cá nhân theo năm, nhóm phân loại và tỷ lệ minh chứng."
      actions={<Link className={secondary} to="/achievements">Về kho thành tích</Link>}
    >
      <div data-tour="reports-root">
      <Load state={state} variant="cards">
        {!allItems.length ? (
          <section className={panel}>
            <Empty action={<Link className={button} to="/achievements">Về kho thành tích</Link>}>
              Chưa có dữ liệu để thống kê.
            </Empty>
          </section>
        ) : (
          <div className="space-y-5">
            {/* 4 KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-tour="reports-kpis">
              <div className={panel + ' !p-4 flex items-start gap-3.5'}>
                <div className="h-10 w-10 rounded-xl bg-[#eaf1fb] text-[#154696] flex items-center justify-center shrink-0 dark:bg-blue-950/60 dark:text-blue-300">
                  <Award size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tổng thành tích</p>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">{filtered.length}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {yearFilter === 'all' ? 'Toàn bộ kho cá nhân' : `Trong năm ${yearFilter}`}
                  </p>
                </div>
              </div>

              <div className={panel + ' !p-4 flex items-start gap-3.5'}>
                <div className="h-10 w-10 rounded-xl bg-[#fef7e0] text-[#b47b00] flex items-center justify-center shrink-0 dark:bg-amber-950/50 dark:text-amber-300">
                  <Layers size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Phân loại nhiều nhất</p>
                  <p className="text-base font-extrabold text-slate-900 dark:text-white mt-1 truncate" title={topCategory?.[0]}>
                    {topCategory ? topCategory[0] : '—'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {topCategory ? `${topCategory[1]} thành tích · ${Math.round((topCategory[1] / filtered.length) * 100)}%` : 'Chưa có dữ liệu'}
                  </p>
                </div>
              </div>

              <div className={panel + ' !p-4 flex items-start gap-3.5'}>
                <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <FileCheck2 size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Có tệp minh chứng</p>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">{withEvidence}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{evidencePercent}% hồ sơ đã đính kèm</p>
                </div>
              </div>

              <div className={panel + ' !p-4 flex items-start gap-3.5'}>
                <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 dark:bg-slate-800 dark:text-slate-300">
                  <CalendarRange size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Giai đoạn ghi nhận</p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{yearRange}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{categories.length} nhóm phân loại</p>
                </div>
              </div>
            </div>

            {/* Bộ lọc theo năm */}
            <div className="flex flex-wrap items-center gap-2" data-tour="reports-year-filter">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">Lọc theo năm:</span>
              <button
                type="button"
                onClick={() => setYearFilter('all')}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  yearFilter === 'all'
                    ? 'bg-[#154696] text-white border-[#154696]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200'
                }`}
              >
                Tất cả ({allItems.length})
              </button>
              {allYearsDesc.map(([y, count]) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setYearFilter(yearFilter === y ? 'all' : y)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    yearFilter === y
                      ? 'bg-[#154696] text-white border-[#154696]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200'
                  }`}
                >
                  {y} ({count})
                </button>
              ))}
            </div>

            {/* 2 biểu đồ / bảng phân bổ */}
            <div className="grid gap-5 lg:grid-cols-2" data-tour="reports-charts">
              <section className={panel}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">Phân bổ theo năm</h2>
                  <span className="text-xs text-slate-400">Bấm vào năm để lọc nhanh</span>
                </div>
                <div className="space-y-2.5">
                  {allYearsDesc.map(([year, count]) => {
                    const share = allItems.length ? Math.round((count / allItems.length) * 100) : 0;
                    const active = yearFilter === year;
                    return (
                      <button
                        key={year}
                        type="button"
                        onClick={() => setYearFilter(active ? 'all' : year)}
                        className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                          active
                            ? 'border-[#154696] bg-[#eaf1fb]/60 dark:bg-blue-950/40 dark:border-blue-500'
                            : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-sm mb-1.5">
                          <span className="font-bold text-slate-800 dark:text-slate-100">{year}</span>
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                            <strong className="text-slate-900 dark:text-white">{count}</strong> thành tích · {share}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#154696] transition-all duration-300"
                            style={{ width: `${(count / maxAnnual) * 100}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className={panel}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">Phân bổ theo loại thành tích</h2>
                  <span className="text-xs text-slate-400">{categories.length} nhóm</span>
                </div>
                <ul className="space-y-3.5">
                  {categories.map(([name, count], idx) => {
                    const share = filtered.length ? (count / filtered.length) * 100 : 0;
                    return (
                      <li key={name}>
                        <div className="flex items-center justify-between gap-2 text-sm mb-1.5">
                          <span className="font-medium text-slate-800 dark:text-slate-100 truncate">{name}</span>
                          <span className="shrink-0 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            <strong className="text-slate-900 dark:text-white">{count}</strong> · {Math.round(share)}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${idx === 0 ? 'bg-[#d99b00]' : 'bg-[#154696]'}`}
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          </div>
        )}
      </Load>
      </div>
    </Page>
  );
}
