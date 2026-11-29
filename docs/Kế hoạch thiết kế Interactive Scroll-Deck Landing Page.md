# Kế Hoạch Thiết Kế Interactive Scroll-Deck Landing Page (Thay Thế Slide Thuyết Trình)

Tài liệu đặc tả 5 khía cạnh thiết kế, kỹ thuật chuyển cảnh, tính năng thực chiến trên giảng đường và cấu trúc bố cục cho trang báo cáo dạng **Full-screen Scroll Snap** (lấy cảm hứng từ bảng màu hệ thống `icp.fitlhu.com`).

---

## 1. Chiến Lược Phối 4 Màu (Trắng – Xanh Dương – Vàng – Đỏ)

Bộ màu đặc trưng của hệ thống FIT-LHU (`icp.fitlhu.com`) mang tính học thuật và năng động, nhưng 3 màu Xanh – Vàng – Đỏ đều có độ bão hòa cao. Để tránh gây chói mắt và đảm bảo độ tương phản tốt trên máy chiếu phòng học, trang áp dụng tỷ lệ phân bổ **60 - 25 - 10 - 5**:

* **Trắng (`#FFFFFF` / `#F8FAFC`) — 60% (Nền chủ đạo):**
  * Đóng vai trò nền chính cho các section nội dung chi tiết. Máy chiếu ở giảng đường thường bị giảm độ tương phản; nền trắng chữ tối giúp giảng viên và hội đồng ở cuối lớp vẫn đọc rõ chữ.
* **Xanh dương (`#0F4C81` hoặc `#1D4ED8`) — 25% (Khung xương & Tin cậy):**
  * Dùng cho tiêu đề lớn, thanh điều hướng, các thẻ (card) kiến trúc hệ thống, biểu đồ chính, hoặc làm nền toàn màn hình cho các section chuyển tiếp quan trọng (*Hero*, *Kết luận*).
* **Vàng (`#F59E0B` / `#FACC15`) — 10% (Điểm sáng & Dẫn hướng):**
  * Dùng để highlight từ khóa trọng tâm, đường gạch chân tiêu đề, số thứ tự các bước quy trình, hoặc badge phân loại.
* **Đỏ (`#DC2626`) — 5% (Trọng tâm & Cảnh báo):**
  * Chỉ dùng cho những vị trí cần kéo sự chú ý cao nhất: *Vấn đề tồn đọng (Pain points)*, *Số liệu đột phá*, cảnh báo điều kiện thiếu, hoặc nút kích hoạt *Live Demo*.

---

## 2. Cơ Chế Cuộn & Chuyển Cảnh "Vừa Phải Nhưng Đắt Giá"

Thay vì cuộn tự do thông thường (dễ bị lỡ nhịp giữa 2 phần), trang khóa khung hình theo từng màn hình (`100vh`) với 3 lớp chuyển động tinh tế:

* **Khóa nhịp cuộn (Scroll Snap + Threshold):**
  * Sử dụng `scroll-snap-type: y mandatory` kết hợp khóa *debounce* (khoảng `600ms – 800ms` giữa mỗi lần chuyển) để ngăn việc lăn chuột mạnh một lần bị nhảy cóc qua 2–3 section liên tiếp.
* **Hiệu ứng nội dung xuất hiện theo tầng (Staggered Entrance):**
  * Khi vừa bước vào một section mới, các thành phần không hiện đồng loạt. Tiêu đề trượt nhẹ từ dưới lên (`translateY(20px) -> 0`, `opacity: 0 -> 1`), sau đó `100ms` mới tới khối nội dung bên trái, và `100ms` tiếp theo tới phần minh họa/demo bên phải.
* **Chuyển tiếp liên kết (Persistent Indicator):**
  * Giữ cố định một thanh tiến độ mỏng ở mép trên cùng màn hình (chuyển màu dần từ Xanh sang Vàng/Đỏ theo tiến trình bài nói) và cụm chấm điều hướng (dot navigation) ở cạnh phải để người xem luôn nắm được vị trí hiện tại trong tổng thể bài báo cáo.

---

## 3. Tính Năng Thực Chiến Dành Riêng Cho Lúc Đứng Thuyết Trình

Thiết kế web để trình bày trước hội đồng cần bổ sung 3 cơ chế điều khiển chuyên biệt:

* **Hỗ trợ bút trình chiếu (Presenter Remote) & Bàn phím:**
  * Bút trình chiếu gửi tín hiệu tương đương phím `ArrowDown`, `ArrowRight`, `PageDown` hoặc `Space`. Hệ thống cần bắt các sự kiện bàn phím này để chuyển section mượt mà như đang bấm slide PowerPoint.
* **Chế độ Tổng quan nhanh (Overview Grid — Phím `G` hoặc `Esc`):**
  * Khi giảng viên đặt câu hỏi phản biện yêu cầu quay lại một phần ở đầu bài, việc cuộn ngược từng trang sẽ làm gián đoạn mạch trình bày. Phím tắt này thu nhỏ toàn bộ các section thành dạng lưới (giống *Slide Sorter*), cho phép click nhảy thẳng tới đúng trang cần giải thích trong 1 giây.
* **Vùng an toàn (Safe-Zone) cho tỷ lệ màn hình máy chiếu:**
  * Máy chiếu phòng học thường dùng tỷ lệ `4:3` hoặc độ phân giải thấp (`1280x720`). Nội dung mỗi section nên gói gọn trong container `max-w-6xl` (`1152px`), giữ chiều cao nội dung tối đa khoảng `80vh` để tránh bị thanh taskbar của hệ điều hành che mất dòng cuối.

---

## 4. Cấu Trúc 6 Section Chuẩn Cho Bài Báo Cáo Môn Học

Mỗi section tuân thủ nguyên tắc **1 ý chính – 1 bố cục rõ ràng**, đảm bảo không nhồi nhét chữ:

1. **Section 1 — Hero (Nền Xanh dương đậm + điểm nhấn Vàng/Đỏ):**
   * Tên đề tài lớn (*LHU Vault*), thông tin môn học, giảng viên hướng dẫn, thành viên nhóm và nút *"Bắt đầu trình bày (hoặc nhấn ↓)"*.
2. **Section 2 — Đặt vấn đề (Nền Trắng + nhấn Đỏ):**
   * Chia 2–3 cột ngắn gọn nêu bật thực trạng lưu trữ minh chứng rời rạc trên Google Drive/thư mục và khó khăn khi đối chiếu quy chế thủ công. Dùng sắc đỏ cho các từ khóa hạn chế và số liệu tỷ lệ trùng lặp $>25\%$.
3. **Section 3 — Giải pháp & Mục tiêu (Nền Trắng + nhấn Xanh/Vàng):**
   * Bảng đối chiếu trực tiếp giữa phương pháp truyền thống và **LHU Vault**, kèm dẫn chứng khoa học.
4. **Section 4 — Kiến trúc & 5 Phân hệ cốt lõi (Bento Grid):**
   * Trình bày 5 phân hệ (Kho thành tích AI Vision + SHA-256, Kho quy chế, Đối chiếu kép Rule Engine + AI, Mục tiêu KPI, Hồ sơ số e-Portfolio/QR) bằng các ô thẻ bất đối xứng gọn gàng trong một khung hình.
5. **Section 5 — Kết quả & Demo tương tác trực quan:**
   * Nhúng thẳng giao diện giả lập/live preview sản phẩm (cho phép kéo thả thử minh chứng, xem kết quả đối chiếu quy chế hoặc quét mã QR e-Portfolio ngay trên trang báo cáo).
6. **Section 6 — Tổng kết & Hướng phát triển (Nền Xanh dương đậm + điểm nhấn Vàng):**
   * Đánh giá ưu điểm, hạn chế hiện tại, hướng mở rộng tương lai và màn hình Q&A.

---

## 5. Gợi Ý Tech Stack Triển Khai Nhanh & An Toàn

* **Lựa chọn 1 — HTML/CSS/JS thuần + Tailwind CSS + GSAP (`ScrollTrigger` + `Observer`):**
  * **Ưu điểm:** Nhẹ, đóng gói gọn gàng, có thể chạy trực tiếp từ file `index.html` offline trên máy tính cá nhân mà không lo mất mạng Wi-Fi tại giảng đường, hoặc deploy tĩnh lên GitHub Pages/Vercel trong 1 phút.
* **Lựa chọn 2 — React / Next.js + Tailwind CSS + Framer Motion:**
  * **Ưu điểm:** Phù hợp nếu Section 5 có phần demo tương tác phức tạp (nhiều trạng thái dữ liệu, bộ lọc động, chuyển đổi 3 mẫu giao diện CV/e-Portfolio trực tiếp).