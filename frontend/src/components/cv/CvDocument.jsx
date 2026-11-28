import React from 'react';
import { Mail, Phone } from 'lucide-react';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function groupAchievements(items = []) {
  const groups = new Map();
  for (const item of items) {
    const key = item.type || item.typeName || 'Thành tích khác';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.entries()];
}

function formatYear(item) {
  return item.recognitionYear || String(item.achievementDate || item.achievedAt || '').slice(0, 4) || '';
}

export default function CvDocument({
  fullName = 'Họ và tên',
  headline = '',
  bio = '',
  templateId = 'Modern',
  email = '',
  phone = '',
  achievements = [],
}) {
  const sorted = [...achievements].sort((a, b) => Number(formatYear(b) || 0) - Number(formatYear(a) || 0));
  const years = [...new Set(sorted.map(formatYear).filter(y => /^\d{4}$/.test(String(y))))].map(Number);
  const yearRange = years.length
    ? (Math.min(...years) === Math.max(...years) ? `${Math.min(...years)}` : `${Math.min(...years)} – ${Math.max(...years)}`)
    : '';
  const groups = groupAchievements(sorted);

  if (templateId === 'Academic') {
    return (
      <article
        className="bg-white text-slate-900 border border-slate-200 rounded-lg shadow-xs print:shadow-none print:border-0 print:rounded-none"
        style={{ fontFamily: "'Noto Serif', 'Times New Roman', serif" }}
      >
        <header className="px-7 pt-7 pb-5 border-b-2 border-slate-800">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-slate-950 tracking-tight">{fullName}</h1>
              {headline && <p className="mt-1 text-sm text-slate-700 font-sans">{headline}</p>}
            </div>
            {(email || phone) && (
              <div className="text-xs font-sans text-slate-600 space-y-0.5 text-right">
                {email && <p>{email}</p>}
                {phone && <p>{phone}</p>}
              </div>
            )}
          </div>
          {bio && <p className="mt-3 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{bio}</p>}
          <p className="mt-3 pt-2.5 border-t border-slate-200 text-xs font-sans text-slate-500">
            {[
              `${sorted.length} thành tích được công bố`,
              yearRange && `Giai đoạn ${yearRange}`,
              groups.length > 0 && `${groups.length} lĩnh vực`,
            ].filter(Boolean).join(' · ')}
          </p>
        </header>

        <div className="px-7 py-6 space-y-6">
          {!sorted.length ? (
            <p className="text-sm italic text-slate-500 font-sans">Chưa có thành tích được chọn hiển thị.</p>
          ) : groups.map(([groupName, list]) => (
            <section key={groupName}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 font-sans">
                {groupName} ({list.length})
              </h2>
              <ol className="mt-2.5 divide-y divide-slate-100">
                {list.map((item, idx) => (
                  <li key={item.id || item.achievementId} className="py-2.5 flex items-baseline justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 leading-snug">
                        <span className="font-sans text-xs text-slate-400 mr-2">{idx + 1}.</span>
                        {item.title}
                      </p>
                      {item.issuer && <p className="text-xs font-sans text-slate-500 mt-0.5 pl-5">{item.issuer}</p>}
                    </div>
                    <span className="shrink-0 font-sans text-xs font-medium tabular-nums text-slate-600">
                      {formatYear(item)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </article>
    );
  }

  if (templateId === 'Minimalist') {
    return (
      <article className="bg-white text-slate-900 border border-slate-200 rounded-lg p-7 sm:p-8 print:border-0 print:rounded-none">
        <header className="pb-5 border-b border-slate-200">
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">{fullName}</h1>
          {headline && <p className="mt-1 text-sm text-slate-600">{headline}</p>}
          {(email || phone) && (
            <p className="mt-2 text-xs text-slate-500">
              {[email, phone].filter(Boolean).join(' · ')}
            </p>
          )}
          {bio && <p className="mt-3.5 text-sm leading-relaxed text-slate-600 whitespace-pre-wrap">{bio}</p>}
        </header>

        <section className="mt-5">
          <div className="flex items-baseline justify-between mb-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Thành tích &amp; Dấu mốc ({sorted.length})
            </h2>
            {yearRange && <span className="text-xs text-slate-400 tabular-nums">{yearRange}</span>}
          </div>
          {!sorted.length ? (
            <p className="text-sm text-slate-400 py-4">Chưa có thành tích được chọn hiển thị.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {sorted.map(item => (
                <div key={item.id || item.achievementId} className="py-3 grid grid-cols-[52px_minmax(0,1fr)] gap-3 items-baseline">
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {formatYear(item)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 leading-snug">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {[item.type || item.typeName, item.issuer].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </article>
    );
  }

  // Default: Modern — Clean Web e-Portfolio
  return (
    <article className="bg-white text-slate-900 border border-slate-200 rounded-xl overflow-hidden shadow-sm print:shadow-none print:border-0 print:rounded-none">
      <header className="bg-slate-50 border-b border-slate-200 px-6 py-6">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 shrink-0 rounded-xl bg-[#154696] text-white flex items-center justify-center text-sm font-bold tracking-wide">
            {initials(fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold text-slate-950 leading-snug">{fullName}</h1>
            {headline && <p className="text-sm text-slate-600 mt-0.5">{headline}</p>}
            {(email || phone) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                {email && <span className="inline-flex items-center gap-1.5"><Mail size={12} className="text-slate-400" /> {email}</span>}
                {phone && <span className="inline-flex items-center gap-1.5"><Phone size={12} className="text-slate-400" /> {phone}</span>}
              </div>
            )}
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-200/80 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span><strong className="text-slate-800">{sorted.length}</strong> thành tích</span>
          <span>·</span>
          <span><strong className="text-slate-800">{groups.length}</strong> lĩnh vực</span>
          {yearRange && <>
            <span>·</span>
            <span>Giai đoạn <strong className="text-slate-800">{yearRange}</strong></span>
          </>}
        </div>
      </header>

      <div className="px-6 py-5 space-y-5">
        {bio && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Giới thiệu</h2>
            <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{bio}</p>
          </section>
        )}

        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Thành tích nổi bật ({sorted.length})
          </h2>
          {!sorted.length ? (
            <p className="text-sm text-slate-400 py-3">Chưa có thành tích được chọn hiển thị.</p>
          ) : (
            <ul className="divide-y divide-slate-200/80">
              {sorted.map(item => (
                <li key={item.id || item.achievementId} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 leading-snug">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {[item.type || item.typeName, item.issuer].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-[#154696] bg-[#eaf1fb] px-2 py-0.5 rounded-md">
                    {formatYear(item)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </article>
  );
}
