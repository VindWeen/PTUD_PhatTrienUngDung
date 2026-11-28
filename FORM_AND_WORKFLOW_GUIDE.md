# Hướng dẫn form Kho thành tích và Kho quy chế

Tài liệu mô tả luồng hiện tại theo mã frontend, API và fixture demo. Các ví dụ minh họa thao tác trên form, với dữ liệu mẫu từ repo. Đường dẫn API dưới đây tương đối với API base của ứng dụng, mặc định là `/api/v1`.

## 1. Kho thành tích — /achievements

### Bước 1. Mở ngăn nhập liệu

Bấm **Thêm thành tích** để mở **Thêm thành tích mới**, hoặc bấm biểu tượng bút chì **Sửa thành tích** ở một dòng để mở ngăn sửa đã điền dữ liệu cũ. Khi sửa, mục **Minh chứng** của bản ghi hiện lên trước phần **Nhập nhanh từ minh chứng**.

| Nhãn trên giao diện | Kiểu nhập | Bắt buộc | Dữ liệu |
|---|---|---|---|
| Tên thành tích * | Ô văn bản, tối đa 300 ký tự | Có | `title` |
| Ngày đạt * | Ô chọn ngày | Có | `achievedAt`, ngày hợp lệ dạng YYYY-MM-DD |
| Loại thành tích | Dropdown, mặc định **Chưa chọn loại** | Không | `achievementTypeId`, ID danh mục hoạt động từ `GET /achievements/catalogs`. Nếu loại cũ đã nằm ngoài danh mục trả về, có lựa chọn **Loại đã lưu**. |
| Đơn vị cấp / Ban tổ chức | Ô văn bản, tối đa 300 ký tự | Không | `issuer` |
| Lĩnh vực hoạt động | Ô văn bản với bản ghi mới | Không | `attributes.category` |
| Vai trò tham gia | Ô văn bản với bản ghi mới | Không | `attributes.role`. Với loại công bố, gợi ý nhập là «Ví dụ: Tác giả chính, đồng tác giả». |
| Xếp loại / Giải thưởng | Ô văn bản với bản ghi mới | Không | `attributes.grade` |
| Mô tả chi tiết | Ô nhiều dòng, tối đa 20.000 ký tự | Không | `description` |
| Kéo thả hoặc chọn tài liệu để AI đọc | Kéo thả hoặc chọn 1 hay nhiều tệp PDF, DOCX, JPG, JPEG hoặc PNG (khi thêm mới hỗ trợ chọn nhiều tệp tối đa 30 tệp cho luồng nhập hàng loạt) | Không | Chọn 1 tệp khởi chạy trích xuất đơn lẻ; chọn nhiều tệp (hoặc thả vào vùng batch) gọi `POST /ingest/achievements/batch`. |
| Kéo thả hoặc chọn tệp minh chứng | Bộ chọn một tệp với cùng định dạng, trong mục **Minh chứng** của bản ghi đã có | Không | Tải lên ngay; dùng được trong ngăn xem và ngăn sửa. |
| Tên thông tin khác | Ô văn bản tối đa 80 ký tự và nút **Thêm** | Không | Tạo một khóa trong `attributes`. Giá trị được nhập ở ô sinh ra sau đó. |

Drawer không có ô nhập `levelCode`. Trạng thái form vẫn gửi trường này, mặc định chuỗi rỗng khi thêm và giữ giá trị đã lưu khi sửa.

### Bước 2. Chọn loại và điền thông tin bổ sung

Hàm `dynamicAchievementFields` tìm từ khóa trong **mã và tên** loại thành tích viết thường. Nhánh đầu tiên khớp quyết định bộ trường theo bảng, sau đó giao diện nối thêm các trường công nhận có trong schema của loại.

| Loại hoặc dấu hiệu nhận diện | Ô hiện thêm trong **Thông tin chi tiết bổ sung** |
|---|---|
| «giảng dạy», «teaching», «giờ giảng» | **Số tiết quy đổi** (`teaching_periods`, số từ 0), **Năm học** (`academic_year`, văn bản). |
| «bài báo», «công bố», «scientific paper», «publication», «journal» | **Tỷ lệ đóng góp (%)** (`contribution_percent`, số từ 0 đến 100). Ví dụ ở seed là **[DEMO] Công bố khoa học**. |
| «tình nguyện», «dịch vụ cộng đồng», «community», «volunteer» | **Số giờ hoạt động** (`hours`, số từ 0). |
| Loại có `recognition_scope` trong `attributeSchema.properties` | **Phạm vi được công nhận**, dropdown gồm **Chưa xác định**, **Cơ sở**, **Bộ, ban, ngành**, **Tỉnh**, **Toàn quốc** theo schema seed. |
| Loại có `has_recognition_doc` trong schema | **Đã có văn bản công nhận hiệu quả hoặc phạm vi của cấp có thẩm quyền**, dropdown **Chưa xác định / Có / Không** theo schema seed. |
| Loại còn lại | Không sinh ô theo từ khóa. Các nút thêm nhanh và ô thêm thuộc tính vẫn dùng được. |

Mọi ô động đều tùy chọn. Seed gắn hai trường công nhận cho **[DEMO] Sáng kiến** và **[DEMO] Đề tài KH&CN**, còn **Lao động tiên tiến**, **Đánh giá nhiệm vụ**, **Xác nhận áp dụng**, **Chiến sĩ thi đua** không tự sinh các ô đó theo schema seed. Form chỉ tự làm hiện hai khóa schema được nêu trên, không tự dựng toàn bộ schema tùy ý.

- Có thể bấm các nút thêm nhanh **Số giờ hoạt động**, **Số quyết định**, **Năm học**, **Tỷ lệ đóng góp (%)** nếu khóa đó chưa xuất hiện. Hoặc nhập **Tên thông tin khác**, bấm **Thêm** hay Enter, rồi điền giá trị dưới nhãn vừa tạo. Nút thùng rác bỏ dòng thuộc tính.
- Tên khóa được cắt khoảng trắng hai đầu. UI từ chối tên trống, tên đã có, tên của ô cơ bản hoặc động đang hiện, và các khóa `__proto__`, `constructor`, `prototype`. Đổi loại thay đổi các ô tự hiện; dữ liệu thuộc tính đã nhập vẫn nằm trong form và có thể hiện thành dòng bổ sung.
- Khóa tự đặt thường nhận văn bản. `hours`, `teaching_periods`, `contribution_percent`, `recognition_year` dùng ô số. Giá trị số đã lưu cũng dùng ô số, boolean đã lưu dùng dropdown, còn object/mảng đã lưu được hiển thị dạng đọc. Giá trị chuỗi rỗng bị bỏ khỏi payload; số 0 và boolean false vẫn được gửi.

**Ví dụ từ seed.** Hồ sơ `gv-du` có **Công nhận sáng kiến cải tiến học liệu**. Khi mở sửa, loại **[DEMO] Sáng kiến** làm hiện phạm vi **Cơ sở** và giá trị **Có** ở ô văn bản công nhận. Bản ghi seed có thêm `kind: "sang-kien"`. Nếu tạo lại bằng form, chỉ chọn loại sẽ lưu ID danh mục, chưa sinh `kind`; có thể thêm khóa `kind` thủ công và nhập `sang-kien` để thử rule seed dùng khóa này. Tương tự, ô **Vai trò tham gia** lưu văn bản, nên rule so sánh mã `CHU_NHIEM` chỉ nhận đúng mã, không tự chuyển chữ «Chủ nhiệm». Chọn **Có** là khai báo riêng, thao tác tải PDF lên không tự đặt giá trị này.

### Bước 3. Trích xuất và duyệt gợi ý AI

1. Kéo thả hoặc chọn tệp trong **Nhập nhanh từ minh chứng**. Frontend gửi multipart với trường `file` tới `POST /achievements/ai-extract`. Backend kiểm tra loại, nội dung và giới hạn upload (mặc định 10 MiB), rồi gọi `extractCertificateInfo`. Lần gọi này chỉ trả gợi ý; file chưa được lưu vào hồ sơ.
2. Giao diện hiện tên tệp, trạng thái đọc và các nút **Quét lại**, **Xem tệp**, **Bỏ tệp**. PDF/ảnh có thể xem trong UI. Với tệp đã lưu, mở **Sửa thành tích** rồi chọn **Trích xuất lại**; app tải tệp qua API có xác thực rồi gửi lại vào API trích xuất.
3. Khi **thêm mới**, gợi ý khác giá trị hiện tại được tự điền vào ô trống. Nếu ô đã có nội dung, thay đổi chờ duyệt. Khi **sửa**, **Quét lại** hoặc **Trích xuất lại**, mọi gợi ý khác giá trị hiện tại đều chờ duyệt. Chọn **Áp dụng đề xuất** hoặc **Giữ dữ liệu hiện tại** cho toàn bộ danh sách trước khi lưu. Các ô được AI điền có thể mang nhãn **AI điền**. Khi trích xuất lỗi, vẫn có thể nhập tay.

| Dữ liệu AI | Đích trên form |
|---|---|
| `title`, `issueDate`, `issuer` | **Tên thành tích**, **Ngày đạt**, **Đơn vị cấp / Ban tổ chức**. Ngày chỉ được nhận nếu hợp lệ đúng YYYY-MM-DD. |
| `achievementType` | **Loại thành tích**, chỉ khi khớp đúng mã hoặc tên trong danh mục sau khi bỏ khoảng trắng hai đầu và chuẩn hóa chữ hoa/thường. |
| `decisionNumber`, `academicYear`, `recognitionYear` | **Số quyết định**, **Năm học**, **Năm công nhận** trong thuộc tính. |
| `teachingPeriods`, `contributionPercent`, `hours` | **Số tiết quy đổi**, **Tỷ lệ đóng góp (%)**, **Số giờ hoạt động**. |
| `role`, `grade`, `category` | **Vai trò tham gia**, **Xếp loại / Giải thưởng**, **Lĩnh vực hoạt động**. Mã lĩnh vực nhận diện được chuyển thành **Giảng dạy**, **Nghiên cứu khoa học** hoặc **Hoạt động cộng đồng**. |

Thuộc tính AI điền có thể hiện như dòng bổ sung khi loại đang chọn chưa có ô động tương ứng. Bản ánh xạ không đưa kết quả vào **Mô tả chi tiết**, `levelCode`, `kind`, phạm vi công nhận hay ô có văn bản công nhận. File DOCX minh chứng do seed sinh là tài liệu giả lập; bảng trên mô tả dữ liệu UI có thể nhận khi tài liệu thực sự chứa thông tin tương ứng.

### Bước 4. Lưu thông tin và tệp

**Lưu thành tích** gửi JSON tới `POST /achievements` hoặc `PATCH /achievements/:id`. Ví dụ mô phỏng bản ghi sáng kiến trên, với ID danh mục minh họa:

```json
{
  "title": "Công nhận sáng kiến cải tiến học liệu",
  "achievedAt": "2026-08-12",
  "description": "",
  "issuer": "",
  "achievementTypeId": 3,
  "levelCode": "",
  "attributes": {
    "kind": "sang-kien",
    "recognition_scope": "BASE",
    "has_recognition_doc": true
  }
}
```

Backend kiểm tra tiêu đề, ngày và ID loại nếu có, lưu loại ở cột riêng và lưu thuộc tính vào `attributes_json`. API nhận danh mục bỏ trống dưới dạng `null`. Khi lưu bản ghi thành công, frontend mới gửi tệp đang chờ qua multipart `POST /achievements/:id/evidences`. Nếu lần tải này thất bại, bản ghi thành tích đã được lưu và có nút **Thử tải lại**. Tệp cũ có thể xem, tải, trích xuất lại hoặc xóa bằng hành động riêng.

### Luồng nhập hàng loạt V3 (`POST /ingest/achievements/batch`) & Thùng rác

- **Kéo thả hàng loạt:** Khi chọn nhiều tệp (tối đa 30 tệp, 10 MB/tệp), backend kiểm tra mã băm SHA-256 trên kho cá nhân (bỏ qua trùng lặp với trạng thái `SKIPPED_DUPLICATE`) và đẩy các tệp mới vào hàng đợi xử lý nền (concurrency 3). Frontend polling `GET /ingest/batches/:id` hiển thị tiến độ *Thành công* / *Cần bổ sung* (`NEEDS_MANUAL`).
- **Tự lưu & rà soát:** Các tệp trích xuất thành công được tự động lưu vào kho với nhãn **`AI tự điền`** (`ai_origin=1`, `ai_confidence`), phân loại 2 lớp (danh mục chuẩn + `tags` trong `attributes_json`) và tự đồng bộ KPI liên kết (`kpiAutoSync.js`). Khi mở sửa hoặc xác nhận nhanh, UI gọi `PATCH /achievements/:id/ai-review`.
- **Xóa vĩnh viễn:** Trong tab Thùng rác, thành tích đã xóa mềm có thể khôi phục (`POST /achievements/:id/restore`) hoặc xóa vĩnh viễn (`DELETE /achievements/:id/permanent`).

Nguồn mã: [Achievements.jsx](frontend/src/pages/Achievements.jsx), [achievementFields.js](frontend/src/pages/achievementFields.js), [vaultRoutes.js](backend/src/modules/vaultRoutes.js), [ingestionRoutes.js](backend/src/modules/ingestionRoutes.js), [seed-lecturer-demo.mjs](scripts/seed-lecturer-demo.mjs).

## 2. Kho quy chế — /regulations

### Bước 1. Tạo quy chế và bản nháp đầu tiên

Bấm **Tạo quy chế**. Modal **Tạo quy chế và bản nháp đầu tiên** gom thông tin quy chế và phiên bản vào một lần gửi.

| Nhãn trên giao diện | Kiểu nhập | Bắt buộc hoặc mặc định |
|---|---|---|
| Mã quy chế * (ví dụ: QC-NCKH-2026) | Văn bản | Bắt buộc, API tối đa 80 ký tự. |
| Tên quy chế * | Văn bản | Bắt buộc, API tối đa 300 ký tự. |
| Chủ sở hữu ban hành | Dropdown | Mặc định **Cá nhân tôi**. Có thể chọn tổ chức mà người dùng có cả quyền tạo và quản lý quy chế. |
| Tên phiên bản * (ví dụ: v1.0, 2026-CT) | Văn bản | Bắt buộc, mặc định `v1.0` khi tạo lần đầu, API tối đa 80 ký tự. |
| Tên nguồn hoặc văn bản căn cứ * | Văn bản | Bắt buộc, API tối đa 500 ký tự. |
| Hiệu lực từ ngày * | Ô ngày | Bắt buộc, mặc định ngày hiện tại theo UTC trong code. |
| Hiệu lực đến ngày (để trống nếu vô hạn) | Ô ngày | Tùy chọn; nếu nhập, phải bằng hoặc sau ngày bắt đầu. |
| Loại nguồn văn bản | Dropdown | **Văn bản chính thức** (`OFFICIAL`), **Tự đặt / nhập thủ công** (`MANUAL`, mặc định), **Nguồn minh họa** (`DEMO`). |
| Cơ quan / Đơn vị ban hành | Văn bản | Tùy chọn, API tối đa 500 ký tự. |
| Cách kết hợp các tiêu chí bắt buộc | Dropdown | **Tất cả tiêu chí bắt buộc phải đạt (AND)** mặc định, hoặc **Ít nhất một tiêu chí bắt buộc đạt (OR)**. |
| Nhóm đối tượng áp dụng | Bốn checkbox | **Sinh viên**, **Giảng viên**, **Nhân viên**, **Khác**. Có thể chọn nhiều; bỏ hết gửi `applicability: {}`, tức áp dụng chung. |
| Điều khoản đã hỗ trợ tự động | Ô nhiều dòng | Tùy chọn, mỗi dòng một ghi chú trong `coverage.automated`. |
| Điều khoản cần kiểm tra thủ công | Ô nhiều dòng | Tùy chọn, mỗi dòng một ghi chú trong `coverage.manual`. |

**Tiếp tục thiết lập tiêu chí** gửi `POST /regulations/documents` với `code`, `name`, `owner_organization_id` nếu chọn tổ chức, và `first_version` chứa dữ liệu phiên bản. Backend tạo cả hai trong cùng giao dịch, sau đó UI mở chi tiết bản nháp. Modal này không có ô mô tả cấp quy chế, URL nguồn, ngày thu thập, ghi chú **Chưa hỗ trợ**, checkbox công khai/nội bộ hay input tệp. API có một số trường tương ứng; ví dụ UI gửi URL nguồn trống là `null`, và API mặc định `is_public` và `is_internal` là false. Phân phối được quản lý riêng trong chi tiết quy chế nếu có quyền. Khi tạo phiên bản sau, UI dùng lại các ô phiên bản và gửi `POST /regulations/documents/:id/versions`.

### Bước 2. Thêm nhóm và tiêu chí

Ở bản nháp có quyền quản lý, mở **Danh mục tiêu chí xét duyệt**, bấm **Thêm nhóm** hoặc **Thêm tiêu chí**. Khi có cấu hình, dùng **Sửa nhóm** hoặc **Sửa tiêu chí** trên mục tương ứng.

| Form | Nhãn và cách nhập |
|---|---|
| Nhóm | **Mã** và **Tên** là ô văn bản bắt buộc, tối đa 80 và 300 ký tự. **Điều kiện đạt nhóm** là dropdown **Đạt tất cả** (`AND`, mặc định) hoặc **Đạt ít nhất một** (`OR`). Checkbox **Bắt buộc** mặc định bật với nhóm mới. |
| Tiêu chí — thông tin chung | **Mã**, **Tên** và **Căn cứ** là ô văn bản bắt buộc, giới hạn 80, 300 và 1.000 ký tự. **Mô tả** là ô nhiều dòng tùy chọn, tối đa 20.000 ký tự. **Nhóm tiêu chí** là dropdown, mặc định **Không thuộc nhóm**. **Cách xét** là dropdown **Đối chiếu tự động** (mặc định), **Xét thủ công**, **Chưa hỗ trợ**. Checkbox **Bắt buộc** mặc định bật khi thêm. |
| Tiêu chí — rule đơn giản | **Loại thành tích được tính** là dropdown danh mục, mặc định **Mọi loại thành tích**. **Quan hệ** là dropdown **Ít nhất** (mặc định), **Nhiều nhất**, **Đúng bằng**. **Số lượng** là ô số nguyên bắt buộc, mặc định 1, từ 0 đến 10¹². Các ô này vẫn hiện với rule đơn giản nếu đổi **Cách xét**. |

Form gửi `POST /regulations/versions/:id/groups` hoặc `/criteria` khi thêm, `PATCH /regulations/groups/:id` hoặc `/regulations/criteria/:id` khi sửa. Với tiêu chí mới, form tự sinh `rule.type = "count"`, `target` từ ô **Số lượng**, `comparator` từ **Quan hệ** và đơn vị mặc định `thành tích`. Nếu chọn loại, UI sinh đúng một filter `achievement_type_id eq <ID>`; chọn **Mọi loại thành tích** gửi mảng filter rỗng. **Xét thủ công** và **Chưa hỗ trợ** được evaluator trả về dạng thiếu dữ liệu/cần rà soát, kể cả khi payload có cấu hình đếm.

**Phạm vi của trình sửa.** UI hiện có form trực quan cho rule đếm đơn giản và không có ô nhập JSON. API và evaluator nhận thêm `sum`, `boolean`, `distinct_years`, nhóm rule lồng `AND/OR`, các mốc `from/to`, cửa sổ `last_years`, năm liên tiếp và các filter chi tiết. Form hiện không có ô để chọn các loại rule đó, điều kiện theo `attributes.*`, ngày của rule, đơn vị đo, thứ tự, tiêu chí loại trừ hay `require_ungrouped`. Khi sửa rule nâng cao đã có, UI báo quy tắc hiện tại được giữ và chỉ gửi thông tin chung. `regulationRule.js` chuyển các rule đã lưu thành câu mô tả hoặc cây **Và/Hoặc**; phần hiển thị này không phải trình cấu hình rule.

**Ví dụ từ repo.** Có thể dùng form để tạo tiêu chí «Có ít nhất một quyết định Chiến sĩ thi đua cơ sở»: chọn **[DEMO] Chiến sĩ thi đua**, **Ít nhất**, **1**, và điền căn cứ. Tiêu chí seed của `QC-CSTDBT-2026` lại đếm **ba năm liên tục** theo ngày đạt và lọc `attributes.kind = "cstd"`. Giao diện đọc được mô tả rule seed này, còn form hiện tại chỉ tạo được ví dụ đếm đơn giản bên trên.

### Bước 3. Nguồn PDF/DOCX, Tự tách đa danh hiệu AI & Lưu trữ

1. **Tải lên tự tách đa danh hiệu (Zero-Friction V3):** Tại màn hình Kho quy chế, người dùng có thể kéo thả hoặc chọn tệp PDF/DOCX (tối đa 10 tệp từ UI, 20 MB/tệp) để gọi `POST /regulations/auto-ingest`. Backend trích xuất văn bản, gọi AI (`proposeMultiAwardRegulation` qua DeepSeek `thinking: enabled`, `reasoning_effort: "low"`) tách thành nhiều gói danh hiệu độc lập kèm hậu kiểm `source_quote` khớp nguyên văn, tự động tạo quy chế cá nhân (`ai_extracted=1`), đánh dấu đã duyệt, công bố (`PUBLISHED`) và tạo `OWNED` adoption để khám ngay.
2. **Nguồn PDF/DOCX trên từng bản nháp:** Phần **Văn bản nguồn & Tài liệu căn cứ** trong chi tiết phiên bản cho xem tên nguồn, cơ quan, đối tượng, loại nguồn, trích dẫn và ghi chú, xem PDF qua blob hoặc bản văn DOCX và **Tải văn bản**. Trên bản nháp có quyền quản lý, UI hỗ trợ tải lên tệp nguồn (`POST /regulations/versions/:id/source`), trích xuất (`POST /source/extract`), lưu bản chép thủ công (`PATCH /source/text`), đề xuất AI (`POST /source/ai-propose`) và xác nhận (`POST /source/review`).
3. **Lưu trữ / Khôi phục quy chế:** Chủ sở hữu hoặc quản lý có quyền có thể lưu trữ hoặc bỏ lưu trữ quy chế qua `PATCH /regulations/documents/:id/archive` (`{ archived: boolean }`).

Ví dụ, seed chép `luat-thi-dua-khen-thuong-06-2022-signed.pdf` từ `scripts/demo/regulations/` vào kho tệp nguồn kèm metadata. Đây là dữ liệu nạp qua script. Các mã demo văn bản cũ như `DEMO-TDKT-LUAT-2022` còn thuộc danh sách ẩn khỏi một số luồng danh mục, nên không dùng chính mã đó để minh họa một mục mới xuất hiện trên trang đối chiếu.

### Bước 4. Công bố và chọn quy chế để đối chiếu

1. Mở bản nháp và bấm **Công bố phiên bản này** nếu có quyền, rồi xác nhận. UI vô hiệu nút khi chưa có tiêu chí. API `POST /regulations/versions/:id/publish` kiểm tra trạng thái nháp, quyền công bố, ít nhất một tiêu chí, rule/đối tượng/cách tổng hợp hợp lệ, và mọi nhóm bắt buộc có tiêu chí. Nếu phiên bản có tệp nguồn thì phải có dấu xác nhận nguồn và tiêu chí (`ai_reviewed_at`). Sau khi công bố, cấu hình của phiên bản bị khóa.
2. Mở **Đối chiếu quy chế** tại `/me/ai-forecast`. Danh sách cá nhân lấy từ `GET /regulations/library`, chỉ đưa vào các phiên bản đã công bố có ngữ cảnh sử dụng và lọc tiếp theo ngày đối chiếu đang chọn. Khoảng hiệu lực tính cả ngày bắt đầu và ngày kết thúc. Đối tượng áp dụng được evaluator kiểm tra khi chạy, không phải bộ lọc danh sách chọn.
3. **Quy chế cá nhân của chính mình** có ngữ cảnh chủ sở hữu sau công bố nếu phiên bản chưa bị bỏ khỏi phạm vi cá nhân. **Quy chế của tổ chức hoặc quy chế người khác** cần được tiếp nhận vào phạm vi cá nhân hoặc được tổ chức ghim vào phạm vi thành viên. Với ngữ cảnh kế thừa từ tổ chức cấp trên, backend còn kiểm tra phạm vi phân phối của bản do tổ chức đó sở hữu. Nếu nút hiện, bấm **Áp dụng cho hồ sơ cá nhân** trong chi tiết phiên bản. Quản lý có quyền có thể mở **Chia sẻ & Phạm vi**, chọn **Tổ chức áp dụng** rồi bấm **Áp dụng cho tổ chức**. Với quy chế của bên khác, API tiếp nhận yêu cầu quy chế công khai hoặc lời chia sẻ đã được chấp nhận cho đúng bên nhận và phiên bản. Có quyền đọc hoặc thấy quy chế công khai trong thư viện chưa đủ để chọn đối chiếu. Việc công bố bản mới không tự chuyển các phạm vi đang ghim bản cũ.
4. Ví dụ, `QC-CSTDCS-2026` trong seed có hiệu lực từ **01/10/2026**, đã công bố và được ghim cho trường với phạm vi nội bộ. `gv-du` thuộc khoa trực thuộc trường nên có thể chọn phiên bản theo ngữ cảnh tổ chức vào ngày **19/11/2026**. Chọn ngày trước **01/10/2026** thì phiên bản biến mất khỏi danh sách. Khi chạy, UI gửi ID phiên bản, ngày và ID tiếp nhận nếu có tới `POST /ai/evaluations/structured`; API xác minh quyền sử dụng và hiệu lực lần nữa, rồi áp rule trên snapshot hồ sơ và các thành tích chưa xóa.

Nguồn mã: [RegulationLibrary.jsx](frontend/src/pages/RegulationLibrary.jsx), [regulationRule.js](frontend/src/pages/regulationRule.js), [intelligenceRoutes.js](backend/src/modules/intelligenceRoutes.js), [intelligenceEvaluator.js](backend/src/modules/intelligenceEvaluator.js), [regulationSourceRoutes.js](backend/src/modules/regulationSourceRoutes.js), [regulationAccess.js](backend/src/modules/regulationAccess.js), [regulationDistributionRoutes.js](backend/src/modules/regulationDistributionRoutes.js), [Discovery.jsx](frontend/src/pages/Discovery.jsx), [seed-regulation-awards.mjs](scripts/seed-regulation-awards.mjs).
