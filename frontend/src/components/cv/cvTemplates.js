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

export function normalizeTemplateId(templateId) {
  const mapped = LEGACY_MAP[templateId] || templateId;
  return CV_TEMPLATES.some(t => t.id === mapped) ? mapped : 'olive-classic';
}

export function getTemplateMeta(templateId) {
  const id = normalizeTemplateId(templateId);
  return CV_TEMPLATES.find(t => t.id === id) || CV_TEMPLATES[0];
}

export function cloneDefaultLayout(templateId) {
  const meta = getTemplateMeta(templateId);
  return {
    left: [...meta.defaultLayout.left],
    right: [...meta.defaultLayout.right],
    hidden: [...meta.defaultLayout.hidden],
  };
}

export function resolveLayout(templateId, savedLayout) {
  const meta = getTemplateMeta(templateId);
  if (!savedLayout || (!Array.isArray(savedLayout.left) && !Array.isArray(savedLayout.right))) {
    return cloneDefaultLayout(meta.id);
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
