# Backend V2

Express REST mặc định tại `/api/v1`, kết nối SQL Server. `src/app.js` gắn các router nghiệp vụ từ `src/modules/` cùng router `src/health/`. Adapter AI nằm trong `src/integrations/ai/`.

## Thiết lập

Cấu hình `.env` từ `.env.example`, chạy `npm ci`, `npm run migrate:status` và `npm run migrate`, rồi `npm start`. Schema và runner được mô tả ở [SQL Server V2](../database/sqlserver/README.md). Dữ liệu nghiệp vụ được nhập qua ứng dụng.

Tài khoản đầu tiên có thể đăng ký qua ứng dụng. Để thiết lập quản trị viên đầu tiên, người vận hành đặt biến môi trường `PTUD_ADMIN_EMAIL`, `PTUD_ADMIN_NAME`, `PTUD_ADMIN_PASSWORD` rồi, từ thư mục `backend/`, chạy `node ../scripts/provision-admin.mjs --apply`. Script chỉ chạy khi gọi rõ ràng, không đổi mật khẩu tài khoản đã tồn tại và không tạo dữ liệu mẫu. Không lưu mật khẩu trong mã nguồn.

Khôi phục mật khẩu và thông báo qua email sử dụng SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, mặc định `smtp.gmail.com:465`) cùng `APP_PUBLIC_URL`; nếu chưa cấu hình email, API quên mật khẩu trả lỗi dịch vụ chưa sẵn sàng. `reminderScheduler.js` tự động chạy định kỳ để nhắc hạn KPI và lịch cá nhân. `aiDirectEvaluator.js` hỗ trợ đánh giá trực tiếp bằng AI; `kpiAutoSync.js` tự động đồng bộ tiến độ các KPI liên kết khi thành tích thay đổi. OCR phụ thuộc cấu hình dịch vụ AI và có thông báo khi không trích xuất được.

## Kiểm tra

- `npm test`: kiểm thử độc lập cho runner, đánh giá, quyền và adapter AI Pool.
- `npm run test:sqlserver`: schema và tích hợp V2 trên SQL Server, sử dụng dữ liệu tạm rollback.
- `npm run test:db` hoặc `npm run test:api`: chạy riêng kiểm tra schema hoặc API.

Tại commit `91e9968`, 27/27 test độc lập và 51/51 test tích hợp SQL Server đạt. Xem [chỉ mục API](../docs/api/API_REFERENCE.md). Kết quả kiểm thử không thay thế rà soát quy chế thực tế hoặc nghiệm thu toàn bộ tình huống.

Các hợp đồng và module đời trước có thể tra cứu trong lịch sử Git.

Quy chế V2 có sở hữu và phân phối theo cây tổ chức, pin phiên bản, nguồn riêng tư và bước kiểm tra trước công bố. Chạy thêm `npm run test:backup` để kiểm tra archive hai kho tệp. PDF/DOCX trích xuất cục bộ; AI đề xuất cần provider cấu hình hợp lệ và luôn qua người kiểm tra. Phương thức nhập bản chép thủ công dành cho PDF scan không có lớp văn bản.
