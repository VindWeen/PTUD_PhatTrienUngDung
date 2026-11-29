import { API_BASE_URL } from '../services/apiConfig';

export const DEFAULT_PROFILE_ATTRIBUTES = {
  address: '',
  website: '',
  objective: '',
  educations: [],
  experiences: [],
  skills: [],
  languages: [],
  certificates: [],
  hobbies: [],
};

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createEducation() {
  return { id: makeId('edu'), school: '', major: '', period: '', details: '' };
}

export function createExperience() {
  return { id: makeId('exp'), role: '', organization: '', period: '', description: '' };
}

export function createSkill() {
  return { id: makeId('sk'), name: '', level: 4 };
}

export function createLanguage() {
  return { id: makeId('lang'), name: '', level: 'Trung cấp' };
}

export function createCertificate() {
  return { id: makeId('cert'), name: '', issuer: '', year: '' };
}

export function normalizeProfileAttributes(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    address: typeof src.address === 'string' ? src.address : '',
    website: typeof src.website === 'string' ? src.website : '',
    objective: typeof src.objective === 'string' ? src.objective : '',
    educations: Array.isArray(src.educations) ? src.educations.map(e => ({
      id: e?.id || makeId('edu'),
      school: e?.school || '',
      major: e?.major || '',
      period: e?.period || '',
      details: e?.details || '',
    })) : [],
    experiences: Array.isArray(src.experiences) ? src.experiences.map(e => ({
      id: e?.id || makeId('exp'),
      role: e?.role || '',
      organization: e?.organization || '',
      period: e?.period || '',
      description: e?.description || '',
    })) : [],
    skills: Array.isArray(src.skills) ? src.skills.map(s => ({
      id: s?.id || makeId('sk'),
      name: s?.name || '',
      level: Math.min(5, Math.max(1, Number(s?.level) || 4)),
    })) : [],
    languages: Array.isArray(src.languages) ? src.languages.map(l => ({
      id: l?.id || makeId('lang'),
      name: l?.name || '',
      level: l?.level || '',
    })) : [],
    certificates: Array.isArray(src.certificates) ? src.certificates.map(c => ({
      id: c?.id || makeId('cert'),
      name: c?.name || '',
      issuer: c?.issuer || '',
      year: c?.year || '',
    })) : [],
    hobbies: Array.isArray(src.hobbies) ? src.hobbies.map(h => String(h || '').trim()).filter(Boolean) : [],
  };
}

export function getAvatarUrl(avatarStorageKey) {
  if (!avatarStorageKey) return '';
  const base = API_BASE_URL.replace(/\/$/, '');
  return `${base}/avatars/${encodeURIComponent(avatarStorageKey)}`;
}
