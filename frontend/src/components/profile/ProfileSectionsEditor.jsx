import React, { useRef, useState } from 'react';
import { Camera, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../services/vaultApi';
import { useAuth } from '../../context/AuthContext';
import { Field } from '../common/VaultPrimitives';
import { input } from '../common/vaultStyles';
import {
  createCertificate,
  createEducation,
  createExperience,
  createLanguage,
  createSkill,
  getAvatarUrl,
} from '../../utils/profileData';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AvatarUploader({ avatarStorageKey, fullName = '', onUpdated, compact = false }) {
  const { refreshUser } = useAuth();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const avatarUrl = getAvatarUrl(avatarStorageKey);

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const updated = await api('/me/profile/avatar', 'POST', formData);
      await refreshUser();
      onUpdated?.(updated);
    } catch (err) {
      setError(err?.message || 'Không thể tải ảnh đại diện.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (!avatarStorageKey || busy) return;
    setError('');
    setBusy(true);
    try {
      const updated = await api('/me/profile/avatar', 'DELETE');
      await refreshUser();
      onUpdated?.(updated);
    } catch (err) {
      setError(err?.message || 'Không thể xóa ảnh đại diện.');
    } finally {
      setBusy(false);
    }
  }

  const sizeClass = compact ? 'h-14 w-14 text-base' : 'h-20 w-20 text-xl';

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className={`${sizeClass} relative shrink-0 rounded-2xl overflow-hidden bg-blue-100 text-brand-700 dark:bg-blue-950 dark:text-blue-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-bold`}>
          {avatarUrl ? (
            <img src={avatarUrl} alt={fullName || 'Ảnh đại diện'} className="h-full w-full object-cover" />
          ) : (
            <span>{initials(fullName)}</span>
          )}
          {busy && (
            <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
              <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="soft-btn-secondary inline-flex items-center gap-1.5 text-xs px-3 py-1.5"
          >
            <Camera size={14} />
            <span>{avatarUrl ? 'Đổi ảnh' : 'Tải ảnh lên'}</span>
          </button>
          {avatarUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={handleRemove}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 dark:border-rose-900 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              title="Xóa ảnh đại diện"
            >
              <Trash2 size={13} />
              {!compact && <span>Xóa</span>}
            </button>
          )}
        </div>
      </div>
      {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      {!compact && <p className="text-[11px] text-slate-400">Hỗ trợ PNG, JPG, WEBP tối đa 5MB. Dùng cho góc phải hệ thống và các mẫu CV.</p>}
    </div>
  );
}

export function ProfileSectionsEditor({ attributes, onChange, compact = false }) {
  const [hobbyInput, setHobbyInput] = useState('');
  const attrs = attributes || {};

  const updateList = (key, updater) => {
    const current = Array.isArray(attrs[key]) ? attrs[key] : [];
    onChange({ ...attrs, [key]: updater(current) });
  };

  const addItem = (key, factory) => updateList(key, list => [...list, factory()]);
  const patchItem = (key, id, field, value) =>
    updateList(key, list => list.map(item => (item.id === id ? { ...item, [field]: value } : item)));
  const removeItem = (key, id) =>
    updateList(key, list => list.filter(item => item.id !== id));

  const addHobby = () => {
    const val = hobbyInput.trim();
    if (!val) return;
    const current = Array.isArray(attrs.hobbies) ? attrs.hobbies : [];
    if (!current.includes(val)) {
      onChange({ ...attrs, hobbies: [...current, val] });
    }
    setHobbyInput('');
  };

  const removeHobby = (hobby) => {
    const current = Array.isArray(attrs.hobbies) ? attrs.hobbies : [];
    onChange({ ...attrs, hobbies: current.filter(h => h !== hobby) });
  };

  const sectionGap = compact ? 'space-y-4' : 'space-y-6';
  const cardCls = compact
    ? 'rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 space-y-2.5'
    : 'rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 p-4 space-y-3';

  return (
    <div className={sectionGap}>
      {/* 1. Mục tiêu học tập - nghề nghiệp */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400 mb-2">
          Mục tiêu học tập – nghề nghiệp
        </h3>
        <Field label="Mục tiêu ngắn hạn & dài hạn">
          <textarea
            className={input}
            rows={compact ? 3 : 4}
            value={attrs.objective || ''}
            onChange={e => onChange({ ...attrs, objective: e.target.value })}
            placeholder="Mô tả định hướng nghề nghiệp, mục tiêu học tập và giá trị bạn muốn đóng góp..."
          />
        </Field>
      </div>

      {/* 2. Hoạt động - Kinh nghiệm liên quan - Kinh nghiệm làm việc */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400">
            Hoạt động – Kinh nghiệm liên quan – Kinh nghiệm làm việc
          </h3>
          <button
            type="button"
            onClick={() => addItem('experiences', createExperience)}
            className="soft-btn-secondary inline-flex items-center gap-1 text-xs px-2.5 py-1"
          >
            <Plus size={13} /> Thêm mục
          </button>
        </div>
        {!(attrs.experiences || []).length ? (
          <p className="text-xs text-slate-400 italic">Chưa có kinh nghiệm hoặc hoạt động nào. Nhấn &ldquo;Thêm mục&rdquo; để bổ sung.</p>
        ) : (
          <div className="space-y-3">
            {attrs.experiences.map((exp, idx) => (
              <div key={exp.id || idx} className={cardCls}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Kinh nghiệm / Hoạt động #{idx + 1}</span>
                  <button type="button" onClick={() => removeItem('experiences', exp.id)} className="text-xs text-rose-500 hover:text-rose-700 inline-flex items-center gap-1">
                    <Trash2 size={13} /> Xóa
                  </button>
                </div>
                <div className={compact ? 'space-y-2' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
                  <Field label="Vị trí / Vai trò">
                    <input className={input} value={exp.role || ''} onChange={e => patchItem('experiences', exp.id, 'role', e.target.value)} placeholder="VD: Content Leader / Hỗ trợ bán hàng" />
                  </Field>
                  <Field label="Tổ chức / Công ty">
                    <input className={input} value={exp.organization || ''} onChange={e => patchItem('experiences', exp.id, 'organization', e.target.value)} placeholder="VD: Công ty NTD Tech / CLB Sinh viên" />
                  </Field>
                  <Field label="Thời gian">
                    <input className={input} value={exp.period || ''} onChange={e => patchItem('experiences', exp.id, 'period', e.target.value)} placeholder="VD: 2023 - Nay" />
                  </Field>
                </div>
                <Field label="Mô tả chi tiết (mỗi gạch đầu dòng 1 ý)">
                  <textarea
                    className={input}
                    rows={3}
                    value={exp.description || ''}
                    onChange={e => patchItem('experiences', exp.id, 'description', e.target.value)}
                    placeholder="• Xây dựng kế hoạch nội dung...&#10;• Phối hợp đội nhóm 5 thành viên..."
                  />
                </Field>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Học vấn */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400">
            Học vấn
          </h3>
          <button
            type="button"
            onClick={() => addItem('educations', createEducation)}
            className="soft-btn-secondary inline-flex items-center gap-1 text-xs px-2.5 py-1"
          >
            <Plus size={13} /> Thêm học vấn
          </button>
        </div>
        {!(attrs.educations || []).length ? (
          <p className="text-xs text-slate-400 italic">Chưa có thông tin học vấn.</p>
        ) : (
          <div className="space-y-3">
            {attrs.educations.map((edu, idx) => (
              <div key={edu.id || idx} className={cardCls}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Học vấn #{idx + 1}</span>
                  <button type="button" onClick={() => removeItem('educations', edu.id)} className="text-xs text-rose-500 hover:text-rose-700 inline-flex items-center gap-1">
                    <Trash2 size={13} /> Xóa
                  </button>
                </div>
                <div className={compact ? 'space-y-2' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
                  <Field label="Trường / Cơ sở đào tạo">
                    <input className={input} value={edu.school || ''} onChange={e => patchItem('educations', edu.id, 'school', e.target.value)} placeholder="VD: Đại học Lạc Hồng" />
                  </Field>
                  <Field label="Ngành học / Bằng cấp">
                    <input className={input} value={edu.major || ''} onChange={e => patchItem('educations', edu.id, 'major', e.target.value)} placeholder="VD: Cử nhân Công nghệ thông tin" />
                  </Field>
                  <Field label="Niên khóa / Thời gian">
                    <input className={input} value={edu.period || ''} onChange={e => patchItem('educations', edu.id, 'period', e.target.value)} placeholder="VD: 2022 - 2026" />
                  </Field>
                  <Field label="GPA / Ghi chú nổi bật">
                    <input className={input} value={edu.details || ''} onChange={e => patchItem('educations', edu.id, 'details', e.target.value)} placeholder="VD: GPA 3.7/4.0 · Loại Giỏi" />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Kỹ năng */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400">
            Kỹ năng
          </h3>
          <button
            type="button"
            onClick={() => addItem('skills', createSkill)}
            className="soft-btn-secondary inline-flex items-center gap-1 text-xs px-2.5 py-1"
          >
            <Plus size={13} /> Thêm kỹ năng
          </button>
        </div>
        {!(attrs.skills || []).length ? (
          <p className="text-xs text-slate-400 italic">Chưa có kỹ năng nào.</p>
        ) : (
          <div className="space-y-2">
            {attrs.skills.map((skill, idx) => (
              <div key={skill.id || idx} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  className={`${input} flex-1 min-w-[160px]`}
                  value={skill.name || ''}
                  onChange={e => patchItem('skills', skill.id, 'name', e.target.value)}
                  placeholder="Tên kỹ năng (VD: Giao tiếp, ReactJS, Excel...)"
                />
                <select
                  className={`${input} w-36`}
                  value={skill.level || 4}
                  onChange={e => patchItem('skills', skill.id, 'level', Number(e.target.value))}
                  aria-label="Mức độ thành thạo"
                >
                  <option value={1}>Mức 1/5</option>
                  <option value={2}>Mức 2/5</option>
                  <option value={3}>Mức 3/5</option>
                  <option value={4}>Mức 4/5</option>
                  <option value={5}>Mức 5/5</option>
                </select>
                <button
                  type="button"
                  onClick={() => removeItem('skills', skill.id)}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  title="Xóa kỹ năng"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. Ngôn ngữ - Chứng chỉ */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400">
          Ngôn ngữ – Chứng chỉ
        </h3>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Ngôn ngữ</span>
            <button
              type="button"
              onClick={() => addItem('languages', createLanguage)}
              className="soft-btn-secondary inline-flex items-center gap-1 text-xs px-2.5 py-1"
            >
              <Plus size={13} /> Thêm ngôn ngữ
            </button>
          </div>
          {(attrs.languages || []).map((lang, idx) => (
            <div key={lang.id || idx} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <input
                className={`${input} flex-1 min-w-[140px]`}
                value={lang.name || ''}
                onChange={e => patchItem('languages', lang.id, 'name', e.target.value)}
                placeholder="VD: Tiếng Anh, Tiếng Nhật"
              />
              <input
                className={`${input} w-40`}
                value={lang.level || ''}
                onChange={e => patchItem('languages', lang.id, 'level', e.target.value)}
                placeholder="VD: IELTS 6.5 / Trung cấp"
              />
              <button
                type="button"
                onClick={() => removeItem('languages', lang.id)}
                className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                title="Xóa ngôn ngữ"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Chứng chỉ</span>
            <button
              type="button"
              onClick={() => addItem('certificates', createCertificate)}
              className="soft-btn-secondary inline-flex items-center gap-1 text-xs px-2.5 py-1"
            >
              <Plus size={13} /> Thêm chứng chỉ
            </button>
          </div>
          {(attrs.certificates || []).map((cert, idx) => (
            <div key={cert.id || idx} className={cardCls}>
              <div className="flex items-center justify-between gap-2">
                <input
                  className={`${input} flex-1`}
                  value={cert.name || ''}
                  onChange={e => patchItem('certificates', cert.id, 'name', e.target.value)}
                  placeholder="Tên chứng chỉ (VD: Google Digital Marketing)"
                />
                <button
                  type="button"
                  onClick={() => removeItem('certificates', cert.id)}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  title="Xóa chứng chỉ"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  className={input}
                  value={cert.issuer || ''}
                  onChange={e => patchItem('certificates', cert.id, 'issuer', e.target.value)}
                  placeholder="Đơn vị cấp"
                />
                <input
                  className={input}
                  value={cert.year || ''}
                  onChange={e => patchItem('certificates', cert.id, 'year', e.target.value)}
                  placeholder="Năm cấp (VD: 2025)"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. Sở thích */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400">
          Sở thích
        </h3>
        <div className="flex gap-2">
          <input
            className={`${input} flex-1`}
            value={hobbyInput}
            onChange={e => setHobbyInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addHobby();
              }
            }}
            placeholder="Nhập sở thích rồi nhấn Enter (VD: Đọc sách, Chạy bộ...)"
          />
          <button type="button" onClick={addHobby} className="soft-btn-secondary text-xs px-3 shrink-0">
            Thêm
          </button>
        </div>
        {(attrs.hobbies || []).length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {attrs.hobbies.map(hobby => (
              <span
                key={hobby}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-brand-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-200 dark:border-blue-800"
              >
                {hobby}
                <button type="button" onClick={() => removeHobby(hobby)} className="hover:text-rose-600" aria-label={`Xóa ${hobby}`}>
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
