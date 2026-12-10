# Auto Calendar VN v2

Web app tạo lịch âm dương (UTC+7) cho Adobe Illustrator — QuickForm Suite.

- Chạy trên GitHub Pages: https://nguyentandaizzz-alt.github.io/auto-calendar-vn/
- Plugin CEP trong Illustrator chỉ là vỏ rỗng, mở trang này. Sửa code ở đây + push là mọi máy được cập nhật.
- Mở bằng trình duyệt thường: chế độ xem trước lịch.
- `jsx/calendar.jsx`: phần vẽ trong Illustrator (web nạp qua `evalScript`).

Thuật toán lịch âm © Hồ Ngọc Đức. Phát triển bởi Đại Nguyễn.

## Tính năng v2.1
- 3 kiểu lịch: Tháng · Có ảnh (nửa trên chừa ảnh) · Năm 1 trang (3×4, 4×3, 2×6, 6×2)
- Khổ giấy A3/A4/A5, lịch bàn, lịch treo, vuông, tùy chỉnh; lề; CMYK/RGB
- Âm lịch chuẩn UTC+7, tháng nhuận, Can Chi năm/tháng, 24 tiết khí
- Ngày lễ Việt Nam (dương + âm, Giao thừa), tô đỏ ngày nghỉ
- Tô nền mùng 1 & Rằm, ngày tháng trước/sau mờ, ô kẻ / ô nền
- 5 chủ đề màu + chỉnh từng màu, chọn font từ Illustrator, cỡ chữ
- Xem trước trên web giống hệt kết quả trong Illustrator
