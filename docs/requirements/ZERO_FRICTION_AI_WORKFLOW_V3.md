# Kiến trúc & Quy trình Tự động hóa Trải nghiệm Người dùng ("Zero-Friction" V3)

> **Trạng thái:** Tài liệu chốt thiết kế (Architecture & Product Spec)  
> **Nền tảng kế thừa:** Personal Achievement Vault V2 (React, Express, Microsoft SQL Server 2022, Rule Engine tất định + DeepSeek `deepseek-flash`)

---

## 1. Tổng quan & Tầm nhìn sản phẩm (Zero-Friction UX)

Hệ thống hiện tại (V2) đã giải quyết tốt bài toán lưu trữ minh chứng tập trung, đối chiếu quy chế chính xác bằng Rule Engine và liên thông KPI/CV. Tuy nhiên, người dùng vẫn phải thực hiện khá nhiều thao tác thủ công: tải từng minh chứng lên rồi chọn loại thành tích/điền form, hoặc khi tải quy chế lên phải rà soát, xác nhận nguồn và công bố từng bước mới dùng khám hồ sơ được.

Định hướng **V3 ("Zero-Friction" / Lười tối đa)** đảo ngược trải nghiệm: **người dùng chỉ cần đưa dữ liệu thô (minh chứng hoặc văn bản quy chế) vào hệ thống; toàn bộ khâu đọc, bóc tách, phân loại, xếp kho và dựng bộ tiêu chí khám do hệ thống tự xử lý phía sau.**

Hai mục tiêu cốt lõi:
1. **Đầu vào Minh chứng:** Kéo thả 1 hoặc hàng loạt tệp (ảnh giấy chứng nhận, PDF quyết định, DOCX) -> hệ thống tự đọc, tự phân loại vào các nhóm phù hợp (ví dụ: 5 nhóm *Sinh viên 5 tốt*, các nhóm *Giảng viên*, hoặc nhóm *Chung*) và tự lưu vào kho để dùng khám hồ sơ ngay.
2. **Đầu vào Quy chế:** Tải lên 1 tệp quy chế/quy định -> hệ thống tự đọc, tự tách thành từng **Danh hiệu / Gói tiêu chí** cụ thể, chuyển ngay sang trạng thái sẵn sàng khám để người dùng chỉ việc chọn danh hiệu và bấm kiểm tra hồ sơ.

---

## 2. Các quyết định thiết kế đã chốt (Design Decisions)

### 2.1. Auto-save kèm nhãn AI (`AI tự điền` / `AI trích xuất`)
- **Quyết định:** Không chặn người dùng ở màn hình "Chờ duyệt trước khi lưu". Ngay khi AI trích xuất thành công, hệ thống **tự động lưu thành bản ghi thật** để có thể dùng ngay cho Auto-Discovery và Khám hồ sơ.
- **Minh bạch & Kiểm soát:**
  - Mỗi bản ghi do AI tạo tự động được gắn badge **`AI tự điền`** (với thành tích) hoặc **`AI trích xuất`** (với quy chế/danh hiệu).
  - Cung cấp bảng **"Xem nhanh & sửa nếu sai"** cho phép người dùng chỉnh lại trường bị AI nhận nhầm chỉ với 1–2 cú nhấp chuột; sau khi sửa hoặc bấm xác nhận, hệ thống ghi dấu thời điểm đã rà soát (`ai_reviewed_at`).

### 2.2. Mô hình phân loại 2 lớp (2-Layer Taxonomy)
Để tránh tình trạng AI tự sinh tên nhóm lung tung (gây nát kho lưu trữ) nhưng vẫn đủ linh hoạt để 1 minh chứng khớp được nhiều quy chế khác nhau:

| Lớp | Vai trò | Cách hoạt động |
| :--- | :--- | :--- |
| **Lớp 1: Danh mục chuẩn theo vai trò** | Làm khung xương xếp kho cố định | Dựa theo loại tài khoản / ngữ cảnh: <br>• **`STUDENT` (Sinh viên 5 tốt):** Đạo đức tốt, Học tập tốt, Thể lực tốt, Tình nguyện tốt, Hội nhập tốt.<br>• **`LECTURER` (Giảng viên):** Giảng dạy, Nghiên cứu khoa học, Sáng kiến & Học liệu, Danh hiệu & Hoạt động đoàn thể.<br>• **`STAFF` / `OTHER` (Cá nhân chung):** Chuyên môn, Chứng chỉ & Đào tạo, Dự án & Sáng kiến, Khen thưởng & Hoạt động. |
| **Lớp 2: Tags & Thuộc tính động** | Giúp 1 minh chứng khớp đa quy chế | AI tự trích xuất thêm danh sách nhãn (`tags_json`, VD: `["hackathon", "cấp-trường", "2026"]`) và các thuộc tính định lượng (`attributes_json`: số tiết, số giờ, vai trò, xếp loại, phần trăm đóng góp) để Rule Engine đếm và cộng dồn chính xác. |

### 2.3. Tách quy chế đa danh hiệu (Multi-Award Splitting)
- **Thực tế:** Một văn bản quy chế thường quy định nhiều danh hiệu/mức khen thưởng khác nhau (ví dụ: *Lao động tiên tiến*, *Chiến sĩ thi đua cơ sở*, *Sinh viên 5 tốt cấp Khoa/Trường*).
- **Quyết định:** Khi người dùng tải lên 1 tệp quy chế (PDF/DOCX):
  1. Hệ thống trích xuất văn bản gốc và chia đoạn theo điều khoản.
  2. AI tự nhận diện các danh hiệu có trong văn bản và **tách thành nhiều Gói danh hiệu / Bộ tiêu chí độc lập**, mỗi gói gồm điều kiện đạt, điều kiện loại trừ và `source_quote` trích nguyên văn từ tài liệu.
  3. Các gói này tự động ở trạng thái **sẵn sàng khám ngay** (gắn nhãn `AI trích xuất`), người dùng chỉ cần chọn danh hiệu muốn xét để chạy đối chiếu luôn, vẫn giữ nút sửa rule nếu cần tinh chỉnh.

### 2.4. Hàng đợi xử lý hàng loạt bền bỉ (Resilient Batch Ingestion)
Khi người dùng kéo thả 10–30 tệp cùng lúc:
- **Xử lý nền (Background Queue):** Trả về `batch_id` ngay lập tức để giao diện hiển thị tiến độ từng tệp theo thời gian thực (polling/SSE) mà không bị timeout HTTP.
- **Chống trùng lặp:** Kiểm tra mã băm **SHA-256** trước khi gọi AI; nếu tệp đã tồn tại trong kho cá nhân thì bỏ qua hoặc liên kết lại, không tốn thêm token.
- **Nhận diện quyết định tập thể:** Nếu tệp là quyết định khen thưởng có danh sách nhiều người, backend truyền kèm `full_name` của chủ tài khoản để AI đối chiếu đúng dòng thành tích của người đó.
- **Cô lập lỗi (Fault Isolation):** Các tệp ảnh quá mờ hoặc PDF scan không có lớp văn bản không làm tắc cả đợt upload; chúng được đưa riêng vào mục **"Cần bổ sung"** để người dùng xem lại sau.

### 2.5. Nguyên tắc "Chọn ở cấp Quy chế (UX) — Chấm ở cấp Danh hiệu (Engine)"
- **Vì sao không chấm gộp cả Quy chế?** Một văn bản quy chế (vd: *Luật Thi đua Khen thưởng*, *Quy chế SV5T*) chứa nhiều danh hiệu có điều kiện khác nhau — cùng 1 hồ sơ có thể đạt *Lao động tiên tiến* nhưng chưa đạt *Chiến sĩ thi đua cơ sở*.
- **Vì sao không bắt chọn lẻ từng Danh hiệu?** Bắt người dùng tự chọn lẻ dễ gây bỏ sót danh hiệu mình đã đủ điều kiện và làm mất trải nghiệm "lười".
- **Giải pháp kết hợp:**
  1. **Trong DB & Rule Engine:** Mỗi **Danh hiệu** là 1 `regulation_version` độc lập để chấm chính xác 100%, không lẫn điều kiện.
  2. **Trên giao diện (UX):** Người dùng chọn **Văn bản Quy chế** (hoặc bấm *"Quét tất cả"*), hệ thống dùng `DISCOVERY` batch chạy Rule Engine nội bộ (0 token, < 200ms) cho toàn bộ danh hiệu thuộc quy chế đó và trả về 1 bảng tổng hợp:
     - **Đủ điều kiện (100%):** Hiện nút **`Xuất ZIP đi nộp`** ngay cạnh danh hiệu (gom đủ minh chứng khớp tiêu chí + bảng kê).
     - **Gần đạt / Còn thiếu:** Chỉ rõ tiêu chí/thành tích còn thiếu + nút **`Lập KPI bổ sung`** (1 click).
     - Vẫn cho bấm vào từng danh hiệu lẻ để xem chi tiết điều khoản hoặc chạy **Direct AI** giải thích thêm.

### 2.6. Tối giản Form 2 tầng & Luồng sử dụng 4 bước khép kín
- **Form Thành tích 2 tầng:**
  - **Tầng 1 (5 trường cốt lõi, AI tự điền sẵn):** Tên thành tích (`title`), Nhóm/Loại (`achievement_type_id`), Ngày đạt (`achieved_at`), Đơn vị cấp (`issuer`), Minh chứng đính kèm (`evidence_files`).
  - **Tầng 2 (Thu gọn trong *"Xem thêm chi tiết"*):** Số quyết định, Cấp độ (`level_code`), Số tiết/Số giờ/Vai trò/Xếp loại, `tags` — AI tự bóc tách lưu vào `attributes_json` để Rule Engine tính toán.
- **Luồng 4 bước khép kín:**
  1. **Kho Thành tích:** Kéo thả hàng loạt file → tự xử lý nền, xếp vào tab nhóm chuẩn, gắn nhãn `AI tự điền` (sửa nhanh 5 trường nếu sai); file lỗi nằm riêng ở tab `Cần bổ sung`.
  2. **Kho Quy chế:** Kéo thả 1 file PDF/DOCX → hiển thị dạng **Thẻ Quy chế**, mở ra thấy ngay các **Danh hiệu** đã tách sẵn kèm trích dẫn điều khoản.
  3. **Kiểm tra & Xuất hồ sơ:** Chọn **Quy chế** → danh hiệu **Đạt** bấm **`Xuất ZIP hồ sơ`** đi nộp ngay; danh hiệu **Thiếu** bấm **`Tạo KPI`**.
  4. **KPI tự đồng bộ:** Khi người dùng tải thêm minh chứng mới ở bước 1, tiến độ KPI tự cập nhật (`kpiAutoSync.js`) và thông báo khi đủ điều kiện xuất ZIP.

---

## 3. Kiến trúc tổng thể & Phân bổ DeepSeek (`deepseek-flash`) vs Rule Engine

```mermaid
flowchart LR
    U["Người dùng kéo thả 10-30 file minh chứng"] --> Q["Batch Queue + Check SHA-256"]
    Q -->|"Ảnh / DOCX / PDF có text"| DS_V["DeepSeek Vision (thinking: disabled)"]
    Q -->|"PDF scan mờ / lỗi"| NEED["Mục: Cần bổ sung"]
    DS_V --> TAX["Phân loại 2 lớp (Nhóm chuẩn + Tags/Thuộc tính)"]
    TAX --> DB_A["Lưu app.achievements (nhãn: AI tự điền)"]

    R["Người dùng tải lên 1 file Quy chế"] --> EXT["Trích xuất PDF/DOCX + Chia điều khoản"]
    EXT --> DS_R["DeepSeek (thinking: low)"]
    DS_R --> SPLIT["Tách thành nhiều Gói Danh hiệu + Rule JSON"]
    SPLIT --> DB_R["Lưu Quy chế (nhãn: AI trích xuất - Khám ngay)"]

    DB_A --> EVAL["Khám hồ sơ: Rule Engine tất định / Direct AI (thinking: low)"]
    DB_R --> EVAL
    EVAL --> KPI["Tự động gợi ý & đồng bộ KPI + Xuất CV"]
```

### Phân bổ tài nguyên AI (DeepSeek `deepseek-flash`) và xử lý nội bộ

| Tác vụ | Cơ chế thực hiện | Cấu hình Thinking / Tham số | Ghi chú |
| :--- | :--- | :--- | :--- |
| **AI Vision (đọc minh chứng & phân loại 2 lớp)** | DeepSeek `deepseek-flash` | `thinking: disabled` (`reasoning_effort: "none"`), `json_object` | Tối ưu tốc độ phản hồi và chi phí khi chạy hàng loạt. |
| **Tách quy chế đa danh hiệu & Đề xuất rule** | DeepSeek `deepseek-flash` | `thinking: enabled`, `reasoning_effort: "low"`, `json_object` | Đủ suy luận cho các điều kiện lồng ghép, vẫn kiểm chứng `source_quote` 100% có trong văn bản gốc. |
| **Direct AI (đánh giá hồ sơ trực tiếp)** | DeepSeek `deepseek-flash` | `thinking: enabled`, `reasoning_effort: "low"`, `json_object` | Hậu kiểm lọc bỏ `achievement_id` không tồn tại ở Backend. |
| **Rule Engine, Auto-Discovery, Org Scan, KPI Sync** | Code JS nội bộ + SQL Server | Không gọi AI (0 token) | Kết quả tất định, nhất quán, lưu snapshot lịch sử bất biến. |

---

## 4. Đề xuất mở rộng Database (SQL Server) & API

### 4.1. Nguyên tắc giữ gọn Schema — Tận dụng tối đa nền V2 (`001_v2_schema.sql`)
Hệ thống V2 đã có sẵn ~85% cấu trúc cần thiết, không tạo thêm bảng thừa gây loạn DB:

| Thành phần V3 | Tận dụng trực tiếp từ V2 | Bổ sung tối thiểu |
| :--- | :--- | :--- |
| **Chống trùng file minh chứng** | `app.evidence_files.sha256` (đã có sẵn) | Kiểm tra trùng `sha256` trước khi gọi DeepSeek. |
| **Phân loại 2 lớp (Nhóm + Tags)** | `app.achievements.achievement_type_id` + `attributes_json` | Lưu `tags` ngay trong `attributes_json` (không tạo bảng `tags` riêng). Chỉ thêm `ai_origin BIT NOT NULL DEFAULT 0` và `ai_reviewed_at DATETIME2 NULL`. |
| **1 Quy chế → Nhiều Danh hiệu** | `app.regulations` → `app.regulation_versions` → `app.criteria` | Mỗi Danh hiệu = 1 `regulation_version`, gom nhóm theo `source_sha256` / `source_storage_key`. Toàn bộ Rule Engine, xuất ZIP, tạo KPI chạy lại y nguyên. |
| **Quét cả Quy chế 1 lượt** | `app.assessment_batches` (`batch_type = 'DISCOVERY'`) | Dùng lại luồng `DISCOVERY` để quét toàn bộ danh hiệu thuộc 1 quy chế. |
| **Hàng đợi xử lý hàng loạt** | Chưa có | Chỉ thêm đúng 2 bảng gọn bên dưới (`ingestion_batches`, `ingestion_items`). |

1. **Bảng mới `app.ingestion_batches`:**
   - `id`, `user_id`, `batch_type` (`EVIDENCE_BATCH` | `REGULATION_INGEST`), `total_files`, `processed_files`, `succeeded_files`, `failed_files`, `status` (`QUEUED` | `PROCESSING` | `COMPLETED` | `PARTIAL_FAILED`), `created_at`, `completed_at`.
2. **Bảng mới `app.ingestion_items`:**
   - `id`, `batch_id` (FK), `original_filename`, `mime_type`, `file_sha256`, `storage_key`, `status` (`PENDING` | `SKIPPED_DUPLICATE` | `SUCCEEDED` | `NEEDS_MANUAL`), `achievement_id` (nullable FK), `error_reason`, `raw_ai_json`.
3. **Mở rộng bảng `app.achievements`:**
   - `ai_origin BIT NOT NULL DEFAULT 0` (hiển thị nhãn `AI tự điền`).
   - `ai_confidence NVARCHAR(16) NULL` (`HIGH` | `MEDIUM` | `LOW`).
   - `ai_reviewed_at DATETIME2 NULL` (thời điểm người dùng xác nhận/sửa nhanh).
4. **Mở rộng quy chế đa danh hiệu (`app.regulation_versions`):**
   - Bổ sung `award_group_code`, `award_title`, `ai_extracted BIT NOT NULL DEFAULT 0`, `ai_reviewed_at DATETIME2 NULL` để 1 tệp nguồn quy chế sinh ra nhiều gói danh hiệu độc lập có thể khám ngay.

### 4.2. API Endpoints đề xuất (`/api/v1`)
- `POST /api/v1/ingest/achievements/batch`: Nhận tối đa 30 tệp (multipart), kiểm tra SHA-256, tạo `ingestion_batch` và đẩy vào hàng đợi xử lý nền.
- `GET /api/v1/ingest/batches/:id`: Trả về tiến độ xử lý từng tệp, danh sách thành tích đã tự lưu và danh sách tệp `NEEDS_MANUAL`.
- `PATCH /api/v1/achievements/:id/ai-review`: Đánh dấu người dùng đã xem nhanh / chỉnh sửa xong (`ai_reviewed_at = SYSUTCDATETIME()`).
- `POST /api/v1/regulations/auto-ingest`: Nhận 1 tệp quy chế (PDF/DOCX), trích xuất văn bản, gọi `deepseek-flash` (`reasoning_effort: "low"`) tách đa danh hiệu + sinh rule, tự tạo các gói sẵn sàng khám.

---

## 5. Lộ trình triển khai theo từng pha & Kiểm soát rủi ro

### Pha 1: Batch Upload Minh chứng & Phân loại 2 lớp (Ưu tiên cao nhất)
- Xây dựng `ingestion_batches` + `ingestion_items` và worker xử lý hàng đợi trong Express (giới hạn concurrency 3–5 request song song tới DeepSeek).
- Nâng cấp prompt `vision.js` để trả về thêm `primary_category_code` (theo vai trò) + `tags[]`.
- Giao diện kéo thả nhiều tệp, thanh tiến độ theo từng tệp và màn hình **"Xem nhanh & sửa nếu sai"**.

### Pha 2: Tự động tách Quy chế Đa danh hiệu & Khám ngay
- Nâng cấp `regulationSources.js` từ đề xuất 1 danh hiệu phẳng sang tách nhiều gói danh hiệu độc lập từ 1 tệp văn bản.
- Tự động gán trạng thái sẵn sàng khám kèm badge `AI trích xuất`, kết nối thẳng vào màn hình Auto-Discovery để gợi ý ngay danh hiệu người dùng vừa đạt được sau khi up quy chế.

### Pha 3: Xử lý Quyết định tập thể, PDF Scan & Tối ưu chi phí
- Truyền thông tin cá nhân (`full_name`, đơn vị) vào prompt để bóc tách đúng thành tích từ quyết định khen thưởng tập thể.
- Hỗ trợ chuyển các trang PDF scan dạng ảnh sang PNG để gửi qua DeepSeek Vision.
- Sắp xếp phần prompt cố định (system prompt + danh mục chuẩn / văn bản quy chế) lên đầu để tận dụng **Context Cache Hit** của DeepSeek (giảm chi phí input token).

### Kiểm soát rủi ro
- **Ảo giác trích dẫn quy chế:** Giữ nguyên cơ chế hậu kiểm `validateSuggestions()` — bắt buộc mọi `source_quote` phải khớp nguyên văn trong văn bản gốc, nếu sai sẽ từ chối lưu rule ảo.
- **Bảo mật kho tệp:** Toàn bộ tệp minh chứng từ batch upload tiếp tục lưu tại kho private (`STORAGE_DIR`), tải xuống qua API kiểm quyền và kiểm tra mã băm SHA-256.
- **Quá tải / Lỗi mạng:** Luôn giữ fallback an toàn sang mục `Cần bổ sung` để người dùng không bao giờ bị mất tệp đã tải lên.

---

## 6. Quy chuẩn UI/UX & Hệ màu chủ đạo LHU (Xanh dương – Vàng – Đỏ)

### 6.1. Vấn đề hiện tại
Giao diện hiện tại (`frontend/src/index.css`) đang pha trộn các màu hardcode rời rạc: nút chính/tab active/focus dùng **Teal (`#0f766e` — ánh xanh lá)**, Hero Banner Dashboard dùng **Kem cát / Nâu caramel (`#f7eee2` / `#c99365`)**, còn các card thống kê lại trộn `emerald`, `teal`, `blue`, `amber` thiếu nhất quán.

### 6.2. Hệ màu chuẩn LHU theo tỷ lệ 70 – 20 – 7 – 3
Để giữ giao diện hiện đại, không bị sặc sỡ khi kết hợp 3 màu cơ bản, toàn bộ hệ thống tuân thủ đúng 1 bảng màu và tỷ lệ phân bổ:

| Vai trò | Tỷ lệ | Mã màu Light Mode | Phạm vi sử dụng bắt buộc |
| :--- | :---: | :--- | :--- |
| **Nền trung tính (Neutral)** | **~70%** | Nền `#F4F7FB`, Card `#FFFFFF`, Chữ `#0F172A` / `#475569`, Viền `#E2E8F0` | Nền workspace, bảng, card, sidebar. Giữ không gian sạch, dễ đọc. |
| **Xanh dương LHU (Primary)** | **~20%** | Chính `#154696`, Hover `#0F3573`, Nhạt `#EAF1FB`, Viền `#BFD4F5` | **Màu xương sống:** Nút hành động chính (`.soft-btn-primary`), Tab đang chọn (`.soft-tab-active`), Sidebar active, viền focus input/select, Hero Dashboard. |
| **Vàng Gold (Accent — Danh hiệu & AI)** | **~7%** | Vàng `#D99B00` *(chữ `#9A6B00`)*, Nhạt `#FEF7E0`, Viền `#F6DC8A` | Badge **`AI tự điền` / `AI trích xuất`**, huy hiệu danh hiệu, trạng thái *Gần đạt / Đang theo dõi KPI*. |
| **Đỏ đô LHU (Accent — Cảnh báo)** | **~3%** | Đỏ `#C81E2B`, Nhạt `#FDECEE`, Viền `#F5B8BE` | Nút xóa (`.soft-btn-danger`), chấm thông báo chưa đọc, nhãn *Chưa đạt / Quá hạn / File cần bổ sung*. |

> **Quy tắc với màu Xanh lá:** Loại bỏ hoàn toàn khỏi nút bấm, tab, viền focus và sidebar. Chỉ giữ xanh lá đậm (`#15803D`) ở mức semantic nhỏ cho badge *"Đạt 100%"* hoặc *"Thành công"*.

### 6.3. Dark Mode & Gom Token kỹ thuật
- **Dark Mode:** Nền trang `#0B1220`, Card `#111B2E`, Primary `#3B82F6`, Gold `#FBBF24`, Red `#F87171`.
- **Gom CSS Variables:** Định nghĩa tập trung `--brand-primary`, `--brand-primary-hover`, `--brand-primary-soft`, `--brand-gold`, `--brand-red` trong `:root` / `.dark` của `frontend/src/index.css` và ánh xạ vào `frontend/tailwind.config.js` để mọi trang dùng chung một ngôn ngữ thị giác đồng nhất.
