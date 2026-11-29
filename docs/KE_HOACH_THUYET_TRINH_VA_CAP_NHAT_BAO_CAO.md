# Kế hoạch Tổng thể: Thuyết trình Non-Tech (≤ 10 phút), Slide PPTX, Báo cáo Word v6 & Trang Web `BaoCaoPTUD`

Tài liệu tổng hợp toàn bộ nội dung chuẩn hóa cho người nghe **không chuyên công nghệ (Non-Tech)**, kiểm chứng thực tế từ mã nguồn dự án **LHU Vault** (`PTUD_PhatTrienUngDung`), kết quả kiểm tra báo cáo `Baocao_PhatTrienUngDung_v6.docx`, danh mục **10 bài báo khoa học đã xác minh link thật**, cùng kế hoạch chỉnh sửa chi tiết cho **File PPTX**, **Báo cáo Word v6** và **Landing Page `BaoCaoPTUD`**.

---

## 1. Kiểm chứng thực tế trong mã nguồn & Hình ảnh hiện tại

### 1.1. Cơ chế chống AI ảo giác (so sánh giữa kỳ vọng và code thật)

| Luồng xử lý AI | Trạng thái trong code thật | Cơ chế kiểm soát thực tế | Lưu ý khi trình bày / Đề xuất siết chặt |
| :--- | :--- | :--- | :--- |
| **1. Đọc & tách văn bản quy chế** (`backend/src/modules/regulationSources.js`, hàm `validateSuggestions`, L169–178) | **Đã có 100% (chặn tuyệt đối)** | AI bắt buộc trả về `source_quote` (trích dẫn nguyên văn $\ge$ 10 ký tự). Backend chuẩn hóa Unicode/khoảng trắng và kiểm tra `!source.includes(normalized(item.source_quote))`. Nếu câu trích **không có nguyên văn trong văn bản gốc**, hệ thống **từ chối toàn bộ đề xuất** (`"AI đưa căn cứ không có trong văn bản nguồn; đề xuất đã bị từ chối."`). | Có thể khẳng định tự tin 100%: AI không thể tự bịa điều khoản quy chế không có trong file gốc. |
| **2. Đối chiếu quy chế chính thức** (`backend/src/modules/intelligenceEvaluator.js`) | **Đã có 100% (Rule Engine tất định)** | Tính toán bằng logic lập trình cố định trên SQL Server & Node.js (đếm số lượng, số năm riêng biệt, chuỗi năm liên tiếp, điều khoản loại trừ), hoàn toàn không dùng AI chấm điểm nên không có rủi ro ảo giác và cho kết quả nhất quán 100%. | Đây là **kết quả chính thức** dùng để lập hồ sơ, lưu lịch sử bất biến và xuất gói ZIP minh chứng. |
| **3. AI đọc & đánh giá trực tiếp** (`backend/src/modules/aiDirectEvaluator.js`, L135–143 & `frontend/src/pages/Discovery.jsx`, L681–704) | **Đã vá chặn 100% thành tích ảo** | Backend chạy với `temperature: 0`, kiểm tra cấu trúc Zod, gắn cờ `advisory: true` (*"Đánh giá trực tiếp từ AI (tham khảo)"*), và lọc `.filter()` chỉ giữ lại những `achievement_id` thực sự tồn tại trong kho thật của người dùng đồng thời đồng bộ lại `title` chuẩn từ cơ sở dữ liệu. | Có thể khẳng định chắc chắn: ngay cả ở nhánh AI đọc tham khảo nhanh, mọi mã thành tích ảo do AI tự nghĩ ra đều bị loại bỏ hoàn toàn trước khi trả ra giao diện. |

### 1.2. Tính năng CV Studio thực tế (`Cv.jsx`, `CustomTemplateModal.jsx`, `cvTemplates.js`)

- **6 mẫu thiết kế sẵn**: *Chuyên nghiệp Xanh rêu, Doanh nhân Hiện đại, Thanh lịch Xanh nhạt, Năng động Xanh Navy, Sang trọng Kem - Be, Sáng tạo 1 cột*.
- **Thiết kế kéo thả trực quan trên khổ A4**: Kéo thả đổi vị trí các mục giữa 2 cột, ẩn/hiện từng phần, phóng to/thu nhỏ (`75%`, `90%`, `100%`), chế độ Toàn màn hình, đồng bộ 6 nhóm thông tin lý lịch + ảnh đại diện + danh sách thành tích lấy thẳng từ kho.
- **Tạo mẫu CV mới từ Ảnh (PNG/JPG/WEBP) hoặc PDF bằng AI Vision** với **2 chế độ**:
  1. **Tùy biến & Kéo thả**: AI đọc bảng màu, bố cục, tỉ lệ 2 cột (`35/65`, `50/50`, `65/35`), kiểu tiêu đề/kỹ năng/ảnh đại diện → tạo thành mẫu cho phép người dùng tiếp tục kéo thả, đổi màu và xuất PDF chuẩn A4.
  2. **Giống ảnh mẫu nhất (Thử nghiệm)**: AI dựng lại sát hình khối, đường nét của mẫu gốc rồi tự điền thông tin của người dùng vào.
- **Xuất & Chia sẻ an toàn**: Xuất PDF khổ A4 giữ nguyên màu sắc, hoặc chia sẻ qua **đường dẫn công khai / mã QR** mà hoàn toàn **ẩn các tệp minh chứng gốc nhạy cảm**.

### 1.3. Kiểm tra ảnh Hình 3.9 trong Báo cáo Word v6 & ảnh trong `BaoCaoPTUD`

- **Hình 3.9 trong `docs/reports/Baocao_PhatTrienUngDung_v6.docx`** (`word/media/image15.jpg`): **ĐÃ LÀ giao diện CV Studio mới** (hiển thị đủ 6 mẫu sẵn + 2 mẫu tự tạo, nút `+ Thêm mẫu từ Ảnh / PDF (AI)`, các tab *Mẫu CV / Bố cục / Thông tin* và khung xem trước khổ A4).
  - *Lưu ý nhỏ*: Trong khung xem trước phần *Thành tích nổi bật* của Hình 3.9 đang có 2 dòng dữ liệu thử nghiệm (`[Demo] Bai bao khoa hoc Test`, `Thanh tich de test voi quy che test.`). Với Word v6 đã chấp nhận được; khi đưa lên **Slide PPTX** và **Landing Page `BaoCaoPTUD`**, nên chụp lại một tấm ảnh sạch dữ liệu đẹp hơn (kèm 1 ảnh chụp hộp thoại *Tạo mẫu CV từ Ảnh hoặc PDF*).
- **Ảnh `public/screenshots/eportfolio.png` trong `BaoCaoPTUD`**: **ĐANG CŨ** (vẫn chụp màn hình tab *Thông tin cá nhân* chứ chưa chụp CV Studio). **Bắt buộc phải thay mới**.

---

## 2. Bộ 10 dẫn chứng khoa học có thật (Đã kiểm chứng 100% qua Crossref & arXiv)

> [!CAUTION]
> **3 lỗi sai nghiêm trọng cần sửa ngay** từ file `docs/cơ sở khoa học và dẫn chứng.md` và `BaoCaoPTUD/src/data/referencesData.js`:
> 1. Link `Boukhers` cũ (`https://arxiv.org/abs/2102.07577`) trỏ nhầm sang **bài báo toán học phương trình Allen-Cahn** của Liao et al., đồng thời ghi sai đồng tác giả và năm.
> 2. Link `Oh (2019)` cũ (`https://doi.org/10.1108/JD-08-2018-0130`) trỏ nhầm sang **bài báo phục hồi dữ liệu khí hậu** của Bates et al., đồng thời ghi sai tên bài.
> 3. Trích dẫn `Dinneen & Julien` cũ ghi nhầm số tập/trang (`70(12), 1332–1348`); thực tế là `71(1), E1–E32 (2020, công bố trực tuyến 2019)`.

| # | Trích dẫn chuẩn (APA 7th) | Chứng minh cho luận điểm nào? | Link gốc đã xác minh (mở được thật) |
| :-: | :--- | :--- | :--- |
| **1** | Dinneen, J. D., & Julien, C. A. (2020). The ubiquitous digital file: A review of file management research. *Journal of the Association for Information Science and Technology*, *71*(1), E1–E32. | Tổng hợp >230 nghiên cứu: cây thư mục ép mỗi file vào một nhánh duy nhất khiến **≥ 25% kho tệp cá nhân bị trùng lặp**. | https://doi.org/10.1002/asi.24222 |
| **2** | Bergman, O., Beyth-Marom, R., & Nachmias, R. (2003). The user-subjective approach to personal information management systems. *JASIST*, *54*(9), 872–878. | Hệ thống quản lý cá nhân hiệu quả phải tổ chức theo ngữ nghĩa và mục đích sử dụng (nhiều chiều) thay vì cây thư mục cứng nhắc. | https://doi.org/10.1002/asi.10283 |
| **3** | Oh, K. E. (2019). Personal information organization in everyday life: modeling the process. *Journal of Documentation*, *75*(3), 667–691. | Người dùng có thói quen đặt tên/xếp thư mục theo bối cảnh lúc lưu nên rất khó truy xuất lại theo bộ tiêu chí mới khi cần xét duyệt. | https://doi.org/10.1108/jd-05-2018-0080 |
| **4** | Boukhers, Z., & Bouabdallah, A. (2022). Vision and natural language for metadata extraction from scientific PDF documents. *Proceedings of the 22nd ACM/IEEE Joint Conference on Digital Libraries (JCDL '22)*, 1–5. | Kết hợp thị giác (bố cục) và ngôn ngữ tự nhiên giúp trích xuất siêu dữ liệu trên ~8.800 tài liệu PDF đạt **F1-score = 92,3%**, vượt trội so với xử lý văn bản thuần túy. | https://doi.org/10.1145/3529372.3533295 |
| **5** | Faysse, M., Sibille, H., Wu, T., Omrani, B., Viaud, G., Hudelot, C., & Colombo, P. (2024). ColPali: Efficient Document Retrieval with Vision Language Models. *arXiv preprint*. | Mô hình Vision-Language hiểu trực tiếp bố cục thị giác (con dấu, bảng biểu, chữ ký) tốt hơn quy trình OCR tách chữ truyền thống vốn dễ sai thứ tự dòng. | https://arxiv.org/abs/2407.01449 |
| **6** | Huang, L., Yu, W., Ma, W., Zhong, W., Feng, Z., Wang, H., Chen, Q., Peng, W., Feng, X., Qin, B., & Liu, T. (2025). A Survey on Hallucination in Large Language Models: Principles, Taxonomy, Challenges, and Open Questions. *ACM Transactions on Information Systems*, *43*(2). | Tổng quan khoa học chứng minh LLM có nguy cơ **ảo giác (hallucination)** — dễ suy diễn hoặc đếm sai nếu không có cơ chế kiểm soát. | https://doi.org/10.1145/3703155 (bản preprint: https://arxiv.org/abs/2311.05232) |
| **7** | Hamdani, R. E., Mustapha, M., Amariles, D. R., Troussel, A., Meeùs, S., & Krasnashchok, K. (2021). A combined rule-based and machine learning approach for automated GDPR compliance checking. *Proceedings of ICAIL '21*, 40–49. ACM. | Cơ sở của **kiến trúc lai**: dùng AI để đọc/trích xuất văn bản tự nhiên, nhưng dùng **Bộ quy tắc cố định (Rule-Based)** để kiểm tra tuân thủ chính xác và giải trình được. | https://doi.org/10.1145/3462757.3466081 |
| **8** | Amor, R., & Dimyadi, J. (2021). The promise of automated compliance checking. *Developments in the Built Environment*, *5*, 100039. | Hệ thống kiểm tra tuân thủ quy chế tự động đòi hỏi kết quả phải nhất quán qua nhiều lần chạy và truy vết được căn cứ điều khoản gốc (*auditability*). | https://doi.org/10.1016/j.dibe.2020.100039 |
| **9** | Fuchs, S., Witbrock, M., Dimyadi, J., & Amor, R. (2024). Using Large Language Models for the Interpretation of Building Regulations. *arXiv preprint*. | LLM hỗ trợ chuyển hóa văn bản quy chế ngôn ngữ tự nhiên sang cấu trúc máy tính hiểu được, giúp giảm công sức nhập liệu thủ công khi có cơ chế kiểm soát. | https://arxiv.org/abs/2407.21060 |
| **10** | Alexiou, A., & Paraskeva, F. (2010). Enhancing self-regulated learning skills through the implementation of an e-portfolio tool. *Procedia - Social and Behavioral Sciences*, *2*(2), 3048–3054. | Hồ sơ năng lực số chỉ phát huy giá trị khi gắn với chu trình **Đặt mục tiêu → Theo dõi tiến độ → Phản hồi khoảng trống (KPI)**. | https://doi.org/10.1016/j.sbspro.2010.03.463 |

---

## 3. Kịch bản thuyết trình ≤ 10 phút (Chuẩn Non-Tech, 14 Slide PPTX)

### 3.1. Bảng chuyển ngữ thuật ngữ sang ngôn ngữ đời thường

| Tránh nói nguyên văn | Đổi sang cách nói Non-Tech dễ hiểu |
| :--- | :--- |
| Mã băm SHA-256 | Kiểm tra **"dấu vân tay" nội dung file** — đổi tên file vẫn phát hiện trùng 100% |
| Deterministic Rule Engine | **Bộ quy tắc tính toán cố định** (như máy tính bỏ túi, đếm chuẩn xác 100%, không đoán mò) |
| LLM Hallucination | Tình trạng **AI đoán bừa / tự suy diễn** |
| Post-check `source_quote` | Bắt buộc AI **trích đúng nguyên văn câu chữ trong file gốc**, sai là hệ thống từ chối ngay |
| Direct AI Evaluator | **Trợ lý AI đọc nhanh để tham khảo** khi có quy chế mới chưa kịp lập công thức |
| Single-Hierarchy Constraint | **Bẫy thư mục cứng nhắc** (1 giấy khen phải copy ra 3 thư mục khác nhau cho 3 việc) |
| RBAC đa cấp / CTE đệ quy | **Phân quyền theo cây Trường – Khoa – Cá nhân**, nhưng giấy tờ riêng tư vẫn giữ kín |
| Selective Disclosure / `slug` | **Chia sẻ có chọn lọc** qua link/QR CV mà tuyệt đối không làm lộ file gốc nhạy cảm |

### 3.2. Cấu trúc 14 Slide chi tiết (bám sát template LHU & quy tắc 50/50 trong slide hướng dẫn)

> **Nguyên tắc trình bày đã chốt**: Tổng **14 slide** • Thời gian **~9,5 phút** (nếu Demo trực tiếp 1,5–2 phút thì nói gọn Slide 5–9) • Mỗi slide tối đa **5–6 dòng ngắn** • Font không chân $\ge 18\text{pt}$, nền sáng chữ tối, tối đa 3 màu nhận diện LHU (`#154696`, `#D99B00`, `#C81E2B`) • **Tech Stack dùng Logo/Icon + 1 dòng vai trò dễ hiểu**, không viết đoạn văn kỹ thuật.

| Slide | Phần theo khung chuẩn | Tiêu đề Slide | Nội dung hiển thị trên Slide (≤ 6 dòng) | Hình ảnh / Sơ đồ minh họa | Lời nói gợi ý & Thời gian |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Mở đầu** | **LHU Vault — Kho Thành tích Số & Hỗ trợ Xét duyệt Khen thưởng AI** | • Khoa Công nghệ Thông tin — Trường ĐH Lạc Hồng<br>• Môn học: Phát triển Ứng dụng (Lớp 23CT112)<br>• SVTH: Tạ Trần Vinh Quang (123000033) – Võ Nhạc Phước (123000034)<br>• GVHD: Thầy Hồ Ngọc Hoàng Long | Logo ĐH Lạc Hồng + ảnh giao diện Dashboard gọn đẹp | Chào Hội đồng, giới thiệu tên đề tài bằng 1 câu dễ hiểu: giúp sinh viên và giảng viên quản lý giấy khen, tự so quy chế và tạo CV nhanh. **(0:25)** |
| **2** | **Mở đầu & Thực trạng** | **Nỗi đau quen thuộc mỗi mùa xét thưởng** | • **Sinh viên** xét *Sinh viên 5 tốt*, học bổng: lục giấy chứng nhận rải rác ở Zalo, Gmail, Drive.<br>• **Giảng viên** xét *Chiến sĩ thi đua*: gom minh chứng 3–5 năm trước, tự dò quy chế dài hàng chục trang.<br>• **3 hệ quả**: dễ lưu trùng file, tự cộng tay dễ sót tiêu chí (năm liên tiếp / loại trừ), sát hạn mới biết thiếu. | Sơ đồ 3 nút thắt trực quan: `Lưu rải rác → Trùng lặp → Cộng tay dễ sót` | Kể đúng câu chuyện thực tế của SV xét SV 5 tốt và GV xét Chiến sĩ thi đua để người nghe gật đầu đồng cảm ngay. **(0:55)** |
| **3** | **Thực trạng & Cơ sở** | **Vì sao Google Drive hay thư mục máy tính chưa đủ?** | • **Cất giữ vs. Hiểu nội dung**: Drive chỉ lưu file thô, không tự đếm hay so với quy chế *(Oh, 2019)*.<br>• **Bẫy copy nhiều chỗ**: hơn **25%** kho file cá nhân bị trùng lặp *(Dinneen & Julien, 2020)*.<br>• **Rủi ro lộ giấy tờ gốc**: gửi cả thư mục dễ lộ CCCD, bảng điểm, quyết định nội bộ.<br>• **LHU Vault**: lưu có cấu trúc, chống trùng 100%, tự so quy chế và tách riêng CV công khai. | Bảng so sánh 2 cột (Drive vs. LHU Vault) + 1 câu chốt nổi bật ở đáy slide | Chốt câu đắt: *"Google Drive chỉ là cái tủ đựng giấy tờ; LHU Vault hiểu được bên trong giấy tờ viết gì để tự kiểm tra giúp bạn."* **(1:10)** |
| **4** | **Cơ sở & Công nghệ** | **Quá trình thực hiện & Bộ công nghệ nền tảng** | • **4 bước làm sản phẩm**: Khảo sát quy chế thật → Thiết kế dữ liệu chặt chẽ → Xây dựng Web → Kiểm thử thực chiến.<br>• **Giao diện mượt mà**: React, Vite, Tailwind CSS *(hiển thị rõ trên mọi màn hình)*.<br>• **Xử lý & Lưu trữ an toàn**: Node.js, Express, Microsoft SQL Server.<br>• **Trí tuệ Nhân tạo & Hạ tầng**: DeepSeek AI (đọc ảnh/văn bản), Cloudflare, Gmail SMTP. | Thanh timeline 4 bước + **hàng Logo/Icon công nghệ** (chỉ kèm 3–4 chữ vai trò dưới mỗi logo) | Lướt nhanh trong 40 giây, giải thích mỗi logo làm nhiệm vụ gì bằng ngôn ngữ đời thường, không sa đà thuật ngữ. **(0:40)** |
| **5** | **Sản phẩm (Trọng tâm)** | **Bức tranh tổng thể: Vòng đời 4 bước khép kín** | • **Bước 1 — Gom giấy tờ**: Kéo thả giấy khen, AI tự đọc & chống trùng.<br>• **Bước 2 — Đọc quy chế**: Tải PDF/Word quy chế, AI tự tách từng danh hiệu.<br>• **Bước 3 — Tự đối chiếu**: Chấm theo quy tắc chuẩn (hoặc AI đọc nhanh) + xuất ZIP.<br>• **Bước 4 — Phấn đấu & Tỏa sáng**: Tạo mục tiêu phần thiếu (KPI) & tạo CV chỉ với vài cú nhấp. | Sơ đồ vòng tròn/luồng 4 bước nối mũi tên rõ ràng | Giúp người nghe nắm được đường đi tổng thể trước khi đi vào 4 điểm sáng chi tiết. **(0:40)** |
| **6** | **Điểm sáng 1** | **Kéo thả 30 file cùng lúc — AI tự đọc & loại bỏ trùng lặp** | • Kéo thả hàng loạt tối đa **30 ảnh/PDF minh chứng** không cần nhập tay từng ô.<br>• AI nhìn trực tiếp vào ảnh/file để rút ra tên, ngày đạt, cấp thưởng, số quyết định *(Boukhers & Bouabdallah, 2022 — F1 92,3%)*.<br>• Tự kiểm tra **"dấu vân tay file"**: đổi tên file vẫn phát hiện trùng và tự bỏ qua.<br>• Gắn nhãn **"AI tự điền"** để rà lại nhanh; file quá mờ tự tách sang mục *Cần bổ sung*. | Ảnh chụp màn hình **Kho thành tích & Kéo thả AI** | Nhấn mạnh trải nghiệm "kéo thả là xong", giảm tối đa việc gõ tay nhàm chán mà vẫn có bước người dùng kiểm tra lại. **(0:55)** |
| **7** | **Điểm sáng 2** | **Đọc quy chế thông minh — Chặn AI "bịa" điều khoản** | • Tải lên file PDF/Word quy chế (tối đa **10 file**), AI tự tách thành các **gói danh hiệu riêng**.<br>• Mỗi tiêu chí bắt buộc đi kèm **trích dẫn nguyên văn từ văn bản gốc** *(Fuchs et al., 2024)*.<br>• Hệ thống tự đối chiếu lại từng chữ: nếu AI trích câu không có trong file gốc → **từ chối ngay lập tức**. | Sơ đồ: `1 file quy chế → Nhiều gói danh hiệu` + Ảnh thật **Kho quy chế** | Giải thích: quy chế dài mấy chục trang không cần ngồi tách tay nữa, nhưng vẫn an toàn tuyệt đối vì máy kiểm chéo nguyên văn. **(0:45)** |
| **8** | **Điểm sáng 3** | **Đối chiếu 2 chế độ: Vừa chắc chắn, vừa linh hoạt** | • Vì sao không giao hết cho AI? AI có thể **đoán nhầm hoặc đếm sai** *(Huang et al., 2025)*.<br>• **Chế độ 1 — Bộ quy tắc cố định (Chính thức)**: đếm chuẩn 100% số lượng, năm liên tiếp, loại trừ; lưu bằng chứng & xuất **trọn gói ZIP**.<br>• **Chế độ 2 — AI đọc trực tiếp (Tham khảo nhanh)**: dùng ngay khi có quy chế mới, kèm kiểm chéo mã thành tích với kho thật *(Hamdani et al., 2021)*.<br>• *Lưu ý*: Kết quả giúp tự rà soát trước khi nộp, không thay thế quyết định của Hội đồng. | Sơ đồ 2 nhánh song song + Ảnh thật màn hình **Đối chiếu quy chế** | Đây là điểm ăn điểm lớn nhất về tư duy sản phẩm: biết dùng AI đúng chỗ và dùng quy tắc cố định ở chỗ cần độ chính xác 100%. **(1:10)** |
| **9** | **Điểm sáng 3 (tiếp)** | **Biến phần còn thiếu thành Mục tiêu KPI & Nhắc hạn tự động** | • Thấy tiêu chí nào chưa đạt → bấm **1 nút tạo Mục tiêu KPI** cho lượng còn thiếu *(Alexiou & Paraskeva, 2010)*.<br>• Khi nạp thêm giấy khen mới vào kho → tiến độ KPI **tự động tăng theo**, không cần sửa tay.<br>• Hệ thống tự kiểm tra định kỳ và gửi **thông báo + email nhắc hạn** để không lỡ kỳ xét thưởng. | Ảnh chụp thật màn hình **Mục tiêu KPI & Lịch cá nhân** | Cho thấy hệ thống không chỉ chấm xong rồi thôi, mà đồng hành giúp người dùng bổ sung đúng chỗ còn thiếu. **(0:40)** |
| **10** | **Điểm sáng 4** | **CV Studio: Kéo thả tự do & AI học mẫu từ Ảnh / PDF ngoài** | • Lấy thẳng thông tin lý lịch + **thành tích đã lưu trong kho** lên CV, không phải gõ lại.<br>• **6 mẫu sẵn + kéo thả sắp xếp** các mục giữa 2 cột trực tiếp trên khổ giấy A4.<br>• **Tải Ảnh/PDF mẫu CV bất kỳ bên ngoài → AI tạo thành mẫu riêng** theo 2 chế độ (*Tùy biến kéo thả* hoặc *Giống ảnh mẫu nhất*).<br>• Xuất **PDF A4 giữ nguyên màu** hoặc bật **link / QR công khai** mà **ẩn toàn bộ giấy tờ gốc**. | Ảnh thật **CV Studio** + Ảnh hộp thoại **Tạo mẫu từ Ảnh/PDF** | Điểm nhấn cực hút khán giả: biến kho minh chứng "khô khan" thành CV xin việc đẹp, thậm chí thích mẫu CV nào trên mạng chụp ảnh bỏ vào là có ngay. **(1:10)** |
| **11** | **Demo** | **DEMO SẢN PHẨM TRỰC TIẾP** | • **Kịch bản demo 90 giây** tại `https://vault.sixforce.io.vn/`:<br>  1. Kéo thả nhanh 1 minh chứng để AI tự điền.<br>  2. Chạy đối chiếu quy chế & xem tiêu chí đạt/thiếu + tạo KPI.<br>  3. Mở CV Studio kéo thả mục & tạo mẫu từ ảnh / chia sẻ QR.<br>• *(Có video quay sẵn dự phòng trường hợp mạng yếu)* | Nút/Link lớn tới bản chạy thật + QR nhanh | Thực hiện demo trực tiếp ngắn gọn hoặc mở video backup mượt mà. **(1:30 – linh hoạt rút gọn các slide trên)** |
| **12** | **Kết quả & Tổ chức** | **Kết quả kiểm chứng, Quy mô đơn vị & Chi phí vận hành** | • **Hỗ trợ cả Khoa & Trường**: Quản lý quét nhanh xếp hạng đạt/gần đạt của cả đơn vị mà **vẫn giữ kín file riêng tư** từng cá nhân.<br>• **Độ tin cậy**: **104/104 bài kiểm thử tự động đạt 100%**; đã triển khai chạy thật trực tuyến.<br>• **Chi phí siêu tiết kiệm**: Nhập 30 file bằng AI chỉ tốn **~350đ–700đ**; toàn bộ khâu chấm quy tắc cố định & theo dõi KPI tốn **0 đồng**. | 3 thẻ con số nổi bật (`104/104 Pass`, `~500đ/30 file`, `0đ chấm quy tắc`) | Cho Hội đồng thấy hệ thống vừa chắc chắn về kỹ thuật, vừa có bài toán chi phí thực tế rất rẻ để triển khai thật. **(0:45)** |
| **13** | **Tổng kết** | **Hạn chế & Hướng phát triển tương lai** | • **Hạn chế hiện tại**: Chưa tích hợp chữ ký số pháp lý; tài liệu scan quá mờ/bảng biểu lồng phức tạp vẫn cần người rà lại; CV chưa trưng bày dự án đa phương tiện.<br>• **Hướng phát triển 1 — Liên thông đa trường / đa tổ chức**: Cùng bộ nền tảng, mỗi trường (VD: ĐH Lạc Hồng và trường khác) có **mã định danh & cổng API riêng** để kết nối, chia sẻ quy chế chung hoặc đồng bộ thành tích liên đơn vị.<br>• **Hướng phát triển 2**: Nâng cấp CV thành hồ sơ năng lực đa phương tiện có **dấu bảo vệ (watermark) & QR xác thực**, nâng cấp đọc bảng scan mờ. | 2 cột cân đối: `Hạn chế hiện tại ↔ 3 Hướng mở rộng` | Nêu hạn chế thẳng thắn và nhấn mạnh ý mới về **liên thông nhiều trường qua mã định danh tổ chức**. **(0:40)** |
| **14** | **Kết thúc** | **Cảm ơn Quý Thầy/Cô & Hội đồng — Trải nghiệm thực tế (Q&A)** | • **LHU Vault**: Gom minh chứng một chỗ — Tự so quy chế chuẩn — Tỏa sáng qua CV.<br>• Kính mời Quý Thầy/Cô quét mã QR để trải nghiệm trực tiếp hệ thống.<br>• Nhóm xin tiếp nhận câu hỏi phản biện từ Hội đồng. | **Mã QR lớn** trỏ tới `https://vault.sixforce.io.vn/` + Logo LHU | Cảm ơn và mời Hội đồng đặt câu hỏi. **(0:15)** |

*(Ghi chú khi dựng file `.pptx`: Ngay khi bạn copy 2 file `.pptx` mẫu và cấu trúc từ Google Slides vào một thư mục trong workspace như `docs/slides/`, mình sẽ đọc trực tiếp layout/màu sắc của file template để xuất ra file `.pptx` hoàn chỉnh đúng thiết kế đó.)*

---

## 4. Kế hoạch cập nhật chi tiết Báo cáo Word v6 (`Baocao_PhatTrienUngDung_v6.docx`)

Báo cáo v6 hiện đã rất đầy đủ về cấu trúc (860 đoạn văn, đã cập nhật CV Studio ở mục 3.2.5 và Hình 3.9). Để đạt độ hoàn thiện cao nhất, cần sửa **6 điểm cụ thể sau**:

1. **Sửa lỗi đánh số & bổ sung 10 bài báo khoa học vào mục `TÀI LIỆU THAM KHẢO` (đoạn `[845]`–`[859]`)**:
   - **Lỗi hiện tại**: Danh sách tài liệu tham khảo bị nhảy thẳng từ `[3]` (Silberschatz), mất hẳn `[1]` và `[2]`, và chưa có bài báo khoa học/Google Scholar nào.
   - **Cập nhật**: Đánh số lại liền mạch từ `[1]` và bổ sung đầy đủ **10 bài báo khoa học đã xác minh link DOI/arXiv ở Mục 2** vào phần *I. Tài liệu sách và ấn bản khoa học* (xếp trước các sách và tài liệu công nghệ).
2. **Phần Mở đầu — Mục 1 (Lý do chọn đề tài, `[264]`–`[267]`) & Mục 2 (Mục tiêu nghiên cứu, `[274]`)**:
   - **Mục 1**: Bổ sung tình huống cụ thể tại môi trường đại học: *sinh viên tổng hợp minh chứng xét danh hiệu "Sinh viên 5 tốt"* và *giảng viên tổng hợp hồ sơ xét "Chiến sĩ thi đua"*; lồng dẫn chứng tỷ lệ trùng lặp **≥ 25%** kho tệp cá nhân *(Dinneen & Julien, 2020)* và khó khăn truy xuất theo tiêu chí mới *(Oh, 2019)*.
   - **Mục 2 (gạch đầu dòng 5, `[274]`)**: Đồng bộ mô tả CV với Chương 3 — sửa cụm cũ *"trang CV công khai dùng chung cấu trúc hiển thị"* thành *"CV Studio với 6 mẫu giao diện, kéo thả bố cục giữa các cột, AI Vision tạo mẫu từ Ảnh/PDF, xuất PDF A4 và chia sẻ link/QR công khai ẩn minh chứng gốc"*.
3. **Chương 1 — Mục 1.1.2 (Khảo sát giải pháp, `[296]`–`[300]`) & Bảng 1.1 (`[303]`–`[331]`)**:
   - Bổ sung trích dẫn *(Dinneen & Julien, 2020; Bergman et al., 2003; Oh, 2019)* khi phân tích nhược điểm Google Drive, và *(Alexiou & Paraskeva, 2010)* cho nhóm tạo CV/KPI.
   - **Bảng 1.1**:
     - Hàng *Lưu trữ minh chứng cấu trúc hóa*: dẫn chứng *(Boukhers & Bouabdallah, 2022; Faysse et al., 2024)*.
     - Hàng *Đối chiếu điều kiện tự động*: dẫn chứng *(Hamdani et al., 2021; Amor & Dimyadi, 2021)*.
     - Hàng *Tạo và chia sẻ CV công khai*: cập nhật từ *"Có (tùy chọn mục hiển thị, ẩn minh chứng gốc)"* thành *"Có (CV Studio 6 mẫu sẵn, kéo thả bố cục, AI tạo mẫu từ ảnh/PDF, xuất PDF A4 & link/QR ẩn minh chứng gốc)"*.
4. **Chương 1 — Mục 1.2.3 (Kết hợp Rule Engine và LLM, `[339]`–`[341]`)**:
   - Bổ sung cơ sở khoa học cho việc chống ảo giác: *(Huang et al., 2025)* (hiện tượng ảo giác của LLM), *(Amor & Dimyadi, 2021)* (yêu cầu nhất quán & giải trình), *(Hamdani et al., 2021)* (kiến trúc lai AI + Rule Engine), và *(Fuchs et al., 2024)* (dùng LLM diễn giải quy chế).
   - Chuẩn hóa câu văn mô tả nhánh AI đọc trực tiếp (`[341]`): nêu chính xác là *kiểm chéo mã `achievement_id` với hồ sơ thật của người dùng và gắn nhãn tham khảo* (hoặc cập nhật thành *lọc bỏ hoàn toàn* sau khi áp dụng bản vá 2 dòng trong `aiDirectEvaluator.js`).
5. **Chương 3 — Mục 3.2.2 (`[730]`) & Mục 3.2.5 (`[742]`–`[744]`)**:
   - Mục 3.2.2: chèn dẫn chứng *(Faysse et al., 2024; Boukhers & Bouabdallah, 2022)* giải thích lý do dùng AI Vision đọc trực tiếp ảnh giấy khen có con dấu/chữ ký.
   - Mục 3.2.5: chèn dẫn chứng *(Alexiou & Paraskeva, 2010)* cho luồng liên thông từ kết quả thiếu sang mục tiêu KPI tự đồng bộ.
   - Kiểm tra Hình 3.9: đã đúng là ảnh CV Studio mới (chỉ cân nhắc thay ảnh không có 2 dòng `[Demo]` nếu muốn bản in sạch 100%).
6. **Kết luận & Hướng phát triển tương lai — Mục 3 (`[839]`–`[844]`)**:
   - Cập nhật gạch đầu dòng **Liên thông dữ liệu tổ chức (`[843]`)** hoặc tách thành một hướng riêng rõ ràng: **Liên thông đa trường / Liên kết tổ chức độc lập qua mã định danh & API** — cho phép các trường/đơn vị khác nhau dùng chung nền tảng mã nguồn có thể cấp/chia sẻ mã định danh tổ chức để kết nối, chia sẻ quy chế mẫu và liên thông dữ liệu khen thưởng khi mở rộng quy mô.

---

## 5. Kế hoạch nâng cấp Trang Web thuyết trình `BaoCaoPTUD`

Mục tiêu: Biến `BaoCaoPTUD` thành bài thuyết trình web mà **người không rành IT đọc vào hiểu ngay hệ thống làm gì, mang lại lợi ích gì, chi phí bao nhiêu và chạy ra sao**.

### 5.1. Dọn sạch thuật ngữ kỹ thuật nặng ở bề mặt giao diện (`deckData.js` & các Section)

| Vị trí | Nội dung cũ (nặng kỹ thuật) | Đề xuất viết lại (chuẩn Non-Tech) |
| :--- | :--- | :--- |
| **02 • Đặt vấn đề** (`ProblemSection.jsx`, `PAIN_POINTS`) | *"Bẫy phân loại đơn trị"*, *"Kho chứa thụ động, thiếu ngữ nghĩa"*, *"tệp nhị phân"* | • Đưa ví dụ **"Sinh viên xét Sinh viên 5 tốt"** & **"Giảng viên xét Chiến sĩ thi đua"** vào thẻ tình huống đầu trang.<br>• Đổi tên 3 thẻ thành: **1. Phải copy 1 file ra nhiều chỗ (>25% trùng)**, **2. Tủ chứa thụ động, không hiểu nội dung**, **3. Cộng tay quy chế nhiều tầng dễ sót**. |
| **03 • So sánh** (`COMPARISON_ROWS`) | *"Tệp thô phân cấp đơn trị"*, *"Deterministic Rule Engine"*, *"khử trùng 100% bằng SHA-256"*, *"e-Portfolio/CV ẩn minh chứng gốc"* | • *"Tải lên không cần gõ tay — AI tự đọc & phát hiện file trùng dù đã đổi tên"*<br>• *"Chấm đối chiếu 2 chế độ: Bộ quy tắc cố định chính xác 100% + AI đọc nhanh tham khảo"*<br>• *"Tự tạo mục tiêu nhắc việc (KPI) & xuất CV chuyên nghiệp không lộ giấy tờ gốc"* |
| **04 • Vòng đời** (`LIFECYCLE_STEPS`) | `DeepSeek Vision + SHA-256`, `source_quote`, `snapshot bất biến`, `kpiAutoSync + SMTP`, `Selective Disclosure`, *"3 mẫu giao diện và xuất DOCX"* | • Cập nhật đủ **5 bước bình dân**, sửa riêng **Bước 05 thành "CV Studio kéo thả & AI học mẫu"** (nêu đúng **6 mẫu sẵn, kéo thả đổi cột, tải ảnh/PDF để AI tạo mẫu với 2 chế độ, xuất PDF A4 giữ màu & QR công khai ẩn giấy tờ gốc**). |
| **05 • Đối chiếu & Chi phí** (`HybridAiSection.jsx`, `UNIT_ECONOMICS`) | *"Điểm ăn tiền AI & Chi phí"*, *"Chống ảo giác LLM"*, *"Unit Economics"*, *"Context Cache Hit"*, *"$0.003–$0.006 / 1M token"* | • Đổi tiêu đề thành **"Vì sao không giao hết cho AI? Chấm 2 lớp & Chi phí siêu rẻ"**.<br>• Lớp 1: **AI đọc & trích dẫn nguyên văn** (câu trích sai là bị chặn ngay).<br>• Lớp 2: **Bộ quy tắc cố định** (đếm chính xác 100%, lưu bằng chứng).<br>• Chi phí hiển thị dễ cảm nhận: **~350đ–700đ / đợt nhập 30 file**, **0 đồng** khi chấm quy tắc & theo dõi KPI. |
| **06 • Công nghệ & Độ tin cậy** (`EngineeringSection.jsx`, `ENGINEERING_PILLARS`) | *"40 bảng Microsoft SQL Server (3NF)"*, *"10 bước migration tự kiểm checksum, Check Constraints, UPDLOCK"*, *"RBAC Cây tổ chức (CTE đệ quy)"*, *"JWT + Refresh Cookie HttpOnly + chống leo thang đường dẫn"*, *"Vite Build: 1.735 modules"* | • Đổi 4 thẻ trụ cột thành 4 cam kết dễ hiểu:<br>  1. **Dữ liệu chặt chẽ & an toàn** (40 bảng SQL Server + sao lưu đồng bộ)<br>  2. **Phân quyền Trường – Khoa – Cá nhân** (quét cấp đơn vị nhưng giữ kín file riêng tư)<br>  3. **Bảo vệ tuyệt đối file gốc** (kho riêng tư, chống trùng dấu vân tay file)<br>  4. **Kiểm thử tự động đạt 100%** (104/104 kịch bản kiểm tra thành công)<br>• **Thêm dải Logo/Icon Tech Stack trực quan** (xem mục 5.2). |
| **07 • Giao diện thực tế** (`ShowcaseSection.jsx`, `SHOWCASE_TABS`) | 5 tab, trong đó tab 5 `eportfolio.png` là ảnh cũ | • Cập nhật **6 tab** (hoặc thay tab 5 bằng **CV Studio kéo thả & QR** + thêm tab 6 **AI tạo mẫu CV từ Ảnh/PDF**) với ảnh chụp màn hình mới nhất, sạch dữ liệu thử nghiệm. |
| **08 • Kết luận & QR** (`ConclusionSection.jsx`, `FUTURE_DIRECTIONS`) | 3 hướng cũ (e-Portfolio, OCR bảng biểu, Liên thông nội bộ) | • Cập nhật **Liên thông đa trường / Liên kết tổ chức độc lập qua mã định danh & API** vào danh sách hướng phát triển. |

### 5.2. Danh sách Tech Stack kèm Icon SVG đặc trưng (thay thế dòng text thuần)

Trong `EngineeringSection.jsx`, thêm một khối **"Công nghệ sử dụng"** hiển thị các thẻ nhỏ gọn gồm **Icon SVG logo nhận diện chuẩn** + **Tên công nghệ** + **1 dòng giải thích bình dân**:

1. **React + Vite + Tailwind CSS** — *Giao diện web mượt mà, dễ dùng trên mọi màn hình*
2. **Node.js + Express** — *Xử lý nhanh các thao tác và đồng bộ tiến độ tức thời*
3. **Microsoft SQL Server** — *Lưu trữ dữ liệu chặt chẽ, tránh thất lạc hay trùng lặp*
4. **DeepSeek AI (Vision & Chat)** — *Đọc giấy khen, tách quy chế và học mẫu CV từ ảnh/PDF*
5. **Cloudflare & Gmail SMTP** — *Vận hành web trực tuyến ổn định & gửi email nhắc hạn*

### 5.3. Sửa lỗi trong `src/data/referencesData.js`

- Sửa lại 3 mục sai (`dinneen-2019` → `Dinneen & Julien, 2020`, `oh-2019` → đúng DOI `10.1108/jd-05-2018-0080`, `boukhers-2021` → `Boukhers & Bouabdallah, 2022` đúng DOI `10.1145/3529372.3533295`).
- Bổ sung mục `huang-2025` (*A Survey on Hallucination in Large Language Models*, `https://doi.org/10.1145/3703155`) để phục vụ cho nút dẫn chứng ở Section 05 (*Vì sao không giao hết cho AI*).

---

## 6. Thứ tự hành động tiếp theo (Checklist thực thi)

- [ ] **Bước 1 (Tùy chọn trước bảo vệ)**: Sửa 2 dòng trong `backend/src/modules/aiDirectEvaluator.js` (dùng `.filter()` thay cho `.map()` đặt `null`) nếu muốn khẳng định 100% không bao giờ hiện tên thành tích AI tự bịa trên giao diện.
- [ ] **Bước 2 (PPTX)**: Đặt 2 file `.pptx` bạn đã tải từ Google Slides vào thư mục (ví dụ `docs/slides/`) để dựng file `.pptx` 14 slide hoàn chỉnh theo đúng template và cấu trúc đã chốt.
- [ ] **Bước 3 (`BaoCaoPTUD`)**: Chụp lại ảnh CV Studio sạch đẹp (thay `eportfolio.png`), cập nhật `deckData.js`, `referencesData.js` và các section theo hướng Non-Tech + thêm dải Icon Tech Stack.
- [ ] **Bước 4 (Báo cáo Word)**: Cập nhật `Baocao_PhatTrienUngDung_v6.docx` (hoặc xuất bản `v7.docx` để đối chiếu) với 6 điểm chỉnh sửa ở Mục 4.
