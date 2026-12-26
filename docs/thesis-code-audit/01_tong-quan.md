# 01. Tổng quan audit báo cáo – source code Anchor

## 1. Phạm vi và căn cứ

- **Báo cáo được audit:** `KHOA_LUAN/KLTN_03.docx`.
- **Thời điểm đối chiếu:** 21/12/2026.
- **Căn cứ chính:** source code/configuration hiện có trong repository; báo cáo Word chỉ là đối tượng cần kiểm chứng.
- **Không sửa:** file Word gốc, source code và các file ngoài thư mục audit.
- **Tài liệu Word:** DOCX có 919 paragraph XML, 34 bảng và 29 vùng hình/drawing; nội dung kỹ thuật chính nằm ở Chương 1–6 và Phụ lục A–B.

## 2. Kết luận điều hành

Các phần kiến trúc cốt lõi đã đối chiếu có nhiều điểm phù hợp với source hiện tại, nhưng báo cáo còn sai lệch và phạm vi kiểm tra chưa đủ để xếp mức nhất quán cho toàn bộ tài liệu. Các nội dung được source xác nhận gồm:

- Kiến trúc Medallion Bronze–Silver–Gold dùng Parquet, object storage MinIO hoặc local fallback và metadata MySQL.
- Backend FastAPI; số route decorator hiện đếm được là **81 endpoint**, phân bố trong 13 module endpoint.
- AI Agent có **26 tool đăng ký**: 21 tool trong registry chính và 5 global tool.
- Ba mô hình chính: Linear Regression, ARIMA và LSTM; tách dữ liệu theo thời gian, lưu model registry trên filesystem.
- Hai chiến lược backtest: MA crossover và RSI; có phí, trượt giá, next-bar execution và buy-and-hold benchmark.
- Airflow DAG `lakehouse_daily` là thành phần điều phối EOD; pipeline thực tế là batch/daily OHLCV, không phải tick-level streaming.
- Frontend dùng React/TypeScript/Vite/TanStack Query/Recharts và hiện có 9 route page (Dashboard, Market, Analysis, Forecast, Screener, Verification, Backtesting, Agent, System), trong khi thanh điều hướng chính trình bày 8 mục và `/verification` là route phụ của Forecast.

Các điểm cần sửa hoặc chú thích trước khi nộp:

1. **Số lượng nguồn dữ liệu:** báo cáo lặp lại khẳng định “tám nhà cung cấp/tám nguồn công khai”. Code hiện có các provider thực tế gồm `yahoo_http`, `yfinance`, `finnhub`, `alpha_vantage`, `web_scraper`, `ssi_vn`, cùng `stooq` và các provider dữ liệu phụ trợ; chuỗi `DEFAULT_CHAINS["1d"]` chạy 6 nguồn và loại nguồn key-based nếu thiếu key. Cần thay bằng danh sách provider và điều kiện kích hoạt có căn cứ.
2. **Gemini model:** báo cáo nói Gemini API nhưng không cố định model. README và `docs/tech_stack_matrix.md` còn ghi alias cũ `gemini-2.0-flash-exp`, trong khi default runtime hiện tại là `gemini-3.5-flash-lite`; đây là dấu hiệu tài liệu trong repo chưa đồng bộ, cần tránh dùng README cũ làm căn cứ duy nhất.
3. **Pipeline “Airflow chạy hằng ngày”:** DOCX mô tả đúng DAG và lịch `30 8,21 * * *`, nhưng chưa nêu đầy đủ các DAG bổ sung (`lakehouse_global_retrain`, `anchor_agent_quality`) và `ORCHESTRATOR` có thể chọn `inprocess`/`airflow`/`cron`. Cần mô tả đây là cấu hình triển khai cụ thể, không phải mọi môi trường đều mặc định giống nhau.
4. **Lakehouse/Iceberg:** báo cáo có đoạn dùng Iceberg như khái niệm so sánh/tham khảo, nhưng source architecture xác nhận Apache Iceberg và Kafka đã bị gỡ; hệ thống hiện dùng Parquet + manifest + `data_version`, không dùng Iceberg table runtime. Cần ghi rõ ranh giới này để không tạo ấn tượng hệ thống triển khai Iceberg.
5. **Spark:** source có adapter PySpark opt-in (`USE_SPARK=true`) nhưng dependency chính không cài PySpark và mặc định `use_spark=False`; phần mô tả nên gọi đây là nhánh tùy chọn/chưa phải engine vận hành mặc định, không khẳng định hệ thống chạy Spark trong triển khai chuẩn.
6. **“Bảy trang”:** báo cáo nói bảy trang, nhưng source hiện có 9 route page, trong đó Screener và Verification là phần mở rộng mới cần kiểm tra lại phạm vi phiên bản. Đây là mismatch rõ giữa bản Word và frontend hiện tại.

## 3. Mức độ nhất quán tổng thể

Không đưa ra một tỷ lệ phần trăm tùy ý. Audit này không có bộ tiêu chí đã định nghĩa trước để gán trọng số cho từng mệnh đề, và Word chứa cả cơ sở lý thuyết, yêu cầu, thiết kế, kết quả lịch sử và mô tả runtime. Vì vậy, một tỷ lệ “khớp X%” sẽ không minh bạch nếu không thống nhất mẫu số.

Thay cho tỷ lệ, đánh giá định tính:

- **Kiến trúc lõi:** khớp cao.
- **Backend/API/AI tool count:** khớp cao ở các số 81 và 26 sau khi đếm trực tiếp source.
- **Lakehouse/pipeline:** khớp về luồng chính, cần cập nhật rõ trạng thái batch, snapshot/versioning, provider chain và các nhánh cấu hình.
- **ML/backtest:** khớp về ba model, hai strategy và nguyên tắc đánh giá; các số đo trong Word là snapshot lịch sử, chưa được chạy lại trong audit này.
- **Frontend:** cần sửa số lượng trang/route.
- **Technology stack:** có tài liệu nội bộ cũ ghi model Gemini và provider path cũ; cần chuẩn hóa theo runtime hiện tại.

## 4. Phân loại phát hiện

Để tránh tạo tỷ lệ hoặc số lỗi tùy ý, bảng dưới đây chỉ đếm các phát hiện **có hành động cụ thể đối với bản Word**. Các mệnh đề đã được source xác nhận không bị đếm là lỗi; các số liệu chưa có artifact được tách riêng là `UNVERIFIABLE`, không gán thành lỗi code.

| Mức độ | Số phát hiện | Phạm vi đếm |
|---|---:|---|
| CRITICAL | 0 | Không thấy báo cáo mô tả sai hoàn toàn bản chất kiến trúc lõi; báo cáo đã tự giới hạn “thời gian thực” là cập nhật theo lịch/yêu cầu. |
| HIGH | 2 | Số trang frontend lỗi thời; mô tả luồng dữ liệu và tổng hợp của Gemini không còn đúng. |
| MEDIUM | Chưa thống kê được | Ma trận còn trộn lưu ý, hạng mục chưa xác minh và đối chiếu đúng; không thể cộng thành số lỗi đáng tin cậy. |
| LOW | Chưa thống kê được | Chưa hoàn tất kiểm tra hình ảnh, công thức và định dạng. |

Các khẳng định chưa đủ bằng chứng, gồm số nhà cung cấp, benchmark và kết quả pytest, được đánh dấu `UNVERIFIABLE` và không tính là lỗi đã xác nhận.

Các con số trên là **phát hiện đã phân loại trong audit**, không phải số lỗi của từng câu hoặc từng dòng trong báo cáo. Các mục `OUTDATED` ở tài liệu phụ của repository không tự động được tính là lỗi của Word nếu Word không chứa chính khẳng định đó.

## 5. Chương cần ưu tiên sửa

1. **Chương 4 – Cài đặt và xây dựng hệ thống:** provider chain, frontend pages, runtime orchestration, Iceberg/Spark và các thành phần đã gỡ.
2. **Chương 3 – Phân tích và thiết kế:** cập nhật route/page thực tế, phạm vi AI Agent và mô hình versioning Parquet/manifest.
3. **Chương 5–6 – Kết quả/đánh giá:** giữ số liệu chỉ khi có artifact/log/run tương ứng; thêm ngày chạy, commit/source version và điều kiện tái lập.
4. **Chương 1–2 và Phụ lục:** phân biệt rõ công nghệ khảo sát với công nghệ triển khai; cập nhật bản đồ mã nguồn.

## 6. Tính sẵn sàng chỉnh sửa

Có thể bắt đầu sửa hai sai lệch đã xác nhận ở giao diện và luồng Gemini. Chưa đủ cơ sở kết luận audit toàn diện: chưa kiểm tra trực quan 28 ảnh, công thức/đối tượng nhúng, chưa kiểm tra từng khẳng định, chưa chạy lại hệ thống hoặc xác minh benchmark trên đúng snapshot. Các số liệu lịch sử không thể mặc định coi là sai.
