function escapeHtml(value = '') {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function sanitizeClientHtml(raw = '') {
  return String(raw || '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<\/?(?:iframe|object|embed|form|link|meta|base)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:javascript|vbscript)\s*:/gi, 'blocked:');
}

export function sanitizeClientCss(raw = '') {
  return String(raw || '')
    .replace(/<\/style/gi, '')
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/expression\s*\(/gi, '')
    .replace(/(?:javascript|vbscript)\s*:/gi, '');
}

export function renderAiHtmlTemplate({ html = '', css = '', data = {} }) {
  const {
    fullName = 'Họ và tên',
    headline = '',
    avatarUrl = '',
    initialsText = 'CV',
    contactItems = [],
    objective = '',
    experiences = [],
    educations = [],
    skills = [],
    languages = [],
    certificates = [],
    achievements = [],
    hobbies = [],
    formatYear = () => '',
  } = data;

  const avatarHtml = avatarUrl
    ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(fullName)}" style="width:100%;height:100%;object-fit:cover;display:block;" />`
    : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:24px;">${escapeHtml(initialsText)}</div>`;

  const contactHtml = contactItems.length
    ? `<ul style="list-style:none;padding:0;margin:0;display:grid;gap:6px;font-size:12px;">${contactItems
        .map(c => `<li><strong>${escapeHtml(c.label)}:</strong> ${escapeHtml(c.text)}</li>`)
        .join('')}</ul>`
    : '';

  const objectiveHtml = objective
    ? `<p style="margin:0;font-size:12.5px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(objective)}</p>`
    : '';

  const experienceHtml = experiences.length
    ? `<div style="display:grid;gap:12px;">${experiences
        .map(
          exp => `<div>
            <div style="display:flex;justify-content:space-between;gap:8px;font-weight:700;font-size:13px;">
              <span>${escapeHtml(exp.role || exp.organization || '')}</span>
              ${exp.period ? `<span style="font-size:11px;opacity:.75;white-space:nowrap;">${escapeHtml(exp.period)}</span>` : ''}
            </div>
            ${exp.organization && exp.role ? `<div style="font-size:12px;opacity:.85;margin-top:2px;">${escapeHtml(exp.organization)}</div>` : ''}
            ${exp.description ? `<div style="font-size:11.5px;line-height:1.5;margin-top:4px;white-space:pre-wrap;">${escapeHtml(exp.description)}</div>` : ''}
          </div>`
        )
        .join('')}</div>`
    : '';

  const educationHtml = educations.length
    ? `<div style="display:grid;gap:10px;font-size:12px;">${educations
        .map(
          edu => `<div>
            ${edu.major ? `<div style="font-weight:700;">${escapeHtml(edu.major)}</div>` : ''}
            ${edu.period ? `<div style="font-size:11px;opacity:.75;">${escapeHtml(edu.period)}</div>` : ''}
            ${edu.school ? `<div style="font-weight:600;">${escapeHtml(edu.school)}</div>` : ''}
            ${edu.details ? `<div style="font-size:11.5px;opacity:.85;">${escapeHtml(edu.details)}</div>` : ''}
          </div>`
        )
        .join('')}</div>`
    : '';

  const skillsHtml = skills.length
    ? `<ul style="margin:0;padding-left:16px;display:grid;gap:4px;font-size:12px;">${skills
        .map(sk => `<li>${escapeHtml(sk.name)}</li>`)
        .join('')}</ul>`
    : '';

  const languagesHtml = languages.length
    ? `<ul style="margin:0;padding-left:16px;display:grid;gap:4px;font-size:12px;">${languages
        .map(l => `<li>${escapeHtml(l.name)}${l.level ? ` (${escapeHtml(l.level)})` : ''}</li>`)
        .join('')}</ul>`
    : '';

  const certificatesHtml = certificates.length
    ? `<div style="display:grid;gap:6px;font-size:12px;">${certificates
        .map(c => `<div><strong>${escapeHtml(c.name)}</strong>${c.issuer ? ` · ${escapeHtml(c.issuer)}` : ''}${c.year ? ` (${escapeHtml(c.year)})` : ''}</div>`)
        .join('')}</div>`
    : '';

  const achievementsHtml = achievements.length
    ? `<div style="display:grid;gap:6px;font-size:12px;">${achievements
        .map(a => `<div><strong>${escapeHtml(a.title)}</strong>${formatYear(a) ? ` (${escapeHtml(formatYear(a))})` : ''}</div>`)
        .join('')}</div>`
    : '';

  const hobbiesHtml = hobbies.length
    ? `<p style="margin:0;font-size:12px;">${escapeHtml(hobbies.join(' · '))}</p>`
    : '';

  const safeTemplate = sanitizeClientHtml(html);
  const renderedHtml = safeTemplate
    .replaceAll('{{fullName}}', escapeHtml(fullName))
    .replaceAll('{{headline}}', escapeHtml(headline))
    .replaceAll('{{avatarHtml}}', avatarHtml)
    .replaceAll('{{contactHtml}}', contactHtml)
    .replaceAll('{{objectiveHtml}}', objectiveHtml)
    .replaceAll('{{experienceHtml}}', experienceHtml)
    .replaceAll('{{educationHtml}}', educationHtml)
    .replaceAll('{{skillsHtml}}', skillsHtml)
    .replaceAll('{{languagesHtml}}', languagesHtml)
    .replaceAll('{{certificatesHtml}}', certificatesHtml)
    .replaceAll('{{achievementsHtml}}', achievementsHtml)
    .replaceAll('{{hobbiesHtml}}', hobbiesHtml);

  return {
    safeHtml: renderedHtml,
    safeCss: sanitizeClientCss(css),
  };
}
