# Giao diện kho thành tích

Giao diện làm việc ưu tiên thao tác và dữ liệu thật theo **Hệ màu chuẩn LHU (70 – 20 – 7 – 3)** định nghĩa trong `src/index.css` và `tailwind.config.js`:
- **Nền trung tính (~70%):** Nền `#F4F7FB`, Card `#FFFFFF`, chữ `#0F172A` / `#475569`, viền `#E2E8F0` (Dark mode: nền `#0B1220`, card `#111B2E`, viền `#24324D`).
- **Xanh dương LHU (~20% — Primary):** Chính `#154696`, hover `#0F3573`, nhạt `#EAF1FB`, viền `#BFD4F5` (Dark mode: `#3B82F6`), Sidebar `#0F2347` (Dark `#09152B`). Dùng cho nút hành động chính, tab đang chọn, sidebar active, focus ring và Hero Banner Dashboard.
- **Vàng Gold (~7% — Danh hiệu & AI):** `#D99B00` (chữ `#9A6B00`, nhạt `#FEF7E0`, Dark `#FBBF24`) cho badge `AI tự điền` / `AI trích xuất`, huy hiệu danh hiệu và trạng thái gần đạt / đang theo dõi KPI.
- **Đỏ đô LHU (~3% — Cảnh báo):** `#C81E2B` (nhạt `#FDECEE`, Dark `#F87171`) cho nút xóa, chấm thông báo chưa đọc và nhãn thiếu / quá hạn / cần bổ sung.

Kiểu chữ dùng Inter hiện có; không thêm hình minh họa trang trí mới.

Dashboard giữ cấu trúc đã có: Hero Banner xanh dương LHU (`#154696`) với ảnh sinh viên, tổng quan, bốn lối tắt, lịch và cột mục tiêu. Số liệu, lịch và KPI lấy từ API; hiển thị trạng thái rỗng hoặc lỗi khi không có dữ liệu.

Thông báo nằm trong dropdown của nút chuông trên topbar, có số chưa đọc, đọc từng mục/đọc tất cả và tải thêm. Không có trang thông báo hoặc mục menu riêng. Lịch được quản lý ngay tại trang chủ: hover/focus xem nhanh, chấm màu theo trạng thái và popup ngày cho phép thêm/sửa/xóa sự kiện. Sự kiện nhiều ngày được đánh dấu theo khoảng thời gian bắt đầu bao gồm, kết thúc loại trừ, theo múi giờ của người dùng. Đường dẫn lịch/thông báo cũ chuyển về trang chủ.

Các trang nghiệp vụ dùng tiêu đề, mô tả ngắn, liên kết tác vụ liên quan; biểu mẫu và danh sách được nhóm trong các vùng riêng. Kích thước vùng bấm tối thiểu 44px, nhãn trường luôn hiện, có focus nhìn thấy, hỗ trợ mobile và chế độ giảm chuyển động. Giao diện tối dùng bề mặt và đường phân cách riêng.

Điều hướng chính thống nhất: Trang chủ, Hồ sơ & CV, Kho thành tích, Khám hồ sơ, Mục tiêu / KPI, Kho quy chế, Tổ chức. Tìm kiếm toàn hệ thống đặt trên topbar; Thống kê & Báo cáo có route `/reports` và được tìm qua tìm kiếm toàn hệ thống.

Trang chủ dùng bốn lối tắt và hàng dưới chia lịch/mục tiêu khoảng 65/35 trên desktop. Các trang nghiệp vụ ưu tiên danh sách toàn chiều rộng; thêm/sửa thành tích hỗ trợ kéo thả hàng loạt nhiều tệp (`POST /ingest/achievements/batch`) và rà soát badge `AI tự điền`; Kho quy chế hỗ trợ kéo thả tệp PDF/DOCX tự tách đa danh hiệu (`POST /regulations/auto-ingest`) và lưu trữ (`archive`); Khám hồ sơ hỗ trợ đối chiếu rule và đánh giá AI trực tiếp (`POST /ai/evaluations/direct`); Preview và CV công khai dùng chung component `CvDocument.jsx`. Màu hành động chính là `#154696` (Dark mode `#3B82F6`). Xem [các module trang](../TECHNICAL_DEEP_DIVE.md#31-module-trang-và-component-đi-kèm) và [UI dùng chung](src/components/common).

Giới hạn hợp đồng API hiện tại: tham gia tổ chức qua lời mời email hoặc gửi đơn gia nhập để người có quyền xử lý. Quy chế lọc theo nguồn ban hành hiện có, chưa có trường cấp ban hành riêng.
