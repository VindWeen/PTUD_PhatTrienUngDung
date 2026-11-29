import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/common/VaultDialog';
import CvDocument from '../components/cv/CvDocument';
import { ExternalLink, FileDown, Check, Copy, QrCode } from 'lucide-react';
import { api, array, saveBlob } from '../services/vaultApi';
import { useCollection } from '../hooks/useCollection';
import { useLoad } from '../hooks/useLoad';
import { Page } from '../components/common/VaultPage';
import { ErrorMessage, Field, Empty, Load } from '../components/common/VaultPrimitives';
import { input, button, secondary } from '../components/common/vaultStyles';

export function Cv({ embedded = false }) {
  const state = useLoad('/me/cv');
  const achievements = useCollection('/achievements');
  const [form, setForm] = useState({
    slug: '',
    headline: '',
    bio: '',
    templateId: 'Modern',
    isPublic: false,
    selectedAchievementIds: [],
    contact: {},
    showEmail: false,
    showPhone: false
  });
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [qr, setQr] = useState(null);
  const [cvView, setCvView] = useState('edit');
  const [achievementQuery, setAchievementQuery] = useState('');
  const [achievementType, setAchievementType] = useState('');
  const [confirmVisibility, setConfirmVisibility] = useState(false);
  const [saving, setSaving] = useState(false);
  const achievementRows = array(achievements.data);
  const achievementTypes = [...new Set(achievementRows.map(item => item.typeName).filter(Boolean))].sort();
  const matchingAchievements = achievementRows.filter(item => (!achievementType || item.typeName === achievementType)
    && item.title.toLocaleLowerCase('vi').includes(achievementQuery.trim().toLocaleLowerCase('vi')));

  const [publishedCv, setPublishedCv] = useState(null);
  const publicCvUrl = publishedCv?.isPublic && publishedCv.slug ? `${window.location.origin}/cv/${encodeURIComponent(publishedCv.slug)}` : '';

  useEffect(() => {
    if (!showQr || !publicCvUrl) return;
    let active = true;
    import('qrcode').then(({ default: generator }) => generator.toDataURL(publicCvUrl, { width: 240 }))
      .then(src => { if (active) setQr({ url: publicCvUrl, src }); })
      .catch(() => { if (active) setQr({ url: publicCvUrl, error: true }); });
    return () => { active = false; };
  }, [showQr, publicCvUrl]);

  const copyCvLink = async () => {
    if (!publicCvUrl) return;
    try {
      await navigator.clipboard.writeText(publicCvUrl);
      setCopied(true);
      setMessage('Đã sao chép liên kết e-Portfolio vào bộ nhớ tạm!');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      prompt('Sao chép đường dẫn e-Portfolio:', publicCvUrl);
    }
  };

  useEffect(() => {
    if (state.data) {
      const validTemplate = ['Modern', 'Academic', 'Minimalist'].includes(state.data.templateId)
        ? state.data.templateId
        : 'Modern';
      setPublishedCv(state.data);
      setForm(old => ({
        ...old,
        ...state.data,
        templateId: validTemplate,
        selectedAchievementIds: state.data.selectedAchievementIds || [],
        contact: state.data.contact || {},
        showEmail: !!state.data.showEmail,
        showPhone: !!state.data.showPhone,
        isPublic: !!state.data.isPublic,
      }));
    }
  }, [state.data]);

  async function save() {
    if (saving) return;
    setSaving(true);
    setError(null);
    setMessage('');
    try {
      const validTemplate = ['Modern', 'Academic', 'Minimalist'].includes(form.templateId)
        ? form.templateId
        : 'Modern';
      const result = await api('/me/cv', 'PUT', {
        slug: form.slug ? form.slug.trim().toLowerCase() : null,
        templateId: validTemplate,
        isPublic: !!form.isPublic,
        headline: form.headline || '',
        bio: form.bio || '',
        selectedAchievementIds: (form.selectedAchievementIds || []).map(Number).filter(n => !isNaN(n) && n > 0),
        showEmail: !!form.showEmail,
        showPhone: !!form.showPhone
      });
      setConfirmVisibility(false);
      setPublishedCv(result);
      setForm(old => ({ ...old, ...result, templateId: validTemplate }));
      setMessage('Đã lưu cấu hình e-Portfolio thành công.');
      setError(null);
    } catch (err) {
      setError(err);
    } finally { setSaving(false); }
  }

  // Loại bỏ hoàn toàn flicker chớp nháy: chỉ render khi đã nạp dữ liệu xong
  if (state.loading) {
    return (
      <div className="soft-card p-12 text-center flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm font-semibold text-slate-600">Đang chuẩn bị hồ sơ e-Portfolio cá nhân...</p>
      </div>
    );
  }

  const Wrapper = embedded ? 'div' : Page;
  const wrapperProps = embedded ? { className: "vault-cv-wrapper" } : { title: "Hồ sơ & e-Portfolio", description: "Chọn thành tích muốn chia sẻ và tùy chỉnh đường dẫn e-Portfolio (hồ sơ thành tích số)." };

  return (
    <Wrapper {...wrapperProps}>
      <ErrorMessage error={error} />
      {message && <p role="status" className="p-3 mb-4 rounded-xl bg-blue-50 text-brand-700 border border-blue-200 text-sm font-semibold">{message}</p>}

      <div className="mb-4 flex flex-wrap gap-2 lg:hidden" aria-label="Chế độ xem e-Portfolio">
        <button className={secondary} type="button" aria-pressed={cvView === 'edit'} onClick={() => setCvView('edit')}>Chỉnh sửa</button>
        <button className={secondary} type="button" aria-pressed={cvView === 'preview'} onClick={() => setCvView('preview')}>Xem trước</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cột trái (7 cols): Form cấu hình e-Portfolio */}
        <form data-tour="cv-config" className={"lg:col-span-7 soft-card p-6 space-y-5 lg:block " + (cvView === 'preview' ? 'hidden' : '')} onSubmit={event => { event.preventDefault(); if (Boolean(form.isPublic) !== Boolean(publishedCv?.isPublic)) { setError(null); setConfirmVisibility(true); } else save(); }}>
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1">
              Cấu hình e-Portfolio (Hồ sơ thành tích số)
            </h3>
            <p className="text-xs text-slate-500">
              Chỉnh sửa thông tin xuất bản và lựa chọn các thành tích sẽ hiển thị trên hồ sơ công khai.
            </p>
          </div>

          <div className="space-y-4">
            <Field label="Đường link e-Portfolio của bạn (URL chia sẻ)">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-mono bg-slate-100 dark:bg-slate-800 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 select-all shrink-0">
                    {window.location.origin}/cv/
                  </span>
                  <input
                    className={input}
                    placeholder="nguyen-van-a (để trống sẽ tạo tự động)"
                    value={form.slug || ''}
                    onChange={e => setForm({ ...form, slug: e.target.value })}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Đường dẫn công khai dùng để chia sẻ hồ sơ thành tích cá nhân mà không cần đăng nhập.
                </p>
              </div>
            </Field>

            <Field label="Mẫu giao diện e-Portfolio">
              <div className="grid grid-cols-3 gap-2 mt-1">
                {[
                  ['Modern', 'Hồ sơ chuẩn', 'Bố cục trang hồ sơ web gọn gàng, dễ đọc'],
                  ['Academic', 'Học thuật', 'Phân nhóm theo lĩnh vực, kiểu lý lịch khoa học'],
                  ['Minimalist', 'Tối giản', 'Danh sách mốc thời gian thuần chữ, thoáng mắt']
                ].map(([id, title, desc]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setForm({ ...form, templateId: id })}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      (form.templateId || 'Modern') === id
                        ? 'border-brand-600 bg-blue-50/50 dark:bg-blue-950/30 text-brand-700 dark:text-blue-200 shadow-sm ring-1 ring-brand-600'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <strong className="block text-xs font-bold">{title}</strong>
                    <span className="block text-[10px] text-slate-400 mt-0.5 leading-tight">{desc}</span>
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Tiêu đề nghề nghiệp / Chuyên môn">
              <input
                className={input}
                value={form.headline || ''}
                onChange={e => setForm({ ...form, headline: e.target.value })}
                placeholder="Ví dụ: Kỹ sư Phần mềm | Giảng viên CNTT"
              />
            </Field>

            <Field label="Tóm tắt bản thân & Mục tiêu">
              <textarea
                className={input}
                rows={3}
                value={form.bio || ''}
                onChange={e => setForm({ ...form, bio: e.target.value })}
                placeholder="Đoạn văn ngắn giới thiệu về kỹ năng, kinh nghiệm và định hướng..."
              />
            </Field>

            {/* Quyền riêng tư & Hiển thị liên hệ */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="block text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400 mb-2">
                Tùy chọn hiển thị & Công khai
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <input
                    type="checkbox"
                    className="rounded text-brand-600"
                    checked={!!form.isPublic}
                    onChange={e => setForm({ ...form, isPublic: e.target.checked })}
                  />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Công khai hồ sơ</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <input
                    type="checkbox"
                    className="rounded text-brand-600"
                    checked={!!form.showEmail}
                    onChange={e => setForm({ ...form, showEmail: e.target.checked })}
                  />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Hiện Email</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <input
                    type="checkbox"
                    className="rounded text-brand-600"
                    checked={!!form.showPhone}
                    onChange={e => setForm({ ...form, showPhone: e.target.checked })}
                  />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Hiện Số điện thoại</span>
                </label>
              </div>
            </div>

            {/* Thành tích hiển thị */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="block text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400">
                  Thành tích đưa vào e-Portfolio ({form.selectedAchievementIds?.length || 0} đã chọn)
                </span>
                <span className="text-[11px] text-slate-400">Chọn thành tích để hiển thị công khai</span>
              </div>
              <div className="mb-3 grid gap-2 sm:grid-cols-2">
                <Field label="Tìm thành tích"><input type="search" className={input} value={achievementQuery} onChange={event => setAchievementQuery(event.target.value)} /></Field>
                <Field label="Loại thành tích"><select className={input} value={achievementType} onChange={event => setAchievementType(event.target.value)}><option value="">Tất cả loại</option>{achievementTypes.map(type => <option key={type}>{type}</option>)}</select></Field>
              </div>
              {matchingAchievements.length > 0 && (
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Đã chọn {form.selectedAchievementIds.length}/{achievementRows.length} thành tích</span>
                  <div className="flex gap-2">
                    <button type="button" className="text-brand-600 font-semibold hover:underline dark:text-blue-300" onClick={() => setForm(f => ({ ...f, selectedAchievementIds: [...new Set([...f.selectedAchievementIds, ...matchingAchievements.map(i => i.id)])] }))}>Chọn tất cả</button>
                    {form.selectedAchievementIds.length > 0 && <button type="button" className="text-slate-500 hover:underline" onClick={() => setForm(f => ({ ...f, selectedAchievementIds: [] }))}>Bỏ chọn</button>}
                  </div>
                </div>
              )}
              <Load state={achievements}>
                {!array(achievements.data).length ? (
                  <Empty>Chưa có thành tích trong kho để chọn.</Empty>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {!matchingAchievements.length && <p className="vault-meta">Không tìm thấy thành tích phù hợp.</p>}
                    {matchingAchievements.map(item => {
                      const isSelected = form.selectedAchievementIds.map(String).includes(String(item.id));
                      return (
                        <label
                          key={item.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-blue-50/50 border-blue-300 text-brand-700 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-200'
                              : 'bg-white border-slate-200 hover:border-slate-300 dark:bg-slate-800 dark:border-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="mt-0.5 rounded text-brand-600"
                            checked={isSelected}
                            onChange={e => setForm({
                              ...form,
                              selectedAchievementIds: e.target.checked
                                ? [...form.selectedAchievementIds, item.id]
                                : form.selectedAchievementIds.filter(id => String(id) !== String(item.id))
                            })}
                          />
                          <div className="flex-1 min-w-0">
                            <strong className="block break-words font-semibold">{item.title}</strong>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              {[item.typeName, item.recognitionYear || String(item.achievedAt).slice(0, 4)].filter(Boolean).join(' · ')}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </Load>
            </div>
          </div>

          {/* Action buttons */}
          <div data-tour="cv-actions" className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button className={button} disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu cấu hình'}</button>
            {form.profileId && (
              <button
                type="button"
                className={secondary}
                onClick={async () => {
                  try {
                    await saveBlob('/me/cv/export-docx', 'e-portfolio.docx');
                  } catch (err) {
                    setError(err);
                  }
                }}
              >
                <FileDown size={15} /> Tải file Word (.docx)
              </button>
            )}
            {publicCvUrl && (
              <>
                <button
                  type="button"
                  onClick={copyCvLink}
                  className="soft-btn-secondary inline-flex items-center gap-1.5 text-xs text-brand-600 dark:text-blue-300 font-semibold"
                  title="Sao chép đường link e-Portfolio để chia sẻ"
                >
                  {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                  <span>{copied ? 'Đã sao chép link!' : 'Sao chép link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowQr(true)}
                  className="soft-btn-secondary inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200"
                  title="Mở mã QR Code để quét xem trên điện thoại"
                >
                  <QrCode size={14} />
                  <span>Mã QR</span>
                </button>
                <a
                  className="soft-btn-secondary inline-flex items-center gap-1.5 text-xs text-brand-600 dark:text-blue-300 font-semibold"
                  href={publicCvUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={14} /> Mở trang công khai
                </a>
              </>
            )}
          </div>
        </form>

        {/* Cột phải (5 cols): Xem trước trực quan Live Preview */}
        <div className={"lg:col-span-5 lg:sticky lg:top-6 lg:block " + (cvView === 'edit' ? 'hidden' : '')}>
          <CvLivePreview form={form} achievements={array(achievements.data)} />
        </div>
      </div>

      <Modal open={confirmVisibility} title={form.isPublic ? 'Công khai e-Portfolio' : 'Ẩn e-Portfolio công khai'} onClose={() => { if (!saving) setConfirmVisibility(false); }}>
        <div className="space-y-4">
          <p>{form.isPublic ? 'Người có liên kết sẽ xem được e-Portfolio và các thành tích bạn đã chọn.' : 'Liên kết công khai sẽ ngừng hiển thị e-Portfolio.'}</p>
          {form.isPublic && <p className="vault-meta">Thông tin liên hệ hiển thị: {[form.showEmail && 'email', form.showPhone && 'số điện thoại'].filter(Boolean).join(', ') || 'không hiện email hoặc số điện thoại'}.</p>}
          <ErrorMessage error={error} />
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={secondary} disabled={saving} onClick={() => setConfirmVisibility(false)}>Hủy</button>
            <button type="button" className={button} disabled={saving} onClick={save}>{saving ? 'Đang lưu…' : form.isPublic ? 'Công khai' : 'Ẩn hồ sơ'}</button>
          </div>
        </div>
      </Modal>

      {/* Modal Mã QR e-Portfolio */}
      <Modal open={showQr && !!publicCvUrl} onClose={() => setShowQr(false)} title="Mã QR của e-Portfolio công khai">
        <div className="flex flex-col items-center justify-center p-4 space-y-4 text-center">
          <div className="p-4 bg-white rounded-2xl shadow-md border border-slate-200">
            {qr?.url === publicCvUrl && qr.src ? <img src={qr.src} alt="Mã QR dẫn tới e-Portfolio công khai" className="h-48 w-48" />
              : <p role="status" className="text-sm text-slate-700">{qr?.url === publicCvUrl && qr.error ? 'Không tạo được mã QR. Dùng liên kết bên dưới.' : 'Đang tạo mã QR…'}</p>}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Quét để xem e-Portfolio trên điện thoại</p>
            <p className="text-xs text-slate-400 font-mono mt-1 break-all max-w-sm px-2 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg">
              {publicCvUrl}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" className={secondary} onClick={copyCvLink}>
              {copied ? 'Đã sao chép' : 'Sao chép link'}
            </button>
            {qr?.src && (
              <a href={qr.src} download={`qr-eportfolio-${publishedCv?.slug || 'public'}.png`} className={button}>
                <FileDown size={14} /> Tải ảnh QR
              </a>
            )}
          </div>
        </div>
      </Modal>
    </Wrapper>
  );
}

function CvLivePreview({ form, achievements }) {
  const { user } = useAuth();
  const chosen = achievements.filter(item => (form.selectedAchievementIds || []).map(String).includes(String(item.id)));

  return (
    <aside className="cv-preview" data-tour="cv-preview">
      <div className="cv-preview-heading">
        <div>
          <h2>Xem trước e-Portfolio</h2>
          <p>Nội dung cập nhật tức thời khi bạn thao tác</p>
        </div>
        <span className="cv-preview-badge">{{ Modern: 'Hồ sơ chuẩn', Academic: 'Học thuật', Minimalist: 'Tối giản' }[form.templateId] || 'Hồ sơ chuẩn'}</span>
      </div>

      <CvDocument
        fullName={user?.fullName || 'Họ và tên'}
        headline={form.headline || 'Tiêu đề nghề nghiệp / Chuyên môn'}
        bio={form.bio}
        templateId={form.templateId || 'Modern'}
        email={form.showEmail ? user?.email : ''}
        phone={form.showPhone ? form.contact?.phone : ''}
        achievements={chosen}
        compact
      />

      <p className="cv-preview-note">
        Chỉ những thành tích đã tích chọn và thông tin được cấp phép mới xuất hiện trên e-Portfolio công khai. Không lộ tệp minh chứng gốc.
      </p>
    </aside>
  );
}
