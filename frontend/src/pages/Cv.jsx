import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  FileDown,
  LayoutGrid,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Save,
  Share2,
  Sparkles,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBackgroundJobs } from '../context/BackgroundJobsContext';
import Modal from '../components/common/VaultDialog';
import CvDocument from '../components/cv/CvDocument';
import CustomTemplateModal from '../components/cv/CustomTemplateModal';
import {
  CV_SECTIONS,
  CV_TEMPLATES,
  cloneDefaultLayout,
  getTemplateMeta,
  normalizeTemplateId,
  resolveLayout,
} from '../components/cv/cvTemplates';
import { AvatarUploader, ProfileSectionsEditor } from '../components/profile/ProfileSectionsEditor';
import { api, array } from '../services/vaultApi';
import { useCollection } from '../hooks/useCollection';
import { useLoad } from '../hooks/useLoad';
import { Page } from '../components/common/VaultPage';
import { Empty, ErrorMessage, Field, Load } from '../components/common/VaultPrimitives';
import { button, input, secondary } from '../components/common/vaultStyles';
import { normalizeProfileAttributes } from '../utils/profileData';

export function Cv({ embedded = false }) {
  const { user, refreshUser } = useAuth();
  const { pushToast } = useBackgroundJobs();
  const cvState = useLoad('/me/cv');
  const profileState = useLoad('/me/profile');
  const templatesState = useLoad('/cv/templates');
  const achievements = useCollection('/achievements');

  const [drawerOpen, setDrawerOpen] = useState(true);
  const [drawerTab, setDrawerTab] = useState('templates');
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(0.9);
  const [manualZoom, setManualZoom] = useState(null);
  const [autoFitZoom, setAutoFitZoom] = useState(1);
  const [sheetHeight, setSheetHeight] = useState(1123);
  const canvasRef = useRef(null);
  const sheetRef = useRef(null);
  const [customTemplates, setCustomTemplates] = useState([]);
  const [showCustomModal, setShowCustomModal] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      const width = canvas.clientWidth;
      if (!width) return;
      const horizontalPad = width < 640 ? 24 : 64;
      const fit = Math.max(0.28, Math.min(1, (width - horizontalPad) / 794));
      setAutoFitZoom(Number(fit.toFixed(3)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [drawerOpen, fullscreen]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      const h = sheet.scrollHeight || sheet.offsetHeight || 1123;
      setSheetHeight(Math.max(1123, h));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, []);

  const isCompactCanvas = autoFitZoom < 0.88;
  const effectiveZoom = manualZoom !== null ? manualZoom : (isCompactCanvas ? autoFitZoom : zoom);

  const [form, setForm] = useState({
    slug: '',
    headline: '',
    bio: '',
    templateId: 'olive-classic',
    isPublic: false,
    selectedAchievementIds: [],
    showEmail: false,
    showPhone: false,
    showBirthDate: true,
    showAddress: true,
    showWebsite: true,
    showAvatar: true,
    layout: cloneDefaultLayout('olive-classic'),
  });

  const [profileDraft, setProfileDraft] = useState({
    fullName: '',
    birthDate: '',
    phone: '',
    headline: '',
    avatarStorageKey: null,
  });
  const [attributes, setAttributes] = useState(() => normalizeProfileAttributes({}));

  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [qr, setQr] = useState(null);
  const [achievementQuery, setAchievementQuery] = useState('');
  const [achievementType, setAchievementType] = useState('');
  const [confirmVisibility, setConfirmVisibility] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishedCv, setPublishedCv] = useState(null);

  const achievementRows = array(achievements.data);
  const achievementTypes = [...new Set(achievementRows.map(item => item.typeName).filter(Boolean))].sort();
  const matchingAchievements = achievementRows.filter(
    item =>
      (!achievementType || item.typeName === achievementType) &&
      item.title.toLocaleLowerCase('vi').includes(achievementQuery.trim().toLocaleLowerCase('vi'))
  );
  const chosenAchievements = achievementRows.filter(item =>
    (form.selectedAchievementIds || []).map(String).includes(String(item.id))
  );

  const publicCvUrl =
    publishedCv?.isPublic && publishedCv.slug
      ? `${window.location.origin}/cv/${encodeURIComponent(publishedCv.slug)}`
      : '';

  useEffect(() => {
    if (cvState.data) {
      const tpl = normalizeTemplateId(cvState.data.templateId);
      setPublishedCv(cvState.data);
      setForm({
        profileId: cvState.data.profileId || null,
        slug: cvState.data.slug || '',
        headline: cvState.data.headline || '',
        bio: cvState.data.bio || '',
        templateId: tpl,
        isPublic: !!cvState.data.isPublic,
        selectedAchievementIds: cvState.data.selectedAchievementIds || [],
        showEmail: !!cvState.data.showEmail,
        showPhone: !!cvState.data.showPhone,
        showBirthDate: cvState.data.showBirthDate !== false,
        showAddress: cvState.data.showAddress !== false,
        showWebsite: cvState.data.showWebsite !== false,
        showAvatar: cvState.data.showAvatar !== false,
        layout: resolveLayout(tpl, cvState.data.layout),
      });
    }
  }, [cvState.data]);

  useEffect(() => {
    if (profileState.data) {
      setProfileDraft({
        fullName: profileState.data.fullName || '',
        birthDate: profileState.data.birth_date?.slice(0, 10) || '',
        phone: profileState.data.phone || '',
        headline: profileState.data.headline || '',
        avatarStorageKey: profileState.data.avatarStorageKey || profileState.data.avatar_storage_key || null,
      });
      setAttributes(normalizeProfileAttributes(profileState.data.attributes));
    }
  }, [profileState.data]);

  useEffect(() => {
    if (!showQr || !publicCvUrl) return;
    let active = true;
    import('qrcode')
      .then(({ default: generator }) => generator.toDataURL(publicCvUrl, { width: 240 }))
      .then(src => {
        if (active) setQr({ url: publicCvUrl, src });
      })
      .catch(() => {
        if (active) setQr({ url: publicCvUrl, error: true });
      });
    return () => {
      active = false;
    };
  }, [showQr, publicCvUrl]);

  const copyCvLink = async () => {
    if (!publicCvUrl) return;
    try {
      await navigator.clipboard.writeText(publicCvUrl);
      setCopied(true);
      pushToast({ type: 'success', title: 'Đã sao chép liên kết CV vào bộ nhớ tạm!' });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      prompt('Sao chép đường dẫn CV:', publicCvUrl);
    }
  };

  useEffect(() => {
    if (Array.isArray(templatesState.data)) {
      setCustomTemplates(templatesState.data.filter(t => t.isCustom));
    }
  }, [templatesState.data]);

  const activeCustomTemplate = customTemplates.find(t => t.id === form.templateId) || null;
  const activeCustomConfig = activeCustomTemplate?.config || (cvState.data?.templateId === form.templateId ? cvState.data?.customTemplateConfig : null);

  function handleSelectTemplate(nextTemplateId, overrideConfig = null) {
    const id = normalizeTemplateId(nextTemplateId);
    const customCfg = overrideConfig || customTemplates.find(t => t.id === id)?.config || null;
    setForm(old => ({
      ...old,
      templateId: id,
      layout: cloneDefaultLayout(id, customCfg),
    }));
  }

  function handleResetLayout() {
    setForm(old => ({
      ...old,
      layout: cloneDefaultLayout(old.templateId, activeCustomConfig),
    }));
  }

  function restoreHiddenSection(sectionId) {
    const meta = getTemplateMeta(form.templateId, activeCustomConfig);
    const current = resolveLayout(form.templateId, form.layout, activeCustomConfig);
    const targetZone = meta.columns === 2 && meta.defaultLayout.left.includes(sectionId) ? 'left' : 'right';
    setForm(old => ({
      ...old,
      layout: {
        ...current,
        [targetZone]: [...current[targetZone], sectionId],
        hidden: current.hidden.filter(id => id !== sectionId),
      },
    }));
  }

  function hideActiveSection(zone, sectionId) {
    const current = resolveLayout(form.templateId, form.layout, activeCustomConfig);
    setForm(old => ({
      ...old,
      layout: {
        ...current,
        [zone]: current[zone].filter(id => id !== sectionId),
        hidden: [...current.hidden, sectionId],
      },
    }));
  }

  async function handleDeleteCustomTemplate(code, e) {
    e.stopPropagation();
    try {
      await api(`/cv/templates/${encodeURIComponent(code)}`, 'DELETE');
      setCustomTemplates(prev => prev.filter(t => t.id !== code));
      if (form.templateId === code) handleSelectTemplate('olive-classic');
    } catch (err) {
      setError(err);
    }
  }

  async function saveAll() {
    if (saving) return;
    setSaving(true);
    setError(null);
    setMessage('');
    try {
      const tpl = normalizeTemplateId(form.templateId);
      const cleanHeadline = form.headline || profileDraft.headline || '';
      const cleanBio = attributes.objective || form.bio || '';

      await api('/me/profile', 'PATCH', {
        fullName: (profileDraft.fullName || user?.fullName || 'Người dùng').trim(),
        birthDate: profileDraft.birthDate || null,
        phone: profileDraft.phone || '',
        headline: cleanHeadline,
        attributes,
      });

      const result = await api('/me/cv', 'PUT', {
        slug: form.slug ? form.slug.trim().toLowerCase() : null,
        templateId: tpl,
        isPublic: !!form.isPublic,
        headline: cleanHeadline,
        bio: cleanBio,
        selectedAchievementIds: (form.selectedAchievementIds || []).map(Number).filter(n => !isNaN(n) && n > 0),
        showEmail: !!form.showEmail,
        showPhone: !!form.showPhone,
        showBirthDate: !!form.showBirthDate,
        showAddress: !!form.showAddress,
        showWebsite: !!form.showWebsite,
        showAvatar: !!form.showAvatar,
        layout: resolveLayout(tpl, form.layout),
      });

      await refreshUser();
      setConfirmVisibility(false);
      setPublishedCv(result);
      setForm(old => ({
        ...old,
        ...result,
        templateId: tpl,
        layout: resolveLayout(tpl, result.layout || old.layout),
      }));
      pushToast({ type: 'success', title: 'Đã lưu CV và đồng bộ thông tin hồ sơ thành công.' });
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  function handleSaveClick() {
    if (Boolean(form.isPublic) !== Boolean(publishedCv?.isPublic)) {
      setError(null);
      setConfirmVisibility(true);
    } else {
      saveAll();
    }
  }

  if (cvState.loading || profileState.loading) {
    return (
      <div className="soft-card p-12 text-center flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm font-semibold text-slate-600">Đang chuẩn bị CV Studio...</p>
      </div>
    );
  }

  const Wrapper = embedded ? 'div' : Page;
  const wrapperProps = embedded
    ? { className: 'vault-cv-wrapper' }
    : { title: 'CV cá nhân', description: 'Thiết kế, kéo thả bố cục và xuất bản CV chuyên nghiệp.' };

  const currentTemplate = getTemplateMeta(form.templateId, activeCustomConfig, activeCustomTemplate?.name);
  const currentLayout = resolveLayout(form.templateId, form.layout, activeCustomConfig);

  const studioClass = fullscreen
    ? 'fixed inset-0 z-50 flex flex-col bg-slate-100 dark:bg-slate-950'
    : 'flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm';

  return (
    <Wrapper {...wrapperProps}>
      <ErrorMessage error={error} />

      <div className={studioClass}>
        {/* Thanh công cụ CV Studio */}
        <header className="print:hidden flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(v => !v)}
              className="soft-btn-secondary inline-flex items-center gap-1.5 text-xs px-3 py-1.5"
              title={drawerOpen ? 'Thu gọn ngăn kéo' : 'Mở ngăn kéo chỉnh sửa'}
            >
              {drawerOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
              <span>{drawerOpen ? 'Ẩn bảng công cụ' : 'Mở bảng công cụ'}</span>
            </button>

            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Mẫu: {currentTemplate.name}
            </span>

            <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
              {isCompactCanvas && (
                <button
                  type="button"
                  onClick={() => setManualZoom(null)}
                  className={`px-2 py-1 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                    manualZoom === null ? 'bg-brand-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Vừa khung
                </button>
              )}
              {[0.75, 0.9, 1].map(val => {
                const active = manualZoom !== null ? manualZoom === val : (!isCompactCanvas && zoom === val);
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setZoom(val);
                      setManualZoom(isCompactCanvas ? val : null);
                    }}
                    className={`px-2 py-1 rounded-lg font-semibold transition-colors ${
                      val === 0.9 && isCompactCanvas ? 'hidden md:inline-flex ' : ''
                    }${
                      active ? 'bg-brand-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {Math.round(val * 100)}%
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setFullscreen(v => !v)}
              className="soft-btn-secondary inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5"
              title={fullscreen ? 'Thu nhỏ về trang' : 'Xem toàn màn hình'}
            >
              {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span className="hidden xl:inline">{fullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
            </button>
          </div>

          <div data-tour="cv-actions" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="soft-btn-secondary inline-flex items-center gap-1.5 text-xs px-3 py-1.5"
            >
              <Share2 size={14} />
              <span>Chia sẻ {form.isPublic ? '(Công khai)' : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="soft-btn-secondary inline-flex items-center gap-1.5 text-xs px-3 py-1.5"
            >
              <Printer size={14} />
              <span className="hidden sm:inline">In / PDF</span>
            </button>

            <button
              type="button"
              onClick={handleSaveClick}
              disabled={saving}
              className={`${button} inline-flex items-center gap-1.5 text-xs px-4 py-1.5`}
            >
              <Save size={14} />
              <span>{saving ? 'Đang lưu…' : 'Lưu CV'}</span>
            </button>
          </div>
        </header>

        {/* Thân Studio: Ngăn kéo trái + Canvas Preview toàn trang */}
        <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
          {drawerOpen && (
            <aside
              data-tour="cv-config"
              className={`print:hidden w-full lg:w-[390px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col ${
                fullscreen ? 'max-h-[45vh] lg:max-h-full' : 'lg:max-h-[calc(100vh-190px)]'
              }`}
            >
              {/* Tabs trong ngăn kéo */}
              <div className="grid grid-cols-3 gap-1 p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
                {[
                  ['templates', 'Mẫu CV', Sparkles],
                  ['layout', 'Bố cục', LayoutGrid],
                  ['content', 'Thông tin', UserRound],
                ].map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDrawerTab(id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-bold transition-all ${
                      drawerTab === id
                        ? 'bg-white dark:bg-slate-800 text-brand-700 dark:text-blue-300 shadow-xs border border-slate-200 dark:border-slate-700'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon size={14} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Nội dung ngăn kéo cuộn độc lập */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {drawerTab === 'templates' && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => setShowCustomModal(true)}
                      className="w-full rounded-xl border border-dashed border-brand-500 bg-blue-50/60 dark:bg-blue-950/30 hover:bg-blue-100/70 dark:hover:bg-blue-950/50 p-2.5 text-xs font-bold text-brand-700 dark:text-blue-200 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Plus size={14} /> Thêm mẫu từ Ảnh / PDF (AI)
                    </button>
                    <p className="text-xs text-slate-500">
                      Chọn 1 trong 6 mẫu có sẵn hoặc mẫu bạn tự tạo. Thông tin cá nhân sẽ tự động xếp vào mẫu và kéo thả tùy chỉnh được.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[...CV_TEMPLATES, ...customTemplates.map(t => ({
                        id: t.id,
                        name: t.name,
                        subtitle: t.mode === 'html' ? 'Theo ảnh mẫu · Mẫu của bạn' : `${t.config?.columns || 2} cột · Mẫu của bạn`,
                        columns: t.mode === 'html' ? 1 : (t.config?.columns || 2),
                        accent: t.mode === 'html' ? '#7c3aed' : (t.config?.accentColor || '#2563eb'),
                        sidebarBg: t.config?.sidebarBg || '#2f3d4c',
                        isCustom: true,
                        mode: t.mode || 'standard',
                      }))].map(tpl => {
                        const active = form.templateId === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => handleSelectTemplate(tpl.id)}
                            className={`relative group rounded-xl border p-2.5 text-left transition-all ${
                              active
                                ? 'border-brand-600 bg-blue-50/50 dark:bg-blue-950/30 ring-1 ring-brand-600'
                                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-800'
                            }`}
                          >
                            {tpl.isCustom && (
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={e => handleDeleteCustomTemplate(tpl.id, e)}
                                onKeyDown={e => { if (e.key === 'Enter') handleDeleteCustomTemplate(tpl.id, e); }}
                                className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-1.5 right-1.5 p-1 rounded-lg bg-white/90 text-rose-500 hover:text-rose-700 shadow-xs"
                                title="Xóa mẫu này"
                              >
                                <Trash2 size={12} />
                              </span>
                            )}
                            {/* Mini thumbnail mockup */}
                            <div className="h-16 rounded-lg border border-slate-200 overflow-hidden mb-2 flex bg-white">
                              {tpl.columns === 2 ? (
                                <>
                                  <div className="w-1/3 h-full p-1.5 flex flex-col gap-1" style={{ backgroundColor: tpl.sidebarBg }}>
                                    <div className="h-3.5 w-3.5 rounded-full mx-auto bg-white/70 border border-slate-300" />
                                    <div className="h-1 rounded bg-slate-400/50 w-4/5 mx-auto" />
                                    <div className="h-1 rounded bg-slate-400/40 w-3/5 mx-auto" />
                                  </div>
                                  <div className="flex-1 p-1.5 space-y-1">
                                    <div className="h-2 rounded w-3/4" style={{ backgroundColor: tpl.accent }} />
                                    <div className="h-1 rounded bg-slate-200 w-full" />
                                    <div className="h-1 rounded bg-slate-200 w-5/6" />
                                    <div className="h-1.5 rounded w-1/2 mt-1" style={{ backgroundColor: tpl.accent }} />
                                  </div>
                                </>
                              ) : (
                                <div className="flex-1 p-2 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <div className="h-2 rounded w-1/3" style={{ backgroundColor: tpl.accent }} />
                                    <div className="h-4 w-4 rounded-full bg-slate-200" />
                                  </div>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <div className="h-1.5 rounded bg-slate-200" />
                                    <div className="h-1.5 rounded bg-slate-200" />
                                  </div>
                                  <div className="h-1.5 rounded bg-slate-300 w-2/3" />
                                </div>
                              )}
                            </div>
                            <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                              {tpl.name}
                            </strong>
                            <span className="block text-[10px] text-slate-400 mt-0.5 leading-tight">{tpl.subtitle}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {drawerTab === 'layout' && (
                  activeCustomConfig?.mode === 'html' ? (
                    <div className="rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/30 p-3.5 text-xs text-violet-800 dark:text-violet-200 space-y-1.5">
                      <p className="font-bold">Mẫu này dùng bố cục cố định theo ảnh gốc</p>
                      <p className="leading-relaxed">
                        Để giữ đúng hình khối như mẫu bạn đã tải lên, bố cục các mục sẽ được giữ nguyên. Bạn vẫn có thể sửa nội dung ở tab <strong>Thông tin</strong> và CV sẽ tự cập nhật.
                      </p>
                    </div>
                  ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-500">
                        Kéo thả trực tiếp các khối trên trang CV bên phải hoặc bật/tắt nhanh tại đây.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetLayout}
                        className="soft-btn-secondary inline-flex items-center gap-1 text-[11px] px-2.5 py-1 shrink-0"
                      >
                        <RotateCcw size={12} /> Mặc định
                      </button>
                    </div>

                    {currentTemplate.columns === 2 && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Cột trái ({currentLayout.left.length})
                        </span>
                        {currentLayout.left.map(id => (
                          <div key={id} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">{CV_SECTIONS[id]?.label}</span>
                            <button type="button" onClick={() => hideActiveSection('left', id)} className="text-slate-400 hover:text-rose-600" title="Ẩn mục">
                              <EyeOff size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        {currentTemplate.columns === 2 ? `Cột phải (${currentLayout.right.length})` : `Thứ tự mục (${currentLayout.right.length})`}
                      </span>
                      {currentLayout.right.map(id => (
                        <div key={id} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">{CV_SECTIONS[id]?.label}</span>
                          <button type="button" onClick={() => hideActiveSection('right', id)} className="text-slate-400 hover:text-rose-600" title="Ẩn mục">
                            <EyeOff size={14} />
                          </button>
                        </div>
                      ))}
                    </div>

                    {currentLayout.hidden.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Đang ẩn ({currentLayout.hidden.length})
                        </span>
                        {currentLayout.hidden.map(id => (
                          <div key={id} className="flex items-center justify-between rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3 py-2 text-xs">
                            <span className="text-slate-500">{CV_SECTIONS[id]?.label}</span>
                            <button
                              type="button"
                              onClick={() => restoreHiddenSection(id)}
                              className="inline-flex items-center gap-1 text-brand-600 font-semibold hover:underline"
                            >
                              <Eye size={13} /> Hiện lại
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  )
                )}

                {drawerTab === 'content' && (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900 p-3 text-[11px] text-brand-700 dark:text-blue-200">
                      Dữ liệu ở đây đồng bộ 2 chiều với tab <strong>Thông tin cá nhân</strong>. Nhấn <strong>Lưu CV</strong> để lưu cả CV và Hồ sơ.
                    </div>

                    <AvatarUploader
                      compact
                      avatarStorageKey={profileDraft.avatarStorageKey}
                      fullName={profileDraft.fullName || user?.fullName}
                      onUpdated={updated =>
                        setProfileDraft(old => ({ ...old, avatarStorageKey: updated?.avatarStorageKey || null }))
                      }
                    />

                    <div className="space-y-2.5">
                      <Field label="Họ và tên">
                        <input
                          className={input}
                          value={profileDraft.fullName}
                          onChange={e => setProfileDraft(old => ({ ...old, fullName: e.target.value }))}
                        />
                      </Field>
                      <Field label="Chức danh / Vị trí ứng tuyển">
                        <input
                          className={input}
                          value={form.headline}
                          onChange={e => setForm(old => ({ ...old, headline: e.target.value }))}
                          placeholder="VD: Thực tập sinh Frontend / Content Leader"
                        />
                      </Field>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Field label="Số điện thoại">
                          <input
                            className={input}
                            value={profileDraft.phone}
                            onChange={e => setProfileDraft(old => ({ ...old, phone: e.target.value }))}
                          />
                        </Field>
                        <Field label="Ngày sinh">
                          <input
                            type="date"
                            className={input}
                            value={profileDraft.birthDate}
                            onChange={e => setProfileDraft(old => ({ ...old, birthDate: e.target.value }))}
                          />
                        </Field>
                      </div>
                      <Field label="Địa chỉ">
                        <input
                          className={input}
                          value={attributes.address || ''}
                          onChange={e => setAttributes(a => ({ ...a, address: e.target.value }))}
                        />
                      </Field>
                      <Field label="Website / Mạng xã hội">
                        <input
                          className={input}
                          value={attributes.website || ''}
                          onChange={e => setAttributes(a => ({ ...a, website: e.target.value }))}
                        />
                      </Field>
                    </div>

                    <ProfileSectionsEditor compact attributes={attributes} onChange={setAttributes} />

                    {/* Thành tích đưa vào CV */}
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400">
                          Thành tích từ kho ({form.selectedAchievementIds?.length || 0})
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="search"
                          className={input}
                          placeholder="Tìm thành tích..."
                          value={achievementQuery}
                          onChange={e => setAchievementQuery(e.target.value)}
                        />
                        <select
                          className={input}
                          value={achievementType}
                          onChange={e => setAchievementType(e.target.value)}
                        >
                          <option value="">Tất cả loại</option>
                          {achievementTypes.map(t => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                      <Load state={achievements}>
                        {!achievementRows.length ? (
                          <Empty>Chưa có thành tích trong kho để chọn.</Empty>
                        ) : (
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {matchingAchievements.map(item => {
                              const isSelected = form.selectedAchievementIds.map(String).includes(String(item.id));
                              return (
                                <label
                                  key={item.id}
                                  className={`flex items-start gap-2 p-2 rounded-xl border text-xs cursor-pointer ${
                                    isSelected
                                      ? 'bg-blue-50/50 border-blue-300 text-brand-700 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-200'
                                      : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    className="mt-0.5 rounded text-brand-600"
                                    checked={isSelected}
                                    onChange={e =>
                                      setForm(f => ({
                                        ...f,
                                        selectedAchievementIds: e.target.checked
                                          ? [...f.selectedAchievementIds, item.id]
                                          : f.selectedAchievementIds.filter(id => String(id) !== String(item.id)),
                                      }))
                                    }
                                  />
                                  <div className="min-w-0 flex-1">
                                    <strong className="block break-words font-semibold">{item.title}</strong>
                                    <span className="text-[10px] text-slate-400">
                                      {[item.typeName, item.recognitionYear || String(item.achievedAt).slice(0, 4)]
                                        .filter(Boolean)
                                        .join(' · ')}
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
                )}
              </div>
            </aside>
          )}

          {/* Canvas Preview Toàn Trang */}
          <div
            ref={canvasRef}
            data-tour="cv-preview"
            className={`cv-canvas-scroll flex-1 overflow-auto bg-slate-200/80 dark:bg-slate-950/80 p-3 sm:p-8 print:bg-white print:p-0 print:overflow-visible ${
              fullscreen ? '' : 'min-h-[460px] lg:min-h-[700px] lg:max-h-[calc(100vh-190px)]'
            }`}
          >
            <div
              className="mx-auto print:!w-auto print:!h-auto"
              style={{
                width: `${Math.round(794 * effectiveZoom)}px`,
                height: `${Math.round(sheetHeight * effectiveZoom)}px`,
              }}
            >
              <div
                ref={sheetRef}
                className="cv-canvas-scale origin-top-left transition-transform duration-150 print:!transform-none"
                style={{ width: '794px', transform: `scale(${effectiveZoom})` }}
              >
                <CvDocument
                  fullName={profileDraft.fullName || user?.fullName || 'Họ và tên'}
                  headline={form.headline || profileDraft.headline || 'Chức danh / Vị trí ứng tuyển'}
                  bio={attributes.objective || form.bio}
                  templateId={form.templateId}
                  customTemplateConfig={activeCustomConfig}
                  email={form.showEmail ? user?.email : ''}
                  phone={form.showPhone ? profileDraft.phone : ''}
                  birthDate={form.showBirthDate ? profileDraft.birthDate : ''}
                  address={form.showAddress ? attributes.address : ''}
                  website={form.showWebsite ? attributes.website : ''}
                  avatarStorageKey={profileDraft.avatarStorageKey}
                  showAvatar={form.showAvatar}
                  profileAttributes={attributes}
                  achievements={chosenAchievements}
                  layout={currentLayout}
                  editable
                  onLayoutChange={nextLayout => setForm(old => ({ ...old, layout: nextLayout }))}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Tạo mẫu CV từ Ảnh / PDF (AI) */}
      <CustomTemplateModal
        open={showCustomModal}
        onClose={() => setShowCustomModal(false)}
        onCreated={created => {
          if (created?.id) {
            setCustomTemplates(prev => [created, ...prev]);
            handleSelectTemplate(created.id, created.config);
            pushToast({ type: 'success', title: `Đã tạo và áp dụng mẫu "${created.name}".` });
          }
        }}
      />

      {/* Modal Cấu hình chia sẻ & Link công khai */}
      <Modal open={showShareModal} onClose={() => setShowShareModal(false)} title="Chia sẻ & Hiển thị CV công khai">
        <div className="space-y-4">
          <Field label="Đường link CV của bạn (URL chia sẻ)">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-mono bg-slate-100 dark:bg-slate-800 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
                {window.location.origin}/cv/
              </span>
              <input
                className={input}
                placeholder="nguyen-van-a (để trống sẽ tạo tự động)"
                value={form.slug || ''}
                onChange={e => setForm(old => ({ ...old, slug: e.target.value }))}
              />
            </div>
          </Field>

          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-blue-400">
              Quyền riêng tư trên link công khai
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                ['isPublic', 'Công khai CV'],
                ['showAvatar', 'Hiện ảnh đại diện'],
                ['showEmail', 'Hiện Email'],
                ['showPhone', 'Hiện Số điện thoại'],
                ['showBirthDate', 'Hiện Ngày sinh'],
                ['showAddress', 'Hiện Địa chỉ'],
                ['showWebsite', 'Hiện Website'],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <input
                    type="checkbox"
                    className="rounded text-brand-600"
                    checked={!!form[key]}
                    onChange={e => setForm(old => ({ ...old, [key]: e.target.checked }))}
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {publicCvUrl && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button type="button" onClick={copyCvLink} className={secondary + ' text-xs'}>
                {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                <span>{copied ? 'Đã sao chép!' : 'Sao chép link'}</span>
              </button>
              <button type="button" onClick={() => setShowQr(true)} className={secondary + ' text-xs'}>
                <QrCode size={14} /> <span>Mã QR</span>
              </button>
              <a href={publicCvUrl} target="_blank" rel="noreferrer" className={secondary + ' text-xs'}>
                <ExternalLink size={14} /> <span>Mở trang công khai</span>
              </a>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" className={secondary} onClick={() => setShowShareModal(false)}>
              Đóng
            </button>
            <button
              type="button"
              className={button}
              disabled={saving}
              onClick={() => {
                setShowShareModal(false);
                handleSaveClick();
              }}
            >
              {saving ? 'Đang lưu…' : 'Lưu & Áp dụng'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={confirmVisibility}
        title={form.isPublic ? 'Công khai CV' : 'Ẩn CV công khai'}
        onClose={() => {
          if (!saving) setConfirmVisibility(false);
        }}
      >
        <div className="space-y-4">
          <p>
            {form.isPublic
              ? 'Người có liên kết sẽ xem được CV và các thành tích bạn đã chọn.'
              : 'Liên kết công khai sẽ ngừng hiển thị CV.'}
          </p>
          {form.isPublic && (
            <p className="vault-meta">
              Thông tin liên hệ hiển thị:{' '}
              {[form.showEmail && 'email', form.showPhone && 'số điện thoại'].filter(Boolean).join(', ') ||
                'ẩn email & số điện thoại'}
              .
            </p>
          )}
          <ErrorMessage error={error} />
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={secondary} disabled={saving} onClick={() => setConfirmVisibility(false)}>
              Hủy
            </button>
            <button type="button" className={button} disabled={saving} onClick={saveAll}>
              {saving ? 'Đang lưu…' : form.isPublic ? 'Công khai' : 'Ẩn CV'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Mã QR CV */}
      <Modal open={showQr && !!publicCvUrl} onClose={() => setShowQr(false)} title="Mã QR của CV công khai">
        <div className="flex flex-col items-center justify-center p-4 space-y-4 text-center">
          <div className="p-4 bg-white rounded-2xl shadow-md border border-slate-200">
            {qr?.url === publicCvUrl && qr.src ? (
              <img src={qr.src} alt="Mã QR dẫn tới CV công khai" className="h-48 w-48" />
            ) : (
              <p role="status" className="text-sm text-slate-700">
                {qr?.url === publicCvUrl && qr.error ? 'Không tạo được mã QR. Dùng liên kết bên dưới.' : 'Đang tạo mã QR…'}
              </p>
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Quét để xem CV trên điện thoại</p>
            <p className="text-xs text-slate-400 font-mono mt-1 break-all max-w-sm px-2 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg">
              {publicCvUrl}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" className={secondary} onClick={copyCvLink}>
              {copied ? 'Đã sao chép' : 'Sao chép link'}
            </button>
            {qr?.src && (
              <a href={qr.src} download={`qr-cv-${publishedCv?.slug || 'public'}.png`} className={button}>
                <FileDown size={14} /> Tải ảnh QR
              </a>
            )}
          </div>
        </div>
      </Modal>
    </Wrapper>
  );
}
