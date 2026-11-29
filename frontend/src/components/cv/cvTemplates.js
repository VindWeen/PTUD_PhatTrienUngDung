export const CV_SECTIONS = {
  objective: { id: 'objective', label: 'Mục tiêu học tập – nghề nghiệp', shortLabel: 'Mục tiêu' },
  experience: { id: 'experience', label: 'Hoạt động & Kinh nghiệm', shortLabel: 'Kinh nghiệm' },
  education: { id: 'education', label: 'Học vấn', shortLabel: 'Học vấn' },
  skills: { id: 'skills', label: 'Kỹ năng', shortLabel: 'Kỹ năng' },
  languages: { id: 'languages', label: 'Ngôn ngữ', shortLabel: 'Ngôn ngữ' },
  certificates: { id: 'certificates', label: 'Chứng chỉ', shortLabel: 'Chứng chỉ' },
  achievements: { id: 'achievements', label: 'Thành tích nổi bật', shortLabel: 'Thành tích' },
  hobbies: { id: 'hobbies', label: 'Sở thích', shortLabel: 'Sở thích' },
};

export const ALL_SECTION_IDS = Object.keys(CV_SECTIONS);

export const CV_TEMPLATES = [
  {
    id: 'olive-classic',
    name: 'Chuyên nghiệp Xanh rêu',
    subtitle: '2 cột · Sidebar xanh rêu, tiêu đề viên thuốc',
    columns: 2,
    accent: '#4d564d',
    sidebarBg: '#3b433b',
    defaultLayout: {
      left: ['education', 'skills', 'hobbies'],
      right: ['objective', 'experience', 'achievements', 'certificates', 'languages'],
      hidden: [],
    },
  },
  {
    id: 'executive-slate',
    name: 'Doanh nhân Hiện đại',
    subtitle: '2 cột · Header hình học, đường timeline',
    columns: 2,
    accent: '#1e2a38',
    sidebarBg: '#ffffff',
    defaultLayout: {
      left: ['education', 'skills', 'languages'],
      right: ['objective', 'experience', 'achievements', 'certificates', 'hobbies'],
      hidden: [],
    },
  },
  {
    id: 'sky-clean',
    name: 'Thanh lịch Xanh nhạt',
    subtitle: '2 cột · Tối giản, icon tròn xanh nhạt',
    columns: 2,
    accent: '#7ca5b8',
    sidebarBg: '#ffffff',
    defaultLayout: {
      left: ['education', 'skills', 'languages'],
      right: ['objective', 'experience', 'achievements', 'certificates', 'hobbies'],
      hidden: [],
    },
  },
  {
    id: 'navy-ribbon',
    name: 'Năng động Xanh Navy',
    subtitle: '2 cột · Tiêu đề ruy-băng, cột năm nổi bật',
    columns: 2,
    accent: '#24468c',
    sidebarBg: '#eef0f6',
    defaultLayout: {
      left: ['education', 'skills', 'languages'],
      right: ['objective', 'experience', 'achievements', 'certificates', 'hobbies'],
      hidden: [],
    },
  },
  {
    id: 'warm-beige',
    name: 'Sang trọng Kem - Be',
    subtitle: '2 cột · Tông be ấm áp, viền lưới thanh mảnh',
    columns: 2,
    accent: '#2b2826',
    sidebarBg: '#ddd3c8',
    defaultLayout: {
      left: ['skills', 'achievements', 'languages', 'hobbies'],
      right: ['education', 'experience', 'certificates'],
      hidden: ['objective'],
    },
  },
  {
    id: 'creative-grid',
    name: 'Sáng tạo 1 cột',
    subtitle: '1 cột · Thoáng mắt, kỹ năng thanh tiến độ',
    columns: 1,
    accent: '#54657a',
    sidebarBg: '#ffffff',
    defaultLayout: {
      left: [],
      right: ['objective', 'experience', 'education', 'skills', 'languages', 'certificates', 'achievements', 'hobbies'],
      hidden: [],
    },
  },
];

const LEGACY_MAP = {
  Modern: 'olive-classic',
  Academic: 'executive-slate',
  Minimalist: 'sky-clean',
};

export const DEFAULT_CUSTOM_CONFIG = {
  columns: 2,
  sidebarPosition: 'left',
  pageBg: '#ffffff',
  sidebarBg: '#2f3d4c',
  sidebarDark: true,
  accentColor: '#2563eb',
  fontFamily: 'sans',
  headerStyle: 'sidebar',
  headingStyle: 'underline',
  avatarShape: 'circle',
  skillStyle: 'bullets',
  layoutVariant: 'classic',
  columnRatio: '35-65',
  experienceStyle: 'standard',
  contactStyle: 'list',
  defaultLayout: {
    left: ['education', 'skills', 'languages'],
    right: ['objective', 'experience', 'certificates', 'achievements', 'hobbies'],
    hidden: [],
  },
};

export function normalizeCustomConfig(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  if (src.mode === 'html') {
    return {
      mode: 'html',
      html: String(src.html || ''),
      css: String(src.css || ''),
    };
  }
  const columns = Number(src.columns) === 1 ? 1 : 2;
  const rawLayout = src.defaultLayout && typeof src.defaultLayout === 'object' ? src.defaultLayout : DEFAULT_CUSTOM_CONFIG.defaultLayout;
  const seen = new Set();
  const pick = (arr) => (Array.isArray(arr) ? arr : []).filter(id => CV_SECTIONS[id] && !seen.has(id) && seen.add(id));
  let left = pick(rawLayout.left);
  let right = pick(rawLayout.right);
  const hidden = pick(rawLayout.hidden);
  if (columns === 1 && left.length) {
    right = [...left, ...right];
    left = [];
  }
  for (const id of ALL_SECTION_IDS) {
    if (!seen.has(id)) {
      if (columns === 2 && DEFAULT_CUSTOM_CONFIG.defaultLayout.left.includes(id)) left.push(id);
      else right.push(id);
    }
  }
  return {
    columns,
    sidebarPosition: src.sidebarPosition === 'right' ? 'right' : 'left',
    pageBg: /^#[0-9a-fA-F]{6}$/.test(String(src.pageBg || '')) ? src.pageBg : '#ffffff',
    sidebarBg: /^#[0-9a-fA-F]{6}$/.test(String(src.sidebarBg || '')) ? src.sidebarBg : '#2f3d4c',
    sidebarDark: typeof src.sidebarDark === 'boolean' ? src.sidebarDark : true,
    accentColor: /^#[0-9a-fA-F]{6}$/.test(String(src.accentColor || '')) ? src.accentColor : '#2563eb',
    fontFamily: src.fontFamily === 'serif' ? 'serif' : 'sans',
    headerStyle: ['sidebar', 'split', 'banner'].includes(src.headerStyle) ? src.headerStyle : (columns === 1 ? 'split' : 'sidebar'),
    headingStyle: ['underline', 'pill', 'ribbon', 'left-bar', 'clean'].includes(src.headingStyle) ? src.headingStyle : 'underline',
    avatarShape: ['circle', 'rounded', 'rect', 'oval'].includes(src.avatarShape) ? src.avatarShape : 'circle',
    skillStyle: ['bullets', 'bars', 'stars', 'tags'].includes(src.skillStyle) ? src.skillStyle : 'bullets',
    layoutVariant: ['classic', 'contact-bar', 'floating-card', 'centered-split'].includes(src.layoutVariant) ? src.layoutVariant : 'classic',
    columnRatio: ['35-65', '50-50', '65-35'].includes(src.columnRatio) ? src.columnRatio : '35-65',
    experienceStyle: ['standard', 'timeline-solid', 'timeline-badge'].includes(src.experienceStyle) ? src.experienceStyle : 'standard',
    contactStyle: ['list', 'icon-circles'].includes(src.contactStyle) ? src.contactStyle : 'list',
    defaultLayout: { left, right, hidden },
  };
}

export function normalizeTemplateId(templateId) {
  const str = String(templateId || '').trim();
  const mapped = LEGACY_MAP[str] || str;
  if (CV_TEMPLATES.some(t => t.id === mapped)) return mapped;
  if (/^custom-[a-f0-9-]{4,40}$/.test(mapped)) return mapped;
  return 'olive-classic';
}

export function getTemplateMeta(templateId, customConfig = null, customName = 'Mẫu CV tùy chỉnh') {
  const id = normalizeTemplateId(templateId);
  const builtIn = CV_TEMPLATES.find(t => t.id === id);
  if (builtIn) return builtIn;
  if (id.startsWith('custom-') || customConfig) {
    const cfg = normalizeCustomConfig(customConfig || {});
    if (cfg.mode === 'html') {
      return {
        id,
        name: customName,
        subtitle: 'Theo ảnh mẫu',
        columns: 1,
        accent: '#2563eb',
        sidebarBg: '#ffffff',
        isCustom: true,
        mode: 'html',
        config: cfg,
        defaultLayout: DEFAULT_CUSTOM_CONFIG.defaultLayout,
      };
    }
    return {
      id,
      name: customName,
      subtitle: `${cfg.columns} cột · Mẫu tùy chỉnh`,
      columns: cfg.columns,
      accent: cfg.accentColor,
      sidebarBg: cfg.sidebarBg,
      isCustom: true,
      mode: 'standard',
      config: cfg,
      defaultLayout: cfg.defaultLayout,
    };
  }
  return CV_TEMPLATES[0];
}

export function cloneDefaultLayout(templateId, customConfig = null) {
  const meta = getTemplateMeta(templateId, customConfig);
  return {
    left: [...meta.defaultLayout.left],
    right: [...meta.defaultLayout.right],
    hidden: [...meta.defaultLayout.hidden],
  };
}

export function resolveLayout(templateId, savedLayout, customConfig = null) {
  const meta = getTemplateMeta(templateId, customConfig);
  if (!savedLayout || (!Array.isArray(savedLayout.left) && !Array.isArray(savedLayout.right))) {
    return cloneDefaultLayout(meta.id, customConfig);
  }
  const seen = new Set();
  const clean = (arr) =>
    (Array.isArray(arr) ? arr : []).filter(id => {
      if (!CV_SECTIONS[id] || seen.has(id)) return false;
      seen.add(id);
      return true;
    });

  let left = clean(savedLayout.left);
  let right = clean(savedLayout.right);
  let hidden = clean(savedLayout.hidden);

  if (meta.columns === 1 && left.length > 0) {
    right = [...left, ...right];
    left = [];
  }

  for (const id of ALL_SECTION_IDS) {
    if (!seen.has(id)) {
      if (meta.defaultLayout.hidden.includes(id)) hidden.push(id);
      else if (meta.columns === 2 && meta.defaultLayout.left.includes(id)) left.push(id);
      else right.push(id);
    }
  }

  return { left, right, hidden };
}
