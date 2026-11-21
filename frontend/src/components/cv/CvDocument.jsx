import React from 'react';
import { Award, Calendar, Mail, Phone, ShieldCheck, Building2 } from 'lucide-react';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'CV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function groupAchievements(items = []) {
  const groups = new Map();
  for (const item of items) {
    const key = item.type || item.typeName || 'Thành tích & Dấu mốc';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.entries()];
}

export default function CvDocument({
  fullName = 'Họ và tên',
  headline = '',
  bio = '',
  templateId = 'Modern',
  email = '',
  phone = '',
  achievements = [],
  compact = false,
}) {
  const sorted = [...achievements].sort((a, b) => {
    const ya = Number(a.recognitionYear || String(a.achievementDate || a.achievedAt || '').slice(0, 4) || 0);
    const yb = Number(b.recognitionYear || String(b.achievementDate || b.achievedAt || '').slice(0, 4) || 0);
    return yb - ya;
  });
  const years = [...new Set(sorted.map(a => a.recognitionYear || String(a.achievementDate || a.achievedAt || '').slice(0, 4)).filter(Boolean))];
  const groups = groupAchievements(sorted);

  if (templateId === 'Academic') {
    return (
      <article className="bg-white text-slate-900 font-serif shadow-lg border border-slate-200 print:shadow-none print:border-0">
        <header className="border-b-4 border-double border-slate-800 px-8 py-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">{fullName}</h1>
              {headline && <p className="mt-1.5 text-base font-medium text-slate-700">{headline}</p>}
            </div>
            {(email || phone) && (
              <div className="space-y-1 text-right text-xs font-sans text-slate-600">
                {email && <p className="flex items-center justify-end gap-1.5"><Mail size={13} /> {email}</p>}
                {phone && <p className="flex items-center justify-end gap-1.5"><Phone size={13} /> {phone}</p>}
              </div>
            )}
          </div>
          {bio && <p className="mt-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{bio}</p>}
        </header>

        <div className={`px-8 py-6 grid gap-6 ${compact ? '' : 'md:grid-cols-[200px_minmax(0,1fr)]'}`}>
          <aside className="space-y-4 font-sans text-xs text-slate-600 border-b pb-4 md:border-b-0 md:border-r md:pr-5 border-slate-200">
            <div>
              <p className="font-bold uppercase tracking-wider text-slate-800">Tổng quan hồ sơ</p>
              <p className="mt-1.5">Số thành tích: <strong className="text-slate-900">{sorted.length}</strong></p>
              {years.length > 0 && <p className="mt-1">Giai đoạn: <strong className="text-slate-900">{Math.min(...years)} – {Math.max(...years)}</strong></p>}
              <p className="mt-1">Nhóm lĩnh vực: <strong className="text-slate-900">{groups.length}</strong></p>
            </div>
            <div>
              <p className="font-bold uppercase tracking-wider text-slate-800">Lĩnh vực nổi bật</p>
              <ul className="mt-1.5 space-y-1">
                {groups.map(([label, list]) => <li key={label}>{label} ({list.length})</li>)}
              </ul>
            </div>
          </aside>

          <div className="space-y-6">
            {!sorted.length ? (
              <p className="text-sm italic text-slate-500 font-sans">Chưa có thành tích được chọn hiển thị.</p>
            ) : groups.map(([groupName, list]) => (
              <section key={groupName}>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 font-sans">{groupName}</h2>
                <ul className="mt-3 space-y-3">
                  {list.map(item => (
                    <li key={item.id || item.achievementId} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900">{item.title}</p>
                        {item.issuer && <p className="text-xs font-sans text-slate-600 mt-0.5">{item.issuer}</p>}
                      </div>
                      <span className="shrink-0 font-sans text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {item.recognitionYear || String(item.achievementDate || item.achievedAt || '').slice(0, 4)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </article>
    );
  }

  if (templateId === 'Minimalist') {
    return (
      <article className="bg-white text-slate-900 border border-slate-200 p-8 shadow-sm print:shadow-none print:border-0">
        <header className="pb-6 border-b border-slate-200">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-950">{fullName}</h1>
              {headline && <p className="mt-1 text-base text-slate-600">{headline}</p>}
            </div>
            {(email || phone) && (
              <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                {email && <span className="flex items-center gap-1.5"><Mail size={13} /> {email}</span>}
                {phone && <span className="flex items-center gap-1.5"><Phone size={13} /> {phone}</span>}
              </div>
            )}
          </div>
          {bio && <p className="mt-4 text-sm leading-relaxed text-slate-600 whitespace-pre-wrap max-w-2xl">{bio}</p>}
        </header>

        <section className="mt-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">Thành tích &amp; Dấu mốc ({sorted.length})</h2>
          </div>
          {!sorted.length ? (
            <p className="text-sm text-slate-400">Chưa có thành tích được chọn hiển thị.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {sorted.map(item => (
                <div key={item.id || item.achievementId} className="py-3 grid sm:grid-cols-[90px_minmax(0,1fr)] gap-2 items-baseline">
                  <span className="text-xs font-mono font-semibold text-slate-500">
                    {item.recognitionYear || String(item.achievementDate || item.achievedAt || '').slice(0, 4)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{[item.type || item.typeName, item.issuer].filter(Boolean).join(' · ')}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </article>
    );
  }

  // Default: Modern 2-column sidebar layout
  return (
    <article className={`bg-white text-slate-900 rounded-2xl overflow-hidden shadow-xl border border-slate-200 grid print:shadow-none print:rounded-none ${compact ? '' : 'md:grid-cols-[260px_minmax(0,1fr)]'}`}>
      <aside className="bg-[#0f3d3e] text-white p-6 flex flex-col justify-between gap-6">
        <div className="space-y-5">
          <div className="flex items-center gap-3.5">
            <div className="h-14 w-14 shrink-0 rounded-2xl bg-teal-500/25 border border-teal-300/30 flex items-center justify-center text-lg font-extrabold tracking-wide text-teal-100">
              {initials(fullName)}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold leading-snug break-words">{fullName}</h1>
              {headline && <p className="text-xs text-teal-200 mt-0.5 break-words">{headline}</p>}
            </div>
          </div>

          {(email || phone) && (
            <div className="space-y-2 border-t border-white/15 pt-4 text-xs text-teal-50">
              <p className="font-semibold uppercase tracking-wider text-teal-300 text-[11px]">Liên hệ</p>
              {email && <p className="flex items-center gap-2 break-all"><Mail size={13} className="shrink-0 text-teal-300" /> {email}</p>}
              {phone && <p className="flex items-center gap-2"><Phone size={13} className="shrink-0 text-teal-300" /> {phone}</p>}
            </div>
          )}

          <div className="space-y-2 border-t border-white/15 pt-4 text-xs">
            <p className="font-semibold uppercase tracking-wider text-teal-300 text-[11px]">Thống kê hồ sơ</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white/10 p-2.5">
                <span className="block text-lg font-bold">{sorted.length}</span>
                <span className="text-[11px] text-teal-200">Thành tích</span>
              </div>
              <div className="rounded-xl bg-white/10 p-2.5">
                <span className="block text-lg font-bold">{groups.length}</span>
                <span className="text-[11px] text-teal-200">Lĩnh vực</span>
              </div>
            </div>
          </div>
        </div>

        <p className="flex items-center gap-1.5 text-[11px] text-teal-200/80 border-t border-white/10 pt-3">
          <ShieldCheck size={13} className="shrink-0" /> Hồ sơ tổng hợp từ Kho thành tích
        </p>
      </aside>

      <div className="p-6 sm:p-8 space-y-6">
        {bio && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-wider text-teal-700 mb-2">Giới thiệu bản thân</h2>
            <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-wrap">{bio}</p>
          </section>
        )}

        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-700 mb-4 flex items-center gap-1.5">
            <Award size={15} /> Thành tích &amp; Hoạt động nổi bật
          </h2>
          {!sorted.length ? (
            <p className="text-sm text-slate-400">Chưa có thành tích được chọn hiển thị.</p>
          ) : (
            <div className="space-y-3">
              {sorted.map(item => (
                <div key={item.id || item.achievementId} className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 hover:border-teal-200 transition-colors">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <strong className="text-sm text-slate-900">{item.title}</strong>
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 border border-teal-200">
                      <Calendar size={11} /> {item.recognitionYear || String(item.achievementDate || item.achievedAt || '').slice(0, 4)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    {(item.type || item.typeName) && <span>{item.type || item.typeName}</span>}
                    {item.issuer && <span className="inline-flex items-center gap-1"><Building2 size={11} /> {item.issuer}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </article>
  );
}
