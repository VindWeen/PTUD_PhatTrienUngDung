import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Calendar,
  EyeOff,
  Globe,
  GripVertical,
  Mail,
  MapPin,
  Phone,
  Star,
} from 'lucide-react';
import { CV_SECTIONS, getTemplateMeta, resolveLayout } from './cvTemplates';
import { getAvatarUrl, normalizeProfileAttributes } from '../../utils/profileData';
import { renderAiHtmlTemplate } from '../../utils/renderAiHtmlTemplate';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'CV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatYear(item) {
  return item.recognitionYear || String(item.achievementDate || item.achievedAt || '').slice(0, 4) || '';
}

function formatBirthDate(value) {
  if (!value) return '';
  const str = String(value).slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str.split('-').reverse().join('/');
  return str;
}

function splitBullets(text = '') {
  return String(text)
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
}

function hasSectionData(sectionId, { objective, experiences, educations, skills, languages, certificates, achievements, hobbies }) {
  switch (sectionId) {
    case 'objective': return Boolean(objective && objective.trim());
    case 'experience': return experiences.length > 0;
    case 'education': return educations.length > 0;
    case 'skills': return skills.length > 0;
    case 'languages': return languages.length > 0;
    case 'certificates': return certificates.length > 0;
    case 'achievements': return achievements.length > 0;
    case 'hobbies': return hobbies.length > 0;
    default: return false;
  }
}

export default function CvDocument({
  fullName = 'Họ và tên',
  headline = '',
  bio = '',
  templateId = 'olive-classic',
  customTemplateConfig = null,
  email = '',
  phone = '',
  birthDate = '',
  address = '',
  website = '',
  avatarStorageKey = null,
  showAvatar = true,
  profileAttributes = {},
  achievements = [],
  layout: rawLayout = null,
  editable = false,
  onLayoutChange = null,
}) {
  const [dragInfo, setDragInfo] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);

  const template = getTemplateMeta(templateId, customTemplateConfig);
  const layout = resolveLayout(template.id, rawLayout, customTemplateConfig);
  const attrs = normalizeProfileAttributes(profileAttributes);

  const objective = attrs.objective || bio || '';
  const experiences = attrs.experiences.filter(e => e.role || e.organization || e.description);
  const educations = attrs.educations.filter(e => e.school || e.major || e.details);
  const skills = attrs.skills.filter(s => s.name);
  const languages = attrs.languages.filter(l => l.name);
  const certificates = attrs.certificates.filter(c => c.name);
  const hobbies = attrs.hobbies;
  const sortedAchievements = [...achievements].sort((a, b) => Number(formatYear(b) || 0) - Number(formatYear(a) || 0));

  const dataBag = {
    objective,
    experiences,
    educations,
    skills,
    languages,
    certificates,
    achievements: sortedAchievements,
    hobbies,
  };

  const avatarUrl = showAvatar && avatarStorageKey ? getAvatarUrl(avatarStorageKey) : '';
  const contactItems = [
    phone ? { key: 'phone', icon: Phone, text: phone, label: 'Số điện thoại' } : null,
    birthDate ? { key: 'birth', icon: Calendar, text: formatBirthDate(birthDate), label: 'Ngày sinh' } : null,
    email ? { key: 'email', icon: Mail, text: email, label: 'Email' } : null,
    website ? { key: 'web', icon: Globe, text: website, label: 'Website' } : null,
    address ? { key: 'addr', icon: MapPin, text: address, label: 'Địa chỉ' } : null,
  ].filter(Boolean);

  function commitLayout(next) {
    if (onLayoutChange) onLayoutChange(next);
  }

  function moveWithinZone(zone, sectionId, delta) {
    const arr = [...layout[zone]];
    const idx = arr.indexOf(sectionId);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= arr.length) return;
    [arr[idx], arr[nextIdx]] = [arr[nextIdx], arr[idx]];
    commitLayout({ ...layout, [zone]: arr });
  }

  function switchZone(fromZone, sectionId) {
    if (template.columns !== 2) return;
    const toZone = fromZone === 'left' ? 'right' : 'left';
    commitLayout({
      ...layout,
      [fromZone]: layout[fromZone].filter(id => id !== sectionId),
      [toZone]: [...layout[toZone], sectionId],
    });
  }

  function hideSection(fromZone, sectionId) {
    commitLayout({
      ...layout,
      [fromZone]: layout[fromZone].filter(id => id !== sectionId),
      hidden: [...layout.hidden, sectionId],
    });
  }

  function handleDropOnSection(targetZone, targetSectionId) {
    if (!editable || !dragInfo) return;
    const { zone: srcZone, id: srcId } = dragInfo;
    if (srcZone === targetZone && srcId === targetSectionId) {
      setDragInfo(null);
      setDropTarget(null);
      return;
    }
    const nextLeft = layout.left.filter(id => id !== srcId);
    const nextRight = layout.right.filter(id => id !== srcId);
    const targetArr = targetZone === 'left' ? nextLeft : nextRight;
    const insertIdx = targetSectionId ? targetArr.indexOf(targetSectionId) : targetArr.length;
    targetArr.splice(insertIdx < 0 ? targetArr.length : insertIdx, 0, srcId);
    commitLayout({ ...layout, left: nextLeft, right: nextRight });
    setDragInfo(null);
    setDropTarget(null);
  }

  function renderAvatar(boxClass, imgClass = 'h-full w-full object-cover', textClass = 'text-2xl font-bold') {
    return (
      <div className={boxClass}>
        {avatarUrl ? (
          <img src={avatarUrl} alt={fullName} className={imgClass} />
        ) : (
          <span className={textClass}>{initials(fullName)}</span>
        )}
      </div>
    );
  }

  function renderSectionBody(sectionId, zone) {
    const isDarkZone = (template.id === 'olive-classic' && zone === 'left') || (template.isCustom && zone === 'left' && template.config?.sidebarDark);
    const textMain = isDarkZone ? 'text-white/95' : 'text-slate-800';
    const textMuted = isDarkZone ? 'text-white/75' : 'text-slate-600';
    const textSub = isDarkZone ? 'text-white/85' : 'text-slate-700';

    if (!hasSectionData(sectionId, dataBag)) {
      if (!editable) return null;
      return (
        <p className={`text-[11px] italic ${isDarkZone ? 'text-white/50' : 'text-slate-400'}`}>
          Chưa có dữ liệu cho mục &ldquo;{CV_SECTIONS[sectionId]?.shortLabel}&rdquo; — hãy bổ sung ở ngăn kéo bên trái.
        </p>
      );
    }

    if (sectionId === 'objective') {
      return (
        <p className={`text-[12.5px] leading-[1.6] whitespace-pre-wrap ${textSub}`}>
          {objective}
        </p>
      );
    }

    if (sectionId === 'experience') {
      if (template.id === 'creative-grid') {
        const mid = Math.ceil(experiences.length / 2);
        const colA = experiences.slice(0, mid);
        const colB = experiences.slice(mid);
        const renderExp = (exp, idx) => (
          <div key={exp.id || idx} className="space-y-1">
            {exp.period && <p className="text-[12.5px] font-semibold italic text-slate-800">• {exp.period}</p>}
            {exp.organization && <p className="text-[12px] text-slate-700">Đơn vị: <span className="font-medium">{exp.organization}</span></p>}
            {exp.role && <p className="text-[12px] text-slate-700">Vị trí: <span className="font-medium">{exp.role}</span></p>}
            {exp.description && <p className="text-[11.5px] text-slate-600 whitespace-pre-wrap leading-relaxed">{exp.description}</p>}
          </div>
        );
        return (
          <div className="grid grid-cols-2 gap-6 relative">
            <div className="space-y-4 pr-3 border-r border-slate-300">{colA.map(renderExp)}</div>
            <div className="space-y-4 pl-1">{colB.map(renderExp)}</div>
          </div>
        );
      }

      if (template.id === 'navy-ribbon') {
        return (
          <div className="space-y-4">
            {experiences.map((exp, idx) => (
              <div key={exp.id || idx} className="grid grid-cols-[66px_1px_minmax(0,1fr)] gap-3 items-stretch">
                <div className="text-[11px] font-bold text-[#24468c] leading-tight pt-0.5 whitespace-pre-line">
                  {exp.period || 'Hiện tại'}
                </div>
                <div className="bg-slate-300 w-px" />
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-slate-900">{exp.role || 'Vị trí'}</p>
                  {exp.organization && <p className="text-[12px] text-slate-600 mb-1">{exp.organization}</p>}
                  {exp.description && (
                    <ul className="space-y-0.5 text-[11.5px] text-slate-700 list-disc pl-4 leading-relaxed">
                      {splitBullets(exp.description).map((line, i) => (
                        <li key={i}>{line.replace(/^[•\-*]\s*/, '')}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      }

      if (template.isCustom && template.config?.experienceStyle === 'timeline-badge') {
        const badgeColor = template.config?.accentColor || '#334155';
        return (
          <div className="space-y-4">
            {experiences.map((exp, idx) => (
              <div key={exp.id || idx} className="relative pl-4 border-l-2 border-dashed border-slate-300">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  {exp.period && (
                    <span className="px-2 py-0.5 rounded text-[10.5px] font-bold text-white shrink-0" style={{ backgroundColor: badgeColor }}>
                      {exp.period}
                    </span>
                  )}
                  <p className={`text-[13px] font-bold ${textMain}`}>{exp.role || exp.organization}</p>
                </div>
                {exp.organization && exp.role && (
                  <p className={`text-[12px] font-medium ${textMuted}`}>{exp.organization}</p>
                )}
                {exp.description && (
                  <ul className={`mt-1 space-y-0.5 text-[11.5px] list-disc pl-4 leading-relaxed ${textSub}`}>
                    {splitBullets(exp.description).map((line, i) => (
                      <li key={i}>{line.replace(/^[•\-*]\s*/, '')}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        );
      }

      const isSolidTimeline = (template.id === 'executive-slate' && zone === 'right') || (template.isCustom && template.config?.experienceStyle === 'timeline-solid');
      return (
        <div className={isSolidTimeline ? 'border-l-2 border-slate-300 pl-4 space-y-4' : 'space-y-4'}>
          {experiences.map((exp, idx) => (
            <div key={exp.id || idx} className="relative">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 min-w-0">
                  {template.id === 'warm-beige' && zone === 'right' && (
                    <span className="shrink-0 mt-1 h-2.5 w-2.5 rounded-full border border-[#2b2826]" />
                  )}
                  <p className={`text-[13px] font-bold ${textMain}`}>
                    {exp.role || exp.organization}
                    {exp.role && exp.organization && template.id === 'warm-beige' ? ` | ${exp.organization}` : ''}
                  </p>
                </div>
                {exp.period && (
                  <span className={`shrink-0 text-[11px] font-semibold ${textMuted}`}>{exp.period}</span>
                )}
              </div>
              {exp.organization && template.id !== 'warm-beige' && (
                <p className={`text-[12px] font-medium ${textMuted}`}>{exp.organization}</p>
              )}
              {exp.description && (
                <ul className={`mt-1 space-y-0.5 text-[11.5px] list-disc pl-4 leading-relaxed ${textSub}`}>
                  {splitBullets(exp.description).map((line, i) => (
                    <li key={i}>{line.replace(/^[•\-*]\s*/, '')}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (sectionId === 'education') {
      return (
        <div className="space-y-3">
          {educations.map((edu, idx) => (
            <div key={edu.id || idx} className="text-[12px]">
              {template.id === 'warm-beige' && zone === 'right' ? (
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900 flex items-start gap-2">
                      <span className="shrink-0 mt-1 h-2.5 w-2.5 rounded-full border border-[#2b2826]" />
                      <span>{edu.school}</span>
                    </p>
                    {edu.period && <p className="text-[11px] text-slate-600 pl-4">({edu.period})</p>}
                    {edu.major && <p className="text-[12px] text-slate-700 pl-4 mt-0.5">{edu.major}</p>}
                    {edu.details && edu.details.length > 16 && (
                      <p className="text-[11.5px] text-slate-700 pl-4 mt-0.5">{edu.details}</p>
                    )}
                  </div>
                  {edu.details && edu.details.length <= 16 && (
                    <span className="text-[12px] font-semibold text-slate-800 shrink-0">{edu.details}</span>
                  )}
                </div>
              ) : (
                <>
                  {edu.major && <p className={`font-bold leading-snug ${textMain}`}>{edu.major}</p>}
                  {edu.period && <p className={`text-[11px] ${textMuted}`}>{edu.period}</p>}
                  {edu.school && <p className={`font-semibold mt-0.5 ${textSub}`}>{edu.school}</p>}
                  {edu.details && <p className={`text-[11.5px] mt-0.5 ${textMuted}`}>{edu.details}</p>}
                </>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (sectionId === 'skills') {
      if (template.isCustom) {
        const style = template.config?.skillStyle || 'bullets';
        const accent = template.config?.accentColor || '#2563eb';
        if (style === 'bars') {
          return (
            <div className="space-y-2">
              {skills.map((sk, idx) => (
                <div key={sk.id || idx} className="space-y-1">
                  <div className={`flex justify-between text-[11.5px] font-medium ${textSub}`}>
                    <span>{sk.name}</span>
                    <span>{(sk.level || 4) * 20}%</span>
                  </div>
                  <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDarkZone ? 'bg-white/20' : 'bg-slate-200'}`}>
                    <div className="h-full rounded-full" style={{ width: `${(sk.level || 4) * 20}%`, backgroundColor: isDarkZone ? '#ffffff' : accent }} />
                  </div>
                </div>
              ))}
            </div>
          );
        }
        if (style === 'stars') {
          return (
            <ul className="space-y-1.5 text-[12px]">
              {skills.map((sk, idx) => (
                <li key={sk.id || idx} className={`flex items-center justify-between gap-2 ${textSub}`}>
                  <span>• {sk.name}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold shrink-0" style={{ color: isDarkZone ? '#ffffff' : accent }}>
                    {sk.level || 4} <Star size={11} style={{ fill: isDarkZone ? '#ffffff' : accent, color: isDarkZone ? '#ffffff' : accent }} />
                  </span>
                </li>
              ))}
            </ul>
          );
        }
        if (style === 'tags') {
          return (
            <div className="flex flex-wrap gap-1.5">
              {skills.map((sk, idx) => (
                <span
                  key={sk.id || idx}
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-medium border"
                  style={{
                    borderColor: isDarkZone ? 'rgba(255,255,255,0.35)' : accent,
                    color: isDarkZone ? '#ffffff' : accent,
                    backgroundColor: isDarkZone ? 'rgba(255,255,255,0.1)' : `${accent}12`,
                  }}
                >
                  {sk.name}
                </span>
              ))}
            </div>
          );
        }
      }

      if (template.id === 'creative-grid') {
        return (
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            {skills.map((sk, idx) => (
              <div key={sk.id || idx} className="space-y-1">
                <p className="text-[12px] font-medium italic text-slate-800">• {sk.name}</p>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full rounded-full bg-[#7d8da3]" style={{ width: `${(sk.level || 4) * 20}%` }} />
                </div>
              </div>
            ))}
          </div>
        );
      }

      if (template.id === 'sky-clean') {
        return (
          <ul className="space-y-1.5 text-[12px]">
            {skills.map((sk, idx) => (
              <li key={sk.id || idx} className="flex items-center justify-between gap-2 text-slate-700">
                <span>• {sk.name}</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5b7e91] shrink-0">
                  {sk.level || 4} <Star size={11} className="fill-[#7ca5b8] text-[#7ca5b8]" />
                </span>
              </li>
            ))}
          </ul>
        );
      }

      return (
        <ul className={`space-y-1.5 text-[12px] ${isDarkZone ? '' : 'list-disc pl-4'} ${textSub}`}>
          {skills.map((sk, idx) => (
            <li key={sk.id || idx}>{sk.name}</li>
          ))}
        </ul>
      );
    }

    if (sectionId === 'languages') {
      return (
        <ul className={`space-y-1.5 text-[12px] ${textSub}`}>
          {languages.map((lang, idx) => (
            <li key={lang.id || idx} className="flex items-center justify-between gap-2">
              <span>• {lang.name}</span>
              {lang.level && <span className={`text-[11px] italic ${textMuted}`}>{lang.level}</span>}
            </li>
          ))}
        </ul>
      );
    }

    if (sectionId === 'certificates') {
      return (
        <div className="space-y-2 text-[12px]">
          {certificates.map((cert, idx) => (
            <div key={cert.id || idx} className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <p className={`font-semibold ${textMain}`}>{cert.name}</p>
                {cert.issuer && <p className={`text-[11px] ${textMuted}`}>{cert.issuer}</p>}
              </div>
              {cert.year && <span className={`shrink-0 text-[11px] font-semibold ${textMuted}`}>{cert.year}</span>}
            </div>
          ))}
        </div>
      );
    }

    if (sectionId === 'achievements') {
      return (
        <div className="space-y-2 text-[12px]">
          {sortedAchievements.map(item => (
            <div key={item.id || item.achievementId} className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <p className={`font-semibold leading-snug ${textMain}`}>{item.title}</p>
                {(item.type || item.typeName || item.issuer) && (
                  <p className={`text-[11px] ${textMuted}`}>
                    {[item.type || item.typeName, item.issuer].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
              {formatYear(item) && (
                <span className={`shrink-0 text-[11px] font-semibold tabular-nums ${textMuted}`}>
                  {formatYear(item)}
                </span>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (sectionId === 'hobbies') {
      return (
        <p className={`text-[12px] leading-relaxed ${textSub}`}>
          {hobbies.join(' · ')}
        </p>
      );
    }

    return null;
  }

  function renderSectionHeading(sectionId, zone) {
    const title = CV_SECTIONS[sectionId]?.label || sectionId;
    const isLeft = zone === 'left';

    if (template.isCustom) {
      const cfg = template.config;
      const accent = cfg.accentColor || '#2563eb';
      const darkLeft = isLeft && cfg.sidebarDark;

      if (cfg.headingStyle === 'pill') {
        return (
          <div className="flex items-center gap-2 mb-2.5">
            <span
              className="inline-block px-3.5 py-1 rounded-full text-white text-[12px] font-bold"
              style={{ backgroundColor: darkLeft ? 'rgba(255,255,255,0.2)' : accent }}
            >
              {title}
            </span>
            <div className="flex-1 h-px" style={{ backgroundColor: darkLeft ? 'rgba(255,255,255,0.25)' : `${accent}55` }} />
          </div>
        );
      }
      if (cfg.headingStyle === 'ribbon') {
        return (
          <div className="mb-2.5 -mx-2">
            <div
              className="px-3 py-1 text-[12.5px] font-bold text-white uppercase tracking-wide"
              style={{ backgroundColor: darkLeft ? 'rgba(255,255,255,0.18)' : accent }}
            >
              {title}
            </div>
          </div>
        );
      }
      if (cfg.headingStyle === 'left-bar') {
        return (
          <h3
            className={`text-[13.5px] font-extrabold uppercase tracking-wider pl-2.5 border-l-4 mb-2.5 ${darkLeft ? 'text-white' : 'text-slate-900'}`}
            style={{ borderColor: darkLeft ? '#ffffff' : accent }}
          >
            {title}
          </h3>
        );
      }
      if (cfg.headingStyle === 'clean') {
        return (
          <h3
            className="text-[13.5px] font-extrabold uppercase tracking-wider mb-2.5"
            style={{ color: darkLeft ? '#ffffff' : accent }}
          >
            {title}
          </h3>
        );
      }
      return (
        <h3
          className={`text-[13.5px] font-extrabold uppercase tracking-wider pb-1 border-b mb-2.5 ${darkLeft ? 'text-white border-white/30' : 'text-slate-900'}`}
          style={!darkLeft ? { borderColor: accent, color: accent } : undefined}
        >
          {title}
        </h3>
      );
    }

    if (template.id === 'olive-classic') {
      if (isLeft) {
        return (
          <div className="flex items-center gap-2 mb-2.5">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#576158] text-white text-[12px] font-bold">
              {title}
            </span>
            <div className="flex-1 h-px bg-white/25" />
          </div>
        );
      }
      return (
        <div className="flex items-center gap-2 mb-2.5">
          <span className="inline-block px-4 py-1 rounded-full bg-[#4d564d] text-white text-[12.5px] font-bold">
            {title}
          </span>
          <div className="flex-1 h-px bg-[#4d564d]/40" />
        </div>
      );
    }

    if (template.id === 'executive-slate') {
      return (
        <div className="mb-2.5">
          <h3 className="text-[13.5px] font-extrabold uppercase tracking-[0.14em] text-[#1e2a38] pb-1 border-b border-slate-300">
            {title}
          </h3>
        </div>
      );
    }

    if (template.id === 'sky-clean') {
      return (
        <div className="mb-2.5">
          <h3 className="text-[13px] font-bold uppercase tracking-wider text-slate-800 pb-1 border-b border-[#8daab8]">
            {title}
          </h3>
        </div>
      );
    }

    if (template.id === 'navy-ribbon') {
      if (isLeft) {
        return (
          <div className="relative -ml-6 mr-2 mb-3">
            <div className="bg-[#24468c] text-white px-6 py-1.5 text-[13px] font-bold tracking-wide">
              {title}
            </div>
            <div className="w-0 h-0 border-t-[6px] border-t-[#162c5b] border-r-[8px] border-r-transparent ml-auto mr-0" />
          </div>
        );
      }
      return (
        <h3 className="text-[15px] font-extrabold text-[#24468c] mb-2.5">
          {title}
        </h3>
      );
    }

    if (template.id === 'warm-beige') {
      return (
        <h3 className="text-[14px] font-extrabold uppercase tracking-[0.08em] text-[#221f1d] mb-2.5">
          {title}
        </h3>
      );
    }

    // creative-grid
    return (
      <h3 className="text-[15px] font-medium uppercase tracking-[0.12em] text-slate-900 mb-3">
        {title}
      </h3>
    );
  }

  function renderSection(sectionId, zone, idx, zoneList) {
    const body = renderSectionBody(sectionId, zone);
    if (!body) return null;

    const isEmpty = !hasSectionData(sectionId, dataBag);
    const isDragging = dragInfo?.id === sectionId;
    const isDropHere = dropTarget?.zone === zone && dropTarget?.id === sectionId;

    return (
      <section
        key={sectionId}
        draggable={editable}
        onDragStart={e => {
          if (!editable) return;
          e.stopPropagation();
          setDragInfo({ zone, id: sectionId });
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragOver={e => {
          if (!editable) return;
          e.preventDefault();
          e.stopPropagation();
          setDropTarget({ zone, id: sectionId });
        }}
        onDrop={e => {
          if (!editable) return;
          e.preventDefault();
          e.stopPropagation();
          handleDropOnSection(zone, sectionId);
        }}
        onDragEnd={() => {
          setDragInfo(null);
          setDropTarget(null);
        }}
        className={`group relative transition-all ${isEmpty ? 'print:hidden' : ''} ${editable ? 'rounded-lg -mx-2 px-2 py-1.5 hover:ring-1 hover:ring-blue-400/70' : ''} ${isDragging ? 'opacity-40' : ''} ${isDropHere ? 'ring-2 ring-blue-500 bg-blue-50/20' : ''}`}
      >
        {editable && (
          <div className="print:hidden opacity-0 group-hover:opacity-100 transition-opacity absolute -top-3 right-1 z-20 flex items-center gap-0.5 rounded-lg bg-slate-900/90 text-white px-1.5 py-0.5 shadow-md text-[10px]">
            <span className="cursor-grab px-1 text-slate-300" title="Kéo để sắp xếp">
              <GripVertical size={12} />
            </span>
            <button type="button" disabled={idx === 0} onClick={() => moveWithinZone(zone, sectionId, -1)} className="p-0.5 hover:text-blue-300 disabled:opacity-30" title="Lên trên">
              <ArrowUp size={11} />
            </button>
            <button type="button" disabled={idx === zoneList.length - 1} onClick={() => moveWithinZone(zone, sectionId, 1)} className="p-0.5 hover:text-blue-300 disabled:opacity-30" title="Xuống dưới">
              <ArrowDown size={11} />
            </button>
            {template.columns === 2 && (
              <button type="button" onClick={() => switchZone(zone, sectionId)} className="p-0.5 hover:text-amber-300" title={zone === 'left' ? 'Chuyển sang cột phải' : 'Chuyển sang cột trái'}>
                <ArrowLeftRight size={11} />
              </button>
            )}
            <button type="button" onClick={() => hideSection(zone, sectionId)} className="p-0.5 hover:text-rose-300" title="Ẩn mục này khỏi CV">
              <EyeOff size={11} />
            </button>
          </div>
        )}

        {renderSectionHeading(sectionId, zone)}
        {body}
      </section>
    );
  }

  function renderZone(zone, extraClass = '') {
    const list = layout[zone] || [];
    const rendered = list.map((id, idx) => renderSection(id, zone, idx, list)).filter(Boolean);
    return (
      <div
        onDragOver={e => {
          if (!editable) return;
          e.preventDefault();
          setDropTarget({ zone, id: null });
        }}
        onDrop={e => {
          if (!editable) return;
          e.preventDefault();
          handleDropOnSection(zone, null);
        }}
        className={`space-y-5 min-h-[120px] ${extraClass}`}
      >
        {rendered}
        {editable && rendered.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-400/50 p-4 text-center text-[11px] text-slate-400">
            Kéo thả mục vào cột này
          </div>
        )}
      </div>
    );
  }

  // ==================== DYNAMIC CUSTOM TEMPLATE (MODE 2: AI HTML/CSS & MODE 1: STRUCTURED VARIANTS) ====================
  if (template.isCustom && template.config) {
    if (template.config.mode === 'html') {
      const { safeHtml, safeCss } = renderAiHtmlTemplate({
        html: template.config.html,
        css: template.config.css,
        data: {
          fullName,
          headline,
          avatarUrl,
          initialsText: initials(fullName),
          contactItems,
          objective,
          experiences,
          educations,
          skills,
          languages,
          certificates,
          achievements: sortedAchievements,
          hobbies,
          formatYear,
        },
      });
      return (
        <article className="cv-print-sheet cv-root w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-lg print:shadow-none overflow-hidden">
          {safeCss && <style>{safeCss}</style>}
          <div className="w-full min-h-[1123px]" dangerouslySetInnerHTML={{ __html: safeHtml }} />
        </article>
      );
    }

    const cfg = template.config;
    const fontStyle = cfg.fontFamily === 'serif' ? { fontFamily: "'Noto Serif', Georgia, serif" } : undefined;
    const avatarShapeCls = {
      circle: 'rounded-full',
      rounded: 'rounded-2xl',
      rect: 'rounded-md',
      oval: 'rounded-[999px] aspect-[4/5]',
    }[cfg.avatarShape] || 'rounded-full';
    const avatarSize = cfg.avatarShape === 'oval' ? 'h-36 w-28' : 'h-32 w-32';
    const isDarkSidebar = cfg.columns === 2 && cfg.sidebarDark;

    const headerBlock = (
      <header className="space-y-1">
        <h1
          className="text-[28px] font-extrabold leading-tight"
          style={{ color: cfg.headerStyle === 'banner' ? '#ffffff' : cfg.accentColor }}
        >
          {fullName}
        </h1>
        {headline && (
          <p className={`text-[14px] font-medium ${cfg.headerStyle === 'banner' ? 'text-white/90' : 'text-slate-600'}`}>
            {headline}
          </p>
        )}
      </header>
    );

    const contactBlock = contactItems.length > 0 && (
      <div className={`space-y-2 text-[12px] ${isDarkSidebar ? 'text-white/90' : 'text-slate-700'}`}>
        {contactItems.map(({ key, icon: Icon, text }) => (
          <p key={key} className="flex items-center gap-2.5">
            {cfg.contactStyle === 'icon-circles' ? (
              <span
                className="h-6 w-6 rounded-full flex items-center justify-center shrink-0 text-white"
                style={{ backgroundColor: isDarkSidebar ? 'rgba(255,255,255,0.2)' : cfg.accentColor }}
              >
                <Icon size={12} />
              </span>
            ) : (
              <Icon size={13} className="shrink-0" style={{ color: isDarkSidebar ? 'rgba(255,255,255,0.8)' : cfg.accentColor }} />
            )}
            <span className="break-words">{text}</span>
          </p>
        ))}
      </div>
    );

    const gridColsClass =
      cfg.columnRatio === '50-50'
        ? 'grid-cols-2'
        : cfg.columnRatio === '65-35' || (cfg.layoutVariant === 'classic' && cfg.sidebarPosition === 'right')
          ? 'grid-cols-[minmax(0,1fr)_270px]'
          : 'grid-cols-[270px_minmax(0,1fr)]';

    // Variant: Centered-Split (Centered Avatar + Name on Top + 2 Symmetric Columns with Center Line)
    if (cfg.layoutVariant === 'centered-split' && cfg.columns === 2) {
      return (
        <article
          className="cv-print-sheet w-[794px] min-h-[1123px] text-slate-900 shadow-lg print:shadow-none flex flex-col overflow-hidden"
          style={{ backgroundColor: cfg.pageBg, ...fontStyle }}
        >
          <div className="px-9 pt-7 pb-5 text-center border-b border-slate-200 relative" style={{ background: `linear-gradient(180deg, ${cfg.sidebarBg}33 0%, transparent 100%)` }}>
            {renderAvatar(`mx-auto ${avatarSize} overflow-hidden border-[3px] bg-white shadow-xs flex items-center justify-center ${avatarShapeCls}`)}
            <h1 className="mt-3 text-[24px] font-extrabold uppercase tracking-wide" style={{ color: cfg.accentColor }}>
              {fullName}
            </h1>
            {headline && <p className="mt-0.5 text-[13.5px] font-medium text-slate-600">{headline}</p>}
          </div>

          <div className={`px-9 py-6 flex-1 grid ${gridColsClass} gap-8`}>
            <div className="pr-6 border-r border-slate-200 space-y-5">
              {contactItems.length > 0 && (
                <section>
                  <h3 className="text-[13.5px] font-extrabold uppercase tracking-wider pb-1 border-b mb-2.5" style={{ borderColor: cfg.accentColor, color: cfg.accentColor }}>
                    Thông tin liên hệ
                  </h3>
                  {contactBlock}
                </section>
              )}
              {renderZone('left')}
            </div>
            <div className="space-y-5">{renderZone('right')}</div>
          </div>
        </article>
      );
    }

    // Variant: Contact-Bar (Top Header + Full-width Horizontal Contact Strip + 2 Columns Below)
    if (cfg.layoutVariant === 'contact-bar' && cfg.columns === 2) {
      return (
        <article
          className="cv-print-sheet w-[794px] min-h-[1123px] text-slate-900 shadow-lg print:shadow-none flex flex-col overflow-hidden"
          style={{ backgroundColor: cfg.pageBg, ...fontStyle }}
        >
          <div className="px-9 pt-8 pb-6 flex items-center gap-7">
            {renderAvatar(`h-40 w-36 shrink-0 overflow-hidden border bg-slate-100 flex items-center justify-center ${avatarShapeCls}`)}
            <div className="flex-1 min-w-0">
              <h1 className="text-[32px] font-black uppercase tracking-wide leading-tight" style={{ color: cfg.accentColor }}>
                {fullName}
              </h1>
              {headline && <p className="mt-1 text-[14px] font-bold uppercase tracking-wider text-slate-700">{headline}</p>}
              {objective && <p className="mt-3 text-[12px] leading-relaxed text-slate-700 whitespace-pre-wrap">{objective}</p>}
            </div>
          </div>

          {contactItems.length > 0 && (
            <div className="px-9 py-3.5 grid grid-cols-3 gap-3 border-y border-black/10" style={{ backgroundColor: cfg.sidebarBg }}>
              {contactItems.slice(0, 3).map(({ key, label, text }) => (
                <div key={key} className={`text-[11.5px] ${isDarkSidebar ? 'text-white' : 'text-slate-800'}`}>
                  <p className="font-bold">{label}</p>
                  <p className="break-words opacity-85">{text}</p>
                </div>
              ))}
            </div>
          )}

          <div className={`px-9 py-7 flex-1 grid ${gridColsClass} gap-8`}>
            <div>{renderZone('left')}</div>
            <div>{renderZone('right')}</div>
          </div>

          {contactItems.length > 3 && (
            <div className="px-9 py-3 text-[11px] italic text-slate-600 border-t border-black/10 flex flex-wrap gap-x-6 gap-y-1">
              {contactItems.slice(3).map(({ key, label, text }) => (
                <span key={key}><strong>{label}:</strong> {text}</span>
              ))}
            </div>
          )}
        </article>
      );
    }

    // Variant: Floating-Card (Soft Top Banner + Overlapping Avatar + Floating Rounded Sidebar Card)
    if (cfg.layoutVariant === 'floating-card' && cfg.columns === 2) {
      return (
        <article
          className="cv-print-sheet w-[794px] min-h-[1123px] text-slate-900 shadow-lg print:shadow-none flex flex-col overflow-hidden"
          style={{ backgroundColor: cfg.pageBg, ...fontStyle }}
        >
          <div className="relative px-8 pt-6 pb-5 flex items-center gap-6">
            <div
              className="absolute right-0 top-5 bottom-5 left-28 rounded-l-full opacity-90"
              style={{ backgroundColor: cfg.sidebarBg }}
            />
            <div className="relative z-10 shrink-0 p-2 rounded-full bg-white shadow-xs">
              {renderAvatar(`h-32 w-32 overflow-hidden flex items-center justify-center ${avatarShapeCls}`)}
            </div>
            <div className="relative z-10 flex-1 min-w-0 pl-2">
              <h1 className="text-[28px] font-extrabold uppercase tracking-wide leading-tight" style={{ color: isDarkSidebar ? '#ffffff' : cfg.accentColor }}>
                {fullName}
              </h1>
              {headline && (
                <p className={`mt-1 text-[14px] font-medium ${isDarkSidebar ? 'text-white/85' : 'text-slate-700'}`}>
                  {headline}
                </p>
              )}
            </div>
          </div>

          <div className={`px-7 pb-0 flex-1 grid ${gridColsClass} gap-7`}>
            <aside
              className={`rounded-t-[28px] p-6 space-y-5 ${isDarkSidebar ? 'text-white' : 'text-slate-800'}`}
              style={{ backgroundColor: cfg.sidebarBg }}
            >
              {contactBlock}
              {renderZone('left')}
            </aside>
            <div className="py-3 pr-2">{renderZone('right')}</div>
          </div>
        </article>
      );
    }

    if (cfg.columns === 1) {
      return (
        <article
          className="cv-print-sheet w-[794px] min-h-[1123px] text-slate-900 shadow-lg print:shadow-none flex flex-col overflow-hidden"
          style={{ backgroundColor: cfg.pageBg, ...fontStyle }}
        >
          <div
            className="px-9 py-7 flex items-center gap-6 border-b"
            style={{
              backgroundColor: cfg.headerStyle === 'banner' ? cfg.accentColor : 'transparent',
              borderColor: cfg.headerStyle === 'banner' ? 'transparent' : '#e2e8f0',
            }}
          >
            {renderAvatar(`${avatarSize} shrink-0 overflow-hidden border-2 bg-slate-100 flex items-center justify-center ${avatarShapeCls}`)}
            <div className="flex-1 min-w-0">
              {headerBlock}
              {contactItems.length > 0 && (
                <div className={`mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] ${cfg.headerStyle === 'banner' ? 'text-white/90' : 'text-slate-600'}`}>
                  {contactItems.map(({ key, icon: Icon, text }) => (
                    <span key={key} className="inline-flex items-center gap-1.5">
                      <Icon size={12} /> {text}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="p-9 flex-1">{renderZone('right')}</div>
        </article>
      );
    }

    const sidebarNode = (
      <aside
        className={`p-6 space-y-5 ${isDarkSidebar ? 'text-white' : 'text-slate-800'}`}
        style={{ backgroundColor: cfg.sidebarBg }}
      >
        {renderAvatar(`mx-auto ${avatarSize} overflow-hidden border-[3px] flex items-center justify-center ${avatarShapeCls}`, 'h-full w-full object-cover', 'text-2xl font-bold')}
        {cfg.headerStyle === 'sidebar' && (
          <div className="text-center">
            <h1 className={`text-[20px] font-bold leading-snug ${isDarkSidebar ? 'text-white' : 'text-slate-900'}`}>{fullName}</h1>
            {headline && <p className={`mt-1 text-[12.5px] ${isDarkSidebar ? 'text-white/80' : 'text-slate-600'}`}>{headline}</p>}
          </div>
        )}
        {contactBlock}
        {renderZone('left')}
      </aside>
    );

    const mainNode = (
      <div className="p-8 space-y-6">
        {cfg.headerStyle !== 'sidebar' && cfg.headerStyle !== 'banner' && headerBlock}
        {renderZone('right')}
      </div>
    );

    return (
      <article
        className="cv-print-sheet w-[794px] min-h-[1123px] text-slate-900 shadow-lg print:shadow-none flex flex-col overflow-hidden"
        style={{ backgroundColor: cfg.pageBg, ...fontStyle }}
      >
        {cfg.headerStyle === 'banner' && (
          <div className="px-8 py-5 text-white shrink-0" style={{ backgroundColor: cfg.accentColor }}>
            {headerBlock}
          </div>
        )}
        <div className={`flex-1 grid ${gridColsClass}`}>
          {cfg.sidebarPosition === 'right' ? (
            <>
              {mainNode}
              {sidebarNode}
            </>
          ) : (
            <>
              {sidebarNode}
              {mainNode}
            </>
          )}
        </div>
      </article>
    );
  }

  // ==================== TEMPLATE 1: OLIVE CLASSIC ====================
  if (template.id === 'olive-classic') {
    return (
      <article className="cv-print-sheet w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-lg print:shadow-none grid grid-cols-[280px_minmax(0,1fr)] overflow-hidden">
        <aside className="bg-[#3b433b] text-white flex flex-col">
          <div className="bg-[#4d564d] px-6 pt-7 pb-6 text-center">
            {renderAvatar('mx-auto h-36 w-36 rounded-full overflow-hidden border-[5px] border-[#b7bdb5] bg-[#3b433b] flex items-center justify-center')}
            <h1 className="mt-4 text-[21px] font-bold leading-snug text-white">{fullName}</h1>
            {headline && <p className="mt-1 text-[13px] text-white/85">{headline}</p>}
          </div>
          <div className="p-6 space-y-5 flex-1">
            {contactItems.length > 0 && (
              <div className="space-y-2 text-[12px] text-white/90 pb-3 border-b border-white/15">
                {contactItems.map(({ key, icon: Icon, text }) => (
                  <p key={key} className="flex items-start gap-2.5">
                    <Icon size={14} className="shrink-0 mt-0.5 text-white/80" />
                    <span className="break-words">{text}</span>
                  </p>
                ))}
              </div>
            )}
            {renderZone('left')}
          </div>
        </aside>
        <div className="p-7 bg-white">
          {renderZone('right')}
        </div>
      </article>
    );
  }

  // ==================== TEMPLATE 2: EXECUTIVE SLATE ====================
  if (template.id === 'executive-slate') {
    return (
      <article className="cv-print-sheet w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-lg print:shadow-none flex flex-col overflow-hidden relative">
        {/* Top geometric header accent */}
        <div className="h-12 bg-[#e8e9eb] relative overflow-hidden shrink-0">
          <div className="absolute right-0 top-0 h-full w-44 bg-[#1e2a38]" style={{ clipPath: 'polygon(22% 0, 100% 0, 100% 100%, 0% 100%)' }} />
          <div className="absolute right-28 top-0 h-full w-16 bg-[#8f7a5e]" style={{ clipPath: 'polygon(35% 0, 100% 0, 65% 100%, 0% 100%)' }} />
        </div>

        <div className="px-9 pt-4 pb-8 grid grid-cols-[240px_minmax(0,1fr)] gap-8 flex-1">
          <aside className="space-y-6">
            {renderAvatar('h-52 w-44 overflow-hidden bg-[#1e2a38] text-white flex items-center justify-center')}
            {contactItems.length > 0 && (
              <section>
                <h3 className="text-[13.5px] font-extrabold uppercase tracking-[0.14em] text-[#1e2a38] pb-1 border-b border-slate-300 mb-2.5">
                  Liên hệ
                </h3>
                <div className="space-y-2 text-[12px] text-slate-700">
                  {contactItems.map(({ key, icon: Icon, text }) => (
                    <p key={key} className="flex items-start gap-2.5">
                      <Icon size={13} className="shrink-0 mt-0.5 text-[#1e2a38]" />
                      <span className="break-words">{text}</span>
                    </p>
                  ))}
                </div>
              </section>
            )}
            {renderZone('left')}
          </aside>

          <div className="space-y-6">
            <header className="pt-2 pb-2">
              <h1 className="text-[28px] font-extrabold uppercase tracking-wide text-[#1e2a38] leading-tight">
                {fullName}
              </h1>
              {headline && <p className="mt-1 text-[14px] uppercase tracking-[0.15em] text-slate-600">{headline}</p>}
              <div className="mt-3 h-1.5 w-14 rounded-full bg-[#9e8b76]" />
            </header>
            {renderZone('right')}
          </div>
        </div>

        <div className="h-3.5 bg-[#1e2a38] shrink-0" />
      </article>
    );
  }

  // ==================== TEMPLATE 3: SKY CLEAN ====================
  if (template.id === 'sky-clean') {
    return (
      <article className="cv-print-sheet w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-lg print:shadow-none p-8 grid grid-cols-[255px_minmax(0,1fr)] gap-7">
        <aside className="pr-6 border-r border-[#8daab8] space-y-5">
          {renderAvatar('mx-auto h-36 w-36 rounded-full overflow-hidden border border-[#8daab8] bg-[#eaf2f6] text-[#496d7f] flex items-center justify-center')}
          {contactItems.length > 0 && (
            <div className="space-y-2 text-[12px] text-slate-700 pt-1">
              {contactItems.map(({ key, icon: Icon, text }) => (
                <p key={key} className="flex items-center gap-2.5">
                  <span className="h-6 w-6 rounded-full bg-[#7ca5b8] text-white flex items-center justify-center shrink-0">
                    <Icon size={12} />
                  </span>
                  <span className="break-words">{text}</span>
                </p>
              ))}
            </div>
          )}
          {renderZone('left')}
        </aside>

        <div className="space-y-6">
          <header className="pb-2">
            <h1 className="text-[32px] font-extrabold text-slate-900 leading-[1.1]">{fullName}</h1>
            {headline && <p className="mt-2 text-[13px] font-bold uppercase tracking-wider text-slate-700">{headline}</p>}
          </header>
          {renderZone('right')}
        </div>
      </article>
    );
  }

  // ==================== TEMPLATE 4: NAVY RIBBON ====================
  if (template.id === 'navy-ribbon') {
    return (
      <article className="cv-print-sheet w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-lg print:shadow-none grid grid-cols-[265px_minmax(0,1fr)] overflow-hidden">
        <aside className="bg-[#eef0f6] p-6 space-y-5">
          {renderAvatar('mx-auto h-32 w-32 rounded-full overflow-hidden border-4 border-[#c7d0e2] bg-[#24468c] text-white flex items-center justify-center')}
          {contactItems.length > 0 && (
            <section>
              <div className="relative -ml-6 mr-2 mb-3">
                <div className="bg-[#24468c] text-white px-6 py-1.5 text-[13px] font-bold tracking-wide">
                  Liên hệ
                </div>
                <div className="w-0 h-0 border-t-[6px] border-t-[#162c5b] border-r-[8px] border-r-transparent ml-auto mr-0" />
              </div>
              <div className="space-y-2 text-[12px] text-slate-700">
                {contactItems.map(({ key, label, text }) => (
                  <div key={key}>
                    <p className="font-bold text-slate-800">{label}</p>
                    <p className="text-[11.5px] text-slate-600 break-words">{text}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
          {renderZone('left')}
        </aside>

        <div className="p-8 space-y-6">
          <header>
            <h1 className="text-[32px] font-black uppercase text-[#24468c] leading-[1.08]">{fullName}</h1>
            {headline && <p className="mt-1.5 text-[15px] text-slate-700">{headline}</p>}
          </header>
          {renderZone('right')}
        </div>
      </article>
    );
  }

  // ==================== TEMPLATE 5: WARM BEIGE ====================
  if (template.id === 'warm-beige') {
    return (
      <article className="cv-print-sheet w-[794px] min-h-[1123px] bg-[#f7f5f2] text-[#221f1d] shadow-lg print:shadow-none grid grid-cols-[285px_minmax(0,1fr)] overflow-hidden">
        <aside className="bg-[#ddd3c8] p-7 space-y-6">
          {renderAvatar('mx-auto h-48 w-48 rounded-full overflow-hidden border-[3px] border-[#221f1d] bg-[#c7baab] text-[#221f1d] flex items-center justify-center')}
          {contactItems.length > 0 && (
            <section>
              <h3 className="text-[14px] font-extrabold uppercase tracking-[0.08em] text-[#221f1d] mb-2.5">
                Liên hệ
              </h3>
              <ul className="space-y-1.5 text-[12px] text-slate-800 list-disc pl-4">
                {contactItems.map(({ key, text }) => (
                  <li key={key} className="break-words">{text}</li>
                ))}
              </ul>
            </section>
          )}
          {renderZone('left')}
        </aside>

        <div className="flex flex-col">
          <header className="px-8 pt-8 pb-6 border-b border-[#443e3a]">
            <h1 className="text-[30px] font-black uppercase tracking-wide text-[#1f1c1a] leading-tight">{fullName}</h1>
            {headline && <p className="mt-1 text-[13px] font-bold uppercase tracking-wider text-slate-700">{headline}</p>}
            {objective && <p className="mt-3 text-[12px] leading-relaxed text-slate-700 whitespace-pre-wrap">{objective}</p>}
          </header>
          <div className="p-8 flex-1">
            {renderZone('right')}
          </div>
        </div>
      </article>
    );
  }

  // ==================== TEMPLATE 6: CREATIVE GRID ====================
  return (
    <article className="cv-print-sheet w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-lg print:shadow-none p-9 relative overflow-hidden">
      {/* Subtle decorative curved arrow top-right */}
      <svg className="absolute top-3 right-6 w-20 h-16 text-slate-800 pointer-events-none" viewBox="0 0 100 80" fill="none">
        <path d="M85 5 C 65 25, 35 10, 48 35 C 58 50, 20 48, 12 68" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M9 61 L12 69 L19 65" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <header className="grid grid-cols-[1.2fr_auto_0.7fr] gap-5 items-center pb-6">
        <div>
          <h1 className="text-[34px] font-normal text-[#54657a] leading-tight" style={{ fontFamily: "'Noto Serif', Georgia, serif" }}>
            {fullName}
          </h1>
          <div className="my-2.5 h-px bg-slate-400" />
          <div className="space-y-1 text-[12px] text-slate-700">
            {contactItems.map(({ key, label, text }) => (
              <p key={key}>
                <strong className="font-bold text-slate-900">{label}:</strong> {text}
              </p>
            ))}
          </div>
        </div>

        {renderAvatar('h-36 w-28 rounded-[999px] overflow-hidden bg-slate-100 border border-slate-200 text-[#54657a] flex items-center justify-center')}

        <div className="text-right self-end pb-2">
          {headline && (
            <p className="text-[15px] font-medium text-slate-900 leading-snug">{headline}</p>
          )}
          <div className="mt-3 h-px bg-slate-400" />
        </div>
      </header>

      {renderZone('right')}
    </article>
  );
}
