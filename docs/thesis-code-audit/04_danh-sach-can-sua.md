# 04. Danh sách nội dung cần sửa trong báo cáo

> P là chỉ số paragraph XML cấp trực tiếp trong phần body DOCX, bắt đầu từ 0 và có tính cả paragraph rỗng; bảng không nằm trong hệ chỉ số này. Khi sửa Word nên tìm theo tiêu đề và đoạn trích; file trích xuất tạm đã được xóa.

## A. Ưu tiên P0 – sửa trước khi nộp

### A1. Số lượng trang frontend không khớp source

- **Vị trí Word:** đề cương P93; Chương 3.2.1 P536–P538; Chương 4.8.1 P684–P686; Bảng 4.4.
- **Nội dung hiện tại:** “giao diện web gồm bảy trang” / “bảy trang giao diện”.
- **Vấn đề:** [`frontend/src/App.tsx:25-50`](../../frontend/src/App.tsx#L25) có 9 route page: Dashboard, Market, Analysis, Forecast, Screener, Verification, Backtesting, Agent, System. Nav chính có 8 link tại [`frontend/src/components/layout/NavBar.tsx:19-28`](../../frontend/src/components/layout/NavBar.tsx#L19); Verification là route phụ của Forecast.
- **Cần sửa:** ghi rõ số route hiện tại và phân biệt page chính với route phụ, hoặc cố định báo cáo theo đúng commit/snapshot đã dùng để chụp kết quả.
- **Mức độ:** HIGH.

### A2. Khẳng định “tám nhà cung cấp” thiếu căn cứ runtime

- **Vị trí Word:** đề cương P90; P369; Chương 4.1.3 P612–P613; phần kết luận P874.
- **Nội dung hiện tại:** “Hệ thống kết nối tám nhà cung cấp/nguồn công khai và chuyển sang nguồn dự phòng”.
- **Vấn đề:** daily `DEFAULT_CHAINS["1d"]` hiện liệt kê 6 nguồn tại [`backend/app/data_sources/multi_source.py:81-90`](../../backend/app/data_sources/multi_source.py#L81), gồm `yahoo_http`, `yfinance`, `finnhub`, `alpha_vantage`, `web_scraper`, `ssi_vn`; Finnhub/Alpha Vantage bị loại nếu thiếu API key tại dòng 104–114. Factory còn có `stooq`, trong khi provider macro/fundamental không phải cùng loại OHLCV provider.
- **Cần sửa:** thay bằng danh sách provider và điều kiện kích hoạt; không dùng một con số “8” nếu không chỉ rõ đang đếm class, factory provider, fallback chain hay provider được gọi trong một run.
- **Mức độ:** MEDIUM; trạng thái UNVERIFIABLE vì số adapter không đồng nghĩa số nhà cung cấp.

### A3. Làm rõ Iceberg/Kafka không thuộc runtime hiện tại

- **Vị trí Word:** Chương 1.2 P400; Chương 2.1.1 P431–P438; Tài liệu tham khảo [1]; Chương 4.1.3 P614.
- **Nội dung hiện tại:** Iceberg xuất hiện trong bảng so sánh lý thuyết; đoạn kiến trúc lakehouse có thể khiến người đọc hiểu đây là thành phần triển khai.
- **Vấn đề:** [`docs/architecture.md:22-32`](../../docs/architecture.md#L22) và [`docs/tech_stack_matrix.md:59-76`](../../docs/tech_stack_matrix.md#L59) xác nhận Kafka/Iceberg/streaming đã bị gỡ; runtime dùng Parquet + manifest + `data_version`.
- **Cần sửa:** thêm câu “Iceberg được khảo sát/đối chiếu, không được sử dụng trong phiên bản triển khai hiện tại”; sơ đồ kiến trúc chỉ vẽ các thành phần runtime.
- **Mức độ:** HIGH nếu sơ đồ hiện tại vẽ Iceberg/Kafka như runtime; MEDIUM nếu chỉ là phần related work.

### A4. Đồng bộ tên model Gemini và tránh alias lỗi thời

- **Vị trí liên quan:** phần stack/bảng công nghệ trong Word nếu ghi `gemini-2.0-flash-exp`; các tài liệu repo phụ `README.md:100`, `README.md:193-195`, `docs/tech_stack_matrix.md:22`.
- **Bằng chứng runtime:** [`backend/app/core/config.py:138-146`](../../backend/app/core/config.py#L138) đặt default `gemini-3.5-flash-lite`; `.env.example` cũng dùng alias này.
- **Cần sửa:** báo cáo nên ghi “Gemini API, model cấu hình tại thời điểm thực nghiệm là …” và điền đúng model từ artifact/run; không ghi alias cũ nếu không phải model của phép thử.
- **Mức độ:** MEDIUM/HIGH tùy model cũ có xuất hiện trong kết quả thực nghiệm hay không.

## B. Ưu tiên P1 – sửa để mô tả chính xác kiến trúc

### B1. Mô tả orchestration theo cấu hình, không khẳng định một chế độ cho mọi môi trường

- **Vị trí Word:** Chương 3.1.2 P522–P528; Chương 4.1.1 P604; Chương 4.10 P703–P707.
- **Bằng chứng:** Airflow DAG chính tại [`orchestration/dags/lakehouse_daily.py:96-129`](../../orchestration/dags/lakehouse_daily.py#L96), nhưng settings cho phép `inprocess`, `airflow`, `cron` tại [`backend/app/core/config.py:163-170`](../../backend/app/core/config.py#L163). Compose launcher đặt `ORCHESTRATOR=airflow` trong profile triển khai cụ thể.
- **Cần sửa:** ghi “Trong profile triển khai được mô tả, Airflow sở hữu batch; khi chạy standalone có thể dùng in-process/cron”. Bổ sung hai DAG khác nếu Chương 4 mô tả đầy đủ orchestration: `lakehouse_global_retrain`, `anchor_agent_quality`.
- **Mức độ:** MEDIUM.

### B2. Phân biệt Spark opt-in với engine mặc định

- **Vị trí Word:** Bảng công nghệ, Chương 4.1.1 hoặc phụ lục nếu ghi Spark là hạ tầng đang chạy.
- **Bằng chứng:** `settings.use_spark=False` tại [`backend/app/core/config.py:125-128`](../../backend/app/core/config.py#L125); [`backend/app/lakehouse/spark_session.py:17-50`](../../backend/app/lakehouse/spark_session.py#L17) chỉ lazy import PySpark khi bật flag; `requirements.txt` không cài PySpark.
- **Cần sửa:** ghi “Pandas là engine mặc định; PySpark là nhánh tùy chọn/opt-in và chưa được xem là thành phần bắt buộc của deployment chuẩn”.
- **Mức độ:** MEDIUM.

### B3. Cập nhật số feature LSTM

- **Vị trí Word:** P460; P648–P653; Hình 2.2/Hình 4.2 và các bảng mô tả input.
- **Bằng chứng:** [`backend/app/core/constants.py:1039-1050`](../../backend/app/core/constants.py#L1039) có 10 tên trong `LSTM_FEATURE_COLUMNS`; trainer chọn các cột có mặt trong Gold tại [`backend/app/forecasting/trainer.py:241-253`](../../backend/app/forecasting/trainer.py#L241).
- **Cần sửa:** không ghi cứng “9 biến” nếu không gắn với data snapshot đã dùng. Dùng “tối đa 10 cột theo cấu hình; số cột thực tế phụ thuộc Gold snapshot” hoặc dẫn chính xác model registry của lần chạy.
- **Mức độ:** MEDIUM.

### B4. Ghi rõ retrieval/vector hiện có nhưng phạm vi hẹp

- **Vị trí Word:** Chương 2.6 và Chương 5.4 nếu mô tả agent “không có RAG/vector” hoặc chỉ nói tool calling.
- **Bằng chứng:** [`backend/app/agent/retrieval.py:47-130`](../../backend/app/agent/retrieval.py#L47) dùng FTS5 + sqlite-vec + latent vector; [`backend/app/agent/semantic.py:19-59`](../../backend/app/agent/semantic.py#L19) dùng ONNX E5 cục bộ.
- **Cần sửa:** bổ sung “Agent có hybrid retrieval cục bộ cho guide/news/report; đây không phải vector database phân tán và không thay thế truy vấn Bronze/Silver/Gold”.
- **Mức độ:** MEDIUM; HIGH nếu báo cáo phủ nhận hoàn toàn retrieval/vector.

### B5. Làm rõ 26 tool được đếm như thế nào

- **Vị trí Word:** P590; Bảng 3.8; P675–P677.
- **Bằng chứng:** 21 entry registry chính tại [`backend/app/agent/tool_registry.py:71-100`](../../backend/app/agent/tool_registry.py#L71) và 5 `GLOBAL_TOOLS` tại [`backend/app/agent/tools/global_tools.py:67-73`](../../backend/app/agent/tools/global_tools.py#L67), tổng 26 sau vòng merge tại [`backend/app/agent/tool_registry.py:155-159`](../../backend/app/agent/tool_registry.py#L155).
- **Cần sửa:** ghi cách đếm và nêu tool có thể được gọi qua local router hoặc Gemini planner. Không gộp “tool” với “nhóm chức năng” hoặc số tool được gọi trong một câu hỏi.
- **Mức độ:** LOW/MEDIUM.

### B6. Làm rõ 81 endpoint là route hiện tại, không phải endpoint đã kiểm thử toàn bộ

- **Vị trí Word:** P89; P538; Bảng công nghệ.
- **Bằng chứng:** đếm decorator `@router.*` trong 13 file endpoint cho tổng 81; router aggregate tại [`backend/app/api/v1/router.py:11-24`](../../backend/app/api/v1/router.py#L11).
- **Cần sửa:** ghi “81 route decorator hiện có” hoặc bổ sung OpenAPI snapshot/command đếm. Không suy ra 81 endpoint đều đã được smoke-test trong kết quả Chương 6 nếu chưa có artifact.
- **Mức độ:** LOW/MEDIUM.

## C. Ưu tiên P2 – kiểm soát tính tái lập của số liệu

### C1. Các benchmark trong Chương 5–6

- **Vị trí:** P642, P646, P653, P718–P725, P758, P798–P827.
- **Vấn đề:** source có code metric nhưng audit chưa chạy lại toàn bộ benchmark trên cùng snapshot dữ liệu; provider có thể sửa lịch sử; model registry/data version thay đổi.
- **Cần sửa:** mỗi bảng/hình phải có: ngày chạy, commit, model version, `data_version`, symbol universe, khoảng thời gian, cấu hình, artifact JSON/CSV. Nếu thiếu artifact, dùng cụm “kết quả của lần chạy được ghi nhận” thay cho “kết quả hiện tại của hệ thống”.
- **Mức độ:** MEDIUM.

### C2. Kết quả pytest 2.465 case

- **Vị trí:** P777–P779.
- **Vấn đề:** không được coi con số trong Word là trạng thái test hiện tại; audit chưa chạy pytest và không có log/CI artifact gắn đúng commit.
- **Cần sửa:** dẫn command, ngày chạy, commit, output hoặc artifact CI. Nếu không còn log, đánh dấu đây là snapshot lịch sử.
- **Mức độ:** MEDIUM.

### C3. Kết quả 102 mã/3.722 windows

- **Vị trí:** P811–P827; bảng 6.3–6.4.
- **Vấn đề:** source report service có tham số universe/per-exchange; kết quả phụ thuộc snapshot danh sách mã, ngày chạy và cấu hình.
- **Cần sửa:** thêm cấu hình `per_exchange`, `train_days`, `test_days`, `step_days`, số symbol sau filter và snapshot id. Không khẳng định đây là coverage toàn bộ universe 966 mã.
- **Mức độ:** MEDIUM.

## D. Các nội dung đã được source xác nhận – không cần sửa bản chất

- Bronze/Silver/Gold, Parquet, MinIO/local fallback.
- FastAPI + MySQL metadata.
- 81 route decorator/13 endpoint modules.
- 26 agent tools/5 global tools và validation Pydantic.
- LR, ARIMA, LSTM; chronological split; registry filesystem.
- MA crossover, RSI, next-bar execution, fees/slippage, buy-and-hold.
- Airflow `lakehouse_daily` lịch `30 8,21 * * *` trong profile orchestration.
- Hạn chế “real-time” là EOD/daily batch, không tick-level.

## E. Checklist trước khi nộp

- [ ] Chốt commit/source snapshot dùng để sửa Word.
- [ ] Sửa “bảy trang” hoặc ghi rõ phạm vi phiên bản.
- [ ] Sửa “tám nhà cung cấp” bằng provider matrix có điều kiện.
- [ ] Tách Iceberg/Kafka khỏi runtime architecture.
- [ ] Ghi model Gemini thực tế theo run artifact.
- [ ] Nêu Pandas mặc định và Spark opt-in.
- [ ] Kiểm tra lại số feature LSTM.
- [ ] Bổ sung hybrid retrieval cục bộ vào mô tả Agent.
- [ ] Ghi cách đếm 81 endpoint và 26 tool.
- [ ] Gắn artifact/data version cho mọi benchmark và pytest count.
- [ ] Cập nhật Phụ lục A bản đồ mã nguồn theo file hiện tại.
- [ ] Không ghi “đã triển khai” cho tính năng chỉ có script experiment hoặc code opt-in nếu chưa chứng minh deployment.
