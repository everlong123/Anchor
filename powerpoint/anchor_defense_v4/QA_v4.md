# QA V4 — Anchor_Defense_v4

## Tệp đã kiểm tra

- `Anchor_Defense_v4.pptx`
- `Anchor_Defense_v4.pdf`
- `Anchor_Defense_v4_contact_sheet.jpg`
- `slide-01.png` … `slide-24.png`
- `build_anchor_v4.mjs`

## Nội dung

- Đúng 24 slide: 20 slide chính và 4 phụ lục.
- Đúng thứ tự 01–24 theo deck build hiện hành `build_anchor_v4.mjs`.
- 24 speaker notes, mỗi slide có câu nói ngắn và nguồn kiểm chứng.
- Các trọng tâm được giữ theo ba hệ thống: Data Lakehouse, Forecasting System và AI Agent.
- Bảng trang 12 có đủ sáu phương pháp và các giá trị MAE đã đối chiếu từ `benchmark.csv`.
- Trang 04 dùng giá Gold FPT đã xác minh `48.700 đồng` từ `fpt_replay.json`.
- Trang 13 giữ `actual_close = null` của AAPL #57151, không lấy kết quả từ bản ghi khác.
- Trang 17 dùng đúng holdout: 149/150, 94/95, 79/80 và 15/15.
- Không còn placeholder `TODO`, `lorem`, `ipsum` hoặc `[insert]`.

## Kiểm tra tệp

- ZIP integrity: `OK`.
- XML và relationship parts: parse thành công.
- Slide parts: 24.
- Notes parts: 24.
- Không có geometry âm trong slide XML.
- Tệp mở được trực tiếp bằng Microsoft PowerPoint ở chế độ trình chiếu, không hiện `[Repaired]`.
- PowerPoint đã xuất lại PDF và đủ 24 PNG từ chính tệp PPTX đã lưu.

## Kiểm tra hình ảnh

Đã tạo và xem contact sheet 24 trang, cùng các trang trọng tâm 03, 06, 08, 11, 14, 16, 18, 19, 22 và 24.

Các lỗi đã sửa sau lần render đầu:

1. Trang 14 thiếu nhãn trên các mũi tên sequence → thêm nhãn thao tác cho từng chiều gọi.
2. Trang 19 ép toàn bộ ảnh forecast dài vào khung ngang → thay bằng hai lát cắt thật từ cùng ảnh nguồn, giữ tỷ lệ và làm rõ vùng model/publication.
3. Trang 06 có phụ đề nằm sát nút cuối → kiểm tra lại sau khi render, không còn chữ bị cắt trong ảnh xuất.

## Giới hạn còn lại

- Không chạy được validator XSD của skill do thư mục môi trường thiếu module phụ thuộc `helpers`/`validators`; thay bằng ZIP/XML parse trực tiếp và mở thực tế bằng PowerPoint.
- Không thực hiện OCR tự động trên ảnh UI; việc đọc nội dung UI được kiểm tra qua ảnh render ở kích thước slide.
- Các ảnh giao diện là screenshot audit có sẵn; không thêm chức năng hoặc số liệu ngoài ảnh và source code.
