---
trigger: always_on
---

# Quy tắc Git Commit & Push (Checkpoint theo yêu cầu)

- **TUYỆT ĐỐI KHÔNG tự ý chạy `git commit` hay `git push`** sau khi hoàn thành chỉnh sửa code, tài liệu hoặc cấu hình.
- Luôn giữ các thay đổi ở trạng thái working tree / staged (hoặc chỉ kiểm tra bằng `git status`, `git diff`) và **chờ người dùng xác nhận/ra lệnh rõ ràng** mới được thực hiện `git commit` hoặc `git push`.
- Sau khi hoàn thành một đợt thay đổi đáng kể và đã kiểm tra ổn định, hãy **gợi ý người dùng tạo commit checkpoint** để dễ rollback khi cần (kèm theo gợi ý commit message ngắn gọn, đúng ngữ cảnh và danh sách file liên quan), nhưng không tự thực thi lệnh commit.
