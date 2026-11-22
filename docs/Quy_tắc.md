# BỘ QUY TẮC CHỐNG VĂN PHONG AI VÀ CON NGƯỜI HÓA BÁO CÁO / LUẬN VĂN

Tài liệu này gồm hai phần bổ trợ lẫn nhau: **Phần 1 (Phòng thủ)** giúp loại bỏ các dấu hiệu nhận diện văn phong máy móc của mô hình ngôn ngữ lớn (LLM); **Phần 2 (Tấn công/Nâng cấp)** cung cấp các kỹ thuật giúp bài viết có chiều sâu, nhịp điệu tự nhiên và mang đậm dấu ấn tư duy của người thực hiện thật.

---

## PHẦN 1: QUY TẮC "KHÔNG NÊN / KHÔNG ĐƯỢC" (LOẠI BỎ DẤU VẾT AI)

### I. Tư duy & Lập luận (Chống văn phong "rào trước đón sau")

1. **KHÔNG ĐƯỢC viết các câu phủ định tự thanh minh ở cuối đoạn:**
   * Tuyệt đối tránh kiểu viết *"Điều này giúp xác nhận A, không phải cam kết B"* hay *"Đây là vấn đề thiết kế, không phải kết luận khảo sát"*.
   * **Cách khắc phục:** Trình bày thẳng thắn và dứt khoát những gì hệ thống hoặc nghiên cứu thực hiện được.

2. **KHÔNG NÊN dùng mẫu câu định nghĩa nhị nguyên máy móc:**
   * Tránh lối diễn đạt đối xứng cứng nhắc kiểu *"A trả lời câu hỏi X; B trả lời câu hỏi Y"* hoặc *"Làm X không có nghĩa là Y"*.

3. **KHÔNG NÊN giữ thái độ trung lập ba phải:**
   * Khi phân tích vấn đề, không viết theo công thức *"Mặc dù A có nhiều ưu điểm, nhưng B cũng tồn tại nhiều thách thức"*.
   * **Cách khắc phục:** Đưa ra nhận định có trọng tâm, lập trường rõ ràng và đi sâu vào phân tích nguyên nhân – hệ quả.

4. **KHÔNG ĐƯỢC phơi bày log lỗi thô hay mã kiểm thử nội bộ vào văn bản chính:**
   * Không đưa các mã lỗi nội bộ (như `A05–A08`, `W5-Q2`) hay liệt kê chi tiết số lượng test pass/fail thô cứng vào phần đánh giá chung.
   * **Cách khắc phục:** Diễn giải các vấn đề này thành hạn chế về mặt nghiệp vụ hoặc kỹ thuật ở mức khái quát, dễ hiểu với người đọc không trực tiếp tham gia viết mã.

### II. Từ vựng & Ngữ pháp (Chống "dịch máy" và từ sáo rỗng)

5. **KHÔNG ĐƯỢC lạm dụng từ ngữ sáo rỗng (Buzzwords):**
   * Cấm dùng dày đặc các cụm từ hoa mỹ nhưng rỗng nghĩa như: *đóng vai trò then chốt, bức tranh toàn cảnh, không thể phủ nhận rằng, sự giao thoa, bước ngoặt quan trọng, mở ra kỷ nguyên mới, khía cạnh đa chiều, minh chứng sống động*.
   * *(Với tiếng Anh, tránh: delve, tapestry, testament, crucial, pivotal, underscore, foster, realm, landscape, beacon, multifaceted).*

6. **KHÔNG NÊN thả từ tiếng Anh chuyên ngành thô vào giữa câu tiếng Việt:**
   * Không viết kiểu *"kiểm tra bằng fixture"*, *"cần kiểm tra drift"*, *"chạy regression"*, *"adapter lưu trữ"*.
   * **Cách khắc phục:** Việt hóa thuật ngữ một cách tự nhiên hoặc giải thích ngắn gọn trong ngoặc đơn ở lần xuất hiện đầu tiên.

7. **KHÔNG NÊN lạm dụng câu bị động kiểu tiếng Anh:**
   * Hạn chế các cụm từ dịch sát từ cấu trúc bị động tiếng Anh như *"kết quả được ghi nhận"*, *"các thay đổi được kiểm tra bởi..."*, *"tính đúng quyền được quyết định bởi..."*.
   * **Cách khắc phục:** Chuyển sang câu chủ động thuần Việt.

8. **KHÔNG ĐƯỢC dùng từ nối công thức ở đầu đoạn:**
   * Không mở đầu các đoạn văn liên tiếp bằng: *Ngoài ra, Bên cạnh đó, Tuy nhiên, Mặt khác, Hơn nữa, Tóm lại*.
   * **Cách khắc phục:** Liên kết các đoạn bằng chính mạch logic và từ khóa của câu trước với câu sau.

### III. Cấu trúc & Nhịp điệu văn bản

9. **KHÔNG ĐƯỢC chia các đoạn văn đều tăm tắp:**
   * Tránh việc đề mục nào cũng có đúng 3–4 đoạn và đoạn nào cũng dài đúng 3–4 dòng.
   * **Cách khắc phục:** Tạo sự đan xen linh hoạt giữa đoạn phân tích chuyên sâu (dài) và đoạn chốt ý ngắn gọn (1–2 câu).

10. **KHÔNG NÊN viết các câu có độ dài bằng nhau:**
    * Tránh nhịp điệu đều đều ru ngủ. Hãy kết hợp câu ngắn (dưới 12 chữ) để tạo điểm nhấn với câu ghép phức tạp để giải thích logic chuyên sâu.

11. **KHÔNG ĐƯỢC lạm dụng danh sách gạch đầu dòng theo công thức `[Từ in đậm]: Giải thích`:**
    * Không biến mọi phần phân tích thành các gạch đầu dòng có cấu trúc ngữ pháp giống hệt nhau.
    * **Cách khắc phục:** Viết thành đoạn văn xuôi liền mạch khi cần diễn giải quy trình hoặc nguyên lý hoạt động.

12. **KHÔNG NÊN đưa ví dụ chung chung, thiếu chiều sâu thực tế:**
    * Tránh các ví dụ mang tính lý thuyết suông hoặc quá phổ thông. Hãy gắn dẫn chứng với bối cảnh thực tế của đề tài, số liệu cụ thể hoặc tình huống nghiệp vụ đặc thù.

### IV. Định dạng & Trích dẫn (Chuẩn học thuật)

13. **KHÔNG ĐƯỢC bỏ quên dấu phẩy trong chuỗi liệt kê:**
    * Kiểm tra kỹ các tiêu đề mục lục, tên hình, tên bảng và câu văn có từ 3 đối tượng trở lên (Ví dụ: phải viết *"React, Vite và Tailwind CSS"*, không viết *"React Vite và Tailwind CSS"*).

14. **KHÔNG ĐƯỢC tự trích dẫn file nội bộ làm Tài liệu tham khảo:**
    * Tuyệt đối không đưa `README.md`, `USER_GUIDE.md` hay các file log kiểm thử cá nhân trong thư mục dự án vào danh mục Tài liệu tham khảo của báo cáo khoa học/đồ án.

15. **KHÔNG ĐƯỢC bịa đặt trích dẫn hoặc số liệu:**
    * Không sử dụng các nguồn tham khảo, tên tác giả hoặc con số thống kê chưa được kiểm chứng thực tế.

16. **KHÔNG ĐƯỢC để sót ký tự định dạng thừa hoặc câu giao tiếp của chatbot:**
    * Rà soát kỹ để xóa bỏ các ký tự Markdown thừa (`**`, `###`) cũng như các câu mở đầu/kết thúc đặc trưng của AI (như *"Dưới đây là..."*, *"Hy vọng nội dung này giúp ích cho bạn..."*).

---

## PHẦN 2: KỸ THUẬT "CON NGƯỜI HÓA" (TẠO CHẤT RIÊNG VÀ CHIỀU SÂU THỰC TẾ)

### 1. Viết theo mạch tư duy "Vấn đề thực tế $\rightarrow$ Giải pháp kỹ thuật"
Thay vì liệt kê tính năng khô khan kiểu *"Hệ thống có chức năng A"*, hãy bắt đầu bằng một tình huống vướng mắc nảy sinh trong thực tế nghiệp vụ hoặc quá trình lập trình, sau đó mới dẫn ra giải pháp.
* **Ví dụ áp dụng:** *"Trong thực tế xét duyệt, giảng viên có thể chỉnh sửa lại tệp minh chứng sau khi đã nộp hồ sơ, làm sai lệch dữ liệu Hội đồng đang xem xét. Để giải quyết triệt để tình trạng này, nhóm thiết kế cơ chế đóng băng dữ liệu (snapshot) ngay tại thời điểm người dùng xác nhận nộp."*

### 2. Thể hiện sự cân nhắc và đánh đổi (Trade-offs) khi chọn công nghệ
Người làm thật luôn phải cân đo đong đếm giữa thời gian, chi phí, độ phức tạp và hiệu năng, chứ không chọn công nghệ một cách giáo điều. Hãy giải thích rõ *tại sao chọn giải pháp này mà bỏ qua giải pháp khác* trong bối cảnh của đồ án.
* **Ví dụ áp dụng:** *"Thay vì tự dựng một cụm máy chủ cơ sở dữ liệu phức tạp từ đầu, nhóm lựa chọn Supabase để tận dụng sẵn PostgreSQL quản lý trên nền tảng đám mây. Cách tiếp cận này giúp rút ngắn đáng kể thời gian cấu hình hạ tầng, qua đó nhóm có thể tập trung nguồn lực vào việc xử lý các luồng phân quyền phức tạp ở tầng Express API."*

### 3. Tạo nhịp điệu câu bất quy tắc (Burstiness)
Văn phong con người có độ "nảy" nhờ sự đan xen có chủ đích giữa câu dài (để giải thích logic) và câu cực ngắn (để chốt hạ, nhấn mạnh).
* **Ví dụ áp dụng:** *"Khi Hội đồng bấm nút đề nghị khen thưởng, hồ sơ sẽ tự động chuyển sang hàng đợi của chuyên viên thi đua kèm theo toàn bộ bản chụp minh chứng đã duyệt trước đó. Mọi thao tác chỉnh sửa nguồn đều bị khóa chặt."*

### 4. Sử dụng từ nối mang tính suy luận tự nhiên
Thay thế các từ nối cơ học (*Ngoài ra, Tuy nhiên, Mặt khác*) bằng các cụm từ dẫn dắt dòng suy nghĩ của người đọc:
* *Từ góc độ triển khai thực tế,...*
* *Điểm mấu chốt của luồng nghiệp vụ này nằm ở chỗ...*
* *Chính vì ràng buộc dữ liệu này nên...*
* *Nếu chỉ dừng lại ở bước kiểm tra trên giao diện thì chưa đủ, bởi lẽ...*

### 5. Lồng ghép "Dấu ấn thực chiến" (Bài học rút ra từ lỗi thật)
Giảng viên đánh giá rất cao quá trình nhóm tự thử nghiệm, phát hiện lỗ hổng và khắc phục, thay vì một bản báo cáo mô tả mọi thứ trơn tru hoàn hảo ngay từ đầu.
* **Ví dụ áp dụng:** *"Ở giai đoạn đầu, nhóm chỉ xử lý ẩn các nút thao tác trên giao diện React đối với những tài khoản không đủ thẩm quyền. Tuy nhiên, khi kiểm thử gọi trực tiếp API thông qua Postman, dữ liệu vẫn bị thay đổi trái phép. Từ lỗ hổng này, nhóm đã chuyển toàn bộ logic kiểm tra quyền hạn và trạng thái hồ sơ xuống tầng middleware và service ở phía backend."*

### 6. Cá nhân hóa giọng văn đúng vai trò "Nhóm sinh viên thực hiện"
* Sử dụng nhất quán đại từ xưng hô phù hợp với ngữ cảnh học thuật: **"nhóm"**, **"nhóm thực hiện"** hoặc **"đề tài"**.
* Giữ thái độ cầu thị, khiêm tốn đúng mực ở phần Lời nói đầu và Hạn chế, nhưng **tự tin, rõ ràng và quyết đoán** khi trình bày kiến trúc hệ thống và các giải pháp kỹ thuật do chính nhóm xây dựng.