import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export async function prepareTemplateImageFile(file) {
  if (!file) throw new Error('Vui lòng chọn tệp ảnh hoặc PDF mẫu CV.');

  const name = String(file.name || '').toLowerCase();
  const isPdf = file.type === 'application/pdf' || name.endsWith('.pdf');
  const isImage = ['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
    || /\.(png|jpg|jpeg|webp)$/i.test(name);

  if (isImage) {
    return { imageFile: file, previewUrl: URL.createObjectURL(file) };
  }

  if (!isPdf) {
    throw new Error('Chỉ hỗ trợ ảnh PNG, JPG, WEBP hoặc tệp PDF.');
  }

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const page = await pdf.getPage(1);

  const baseViewport = page.getViewport({ scale: 1 });
  const targetWidth = Math.min(1200, Math.max(800, baseViewport.width));
  const scale = targetWidth / baseViewport.width;
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không thể khởi tạo canvas để đọc trang PDF.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Không thể chuyển PDF sang ảnh PNG.'))), 'image/png', 0.92);
  });

  const imageFile = new File([blob], 'cv-template.png', { type: 'image/png' });
  const previewUrl = URL.createObjectURL(blob);
  return { imageFile, previewUrl };
}
