import React, { useEffect, useRef, useState } from 'react';
import { LayoutTemplate, Loader2, RefreshCw, Sparkles, Upload, Wand2 } from 'lucide-react';
import Modal from '../common/VaultDialog';
import { Field } from '../common/VaultPrimitives';
import { button, input, secondary } from '../common/vaultStyles';
import { api } from '../../services/vaultApi';
import { prepareTemplateImageFile } from '../../utils/pdfToImage';
import { DEFAULT_CUSTOM_CONFIG, normalizeCustomConfig } from './cvTemplates';

export default function CustomTemplateModal({ open, onClose, onCreated }) {
  const fileRef = useRef(null);
  const [mode, setMode] = useState('standard');
  const [name, setName] = useState('Mẫu CV của tôi');
  const [config, setConfig] = useState(() => normalizeCustomConfig(DEFAULT_CUSTOM_CONFIG));
  const [htmlCode, setHtmlCode] = useState('');
  const [cssCode, setCssCode] = useState('');

  const [lastImageFile, setLastImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!open) {
      setMode('standard');
      setName('Mẫu CV của tôi');
      setConfig(normalizeCustomConfig(DEFAULT_CUSTOM_CONFIG));
      setHtmlCode('');
      setCssCode('');
      setLastImageFile(null);
      setPreviewUrl('');
      setNotice('');
      setError('');
    }
  }, [open]);

  async function runAnalyze(imageFile, targetMode) {
    setError('');
    setNotice('');
    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('file', imageFile);
      formData.append('mode', targetMode);
      const res = await api('/cv/templates/analyze', 'POST', formData);
      if (res?.data?.suggestedName) setName(res.data.suggestedName);
      if (targetMode === 'html') {
        setHtmlCode(res?.data?.html || '');
        setCssCode(res?.data?.css || '');
      } else if (res?.data?.config) {
        setConfig(normalizeCustomConfig(res.data.config));
      }
      setNotice(res?.message || 'Đã đọc xong thiết kế từ mẫu của bạn.');
    } catch (err) {
      setError(err?.message || 'Không thể phân tích tệp mẫu CV.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleFileSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setNotice('');
    try {
      const { imageFile, previewUrl: nextPreview } = await prepareTemplateImageFile(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(nextPreview);
      setLastImageFile(imageFile);
      await runAnalyze(imageFile, mode);
    } catch (err) {
      setError(err?.message || 'Không thể đọc tệp mẫu CV.');
    }
  }

  async function handleModeChange(nextMode) {
    setMode(nextMode);
    if (lastImageFile) {
      await runAnalyze(lastImageFile, nextMode);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    if (saving || !name.trim()) return;
    setError('');
    setSaving(true);
    try {
      const payload = mode === 'html'
        ? { name: name.trim(), mode: 'html', config: { mode: 'html', html: htmlCode, css: cssCode } }
        : { name: name.trim(), mode: 'standard', config };
      const created = await api('/cv/templates', 'POST', payload);
      onCreated?.(created);
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Không thể lưu mẫu CV.');
    } finally {
      setSaving(false);
    }
  }

  const patch = (key, value) => setConfig(old => normalizeCustomConfig({ ...old, [key]: value }));

  return (
    <Modal open={open} onClose={onClose} title="Tạo mẫu CV từ Ảnh hoặc PDF">
      <form onSubmit={handleSave} className="space-y-4">
        {/* Chọn 1 trong 2 kiểu tạo mẫu */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={analyzing}
            onClick={() => handleModeChange('standard')}
            className={`p-3 rounded-xl border text-left transition-all ${
              mode === 'standard'
                ? 'border-brand-600 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-brand-600'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
              <LayoutTemplate size={14} className="text-brand-600" />
              <span>Tùy biến &amp; Kéo thả</span>
            </div>
            <p className="text-[10.5px] text-slate-500 mt-1 leading-snug">
              Lấy màu sắc &amp; bố cục gần nhất · Tự do kéo thả đổi cột, chỉnh màu, chữ và xuất PDF chuẩn.
            </p>
          </button>

          <button
            type="button"
            disabled={analyzing}
            onClick={() => handleModeChange('html')}
            className={`p-3 rounded-xl border text-left transition-all ${
              mode === 'html'
                ? 'border-brand-600 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-brand-600'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
              <Wand2 size={14} className="text-violet-600" />
              <span>Giống ảnh mẫu nhất (Thử nghiệm)</span>
            </div>
            <p className="text-[10.5px] text-slate-500 mt-1 leading-snug">
              AI tự dựng lại hình khối, đường nét sát với ảnh gốc nhất rồi tự điền thông tin của bạn vào.
            </p>
          </button>
        </div>

        {/* Khu vực tải ảnh / PDF */}
        <div className="rounded-xl border border-dashed border-brand-400/70 bg-blue-50/40 dark:bg-blue-950/20 p-4 text-center space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
            className="hidden"
            onChange={handleFileSelect}
          />
          {previewUrl ? (
            <div className="flex items-center gap-3 text-left">
              <img src={previewUrl} alt="Ảnh mẫu CV tải lên" className="h-24 w-18 object-cover rounded-lg border border-slate-200 shrink-0 bg-white" />
              <div className="flex-1 min-w-0 space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {analyzing ? 'Đang đọc thiết kế từ mẫu của bạn…' : 'Đã nhận diện xong mẫu CV'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => fileRef.current?.click()}
                    className="soft-btn-secondary inline-flex items-center gap-1 text-xs px-2.5 py-1"
                  >
                    <Upload size={12} /> Chọn tệp khác
                  </button>
                  {lastImageFile && (
                    <button
                      type="button"
                      disabled={analyzing}
                      onClick={() => runAnalyze(lastImageFile, mode)}
                      className="soft-btn-secondary inline-flex items-center gap-1 text-xs px-2.5 py-1"
                    >
                      {analyzing ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                      <span>Tạo lại</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="mx-auto h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/50 text-brand-600 dark:text-blue-300 flex items-center justify-center">
                {analyzing ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Chọn <strong>Ảnh (PNG, JPG)</strong> hoặc <strong>file PDF</strong> mẫu CV bạn thích để hệ thống tạo mẫu tương tự.
              </p>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => fileRef.current?.click()}
                className="soft-btn-secondary inline-flex items-center gap-1.5 text-xs px-3.5 py-1.5"
              >
                {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                <span>{analyzing ? 'Đang xử lý mẫu…' : 'Chọn Ảnh hoặc PDF mẫu'}</span>
              </button>
            </>
          )}
        </div>

        {notice && (
          <p className="text-xs p-2.5 rounded-xl bg-blue-50 text-brand-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-200 dark:border-blue-800">
            {notice}
          </p>
        )}
        {error && (
          <p className="text-xs p-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
            {error}
          </p>
        )}

        <Field label="Đặt tên cho mẫu CV này">
          <input required className={input} value={name} onChange={e => setName(e.target.value)} placeholder="VD: Xanh Navy Hiện đại" />
        </Field>

        {mode === 'standard' ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Kiểu bố cục">
                <select className={input} value={config.layoutVariant} onChange={e => patch('layoutVariant', e.target.value)}>
                  <option value="classic">Bố cục chuẩn (1 hoặc 2 cột)</option>
                  <option value="contact-bar">Dải liên hệ ngang ở giữa</option>
                  <option value="floating-card">Cột trái bo góc nổi</option>
                  <option value="centered-split">Căn giữa trên cùng + 2 cột</option>
                </select>
              </Field>
              <Field label="Tỉ lệ 2 cột">
                <select className={input} disabled={config.columns === 1} value={config.columnRatio} onChange={e => patch('columnRatio', e.target.value)}>
                  <option value="35-65">Trái nhỏ – Phải lớn (35/65)</option>
                  <option value="50-50">2 cột bằng nhau (50/50)</option>
                  <option value="65-35">Trái lớn – Phải nhỏ (65/35)</option>
                </select>
              </Field>
              <Field label="Kiểu hiển thị kinh nghiệm">
                <select className={input} value={config.experienceStyle} onChange={e => patch('experienceStyle', e.target.value)}>
                  <option value="standard">Cơ bản</option>
                  <option value="timeline-solid">Dòng thời gian nét liền</option>
                  <option value="timeline-badge">Nhãn năm kèm đường nét đứt</option>
                </select>
              </Field>
              <Field label="Số cột">
                <select className={input} value={config.columns} onChange={e => patch('columns', Number(e.target.value))}>
                  <option value={2}>2 cột</option>
                  <option value={1}>1 cột</option>
                </select>
              </Field>
              <Field label="Vị trí cột phụ">
                <select className={input} disabled={config.columns === 1 || config.layoutVariant !== 'classic'} value={config.sidebarPosition} onChange={e => patch('sidebarPosition', e.target.value)}>
                  <option value="left">Bên trái</option>
                  <option value="right">Bên phải</option>
                </select>
              </Field>
              <Field label="Vị trí tên &amp; chức danh">
                <select className={input} value={config.headerStyle} onChange={e => patch('headerStyle', e.target.value)}>
                  <option value="sidebar">Ở cột phụ</option>
                  <option value="split">Ở cột chính</option>
                  <option value="banner">Dải màu trên cùng</option>
                </select>
              </Field>
              <Field label="Kiểu tiêu đề mục">
                <select className={input} value={config.headingStyle} onChange={e => patch('headingStyle', e.target.value)}>
                  <option value="underline">Gạch chân</option>
                  <option value="pill">Bo tròn viên thuốc</option>
                  <option value="ribbon">Ruy-băng nổi bật</option>
                  <option value="left-bar">Thanh dọc bên trái</option>
                  <option value="clean">Chữ tối giản</option>
                </select>
              </Field>
              <Field label="Khung ảnh đại diện">
                <select className={input} value={config.avatarShape} onChange={e => patch('avatarShape', e.target.value)}>
                  <option value="circle">Hình tròn</option>
                  <option value="rounded">Bo góc mềm</option>
                  <option value="rect">Chữ nhật</option>
                  <option value="oval">Hình bầu dục</option>
                </select>
              </Field>
              <Field label="Hiển thị kỹ năng">
                <select className={input} value={config.skillStyle} onChange={e => patch('skillStyle', e.target.value)}>
                  <option value="bullets">Danh sách dấu chấm</option>
                  <option value="bars">Thanh mức độ (%)</option>
                  <option value="stars">Đánh giá sao</option>
                  <option value="tags">Dạng thẻ bo tròn</option>
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Field label="Màu nhấn">
                <input type="color" className="h-10 w-full rounded-xl border border-slate-200 cursor-pointer p-1 bg-white" value={config.accentColor} onChange={e => patch('accentColor', e.target.value)} />
              </Field>
              <Field label="Màu cột phụ / Dải">
                <input type="color" className="h-10 w-full rounded-xl border border-slate-200 cursor-pointer p-1 bg-white" value={config.sidebarBg} onChange={e => patch('sidebarBg', e.target.value)} />
              </Field>
              <Field label="Màu nền trang">
                <input type="color" className="h-10 w-full rounded-xl border border-slate-200 cursor-pointer p-1 bg-white" value={config.pageBg} onChange={e => patch('pageBg', e.target.value)} />
              </Field>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded text-brand-600"
                  checked={!!config.sidebarDark}
                  onChange={e => patch('sidebarDark', e.target.checked)}
                />
                <span>Chữ trắng trên cột phụ (khi nền tối)</span>
              </label>
              <select className={`${input} w-36`} value={config.fontFamily} onChange={e => patch('fontFamily', e.target.value)}>
                <option value="sans">Kiểu chữ hiện đại</option>
                <option value="serif">Kiểu chữ có chân</option>
              </select>
            </div>
          </>
        ) : (
          <div className="rounded-xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 p-3 text-xs text-violet-800 dark:text-violet-200">
            {htmlCode
              ? 'Mẫu đã được dựng xong theo thiết kế gốc. Nhấn "Lưu & Áp dụng mẫu" bên dưới để xem ngay trên trang CV với thông tin của bạn.'
              : 'Hãy chọn ảnh hoặc file PDF mẫu ở trên để hệ thống tự động dựng lại thiết kế.'}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" className={secondary} onClick={onClose}>Hủy</button>
          <button
            type="submit"
            className={button}
            disabled={saving || analyzing || (mode === 'html' && !htmlCode.trim())}
          >
            {saving ? 'Đang lưu…' : 'Lưu & Áp dụng mẫu'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
