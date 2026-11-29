# Cơ Sở Khoa Học & Dẫn Chứng Thuyết Trình: Hệ Thống LHU Vault

Tài liệu tổng hợp các luận điểm khoa học, nghiên cứu thực nghiệm từ Google Scholar/IEEE/ACM/JASIST/arXiv và bảng đối chiếu phục vụ báo cáo môn học và phản biện hội đồng cho dự án **LHU Vault — Hệ thống Quản lý Hồ sơ Thành tích Số và Hỗ trợ Xét duyệt Khen thưởng thông minh dựa trên AI**.

---

## 1. Đặt Vấn Đề: Tại Sao Google Drive & Cây Thư Mục Không Giải Quyết Được Bài Toán?

Trong lĩnh vực **Quản lý thông tin cá nhân (Personal Information Management - PIM)**, nhiều nghiên cứu thực nghiệm đã chỉ ra 3 hạn chế cố hữu của việc lưu trữ tệp theo cây thư mục phân cấp truyền thống (như Google Drive, OneDrive, Windows Explorer):

### 1.1. Bẫy phân loại đơn trị (Single-Hierarchy Constraint) & Tỷ lệ trùng lặp ≥ 25%
* **Nghiên cứu dẫn chứng:**
  * Dinneen, J. D., & Julien, C. A. (2020). *The ubiquitous digital file: A review of file management research*. Journal of the Association for Information Science and Technology (JASIST), 71(1), E1–E32. https://doi.org/10.1002/asi.24222
  * Bergman, O., Beyth-Marom, R., & Nachmias, R. (2003). *The user-subjective approach to personal information management systems*. JASIST, 54(9), 872–878. https://doi.org/10.1002/asi.10283
* **Luận điểm áp dụng:**
  * Cây thư mục ép người dùng phải đặt một tệp vào **duy nhất một nhánh** tại một thời điểm.
  * Trong thực tế xét thi đua – khen thưởng, một minh chứng (ví dụ: *01 bài báo khoa học quốc tế*) đồng thời phục vụ nhiều mục đích: tính giờ NCKH năm học, xét danh hiệu *Chiến sĩ thi đua cơ sở*, và đưa vào *CV/e-Portfolio*.
  * Để tránh bỏ sót khi tổng hợp, người dùng buộc phải nhân bản tệp vào nhiều thư mục khác nhau — dẫn đến thực trạng **hơn 25% (1/4) kho tệp cá nhân bị trùng lặp**, gây phân mảnh dữ liệu và rối loạn phiên bản.

### 1.2. Cây thư mục là "kho chứa thụ động", thiếu ngữ nghĩa nghiệp vụ
* **Nghiên cứu dẫn chứng:**
  * Oh, K. E. (2019). *Personal information organization in everyday life: modeling the process*. Journal of Documentation, 75(3), 667–691. https://doi.org/10.1108/jd-05-2018-0080
* **Luận điểm áp dụng:**
  * Người dùng có xu hướng đặt tên và gom thư mục theo *thời gian* hoặc *ngữ cảnh lúc lưu* (ví dụ: `Minh_chung_2025`, `Giay_khen_moi`), nhưng khi xét khen thưởng lại cần truy xuất theo **tiêu chí điều kiện của quy chế** (ví dụ: *"Tổng số sáng kiến cấp cơ sở trong 3 năm liên tiếp có tỷ lệ đóng góp ≥ 30%"*).
  * Google Drive chỉ lưu tệp dưới dạng nhị phân (*file blob*), không hiểu cấu trúc nội dung bên trong để tự cộng dồn chỉ số, lọc đa chiều hay cảnh báo điều kiện còn thiếu.

> **Câu chốt thuyết trình:** *"Google Drive giải quyết bài toán **lưu trữ tệp (File Storage)**, còn LHU Vault giải quyết bài toán **quản trị minh chứng có cấu trúc và đối chiếu điều kiện (Structured Evidence & Compliance Management)**."*

---

## 2. Cơ Sở Khoa Học Cho 5 Phân Hệ Cốt Lõi Của LHU Vault

### Phân hệ 1: Kho Thành Tích & Minh Chứng (AI Vision & Khử Trùng Lặp SHA-256)
* **Nghiên cứu dẫn chứng:**
  * Faysse, M., Sibille, H., Wu, T., Omrani, B., Viaud, G., Hudelot, C., & Colombo, P. (2024). *ColPali: Efficient Document Retrieval with Vision Language Models*. arXiv preprint arXiv:2407.01449. https://arxiv.org/abs/2407.01449
  * Boukhers, Z., & Bouabdallah, A. (2022). *Vision and natural language for metadata extraction from scientific PDF documents*. Proceedings of the 22nd ACM/IEEE Joint Conference on Digital Libraries (JCDL '22), 1–5. https://doi.org/10.1145/3529372.3533295
* **Luận điểm áp dụng:**
  * **AI Vision vượt trội hơn OCR truyền thống:** Quyết định khen thưởng, giấy chứng nhận hay bằng khen chứa nhiều yếu tố thị giác (con dấu đỏ, quốc hiệu, bảng biểu, chữ ký) mà các bộ trích xuất văn bản thuần túy dễ đọc sai thứ tự dòng. Phương pháp đa phương thức kết hợp thị giác và ngôn ngữ đạt độ chính xác cao (**F1-score = 92,3%** trên ~8.800 tài liệu PDF), giúp tự động bóc tách *Số quyết định, ngày ban hành, cấp khen thưởng* ngay khi kéo thả hàng loạt tối đa 30 tệp.
  * **Khử trùng lặp ở tầng băm mật mã (Cryptographic Deduplication):** Thuật toán băm **SHA-256** tạo mã định danh duy nhất dựa trên nội dung bit của tệp, giúp phát hiện chính xác 100% các minh chứng trùng lặp ngay cả khi người dùng đổi tên tệp (ví dụ: `scan_01.pdf` và `bang_khen_final.pdf`).

### Phân hệ 2 & 3: Số Hóa Quy Chế & Đối Chiếu Quy Chế Kép (Hybrid Rule-Engine + LLM)
* **Nghiên cứu dẫn chứng:**
  * Huang, L., Yu, W., Ma, W., Zhong, W., Feng, Z., Wang, H., Chen, Q., Peng, W., Feng, X., Qin, B., & Liu, T. (2025). *A Survey on Hallucination in Large Language Models: Principles, Taxonomy, Challenges, and Open Questions*. ACM Transactions on Information Systems, 43(2). https://doi.org/10.1145/3703155 (arXiv: https://arxiv.org/abs/2311.05232)
  * Amor, R., & Dimyadi, J. (2021). *The promise of automated compliance checking*. Developments in the Built Environment, 5, 100039. https://doi.org/10.1016/j.dibe.2020.100039
  * Hamdani, R. E., Mustapha, M., Amariles, D. R., Troussel, A., Meeùs, S., & Krasnashchok, K. (2021). *A combined rule-based and machine learning approach for automated GDPR compliance checking*. Proceedings of the 18th International Conference on Artificial Intelligence and Law (ICAIL '21), 40–49. https://doi.org/10.1145/3462757.3466081
  * Fuchs, S., Witbrock, M., Dimyadi, J., & Amor, R. (2024). *Using Large Language Models for the Interpretation of Building Regulations*. arXiv preprint arXiv:2407.21060. https://arxiv.org/abs/2407.21060
* **Luận điểm áp dụng:**
  * **Kiến trúc lai (Neuro-Symbolic / Hybrid ACC):** Trong lĩnh vực *Kiểm tra tuân thủ tự động (Automated Compliance Checking)*, việc chỉ dùng LLM thuần túy để xét duyệt tiềm ẩn rủi ro "ảo giác" (*hallucination*) *(Huang et al., 2025)* và khó giải trình trước hội đồng *(Amor & Dimyadi, 2021)*. Ngược lại, nếu chỉ dùng luật cứng thì tốn nhiều công sức nhập liệu quy chế thủ công.
  * **Cách LHU Vault giải quyết:**
    1. *Khâu số hóa quy chế (Phân hệ 2):* Dùng AI đọc văn bản quy chế (PDF/DOCX) để tự động tách đa danh hiệu và điều kiện, kết hợp cơ chế **hậu kiểm trích dẫn nguyên văn (`source_quote`)** và rà soát của con người nhằm triệt tiêu sai số trước khi ban hành xuống cấp Trường/Khoa/Cá nhân.
    2. *Khâu xét duyệt (Phân hệ 3):* Chạy song song **Deterministic Rule Engine (Bộ máy luật cố định)** để đảm bảo tính chính xác tuyệt đối, giải trình được (*auditability*), lưu lịch sử bất biến, xuất trọn bộ `.zip` — đi kèm nhánh **AI đọc đánh giá trực tiếp** làm trợ lý tham khảo nhanh có bộ lọc loại bỏ hoàn toàn các thành tích ảo không tồn tại trong kho thật.

### Phân hệ 4: Mục Tiêu KPI & Lịch Cá Nhân (Self-Regulated Goal Tracking)
* **Nghiên cứu dẫn chứng:**
  * Alexiou, A., & Paraskeva, F. (2010). *Enhancing self-regulated learning skills through the implementation of an e-portfolio tool*. Procedia - Social and Behavioral Sciences, 2(2), 3048–3054. https://doi.org/10.1016/j.sbspro.2010.03.463
* **Luận điểm áp dụng:**
  * Các nghiên cứu giáo dục đại học chỉ ra rằng kho lưu trữ hồ sơ chỉ thực sự phát huy giá trị khi gắn với chu trình **Lập mục tiêu → Theo dõi tiến độ → Phản hồi khoảng trống (Gap Analysis)**.
  * Việc tự động chuyển hóa các tiêu chí còn thiếu sau khi đối chiếu quy chế thành **Mục tiêu KPI** (tự đồng bộ tiến độ khi bổ sung thành tích mới, kết hợp email nhắc hạn) giúp giảng viên và sinh viên chủ động lộ trình phấn đấu suốt năm học thay vì bị động dồn hồ sơ vào phút chót.

### Phân hệ 5: Hồ Sơ Số CV Studio & e-Portfolio Công Khai (Selective Disclosure)
* **Luận điểm kỹ thuật & bảo mật thực tiễn:**
  * Tài liệu minh chứng gốc (quyết định nâng lương, bảng điểm chi tiết, thông tin CCCD trên giấy chứng nhận) thường chứa dữ liệu nhạy cảm cá nhân (PII).
  * Phân hệ CV Studio cho phép lựa chọn thành tích từ kho lên 6 mẫu CV sẵn có (kéo thả sắp xếp cột trực quan), dùng AI Vision học mẫu từ Ảnh/PDF bên ngoài, xuất PDF A4 giữ màu hoặc bật trang công khai qua Link/QR — áp dụng nguyên tắc *Công bố có chọn lọc (Selective Disclosure)* để bảo vệ tuyệt đối tệp minh chứng gốc.

---

## 3. Bảng Đối Chiếu Nhanh (Đưa Trực Tiếp Lên Slide / Landing Page)

| Tiêu chí | Lưu trữ truyền thống (Google Drive / Thư mục) | LHU Vault (Hệ thống đề xuất) |
| :--- | :--- | :--- |
| **Cấu trúc & Trùng lặp** | Tệp thô phân cấp đơn trị; tỷ lệ trùng lặp ≥ 25% *(Dinneen & Julien, 2020)* | Dữ liệu có cấu trúc + Siêu dữ liệu trích xuất từ **AI Vision** *(Boukhers & Bouabdallah, 2022)*; khử trùng **SHA-256** |
| **Khả năng truy xuất** | Tìm thủ công theo tên file/thư mục nhớ mang máng *(Oh, 2019)* | Lọc đa chiều tức thời theo loại hình, năm học, tỷ lệ đóng góp, số quyết định |
| **Đối chiếu quy chế** | Đọc văn bản giấy/PDF và tự cộng tay, dễ bỏ sót điều kiện | Đối chiếu kép: **Rule Engine** chính xác tuyệt đối + **AI** tham khảo nhanh có hậu kiểm *(Hamdani et al., 2021)* |
| **Theo dõi & Chia sẻ** | Phải gửi cả thư mục chứa tệp gốc nhạy cảm; không nhắc hạn | Tự sinh **KPI** từ tiêu chí thiếu *(Alexiou & Paraskeva, 2010)*; xuất CV Studio/PDF/QR ẩn tệp gốc |

---

## 4. Danh Mục Tài Liệu Tham Khảo (Chuẩn APA 7th — Đã xác minh link thật)

1. Alexiou, A., & Paraskeva, F. (2010). Enhancing self-regulated learning skills through the implementation of an e-portfolio tool. *Procedia - Social and Behavioral Sciences*, *2*(2), 3048–3054. https://doi.org/10.1016/j.sbspro.2010.03.463
2. Amor, R., & Dimyadi, J. (2021). The promise of automated compliance checking. *Developments in the Built Environment*, *5*, 100039. https://doi.org/10.1016/j.dibe.2020.100039
3. Bergman, O., Beyth-Marom, R., & Nachmias, R. (2003). The user-subjective approach to personal information management systems. *Journal of the American Society for Information Science and Technology*, *54*(9), 872–878. https://doi.org/10.1002/asi.10283
4. Boukhers, Z., & Bouabdallah, A. (2022). Vision and natural language for metadata extraction from scientific PDF documents. In *Proceedings of the 22nd ACM/IEEE Joint Conference on Digital Libraries (JCDL '22)* (pp. 1–5). https://doi.org/10.1145/3529372.3533295
5. Dinneen, J. D., & Julien, C. A. (2020). The ubiquitous digital file: A review of file management research. *Journal of the Association for Information Science and Technology*, *71*(1), E1–E32. https://doi.org/10.1002/asi.24222
6. Faysse, M., Sibille, H., Wu, T., Omrani, B., Viaud, G., Hudelot, C., & Colombo, P. (2024). ColPali: Efficient Document Retrieval with Vision Language Models. *arXiv preprint arXiv:2407.01449*. https://arxiv.org/abs/2407.01449
7. Fuchs, S., Witbrock, M., Dimyadi, J., & Amor, R. (2024). Using Large Language Models for the Interpretation of Building Regulations. *arXiv preprint arXiv:2407.21060*. https://arxiv.org/abs/2407.21060
8. Hamdani, R. E., Mustapha, M., Amariles, D. R., Troussel, A., Meeùs, S., & Krasnashchok, K. (2021). A combined rule-based and machine learning approach for automated GDPR compliance checking. In *Proceedings of the 18th International Conference on Artificial Intelligence and Law (ICAIL '21)* (pp. 40–49). ACM. https://doi.org/10.1145/3462757.3466081
9. Huang, L., Yu, W., Ma, W., Zhong, W., Feng, Z., Wang, H., Chen, Q., Peng, W., Feng, X., Qin, B., & Liu, T. (2025). A Survey on Hallucination in Large Language Models: Principles, Taxonomy, Challenges, and Open Questions. *ACM Transactions on Information Systems*, *43*(2). https://doi.org/10.1145/3703155 (Preprint: https://arxiv.org/abs/2311.05232)
10. Oh, K. E. (2019). Personal information organization in everyday life: modeling the process. *Journal of Documentation*, *75*(3), 667–691. https://doi.org/10.1108/jd-05-2018-0080
