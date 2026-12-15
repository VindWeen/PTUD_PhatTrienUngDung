import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { validateFile } from '../backend/src/modules/files.js';

const execFileAsync = promisify(execFile);
const Zip = createRequire(new URL('../backend/package.json', import.meta.url))('pizzip');

const OUT_DIR = path.resolve('Demo_Files/01_HoSo_DaDinhDang_TaTranVinhQuang');
const TMP_DIR = path.resolve('tmp/demo_gen');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OWNER = 'Tạ Trần Vinh Quang';
const UNIT = 'Khoa Công nghệ thông tin – Trường Đại học Lạc Hồng';

await fs.mkdir(OUT_DIR, { recursive: true });
await fs.mkdir(TMP_DIR, { recursive: true });

function xmlEsc(s) {
  return String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

async function createDocx(filename, { orgTop, orgSub, docNo, dateText, docType, title, paragraphs, signerTitle, signerName }) {
  const lines = [
    'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
    'Độc lập – Tự do – Hạnh phúc',
    '----------------------------------',
    `${orgTop} — ${orgSub}`,
    `Số: ${docNo} | Đồng Nai, ${dateText}`,
    '',
    docType.toUpperCase(),
    title,
    '',
    ...paragraphs,
    '',
    `${signerTitle}`,
    `(Đã ký và đóng dấu)`,
    signerName,
  ];
  const bodyXml = lines
    .map((line, i) => `<w:p><w:r>${i <= 1 || i === 6 || i === 7 ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${xmlEsc(line)}</w:t></w:r></w:p>`)
    .join('');

  const zip = new Zip();
  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${bodyXml}</w:body></w:document>`);
  const buf = zip.generate({ type: 'nodebuffer' });
  const target = path.join(OUT_DIR, filename);
  await fs.writeFile(target, buf);
  return target;
}

async function htmlToPdf(filename, html) {
  const htmlPath = path.join(TMP_DIR, filename + '.html');
  const outPath = path.join(OUT_DIR, filename);
  await fs.writeFile(htmlPath, html, 'utf8');
  await execFileAsync(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--print-to-pdf-no-header',
    `--print-to-pdf=${outPath}`,
    `file:///${htmlPath.replace(/\\/g, '/')}`,
  ]);
  return outPath;
}

async function htmlToImage(filename, html, asJpg = false) {
  const htmlPath = path.join(TMP_DIR, filename + '.html');
  const pngTmp = path.join(TMP_DIR, filename + '.png');
  const outPath = path.join(OUT_DIR, filename);
  await fs.writeFile(htmlPath, html, 'utf8');
  await execFileAsync(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1200,850',
    `--screenshot=${asJpg ? pngTmp : outPath}`,
    `file:///${htmlPath.replace(/\\/g, '/')}`,
  ]);
  if (asJpg) {
    await execFileAsync('python', [
      '-c',
      `from PIL import Image; Image.open(r'${pngTmp}').convert('RGB').save(r'${outPath}', 'JPEG', quality=92)`,
    ]);
  }
  return outPath;
}

function decisionHtml({ orgName, docNo, dateStr, heading, subHeading, articles, signerTitle, signerName }) {
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><style>
    @page { size: A4; margin: 22mm 20mm; }
    body { font-family: "Times New Roman", serif; color: #111; line-height: 1.55; font-size: 13.5pt; }
    .hdr { display: flex; justify-content: space-between; text-align: center; margin-bottom: 18px; }
    .hdr > div { width: 48%; }
    .bold { font-weight: 700; }
    .title { text-align: center; margin: 18px 0 14px; }
    .title h1 { font-size: 16pt; margin: 0 0 6px; letter-spacing: 0.5px; }
    .title p { margin: 0; font-weight: 700; font-size: 13.5pt; }
    .art { margin: 10px 0; text-align: justify; }
    .sign { margin-top: 32px; display: flex; justify-content: flex-end; }
    .sign-box { width: 48%; text-align: center; }
    .stamp { display: inline-block; margin: 10px 0; padding: 6px 14px; border: 2px solid #b91c1c; color: #b91c1c; font-weight: 700; font-size: 10pt; border-radius: 6px; }
  </style></head><body>
    <div class="hdr">
      <div><div class="bold">${orgName.toUpperCase()}</div><div style="font-size:12pt">Số: ${docNo}</div></div>
      <div><div class="bold">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div><div class="bold" style="font-size:12pt">Độc lập – Tự do – Hạnh phúc</div><div style="font-style:italic;font-size:12pt;margin-top:4px">Đồng Nai, ${dateStr}</div></div>
    </div>
    <div class="title"><h1>${heading}</h1><p>${subHeading}</p></div>
    ${articles.map(a => `<div class="art">${a}</div>`).join('')}
    <div class="sign"><div class="sign-box"><div class="bold">${signerTitle}</div><div class="stamp">ĐÃ KÝ &amp; ĐÓNG DẤU</div><div class="bold">${signerName}</div></div></div>
  </body></html>`;
}

function certificateHtml({ borderColor, accentColor, issuerTop, certType, recipient, unit, citation, docNo, dateStr, signerTitle, signerName }) {
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { width: 1200px; height: 850px; background: #fffdf7; font-family: "Times New Roman", serif; display: flex; align-items: center; justify-content: center; padding: 28px; }
    .frame { width: 100%; height: 100%; border: 10px double ${borderColor}; padding: 36px 56px; position: relative; background: radial-gradient(circle at center, #ffffff 0%, #fffaf0 100%); display: flex; flex-direction: column; justify-content: space-between; text-align: center; }
    .top { font-size: 18px; font-weight: 700; color: #1e293b; letter-spacing: 0.6px; }
    .sub { font-size: 16px; font-weight: 700; color: #334155; margin-top: 4px; }
    .issuer { font-size: 22px; font-weight: 700; color: ${accentColor}; margin-top: 16px; }
    .cert-title { font-size: 54px; font-weight: 900; color: ${borderColor}; letter-spacing: 3px; margin: 12px 0; }
    .grant { font-size: 20px; font-style: italic; color: #475569; }
    .name { font-size: 38px; font-weight: 900; color: #0f2f6b; margin: 8px 0 4px; text-transform: uppercase; }
    .unit { font-size: 20px; color: #334155; margin-bottom: 14px; }
    .reason { font-size: 23px; font-weight: 700; color: #111827; line-height: 1.45; max-width: 920px; margin: 0 auto; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 24px; text-align: left; }
    .meta { font-size: 16px; color: #475569; line-height: 1.6; }
    .sign { text-align: center; min-width: 320px; }
    .seal { display: inline-block; margin: 8px 0; padding: 6px 16px; border: 2px solid #b91c1c; border-radius: 999px; color: #b91c1c; font-weight: 700; font-size: 14px; }
  </style></head><body>
    <div class="frame">
      <div>
        <div class="top">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
        <div class="sub">Độc lập – Tự do – Hạnh phúc</div>
        <div class="issuer">${issuerTop}</div>
      </div>
      <div>
        <div class="cert-title">${certType}</div>
        <div class="grant">Tặng Ông / Bà:</div>
        <div class="name">${recipient}</div>
        <div class="unit">${unit}</div>
        <div class="reason">${citation}</div>
      </div>
      <div class="footer">
        <div class="meta"><div>Quyết định số: <strong>${docNo}</strong></div><div>Ngày ký: <strong>${dateStr}</strong></div></div>
        <div class="sign">
          <div style="font-size:17px;font-weight:700;color:#1e293b">${signerTitle}</div>
          <div class="seal">ĐÃ KÝ &amp; ĐÓNG DẤU</div>
          <div style="font-size:19px;font-weight:700;color:#0f2f6b">${signerName}</div>
        </div>
      </div>
    </div>
  </body></html>`;
}

// 4 PDFs
await htmlToPdf('01_QD_LaoDongTienTien_2026.pdf', decisionHtml({
  orgName: 'Trường Đại học Lạc Hồng',
  docNo: '412/QĐ-ĐHLH',
  dateStr: 'ngày 25 tháng 06 năm 2026',
  heading: 'QUYẾT ĐỊNH',
  subHeading: 'Về việc công nhận danh hiệu Lao động tiên tiến năm học 2025 – 2026',
  articles: [
    '<strong>HIỆU TRƯỞNG TRƯỜNG ĐẠI HỌC LẠC HỒNG</strong>',
    'Căn cứ Luật Thi đua, khen thưởng số 06/2022/QH15 và đề nghị của Hội đồng Thi đua – Khen thưởng Nhà trường;',
    `<strong>Điều 1.</strong> Công nhận danh hiệu <strong>Lao động tiên tiến năm học 2025 – 2026</strong> đối với Ông <strong>${OWNER}</strong>, Giảng viên ${UNIT}.`,
    '<strong>Điều 2.</strong> Quyết định có hiệu lực kể từ ngày 25/06/2026. Cá nhân có tên tại Điều 1 được hưởng đầy đủ quyền lợi theo quy định hiện hành.',
  ],
  signerTitle: 'HIỆU TRƯỞNG',
  signerName: 'Đại diện Lãnh đạo Nhà trường (Mẫu demo)',
}));

await htmlToPdf('02_QD_HoanThanhXuatSacNhiemVu_2026.pdf', decisionHtml({
  orgName: 'Trường Đại học Lạc Hồng',
  docNo: '398/QĐ-ĐHLH',
  dateStr: 'ngày 20 tháng 06 năm 2026',
  heading: 'QUYẾT ĐỊNH',
  subHeading: 'Về việc xếp loại chất lượng viên chức, giảng viên năm học 2025 – 2026',
  articles: [
    '<strong>HIỆU TRƯỞNG TRƯỜNG ĐẠI HỌC LẠC HỒNG</strong>',
    'Căn cứ kết quả đánh giá nhiệm vụ giảng dạy, nghiên cứu khoa học và phục vụ cộng đồng năm học 2025 – 2026;',
    `<strong>Điều 1.</strong> Xếp loại <strong>Hoàn thành xuất sắc nhiệm vụ năm học 2025 – 2026</strong> đối với Ông <strong>${OWNER}</strong>, Giảng viên ${UNIT}.`,
    '<strong>Điều 2.</strong> Kết quả xếp loại là căn cứ xét tặng danh hiệu Chiến sĩ thi đua cơ sở và khen thưởng năm 2026.',
  ],
  signerTitle: 'HIỆU TRƯỞNG',
  signerName: 'Đại diện Lãnh đạo Nhà trường (Mẫu demo)',
}));

await htmlToPdf('03_QD_CongNhanSangKien_CapCoSo_2026.pdf', decisionHtml({
  orgName: 'Trường Đại học Lạc Hồng',
  docNo: '256/QĐ-ĐHLH',
  dateStr: 'ngày 15 tháng 05 năm 2026',
  heading: 'QUYẾT ĐỊNH',
  subHeading: 'Về việc công nhận sáng kiến có hiệu quả áp dụng cấp cơ sở năm 2026',
  articles: [
    '<strong>HIỆU TRƯỞNG TRƯỜNG ĐẠI HỌC LẠC HỒNG</strong>',
    'Căn cứ biên bản họp Hội đồng Sáng kiến Trường Đại học Lạc Hồng và Thông tư 25/2026/TT-BNV;',
    `<strong>Điều 1.</strong> Công nhận sáng kiến <strong>"Xây dựng hệ thống quản lý hồ sơ thành tích số và đối chiếu quy chế tự động LHU Vault"</strong> của tác giả <strong>${OWNER}</strong> (${UNIT}) đạt hiệu quả áp dụng và có khả năng nhân rộng ở <strong>phạm vi cấp Cơ sở</strong>.`,
    '<strong>Điều 2.</strong> Quyết định này là văn bản công nhận chính thức phục vụ công tác thi đua, khen thưởng năm 2026.',
  ],
  signerTitle: 'HIỆU TRƯỞNG',
  signerName: 'Đại diện Lãnh đạo Nhà trường (Mẫu demo)',
}));

await htmlToPdf('04_BaiBao_HoiNghiQuocTe_IEEE_2026.pdf', `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><style>
  @page { size: A4; margin: 22mm 20mm; }
  body { font-family: "Times New Roman", serif; color: #111; line-height: 1.5; font-size: 12.5pt; }
  .conf { text-align: center; font-size: 11pt; color: #334155; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px; margin-bottom: 18px; }
  h1 { text-align: center; font-size: 17pt; margin: 0 0 12px; color: #0f2f6b; }
  .authors { text-align: center; font-size: 12pt; margin-bottom: 18px; }
  .meta { background: #f8fafc; border: 1px solid #cbd5e1; padding: 12px 16px; border-radius: 6px; margin-bottom: 18px; font-size: 11.5pt; }
  h2 { font-size: 13pt; text-transform: uppercase; margin: 14px 0 6px; }
  p { text-align: justify; margin: 6px 0; }
</style></head><body>
  <div class="conf"><strong>2026 IEEE-RIVF International Conference on Computing and Communication Technologies (RIVF 2026)</strong><br/>Published Date: 18/04/2026 • ISBN: 979-8-3503-9921-4 • DOI: 10.1109/RIVF2026.1045821</div>
  <h1>Hybrid Grounded Multimodal Extraction and Deterministic Rule Engine for Academic Achievement Verification</h1>
  <div class="authors"><strong>${OWNER}</strong>* (First Author — Tác giả chính, đóng góp 60%), Võ Nhạc Phước (Co-author, 40%)<br/><em>Faculty of Information Technology, Lac Hong University (Trường Đại học Lạc Hồng), Dong Nai, Vietnam</em></div>
  <div class="meta"><strong>Thông tin công bố khoa học:</strong> Bài báo khoa học quốc tế thuộc danh mục IEEE Xplore / Scopus • Đơn vị tổ chức: Hội nghị Quốc tế IEEE RIVF 2026 • Ngày công bố: <strong>18/04/2026</strong> • Vai trò: <strong>Tác giả chính (60%)</strong>.</div>
  <h2>Abstract</h2>
  <p>This paper presents LHU Vault, a two-layer hybrid architecture combining multimodal document extraction with a deterministic compliance rule engine for university award verification. Grounded quote verification eliminates hallucinated criteria while SHA-256 deduplication guarantees zero duplicate evidence storage.</p>
  <h2>I. Introduction</h2>
  <p>Academic award dossiers for lecturers and students require aggregating multi-year certificates across heterogeneous formats including scanned images, administrative PDFs, and Word records...</p>
</body></html>`);

// 3 DOCXs
await createDocx('05_BienBan_NghiemThu_DeTaiKHCN_CapTinh_2026.docx', {
  orgTop: 'SỞ KHOA HỌC VÀ CÔNG NGHỆ TỈNH ĐỒNG NAI',
  orgSub: 'HỘI ĐỒNG TƯ VẤN ĐÁNH GIÁ NGHIỆM THU',
  docNo: '189/QĐ-SKHCN',
  dateText: 'ngày 28 tháng 05 năm 2026',
  docType: 'BIÊN BẢN NGHIỆM THU ĐỀ TÀI KH&CN CẤP TỈNH',
  title: 'Đề tài: Ứng dụng Trí tuệ nhân tạo hỗ trợ số hóa và xét duyệt hồ sơ thi đua khen thưởng tại các cơ sở giáo dục đại học',
  paragraphs: [
    `Chủ nhiệm đề tài: Ông ${OWNER} (Vai trò: Chủ nhiệm đề tài — CHU_NHIEM), Giảng viên ${UNIT}.`,
    'Cơ quan quản lý và công nhận: Sở Khoa học và Công nghệ tỉnh Đồng Nai (Phạm vi công nhận: Cấp Tỉnh — PROVINCE).',
    'Ngày nghiệm thu: 28/05/2026. Số quyết định công nhận kết quả nghiệm thu: 189/QĐ-SKHCN.',
    'Kết quả đánh giá của Hội đồng: Đạt loại Xuất sắc (92/100 điểm), đã có văn bản công nhận kết quả nghiệm thu và đưa vào triển khai thực tế.',
  ],
  signerTitle: 'CHỦ TỊCH HỘI ĐỒNG NGHIỆM THU',
  signerName: 'PGS.TS. Nguyễn Văn Hùng',
});

await createDocx('06_GiayXacNhan_ApDung_SangKien_2026.docx', {
  orgTop: 'TRƯỜNG ĐẠI HỌC LẠC HỒNG',
  orgSub: 'KHOA CÔNG NGHỆ THÔNG TIN',
  docNo: '88/GXN-CNTT',
  dateText: 'ngày 05 tháng 06 năm 2026',
  docType: 'GIẤY XÁC NHẬN ÁP DỤNG SÁNG KIẾN',
  title: 'Xác nhận triển khai áp dụng sáng kiến LHU Vault vào quản lý hồ sơ thi đua',
  paragraphs: [
    `Khoa Công nghệ thông tin – Trường Đại học Lạc Hồng xác nhận Ông ${OWNER}, Giảng viên Khoa Công nghệ thông tin, đã triển khai áp dụng thực tế sáng kiến "Hệ thống quản lý hồ sơ thành tích số LHU Vault" trong năm học 2025 – 2026.`,
    'Ngày xác nhận: 05/06/2026. Số văn bản: 88/GXN-CNTT.',
    'Hiệu quả áp dụng: Rút ngắn hơn 70% thời gian tổng hợp hồ sơ minh chứng và rà soát tiêu chuẩn thi đua cho giảng viên và sinh viên toàn Khoa.',
  ],
  signerTitle: 'TRƯỞNG KHOA CÔNG NGHỆ THÔNG TIN',
  signerName: 'TS. Nguyễn Minh Sơn',
});

await createDocx('07_XacNhan_HuongDan_SV_NCKH_2026.docx', {
  orgTop: 'TRƯỜNG ĐẠI HỌC LẠC HỒNG',
  orgSub: 'PHÒNG KHOA HỌC CÔNG NGHỆ',
  docNo: '145/GXN-NCKH',
  dateText: 'ngày 10 tháng 05 năm 2026',
  docType: 'GIẤY XÁC NHẬN HƯỚNG DẪN SINH VIÊN NCKH',
  title: 'Xác nhận giảng viên hướng dẫn đề tài sinh viên đạt Giải Nhất NCKH cấp Trường năm 2026',
  paragraphs: [
    `Phòng Khoa học Công nghệ xác nhận Ông ${OWNER} (${UNIT}) là Giảng viên hướng dẫn chính nhóm sinh viên thực hiện đề tài Nghiên cứu Khoa học sinh viên đạt Giải Nhất cấp Trường năm học 2025 – 2026.`,
    'Ngày cấp: 10/05/2026. Số xác nhận: 145/GXN-NCKH. Định mức quy đổi: 120 giờ chuẩn giảng dạy và nghiên cứu khoa học.',
  ],
  signerTitle: 'TRƯỞNG PHÒNG KHOA HỌC CÔNG NGHỆ',
  signerName: 'TS. Trần Quốc Bảo',
});

// 3 PNGs (3 consecutive years of Chiến sĩ thi đua cơ sở: 2024, 2025, 2026)
await htmlToImage('08_GiayKhen_ChienSiThiDuaCoSo_2024.png', certificateHtml({
  borderColor: '#b45309', accentColor: '#0f2f6b',
  issuerTop: 'HIỆU TRƯỞNG TRƯỜNG ĐẠI HỌC LẠC HỒNG',
  certType: 'GIẤY CHỨNG NHẬN',
  recipient: OWNER, unit: UNIT,
  citation: 'Đã đạt danh hiệu CHIẾN SĨ THI ĐUA CƠ SỞ năm học 2023 – 2024',
  docNo: '510/QĐ-ĐHLH', dateStr: '08/07/2024',
  signerTitle: 'HIỆU TRƯỞNG', signerName: 'Đại diện Lãnh đạo Nhà trường (Mẫu demo)',
}), false);

await htmlToImage('09_GiayKhen_ChienSiThiDuaCoSo_2025.png', certificateHtml({
  borderColor: '#b45309', accentColor: '#0f2f6b',
  issuerTop: 'HIỆU TRƯỞNG TRƯỜNG ĐẠI HỌC LẠC HỒNG',
  certType: 'GIẤY CHỨNG NHẬN',
  recipient: OWNER, unit: UNIT,
  citation: 'Đã đạt danh hiệu CHIẾN SĨ THI ĐUA CƠ SỞ năm học 2024 – 2025',
  docNo: '532/QĐ-ĐHLH', dateStr: '12/07/2025',
  signerTitle: 'HIỆU TRƯỞNG', signerName: 'Đại diện Lãnh đạo Nhà trường (Mẫu demo)',
}), false);

await htmlToImage('10_GiayKhen_ChienSiThiDuaCoSo_2026.png', certificateHtml({
  borderColor: '#b45309', accentColor: '#0f2f6b',
  issuerTop: 'HIỆU TRƯỞNG TRƯỜNG ĐẠI HỌC LẠC HỒNG',
  certType: 'GIẤY CHỨNG NHẬN',
  recipient: OWNER, unit: UNIT,
  citation: 'Đã đạt danh hiệu CHIẾN SĨ THI ĐUA CƠ SỞ năm học 2025 – 2026',
  docNo: '548/QĐ-ĐHLH', dateStr: '10/07/2026',
  signerTitle: 'HIỆU TRƯỞNG', signerName: 'Đại diện Lãnh đạo Nhà trường (Mẫu demo)',
}), false);

// 2 JPGs + 1 renamed duplicate JPG
const bkPath = await htmlToImage('11_BangKhen_HoatDongCongDong_CapTinh_2026.jpg', certificateHtml({
  borderColor: '#b91c1c', accentColor: '#991b1b',
  issuerTop: 'CHỦ TỊCH ỦY BAN NHÂN DÂN TỈNH ĐỒNG NAI',
  certType: 'BẰNG KHEN',
  recipient: OWNER, unit: UNIT,
  citation: 'Đã có thành tích xuất sắc trong phong trào hoạt động cộng đồng và chuyển đổi số tỉnh Đồng Nai năm 2026',
  docNo: '205/QĐ-UBND', dateStr: '11/05/2026',
  signerTitle: 'CHỦ TỊCH UBND TỈNH ĐỒNG NAI', signerName: 'Đại diện Lãnh đạo UBND tỉnh (Mẫu demo)',
}), true);

await htmlToImage('12_ChungChi_IELTS_75_2025.jpg', certificateHtml({
  borderColor: '#154696', accentColor: '#154696',
  issuerTop: 'BRITISH COUNCIL — IELTS TEST REPORT FORM',
  certType: 'CHỨNG CHỈ IELTS 7.5',
  recipient: OWNER, unit: 'Candidate ID: LHU-2025-008941',
  citation: 'Overall Band Score: 7.5 (Listening 8.0 • Reading 7.5 • Writing 7.0 • Speaking 7.5) — Chứng chỉ ngoại ngữ tiếng Anh bậc 5/6',
  docNo: '25VN008941', dateStr: '15/11/2025',
  signerTitle: 'TEST CENTRE ADMINISTRATOR', signerName: 'British Council Vietnam',
}), true);

// 13th file: exact byte copy of #11 with a different filename for SHA-256 duplicate demo
await fs.copyFile(bkPath, path.join(OUT_DIR, '13_TEST_TRUNG_LAP_BangKhen_DoiTen.jpg'));

// Write Ground Truth JSON for future empirical AI accuracy benchmarking
const groundTruth = {
  owner: OWNER,
  email: 'fw62262@gmail.com',
  createdAt: new Date().toISOString(),
  files: [
    { file: '01_QD_LaoDongTienTien_2026.pdf', format: 'PDF', expected: { titleContains: 'Lao động tiên tiến', achievedAt: '2026-06-25', issuerContains: 'Lạc Hồng', decisionNumber: '412/QĐ-ĐHLH', kind: 'lao-dong-tien-tien' } },
    { file: '02_QD_HoanThanhXuatSacNhiemVu_2026.pdf', format: 'PDF', expected: { titleContains: 'Hoàn thành xuất sắc', achievedAt: '2026-06-20', issuerContains: 'Lạc Hồng', decisionNumber: '398/QĐ-ĐHLH', kind: 'xuat-sac' } },
    { file: '03_QD_CongNhanSangKien_CapCoSo_2026.pdf', format: 'PDF', expected: { titleContains: 'Sáng kiến', achievedAt: '2026-05-15', issuerContains: 'Lạc Hồng', decisionNumber: '256/QĐ-ĐHLH', kind: 'sang-kien', recognitionScope: 'BASE', hasRecognitionDoc: true } },
    { file: '04_BaiBao_HoiNghiQuocTe_IEEE_2026.pdf', format: 'PDF', expected: { titleContains: 'Hybrid Grounded', achievedAt: '2026-04-18', issuerContains: 'RIVF', kind: 'cong-bo', contributionPercent: 60 } },
    { file: '05_BienBan_NghiemThu_DeTaiKHCN_CapTinh_2026.docx', format: 'DOCX', expected: { titleContains: 'Nghiệm thu', achievedAt: '2026-05-28', issuerContains: 'Đồng Nai', decisionNumber: '189/QĐ-SKHCN', kind: 'nghiem-thu', role: 'CHU_NHIEM', recognitionScope: 'PROVINCE', hasRecognitionDoc: true } },
    { file: '06_GiayXacNhan_ApDung_SangKien_2026.docx', format: 'DOCX', expected: { titleContains: 'áp dụng', achievedAt: '2026-06-05', issuerContains: 'Công nghệ thông tin', decisionNumber: '88/GXN-CNTT', kind: 'ap-dung' } },
    { file: '07_XacNhan_HuongDan_SV_NCKH_2026.docx', format: 'DOCX', expected: { titleContains: 'Hướng dẫn', achievedAt: '2026-05-10', issuerContains: 'Lạc Hồng', decisionNumber: '145/GXN-NCKH', hours: 120 } },
    { file: '08_GiayKhen_ChienSiThiDuaCoSo_2024.png', format: 'PNG', expected: { titleContains: 'Chiến sĩ thi đua cơ sở', achievedAt: '2024-07-08', issuerContains: 'Lạc Hồng', decisionNumber: '510/QĐ-ĐHLH', kind: 'cstd' } },
    { file: '09_GiayKhen_ChienSiThiDuaCoSo_2025.png', format: 'PNG', expected: { titleContains: 'Chiến sĩ thi đua cơ sở', achievedAt: '2025-07-12', issuerContains: 'Lạc Hồng', decisionNumber: '532/QĐ-ĐHLH', kind: 'cstd' } },
    { file: '10_GiayKhen_ChienSiThiDuaCoSo_2026.png', format: 'PNG', expected: { titleContains: 'Chiến sĩ thi đua cơ sở', achievedAt: '2026-07-10', issuerContains: 'Lạc Hồng', decisionNumber: '548/QĐ-ĐHLH', kind: 'cstd' } },
    { file: '11_BangKhen_HoatDongCongDong_CapTinh_2026.jpg', format: 'JPG', expected: { titleContains: 'cộng đồng', achievedAt: '2026-05-11', issuerContains: 'Đồng Nai', decisionNumber: '205/QĐ-UBND' } },
    { file: '12_ChungChi_IELTS_75_2025.jpg', format: 'JPG', expected: { titleContains: 'IELTS', achievedAt: '2025-11-15', issuerContains: 'British Council', decisionNumber: '25VN008941' } },
    { file: '13_TEST_TRUNG_LAP_BangKhen_DoiTen.jpg', format: 'JPG', duplicateOf: '11_BangKhen_HoatDongCongDong_CapTinh_2026.jpg' },
  ],
};
await fs.writeFile(path.join(OUT_DIR, 'ground_truth.json'), JSON.stringify(groundTruth, null, 2), 'utf8');

// Validate all 13 files using backend's real validateFile()!
const entries = (await fs.readdir(OUT_DIR)).filter(f => !f.endsWith('.json')).sort();
for (const name of entries) {
  const buf = await fs.readFile(path.join(OUT_DIR, name));
  const meta = validateFile({ originalname: name, buffer: buf });
  console.log(`OK | ${name} | ${meta.mime} | ${(meta.size / 1024).toFixed(1)} KB | sha256:${meta.hash.toString('hex').slice(0, 10)}`);
}

await fs.rm(TMP_DIR, { recursive: true, force: true });
console.log(`\nGenerated & validated ${entries.length} multi-format files in ${OUT_DIR}`);
