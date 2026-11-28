# Backend V2 & V3

Express REST mặc định tại `/api/v1`, kết nối SQL Server. `src/app.js` gắn 7 router nghiệp vụ từ `src/modules/` (`identityRoutes`, `vaultRoutes`, `ingestionRoutes`, `regulationSourceRoutes`, `regulationDistributionRoutes`, `intelligenceRoutes`, `supportRoutes`) cùng router `src/health/`. Adapter AI nằm trong `src/integrations/ai/`.

## Thiết lập

Cấu hình `.env` từ `.env.example`, chạy `npm ci`, `npm run migrate:status` và `npm run migrate`, rồi `npm start`. Schema và runner được mô tả ở [SQL Server V2](../database/sqlserver/README.md). Dữ liệu nghiệp vụ được nhập qua ứng dụng.

Tài khoản đầu tiên có thể đăng ký qua ứng dụng. Để thiết lập quản trị viên đầu tiên, người vận hành đặt biến môi trường `PTUD_ADMIN_EMAIL`, `PTUD_ADMIN_NAME`, `PTUD_ADMIN_PASSWORD` rồi, từ thư mục `backend/`, chạy `node ../scripts/provision-admin.mjs --apply`. Script chỉ chạy khi gọi rõ ràng, không đổi mật khẩu tài khoản đã tồn tại và không tạo dữ liệu mẫu. Không lưu mật khẩu trong mã nguồn.

Khôi phục mật khẩu và thông báo qua email sử dụng **Gmail SMTP (`nodemailer`)** (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, mặc định `smtp.gmail.com:465`) cùng `APP_PUBLIC_URL`; nếu chưa cấu hình email, API quên mật khẩu trả lỗi dịch vụ chưa sẵn sàng. `reminderScheduler.js` tự động chạy định kỳ để nhắc hạn KPI và lịch cá nhân. `kpiAutoSync.js` tự động đồng bộ tiến độ các KPI liên kết khi thành tích thay đổi (thêm, sửa, xóa, khôi phục hoặc batch ingest).

Về AI, hệ thống ưu tiên **DeepSeek** qua `DeepSeekProvider` (`DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL=https://api.deepseek.com`, `DEEPSEEK_MODEL=deepseek-flash`, `AI_TIMEOUT_MS=45000`), giữ Cloudflare AI Pool, Groq, OpenRouter và Gemini làm fallback khi không đặt key DeepSeek:
- `vision.js`: dùng DeepSeek Vision (`thinking: disabled`) đọc minh chứng, phân loại 2 lớp (`matchedTypeCode`, `tags`, `confidence`) và nhận diện chủ sở hữu trên quyết định tập thể (`ownerFullName`).
- `ingestionRoutes.js`: xử lý hàng loạt tối đa 30 tệp qua hàng đợi nền (concurrency 3), chống trùng SHA-256, tự lưu thành tích gắn nhãn `AI tự điền` và cô lập tệp lỗi vào `NEEDS_MANUAL`.
- `regulationSources.js`: dùng `proposeMultiAwardRegulation` (DeepSeek `thinking: enabled`, `reasoning_effort: "low"`) tách 1 văn bản quy chế thành nhiều gói danh hiệu kèm hậu kiểm `source_quote` khớp nguyên văn.
- `aiDirectEvaluator.js`: đánh giá hồ sơ trực tiếp bằng AI (`POST /ai/evaluations/direct`) có hậu kiểm lọc bỏ `achievement_id` ảo.

## Kiểm tra

- `npm test`: kiểm thử độc lập cho runner, đánh giá, quyền, nguồn quy chế, AI Pool, Direct AI, `deepseekProvider.test.js` và `v3Ingestion.test.js`.
- `npm run test:sqlserver`: schema và tích hợp trên SQL Server, sử dụng dữ liệu tạm rollback.
- `npm run test:db` hoặc `npm run test:api`: chạy riêng kiểm tra schema hoặc API.

Hiện tại, `npm test` đạt **34/34** test độc lập (9 file test). Xem [chỉ mục API](../docs/api/API_REFERENCE.md). Kết quả kiểm thử không thay thế rà soát quy chế thực tế hoặc nghiệm thu toàn bộ tình huống.

Các hợp đồng và module đời trước có thể tra cứu trong lịch sử Git.

Quy chế hỗ trợ sở hữu và phân phối theo cây tổ chức, pin phiên bản, nguồn riêng tư, tự tách đa danh hiệu (`auto-ingest`), lưu trữ quy chế (`archive`) và bước kiểm tra trước công bố. Chạy thêm `npm run test:backup` để kiểm tra archive hai kho tệp. PDF/DOCX trích xuất cục bộ; AI đề xuất cần provider cấu hình hợp lệ và luôn có hậu kiểm trích dẫn. Phương thức nhập bản chép thủ công dành cho PDF scan không có lớp văn bản.
