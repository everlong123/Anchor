# 01 · Kết luận kiểm toán báo cáo và mã nguồn Anchor

Anchor · KLTN_03.docx · 21/12/2026 · `c9e55f5`  
**Tổng quan** · [Đối chiếu](02_doi-chieu-chi-tiet.md) · [Công nghệ](03_cong-nghe-thuc-te.md) · [Checklist](04_danh-sach-can-sua.md) · [Đề xuất](05_noi-dung-de-xuat.md)

**Đề tài**  
“Xây dựng nền tảng Data Lakehouse phân tích và dự báo chứng khoán thời gian thực ứng dụng học sâu và AI Agent”.

**Kết luận**  
Báo cáo khớp với kiến trúc nền tảng và một phần lớn kết quả định lượng có tệp gốc. Cần chỉnh trước khi nộp. Rủi ro lớn nhất nằm ở mô tả dữ liệu hội thoại đi ra ngoài hệ thống. Các điểm dễ gây nhầm khi trình diễn là huấn luyện trên web, thời điểm sinh dự báo, số trang, nguồn dữ liệu, xử lý chia tách cổ phiếu và quyền khởi chạy pipeline. Có đủ bằng chứng để sửa các nội dung này ngay. Sáu nhóm phát biểu cần thêm hồ sơ trước khi giữ kết luận thực nghiệm.

## Cách đọc kết quả

| Phạm vi | Đã xác nhận | Cần sửa | Chưa đủ chứng cứ | Tổng |
| --- | --- | --- | --- | --- |
| Chương 1 | 3 | 1 | 0 | 4 |
| Chương 2 | 6 | 5 | 0 | 11 |
| Chương 3 | 7 | 9 | 0 | 16 |
| Chương 4 | 14 | 15 | 1 | 30 |
| Chương 5 | 6 | 3 | 3 | 12 |
| Chương 6 | 5 | 1 | 2 | 8 |
| Kết luận | 0 | 1 | 0 | 1 |
| **Tổng** | 41 | 35 | 6 | 82 |

| Mức độ | Sai lệch có bằng chứng | Cần xác minh riêng | Tiêu chí |
| --- | --- | --- | --- |
| CRITICAL | 1 | 0 | Sai bản chất cơ chế cốt lõi hoặc ranh giới dữ liệu |
| HIGH | 11 | 4 | Ảnh hưởng mô-đun, thuật toán, kết quả chính hoặc khả năng trình diễn |
| MEDIUM | 21 | 2 | Sai chi tiết kỹ thuật, điều kiện hoặc số đếm |
| LOW | 2 | 0 | Thuật ngữ, tên tệp, nhãn hoặc phạm vi câu chữ |

**VERIFIED** 41 · **MISMATCH** 19 · **OUTDATED** 6 · **PARTIALLY IMPLEMENTED** 7 · **NOT IMPLEMENTED** 3 · **UNVERIFIABLE** 6.

Đơn vị đếm là một nhóm khẳng định kỹ thuật có cùng căn cứ và cùng hành động sửa trong [sổ đối chiếu](02_doi-chieu-chi-tiet.md). Mã A01–A82 định danh duy nhất. Một lỗi lặp ở tóm tắt, bảng, hình và phụ lục chỉ tính ở vị trí chính ghi đầu dòng. Các hàng VERIFIED không mang mức lỗi. Với UNVERIFIABLE, mức độ chỉ là ưu tiên thu thập hồ sơ. Không cộng các hàng này vào 35 sai lệch. Việc chọn nhóm tập trung vào chỗ dễ sai và mỗi nhóm có độ rộng khác nhau, nên không quy thành phần trăm đúng của toàn văn.

**Chương 4 cần sửa nhiều nhất** với 15 nhóm, kế đến là Chương 3 với 9 nhóm. Ưu tiên chỉnh mục 2.6.2 trước cả hai chương do nội dung liên quan đến dữ liệu gửi nhà cung cấp. Các mục tiêu nghiên cứu, trích dẫn học thuật, lời cảm ơn và đề xuất tương lai được đọc theo ngữ cảnh, không được tính là tính năng đã bàn giao.

## Những việc quyết định độ tin cậy của bản nộp

1. **Phạm vi dữ liệu của trợ lý**. A15, A52–A54. Khi chọn Gemini, mã có thể gửi ngữ cảnh hội thoại và trạng thái công cụ, rồi gửi bằng chứng chọn lọc để tổng hợp. Chưa quan sát trao đổi thật trong đợt này. Sửa ¶504, Hình 5.5 và phần giới hạn thời gian, dung lượng.
2. **Trình diễn hệ thống**. A16–A19, A28, A55–A57. Có chín tuyến trang. Trang Dự báo đọc kết quả công bố. Chưa thấy nút huấn luyện được kết nối trong trang đang dùng. API train có điều kiện quyền. Khi bật quản lý công bố bằng catalog, API chạy pipeline đầy đủ trả 409 và hướng người vận hành đến Airflow. Cấu trúc phản hồi chung dùng `success`.
3. **Dữ liệu**. A06–A08, A33, A35, A38–A39, A61. Sửa thứ tự ghi ban đầu, lọc và loại trùng. Bỏ cam kết tự đối chiếu lịch chia tách và báo cáo Silver cộng dồn khi chưa có triển khai tương ứng. Diễn giải chuỗi bộ nối có điều kiện và giới hạn chuyển sang lưu cục bộ.
4. **Dự báo và kiểm định**. A14, A26, A42–A47, A64–A72. Tách biến có thể tính khỏi biến đã đưa vào mô hình. Phân biệt mô hình riêng, Global và Ridge. Giữ các số AAPL có phiên bản, chú thích tập kiểm tra khác nhau. Mô tả đúng thứ tự dịch tín hiệu và cắt cửa sổ.
5. **Hồ sơ thực nghiệm**. A59, A65, A69, A71, A75–A76, A80. Bổ sung nhật ký gốc cho thời gian chạy, các lỗi trước sửa, số phát hành Global, ba cấu hình walk-forward, toàn bộ pytest và hội thoại mẫu. Có thể chỉnh các đoạn định tính trước. Không đưa số đo mới vào vị trí của số liệu cũ nếu hai phép đo khác điều kiện.

## Công nghệ và phạm vi “thời gian thực”

React, TypeScript, Vite, FastAPI, MySQL, MinIO, Airflow và các thư viện mô hình trong Bảng 1.2 có căn cứ triển khai. Chưa có cơ sở kết luận một framework lõi ở bảng này đã bị thay thế. Sai lệch chính là cách dùng và phạm vi. Kafka và WebSocket đã được gỡ trong lịch sử Git, ¶633 đặt chúng trong quá khứ. Iceberg ở phần tổng quan không chứng minh Anchor chạy Iceberg. Spark có nhánh tùy chọn nhưng cấu hình đã kiểm tra tắt nhánh này. Chưa thấy đường ứng dụng dùng Plotly. Chi tiết ở [hồ sơ công nghệ](03_cong-nghe-thuc-te.md).

Hệ thống cập nhật OHLCV ngày theo lô, theo lịch và theo yêu cầu có điều kiện. Lịch của DAG, truy vấn HTTP và luồng phản hồi hội thoại không chứng minh tiếp nhận từng giao dịch tức thời. ¶404 đã giới hạn phạm vi hợp lý. Giữ nguyên tên đề tài và đưa định nghĩa này lên đầu báo cáo.

## Đã kiểm tra đến đâu

- **Tài liệu gốc**. Chọn `KHOA_LUAN/KLTN_03.docx` theo đường dẫn được chỉ định. SHA-256 `DDC617B124EDFABD371AACA5E47601590536EFDD082101F21A249418C0F9F4BC`. Đọc văn bản và quan hệ ảnh trong gói OOXML, đối chiếu 954 phần tử thân, 34 bảng, 29 lần chèn hình với 28 tệp hình khác nhau và hai biểu thức Office Math. Có kiểm tra mục lục, chú thích, phần kết luận và hai phụ lục. Không đánh giá căn trang khi in.
- **Nguồn đối chiếu**. Cây làm việc `main` tại HEAD `c9e55f518f952aa25f5be9ba9c9bdb8f48a8bb46`. Kiểm tra cấu trúc kho, mã Python, TS/TSX, cấu hình môi trường không chứa bí mật, Docker, DAG, CI, tập kiểm thử, README, tài liệu kỹ thuật, tệp phiên bản và báo cáo máy sinh. Khi mô tả mâu thuẫn với code, dùng đường chạy, điều kiện và kết quả có thể lần lại. Tệp mô hình cục bộ có thể không đi kèm bản clone.
- **Quan sát tại máy**. Lúc 08:54 UTC ngày 21/12/2026, hệ thống báo Airflow điều phối, scheduler healthy, MinIO và MySQL connected. Một nhánh ingest đang chạy. Docker trong WSL có MySQL 8.4, MinIO, Airflow, airflow-status và container xử lý lô. Vite cổng 5173 và OpenAPI cổng 8000 phản hồi HTTP 200. Quan sát tại một thời điểm chưa xác nhận tất cả tác vụ thành công.
- **Thực thi kiểm chứng**. API chỉ đọc, thu thập 2.465 ca pytest, chạy chọn lọc 1.473 ca đạt với một cảnh báo, 16/16 ca Node đạt, tái chạy hai thử nghiệm Ridge bằng dữ liệu sẵn có. Không huấn luyện lại ba mô hình AAPL, không kích hoạt pipeline, không thực hiện giao dịch, không gọi Gemini thật và không chạy lại toàn bộ tải hiệu năng. Chi tiết, công thức, API và dữ liệu nguồn ở [tệp 02](02_doi-chieu-chi-tiet.md).
- **Giới hạn bảo toàn**. Trước khi kiểm toán, Git đã báo Word chính có thay đổi, `KHOA_LUAN/KLTN_03_hoan_thien.docx` đã bị xóa trong cây làm việc và thư mục kiểm toán chưa được theo dõi. Năm tên tệp yêu cầu đều đã tồn tại trong thư mục cha. Bộ kết quả này được tạo riêng trong `docs/thesis-code-audit/2026-12-21-c9e55f5/`. Không sửa bản Word, tài liệu cũ hoặc nguồn ứng dụng.

## Danh sách DOCX phát hiện

Thời gian sửa đổi theo UTC. Bản mẫu trong môi trường Python được liệt kê để phân biệt với các tài liệu của khóa luận.

| Tên tệp | Vị trí từ gốc kho | Byte | Sửa đổi UTC |
| --- | --- | --- | --- |
| default.docx | `backend/.venv/Lib/site-packages/docx/templates/default.docx` | 38116 | 2026-11-23 18:23:32 |
| KLTN_03_chinh_sua_GVHD.docx | `KHOA_LUAN/KLTN_03_chinh_sua_GVHD.docx` | 2313799 | 2026-12-20 06:51:54 |
| KLTN_03.docx | `KHOA_LUAN/KLTN_03.docx` | 4384763 | 2026-12-20 18:02:10 |
| KLTN_01.docx | `KHOA_LUAN/KLTN_01.docx` | 10457031 | 2026-12-20 06:08:57 |
| Mau-6-Phieu_nhan_xet_HD_PB.docx | `KHOA_LUAN/bieumau-kltn-20261116T022026Z-1-001/bieumau-kltn/Mau-6-Phieu_nhan_xet_HD_PB.docx` | 9610 | 2022-12-16 21:02:00 |
| Mau-5-TrinhBay-KLTN.docx | `KHOA_LUAN/bieumau-kltn-20261116T022026Z-1-001/bieumau-kltn/Mau-5-TrinhBay-KLTN.docx` | 1709703 | 2022-12-16 21:02:16 |
| Mau-4-DeCuong-KLTN.docx | `KHOA_LUAN/bieumau-kltn-20261116T022026Z-1-001/bieumau-kltn/Mau-4-DeCuong-KLTN.docx` | 199045 | 2022-12-16 21:02:00 |
| Mau-3-HuongDanLam-LuanVan.docx | `KHOA_LUAN/bieumau-kltn-20261116T022026Z-1-001/bieumau-kltn/Mau-3-HuongDanLam-LuanVan.docx` | 202787 | 2022-12-16 21:02:00 |
| Mau-2-Rubric-KLTN-Edit.docx | `KHOA_LUAN/bieumau-kltn-20261116T022026Z-1-001/bieumau-kltn/Mau-2-Rubric-KLTN-Edit.docx` | 10547 | 2022-12-16 21:02:00 |
| Mau-1-Rubric-Project Mon Hoc.docx | `KHOA_LUAN/bieumau-kltn-20261116T022026Z-1-001/bieumau-kltn/Mau-1-Rubric-Project Mon Hoc.docx` | 9911 | 2022-12-16 21:02:00 |
| Mau-0-QuyTrinh-KLTN.docx | `KHOA_LUAN/bieumau-kltn-20261116T022026Z-1-001/bieumau-kltn/Mau-0-QuyTrinh-KLTN.docx` | 197928 | 2022-12-16 21:02:00 |
| BanHanhQuyDinh-KLTN-CNTT.docx | `KHOA_LUAN/bieumau-kltn-20261116T022026Z-1-001/bieumau-kltn/BanHanhQuyDinh-KLTN-CNTT.docx` | 8597 | 2022-12-16 21:01:58 |
| 2_21110840_PhamTuanMinh_21110862_LeQuocVan (1).docx | `KHOA_LUAN/2_21110840_PhamTuanMinh_21110862_LeQuocVan (1).docx` | 20258208 | 2026-07-17 19:02:44 |

## Cách dùng hồ sơ

Dùng [checklist ưu tiên](04_danh-sach-can-sua.md) để tìm nguyên văn trong Word, đối chiếu mã ở [bảng chứng cứ](02_doi-chieu-chi-tiet.md), sau đó tham khảo [đoạn văn đề xuất](05_noi-dung-de-xuat.md). Bản đề xuất giữ phạm vi đề tài, tách kết quả đã đo khỏi phần cần xác minh và chưa được áp dụng vào DOCX.
