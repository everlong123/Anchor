# 04 · Danh sách sửa theo thứ tự ưu tiên

Anchor · KLTN_03.docx · 21/12/2026 · `c9e55f5`  
[Tổng quan](01_tong-quan.md) · [Đối chiếu](02_doi-chieu-chi-tiet.md) · [Công nghệ](03_cong-nghe-thuc-te.md) · **Checklist** · [Đề xuất](05_noi-dung-de-xuat.md)

Mỗi ô chọn là một việc sửa chung cho tất cả vị trí được dẫn, kể cả chỗ lặp trong tóm tắt hoặc phụ lục. Dùng Ctrl+F với vài từ đầu của trích đoạn. Dấu “·” trong trích bảng phân cách các ô. ¶ là số thứ tự phần tử thân Word, không phải số trang. Phần cuối dành riêng cho những yêu cầu bổ sung bằng chứng. Chưa thực hiện thay đổi nào trong Word.

## CRITICAL · 1 việc

- [ ] **A15 · 2.6.2 ¶504, 5.4.2 ¶793–795** — MISMATCH · CRITICAL  
  **Tìm trong Word**  
  ¶504 “Lịch sử hội thoại và kết quả thực thi được xử lý nội bộ. Nhật ký có giới hạn dung lượng cho từng kết quả.”  
  **Nội dung hiện tại**  
  Lịch sử hội thoại và kết quả thực thi được xử lý nội bộ.  
  **Đối chiếu**  
  Bộ lập kế hoạch có thể đưa tối đa bốn mục hội thoại gần đây cùng trạng thái công cụ vào ngữ cảnh Gemini. Bước tổng hợp còn có thể nhận bằng chứng đã chọn. Đây là đường truyền có điều kiện trong mã. Chưa quan sát nội dung gửi thật.  
  **Cần làm**  
  Bỏ cam kết dữ liệu chỉ lưu chuyển nội bộ. Ghi phạm vi từng bước, điều kiện gọi nhà cung cấp và giới hạn kiểm chứng.  
  **Căn cứ**  
  [`backend/app/agent/orchestration.py:165-207`](../../../backend/app/agent/orchestration.py#L165-L207) · `plan_with_gemini`<br>[`backend/app/agent/agent.py:445-454`](../../../backend/app/agent/agent.py#L445-L454) · `_llm_reply`<br>[`backend/app/agent/review.py:46-63`](../../../backend/app/agent/review.py#L46-L63) · `review`

## HIGH · 11 việc

- [ ] **A07 · 2.2.1 ¶452, 4.2.2 ¶639, Bảng 4.3 ¶654, 4.2.1 ¶636** — MISMATCH · HIGH  
  **Tìm trong Word**  
  ¶452 “Trước khi ghi vào tầng Bronze, bộ lọc kiểm tra giá không dương, khối lượng âm, thời điểm ngoài phiên và mức giá chênh lệch…”  
  **Nội dung hiện tại**  
  Bronze loại cả khối lượng âm và thời điểm ngoài phiên trước khi ghi.  
  **Đối chiếu**  
  _landing giữ dữ liệu trước kiểm tra. Bộ lọc xét thời gian thiếu, tương lai, giới hạn giá và độ lớn OHLC. Ép kiểu volume ở Bronze khác với điều kiện volume không âm ở Silver. Không có quy tắc chung loại mọi mốc ngoài giờ tại đây.  
  **Cần làm**  
  Vẽ riêng vùng tiếp nhận, kiểm tra hợp lệ và chuẩn hóa phiên. Đưa kiểm tra volume âm về Silver.  
  **Căn cứ**  
  [`backend/app/lakehouse/bronze.py:104`](../../../backend/app/lakehouse/bronze.py#L104) · `validate_schema`<br>[`backend/app/lakehouse/bronze.py:202-235`](../../../backend/app/lakehouse/bronze.py#L202-L235) · `land`<br>[`backend/app/lakehouse/plausibility.py:258-370`](../../../backend/app/lakehouse/plausibility.py#L258-L370) · `_reason_for`<br>[`backend/app/lakehouse/silver.py:316-336`](../../../backend/app/lakehouse/silver.py#L316-L336) · `_transform_pandas`

- [ ] **A08 · 2.2.2 ¶455, 2.1.1 ¶444, 4.3.1 ¶646** — NOT IMPLEMENTED · HIGH  
  **Tìm trong Word**  
  ¶455 “Khi một cổ phiếu tách thành hai, giá mỗi cổ phiếu có thể giảm một nửa dù giá trị nắm giữ không đổi. Nếu ghép trực tiếp hai…”  
  **Nội dung hiện tại**  
  Tìm bước nhảy, đối chiếu lịch chia tách rồi điều chỉnh chuỗi.  
  **Đối chiếu**  
  Bộ dò so sánh trung vị trượt và hai phần đầu, cuối chuỗi. Luồng huấn luyện có thể từ chối chuỗi nhiễm. Không tìm thấy kết nối lịch sự kiện và bước áp hệ số chia tách tương ứng trong đường xử lý này.  
  **Cần làm**  
  Giới hạn kết luận ở phát hiện bất thường. Ghi riêng chính sách điều chỉnh giá của nguồn nếu có bằng chứng.  
  **Căn cứ**  
  [`backend/app/lakehouse/scale_repair.py:197-250`](../../../backend/app/lakehouse/scale_repair.py#L197-L250) · `detect_scale_discontinuity`<br>[`backend/app/lakehouse/scale_repair.py:289-366`](../../../backend/app/lakehouse/scale_repair.py#L289-L366) · `detect_scale_span`<br>[`backend/app/forecasting/trainer.py:198`](../../../backend/app/forecasting/trainer.py#L198) · `train_model`<br>[`backend/app/lakehouse/silver.py:316-356`](../../../backend/app/lakehouse/silver.py#L316-L356) · `_transform_pandas`

- [ ] **A14 · 2.5.2 ¶497, 4.6 ¶691, 5.3.1 ¶771–775** — MISMATCH · HIGH  
  **Tìm trong Word**  
  ¶497 “Những phiên này chỉ phục vụ tính chỉ báo và được loại khỏi tín hiệu thực thi cũng như kết quả mô phỏng.”  
  **Nội dung hiện tại**  
  Các phiên khởi tạo bị loại khỏi tín hiệu thực thi.  
  **Đối chiếu**  
  Tính tín hiệu trên chuỗi nối, dịch một phiên rồi mới cắt theo kỳ kiểm tra. Tín hiệu cuối phần khởi tạo có thể tạo lệnh ngay phiên kiểm tra đầu tiên.  
  **Cần làm**  
  Giới hạn thời gian khớp lệnh và đo lợi nhuận ở tập kiểm tra. Cho phép tín hiệu có trước biên.  
  **Căn cứ**  
  [`backend/app/backtesting/walk_forward.py:553-572`](../../../backend/app/backtesting/walk_forward.py#L553-L572) · `_test_on_window`

- [ ] **A16 · 3.1.1 ¶518, 4.8.2 ¶712** — NOT IMPLEMENTED · HIGH  
  **Tìm trong Word**  
  ¶518 “• Huấn luyện và so sánh ba mô hình trên tập kiểm tra giữ riêng. Biểu đồ hiển thị giá thực tế, dự báo trên tập kiểm tra và…”  
  **Nội dung hiện tại**  
  Người dùng huấn luyện tại giao diện và giao diện cập nhật truy vấn sau huấn luyện.  
  **Đối chiếu**  
  Có trainModel và hook useForecast, nhưng không thấy điều khiển gọi chúng trong cây trang Forecasting đang gắn. API train kiểm tra quyền vận hành, có nhánh 403.  
  **Cần làm**  
  Chuyển huấn luyện sang quy trình vận hành. Không hướng dẫn hội đồng nhấn nút huấn luyện trên trang này.  
  **Căn cứ**  
  [`frontend/src/App.tsx:41-49`](../../../frontend/src/App.tsx#L41-L49) · `App`<br>[`frontend/src/pages/Forecasting.tsx:31-107`](../../../frontend/src/pages/Forecasting.tsx#L31-L107) · `ForecastingPage`<br>[`frontend/src/api/forecasting.ts:12`](../../../frontend/src/api/forecasting.ts#L12) · `trainModel`<br>[`frontend/src/hooks/useForecast.ts:5-20`](../../../frontend/src/hooks/useForecast.ts#L5-L20) · `useForecast`<br>[`backend/app/api/v1/endpoints/forecasting.py:20-35`](../../../backend/app/api/v1/endpoints/forecasting.py#L20-L35) · `require_training_access`

- [ ] **A17 · 3.1.1 ¶524, 3.1.2 ¶529–536** — PARTIALLY IMPLEMENTED · HIGH  
  **Tìm trong Word**  
  ¶524 “• Kích hoạt chạy pipeline nạp và xử lý dữ liệu cho một danh sách mã.”  
  **Nội dung hiện tại**  
  Người vận hành kích hoạt pipeline nạp một danh sách mã qua ứng dụng.  
  **Đối chiếu**  
  POST /api/v1/pipeline/run trả 409 khi catalog.enabled() là đúng. start-all.ps1 đặt đồng thời ANCHOR_CATALOG=1 và ORCHESTRATOR=airflow. Có DAG phát lại thủ công. POST /api/v1/data/stocks/ingest xếp việc nạp riêng vào nền, khác với chạy toàn bộ pipeline.  
  **Cần làm**  
  Phân biệt chạy trực tiếp khi được phép, kích hoạt DAG và lịch tự động.  
  **Căn cứ**  
  [`backend/app/api/v1/endpoints/data.py:34-57`](../../../backend/app/api/v1/endpoints/data.py#L34-L57) · `ingest_stocks`<br>[`backend/app/api/v1/endpoints/pipeline.py:115-136`](../../../backend/app/api/v1/endpoints/pipeline.py#L115-L136) · `run_lakehouse_pipeline`<br>[`backend/app/lakehouse/catalog.py:68-69`](../../../backend/app/lakehouse/catalog.py#L68-L69) · `enabled`<br>[`start-all.ps1:379`](../../../start-all.ps1#L379)<br>[`orchestration/dags/lakehouse_replay.py:48-49`](../../../orchestration/dags/lakehouse_replay.py#L48-L49) · `build_replay`

- [ ] **A26 · 3.4.1 Bảng 3.5 ¶580–582, 5.1.1 ¶736** — PARTIALLY IMPLEMENTED · HIGH  
  **Tìm trong Word**  
  ¶582 “Đặc trưng vĩ mô và trạng thái thị trường · Tỷ giá USD/VND, giá vàng, giá dầu và trạng thái xu hướng tăng hoặc giảm kết hợp…”  
  **Nội dung hiện tại**  
  Đưa biến vĩ mô vào nhóm đặc trưng đầu vào của bộ dự báo.  
  **Đối chiếu**  
  MacroFeatureBuilder có mã xử lý nhưng đường build(ordered) chuẩn không cấp chuỗi vĩ mô. Danh sách đầu vào mô hình cục bộ cũng không thể hiện nhóm này.  
  **Cần làm**  
  Tách cột có thể tạo, cột thật sự đưa vào mô hình và thử nghiệm Ridge. Không gọi lợi suất thị trường là dữ liệu vĩ mô.  
  **Căn cứ**  
  [`backend/app/features/feature_engineering.py:75-111`](../../../backend/app/features/feature_engineering.py#L75-L111) · `build_gold_features`<br>[`backend/app/features/macro_features.py:88-101`](../../../backend/app/features/macro_features.py#L88-L101) · `add_macro_features`<br>[`backend/app/features/macro_features.py:242-268`](../../../backend/app/features/macro_features.py#L242-L268) · `MacroFeatureBuilder`<br>[`backend/app/core/constants.py:1012-1050`](../../../backend/app/core/constants.py#L1012-L1050) · `constants`<br>[`backend/app/forecasting/trainer.py:243-268`](../../../backend/app/forecasting/trainer.py#L243-L268) · `train_model`

- [ ] **A28 · 3.4.3 ¶589, 3.7 ¶613, 4.4.5 ¶676, 4.8.1 ¶705–707, ¶518** — OUTDATED · HIGH  
  **Tìm trong Word**  
  ¶589 “Trang Tổng quan và trang Dự báo dùng chung một hàm để ước lượng giá đóng cửa phiên kế tiếp. Hàm này nạp mô hình đã huấn lu…”  
  **Nội dung hiện tại**  
  Mở Tổng quan hoặc Dự báo sẽ nạp mô hình, ước lượng mới và tách ba chuỗi bằng actual.  
  **Đối chiếu**  
  Dashboard và Forecasting dùng dữ liệu công bố, trạng thái xác minh và đường dự báo đã lưu. GET /api/v1/forecast/published/AAPL đã trả dữ liệu. Suy luận theo yêu cầu là API riêng.  
  **Cần làm**  
  Thay bằng quy trình đọc dự báo công bố, phân biệt đánh giá ngoại tuyến, suy luận và đối chiếu sau phiên.  
  **Căn cứ**  
  [`frontend/src/pages/Dashboard.tsx:316-319`](../../../frontend/src/pages/Dashboard.tsx#L316-L319) · `DashboardPage`<br>[`frontend/src/pages/Dashboard.tsx:637-652`](../../../frontend/src/pages/Dashboard.tsx#L637-L652) · `ForecastPanel`<br>[`frontend/src/pages/Forecasting.tsx:31-107`](../../../frontend/src/pages/Forecasting.tsx#L31-L107) · `ForecastingPage`<br>[`backend/app/services/dashboard_service.py:134-242`](../../../backend/app/services/dashboard_service.py#L134-L242) · `build`<br>[`backend/app/api/v1/endpoints/forecasting.py:106-203`](../../../backend/app/api/v1/endpoints/forecasting.py#L106-L203) · `published_forecasts`

- [ ] **A35 · 4.1.3 ¶631–632, nhiệm vụ ¶93** — MISMATCH · HIGH  
  **Tìm trong Word**  
  ¶631 “Anchor kết nối tám nhà cung cấp dữ liệu. Hai nguồn chính là Yahoo Finance cho thị trường quốc tế và SSI iBoard cho thị trư…”  
  **Nội dung hiện tại**  
  Kết nối tám nhà cung cấp, hai nguồn chính là Yahoo và SSI.  
  **Đối chiếu**  
  Airflow chọn multi_source. Chuỗi ngày mặc định của chế độ này gồm 6 bộ nối, lọc thêm theo khóa và đồng tiền. Yahoo HTTP và yfinance có thể cùng dùng Yahoo. Factory còn có lựa chọn riêng khác.  
  **Cần làm**  
  Nêu thứ tự và điều kiện chọn nguồn. Chỉ công bố số nhà cung cấp hoạt động nếu có log theo nguồn.  
  **Căn cứ**  
  [`orchestration/dags/lakehouse_daily.py:44`](../../../orchestration/dags/lakehouse_daily.py#L44) · `lakehouse_daily`<br>[`backend/app/core/config.py:273`](../../../backend/app/core/config.py#L273) · `Settings`<br>[`backend/app/data_sources/factory.py:37-98`](../../../backend/app/data_sources/factory.py#L37-L98) · `get_data_provider`<br>[`backend/app/data_sources/multi_source.py:81-117`](../../../backend/app/data_sources/multi_source.py#L81-L117) · `MultiSourceProvider`<br>[`backend/app/data_sources/multi_source.py:181-241`](../../../backend/app/data_sources/multi_source.py#L181-L241) · `get_historical_data`

- [ ] **A46 · 4.4.5 ¶675, 5.1.2 ¶743, Hình 5.1** — MISMATCH · HIGH  
  **Tìm trong Word**  
  ¶675 “Khi dự báo nhiều bước, hệ thống nối giá vừa dự báo vào chuỗi đầu vào của bước tiếp theo. Vì vậy, sai số có thể tích lũy qu…”  
  **Nội dung hiện tại**  
  Dự báo nhiều bước nối giá dự báo vào chuỗi cho từng bước.  
  **Đối chiếu**  
  Đệ quy áp dụng cho tuyến tính và LSTM riêng. ARIMA dự báo theo số bước của mô hình. Global LSTM có các đầu ra trực tiếp theo kỳ hạn.  
  **Cần làm**  
  Mô tả riêng ba cách sinh đường dự báo và giới hạn ước tính lịch phiên.  
  **Căn cứ**  
  [`backend/app/forecasting/light_forecast.py:184-208`](../../../backend/app/forecasting/light_forecast.py#L184-L208) · `future_series`<br>[`backend/app/forecasting/light_forecast.py:294`](../../../backend/app/forecasting/light_forecast.py#L294) · `_arima_future`<br>[`backend/app/forecasting/multistep.py:217-328`](../../../backend/app/forecasting/multistep.py#L217-L328) · `forecast_ahead`<br>[`backend/app/forecasting/global_lstm.py:131-181`](../../../backend/app/forecasting/global_lstm.py#L131-L181) · `train`

- [ ] **A52 · 4.7.1–3 ¶696–702, 5.4.2 ¶793–795, Hình 5.5, 6.6 ¶872, kết luận ¶898** — OUTDATED · HIGH  
  **Tìm trong Word**  
  ¶696 “Trợ lý đối chiếu câu hỏi với các quy tắc cục bộ trước. Nếu chưa xác định được thao tác và đã cấu hình Gemini, máy chủ yêu…”  
  **Nội dung hiện tại**  
  Luôn xét luật trước, Gemini chỉ đề xuất một lần khi chưa khớp. Văn bản đi kèm bị bỏ qua.  
  **Đối chiếu**  
  Một số ý định phức tạp có thể đi qua bộ lập kế hoạch trước nhánh luật dự phòng. Kế hoạch có thể được rà soát, bổ sung và tổng hợp bằng chứng. Sáu đề xuất đầu là giới hạn cục bộ. Test giả lập minh họa đường định tuyến.  
  **Cần làm**  
  Vẽ lại nhánh điều kiện, xác thực, khử trùng, thực thi, tổng hợp và dự phòng. Không đồng nhất lời đề xuất với câu trả lời sau công cụ.  
  **Căn cứ**  
  [`backend/app/agent/agent.py:213-216`](../../../backend/app/agent/agent.py#L213-L216) · `reply`<br>[`backend/app/agent/agent.py:265-284`](../../../backend/app/agent/agent.py#L265-L284) · `reply`<br>[`backend/app/agent/agent.py:291-458`](../../../backend/app/agent/agent.py#L291-L458) · `_llm_reply`<br>[`backend/app/agent/orchestration.py:94-133`](../../../backend/app/agent/orchestration.py#L94-L133) · `merge_plan`<br>[`backend/app/agent/review.py:46-63`](../../../backend/app/agent/review.py#L46-L63) · `review`<br>[`backend/tests/test_agent_hybrid.py:145-170`](../../../backend/tests/test_agent_hybrid.py#L145-L170) · `test_planner_and_generator_are_separate`

- [ ] **A55 · 4.8.1 Bảng 4.4 ¶704–707, ¶96, 418, 429, 545, 612, 623, 629, 879, 952** — OUTDATED · HIGH  
  **Tìm trong Word**  
  ¶704 “4.8.1. Bảy trang và các thành phần dùng chung”  
  **Nội dung hiện tại**  
  Ứng dụng có bảy trang.  
  **Đối chiếu**  
  App khai báo chín đường dẫn. Hai đường dẫn chưa liệt kê là /screener và /verification. Có 7 mục hiển thị tình trạng trong SystemStatus, không dùng số này để đếm trang.  
  **Cần làm**  
  Sửa bảng, tiêu đề, ma trận và danh mục bảng ¶331 theo chín tuyến. Ghi điều kiện có dữ liệu trên mỗi trang.  
  **Căn cứ**  
  [`frontend/src/App.tsx:41-49`](../../../frontend/src/App.tsx#L41-L49) · `App`<br>[`frontend/src/pages/SystemStatus.tsx:143-188`](../../../frontend/src/pages/SystemStatus.tsx#L143-L188) · `SystemStatusPage`

## MEDIUM · 21 việc

- [ ] **A03 · 1.4 ¶431, Bảng 3.1 ¶542** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶431 “Khi người dùng chọn một mã để xem RSI, giao diện React gửi mã và khoảng thời gian đến FastAPI. Dịch vụ chỉ báo đọc chuỗi g…”  
  **Nội dung hiện tại**  
  Giao diện gửi mã và khoảng thời gian để xem RSI.  
  **Đối chiếu**  
  Trang chỉ báo gửi cờ chọn và rsi_period cho API kỹ thuật. Chu kỳ RSI khác cặp ngày bắt đầu và kết thúc.  
  **Cần làm**  
  Dùng “mã, chỉ báo và chu kỳ RSI”. Giữ cách mô tả ở Bảng 3.1.  
  **Căn cứ**  
  [`frontend/src/pages/TechnicalAnalysis.tsx:122-126`](../../../frontend/src/pages/TechnicalAnalysis.tsx#L122-L126) · `TechnicalAnalysisPage`<br>[`backend/app/api/v1/endpoints/indicators.py:17-37`](../../../backend/app/api/v1/endpoints/indicators.py#L17-L37) · `get_indicators`

- [ ] **A06 · 2.1.2 ¶448, 3.2.3 ¶557** — PARTIALLY IMPLEMENTED · MEDIUM  
  **Tìm trong Word**  
  ¶448 “để lấy giá đóng cửa của AAPL năm 2024, dịch vụ chỉ đọc cột cần thiết trong các phân vùng của mã và năm này.”  
  **Nội dung hiện tại**  
  Đọc riêng cột close trong các phân vùng AAPL 2024.  
  **Đối chiếu**  
  Có phân vùng symbol/year/month và giới hạn thời gian đọc. Đường đọc Parquet thông thường trên máy và MinIO nạp cả khung dữ liệu, không truyền danh sách cột.  
  **Cần làm**  
  Giữ đặc tính lưu theo cột của Parquet. Chỉ khẳng định tối ưu chọn phân vùng ở nơi có bộ lọc.  
  **Căn cứ**  
  [`backend/app/lakehouse/parquet_manager.py:12-40`](../../../backend/app/lakehouse/parquet_manager.py#L12-L40) · `partition_relative_path`<br>[`backend/app/lakehouse/gold.py:237-244`](../../../backend/app/lakehouse/gold.py#L237-L244) · `read_window`<br>[`backend/app/lakehouse/minio_storage.py:181-183`](../../../backend/app/lakehouse/minio_storage.py#L181-L183) · `read_parquet`<br>[`backend/app/lakehouse/storage_base.py:145-148`](../../../backend/app/lakehouse/storage_base.py#L145-L148) · `parquet_bytes_to_dataframe`<br>[`backend/app/lakehouse/local_storage.py:83-99`](../../../backend/app/lakehouse/local_storage.py#L83-L99) · `read_parquet`

- [ ] **A19 · 3.2.1 ¶546** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶546 “API REST trả về ba trường ok, data và message. Giao diện xử lý lỗi theo một quy trình chung và hiển thị thông báo tiếng Vi…”  
  **Nội dung hiện tại**  
  Mọi API REST trả ok, data, message.  
  **Đối chiếu**  
  Hàm phản hồi chung trả success, data, message. Đã thấy trên health và forecast/published/AAPL. Có PipelineRunResponse, xuất CSV và luồng NDJSON.  
  **Cần làm**  
  Thay ok bằng success và nêu ngoại lệ theo endpoint.  
  **Căn cứ**  
  [`backend/app/schemas/common.py:16-34`](../../../backend/app/schemas/common.py#L16-L34) · `APIResponse`<br>[`backend/app/api/v1/endpoints/pipeline.py:115-180`](../../../backend/app/api/v1/endpoints/pipeline.py#L115-L180) · `run_lakehouse_pipeline`<br>[`backend/app/api/v1/endpoints/stocks.py:495-499`](../../../backend/app/api/v1/endpoints/stocks.py#L495-L499) · `download_csv`<br>[`backend/app/api/v1/endpoints/agent.py:51-77`](../../../backend/app/api/v1/endpoints/agent.py#L51-L77) · `stream_chat`

- [ ] **A22 · 3.3.2 Bảng 3.2 ¶565–567** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶567 “email · Chuỗi 120 ký tự, duy nhất · Địa chỉ thư điện tử, bắt buộc, không trùng lặp…”  
  **Nội dung hiện tại**  
  Email dài 120 ký tự, mô tả vai trò theo miền giá trị.  
  **Đối chiếu**  
  User dùng String(255) cho email và String(32) cho role. Có hàm băm mật khẩu và script seed. Chưa xác nhận toàn bộ API yêu cầu đăng nhập.  
  **Cần làm**  
  Chép kiểu và ràng buộc từ ORM và migration, tách vai trò nghiệp vụ khỏi kiểu lưu.  
  **Căn cứ**  
  [`backend/app/database/models/user.py:19-25`](../../../backend/app/database/models/user.py#L19-L25) · `User`<br>[`backend/alembic/versions/0001_initial.py:24-40`](../../../backend/alembic/versions/0001_initial.py#L24-L40) · `upgrade`<br>[`backend/app/core/security.py:9-14`](../../../backend/app/core/security.py#L9-L14)<br>[`backend/scripts/seed_database.py:34`](../../../backend/scripts/seed_database.py#L34) · `main`

- [ ] **A23 · 3.3.2 Bảng 3.3 ¶568–570** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶570 “model_name · Enum: linear_regression, arima, lstm · Tên mô hình được huấn luyện…”  
  **Nội dung hiện tại**  
  Kiểu mô hình, danh sách đặc trưng, kỳ huấn luyện và đường dẫn tệp theo bảng thiết kế.  
  **Đối chiếu**  
  model_name dùng String(64), features dùng Text, model_path dài 512, mốc thời gian dùng DateTime. Cần tách chuỗi JSON khỏi kiểu JSON bản địa.  
  **Cần làm**  
  Sửa kiểu vật lý. Ghi riêng các trường lưu trong registry.json.  
  **Căn cứ**  
  [`backend/app/database/models/model_run.py:19-35`](../../../backend/app/database/models/model_run.py#L19-L35) · `ModelRun`<br>[`backend/alembic/versions/0001_initial.py:24-93`](../../../backend/alembic/versions/0001_initial.py#L24-L93) · `upgrade`

- [ ] **A24 · 3.3.2 Bảng 3.4 ¶571–573** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶573 “strategy · Enum: ma_crossover, rsi_strategy · Chiến lược được kiểm thử…”  
  **Nội dung hiện tại**  
  Chiến lược dạng liệt kê và tham số kiểu JSON.  
  **Đối chiếu**  
  Cột chiến lược là String(64), tham số dạng Text và mốc thời gian DateTime. Miền chiến lược do ứng dụng giới hạn.  
  **Cần làm**  
  Đồng bộ tên, kiểu, độ dài và tính cho phép null theo bảng trích từ ORM.  
  **Căn cứ**  
  [`backend/app/database/models/backtest_run.py:19-33`](../../../backend/app/database/models/backtest_run.py#L19-L33) · `BacktestRun`<br>[`backend/alembic/versions/0001_initial.py:24-93`](../../../backend/alembic/versions/0001_initial.py#L24-L93) · `upgrade`

- [ ] **A30 · 3.6 Bảng 3.8 ¶605–607** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶605 “Bảng 3.8 phân loại 26 công cụ theo năm nhóm chức năng. Mỗi công cụ có tên, tham số và kiểu kết quả xác định. Chẳng hạn, kh…”  
  **Nội dung hiện tại**  
  Bảng phân loại đủ 26 công cụ.  
  **Đối chiếu**  
  Đăng ký 21 công cụ cơ sở và 5 công cụ Global. Bảng liệt kê 19, thiếu search_documents, query_historical_price và nhóm Global. clarify_request dành cho lập kế hoạch.  
  **Cần làm**  
  Thêm bảy tên theo danh mục trong tệp 03 hoặc ghi rõ bảng chỉ trích ví dụ.  
  **Căn cứ**  
  [`backend/app/agent/tool_registry.py:71-99`](../../../backend/app/agent/tool_registry.py#L71-L99) · `TOOL_FUNCTIONS`<br>[`backend/app/agent/tool_registry.py:156-160`](../../../backend/app/agent/tool_registry.py#L156-L160) · `TOOL_FUNCTIONS`<br>[`backend/app/agent/tools/global_tools.py:67-72`](../../../backend/app/agent/tools/global_tools.py#L67-L72) · `GLOBAL_TOOLS`<br>[`backend/app/agent/orchestration.py:184-189`](../../../backend/app/agent/orchestration.py#L184-L189) · `plan_with_gemini`

- [ ] **A33 · 4.1.1 Bảng 4.1 ¶623** — PARTIALLY IMPLEMENTED · MEDIUM  
  **Tìm trong Word**  
  ¶623 “Object storage · MinIO · Bản phát hành 15/10/2025 theo cấu hình biên dịch · Lưu tệp Parquet của ba tầng, có phương án dự p…”  
  **Nội dung hiện tại**  
  Có phương án dự phòng lưu cục bộ khi MinIO gặp sự cố.  
  **Đối chiếu**  
  Factory lưu trữ có chế độ cục bộ nhưng từ chối tự chuyển khi catalog được bật. Script khởi động chọn ANCHOR_CATALOG=1.  
  **Cần làm**  
  Ghi điều kiện cho phép chuyển backend. Không hứa tự động duy trì ghi dữ liệu khi MinIO lỗi.  
  **Căn cứ**  
  [`backend/app/lakehouse/storage_factory.py:37-81`](../../../backend/app/lakehouse/storage_factory.py#L37-L81) · `get_storage_backend`<br>[`start-all.ps1:247-249`](../../../start-all.ps1#L247-L249)<br>[`start-all.ps1:379`](../../../start-all.ps1#L379)

- [ ] **A38 · 4.3.1 ¶646** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶646 “Tầng Silver loại bản ghi trùng theo mã, thời điểm và nhà cung cấp. Hệ thống quy đổi múi giờ, xác định phiên giao dịch của…”  
  **Nội dung hiện tại**  
  Silver loại trùng theo mã, thời điểm và nhà cung cấp.  
  **Đối chiếu**  
  Khóa khử trùng gồm symbol và timestamp. Nguồn là thông tin truy vết. Có bước chuẩn hóa theo phiên và vùng _errors cho dữ liệu bị loại.  
  **Cần làm**  
  Bỏ nhà cung cấp khỏi khóa, giải thích xử lý các mốc cùng phiên.  
  **Căn cứ**  
  [`backend/app/lakehouse/silver.py:316-356`](../../../backend/app/lakehouse/silver.py#L316-L356) · `_transform_pandas`<br>[`backend/app/lakehouse/session.py:275-312`](../../../backend/app/lakehouse/session.py#L275-L312) · `canonicalize_daily_sessions`

- [ ] **A39 · 4.3.1 ¶647** — NOT IMPLEMENTED · MEDIUM  
  **Tìm trong Word**  
  ¶647 “Báo cáo chất lượng cộng dồn số bản ghi bị loại theo nguyên nhân qua các lần nạp. Người vận hành có thể đối chiếu số liệu t…”  
  **Nội dung hiện tại**  
  Báo cáo tự cộng dồn bản ghi bị loại theo nguyên nhân qua các lần nạp.  
  **Đối chiếu**  
  Dấu mốc biến đổi và manifest ghi theo lần xử lý. Không thấy phép cộng dồn liên lần như mô tả trong đường ghi chất lượng Silver.  
  **Cần làm**  
  Dùng số liệu theo lần chạy. Nếu cần tổng lịch sử, mô tả riêng cách tổng hợp chống đếm lặp.  
  **Căn cứ**  
  [`backend/app/lakehouse/silver.py:84-94`](../../../backend/app/lakehouse/silver.py#L84-L94) · `write`<br>[`backend/app/lakehouse/silver.py:359-382`](../../../backend/app/lakehouse/silver.py#L359-L382) · `_transform_pandas`

- [ ] **A49 · 4.5.1 ¶682** — PARTIALLY IMPLEMENTED · MEDIUM  
  **Tìm trong Word**  
  ¶682 “Bộ mô phỏng ưu tiên đọc chuỗi giá từ Gold, sau đó mới tìm ở Silver và Bronze nếu thiếu dữ liệu. Chiến lược tính tín hiệu t…”  
  **Nội dung hiện tại**  
  Nếu thiếu Gold thì đọc Silver, sau đó Bronze.  
  **Đối chiếu**  
  Đường lấy dữ liệu thị trường có điều kiện trả về sớm khi đã chỉ định phiên bản hoặc snapshot. Khi đã cố định phiên bản, dịch vụ không tự chuyển sang tầng khác.  
  **Cần làm**  
  Nêu rõ khi đọc cố định phiên bản phải duy trì tính nhất quán.  
  **Căn cứ**  
  [`backend/app/services/market_service.py:125-137`](../../../backend/app/services/market_service.py#L125-L137) · `_load_symbol_frame_uncached`

- [ ] **A50 · 4.5.3 ¶686, Phụ lục B ¶952** — OUTDATED · MEDIUM  
  **Tìm trong Word**  
  ¶686 “Bộ kiểm thử gồm 10 trường hợp về hạch toán danh mục. Khi đã đóng toàn bộ vị thế, tổng lãi lỗ của các giao dịch phải khớp v…”  
  **Nội dung hiện tại**  
  Có 10 kiểm thử hạch toán và 6 kiểm thử walk-forward.  
  **Đối chiếu**  
  Đếm theo ca pytest trong từng tệp tương ứng là 12 và 7. Tệp kiểm thử benchmark có 6 ca. Các ca này đã chạy đạt.  
  **Cần làm**  
  Đổi số nếu mô tả toàn bộ tệp, hoặc chỉ rõ tên nhóm con và phiên bản cũ.  
  **Căn cứ**  
  [`backend/tests/test_backtest_accounting.py:80-97`](../../../backend/tests/test_backtest_accounting.py#L80-L97) · `test_trade_pnl_reconciles_with_final_capital`<br>[`backend/tests/test_backtest_benchmark.py:63-80`](../../../backend/tests/test_backtest_benchmark.py#L63-L80) · `test_the_benchmark_holds_the_whole_period`<br>[`backend/tests/test_backtest_walk_forward.py:86`](../../../backend/tests/test_backtest_walk_forward.py#L86) · `test_a_short_test_window_still_produces_trades`

- [ ] **A53 · 4.7.2 ¶699** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶699 “Theo cấu hình mặc định, máy chủ dành tối đa 45 giây cho bước yêu cầu mô hình đề xuất công cụ. Giới hạn này nằm trong thời…”  
  **Nội dung hiện tại**  
  Bước đề xuất công cụ có tối đa 45 giây.  
  **Đối chiếu**  
  Mốc 45 giây bao đường xử lý LLM. Cấu hình có ngân sách lập kế hoạch 5 giây, nhánh hội thoại có thể nâng lên 18 giây, sinh văn bản 6 giây và toàn yêu cầu 75 giây.  
  **Cần làm**  
  Ghi phạm vi của từng giới hạn và không cộng cơ học các mốc.  
  **Căn cứ**  
  [`backend/app/core/config.py:133-144`](../../../backend/app/core/config.py#L133-L144) · `Settings`<br>[`backend/app/core/config.py:211-228`](../../../backend/app/core/config.py#L211-L228) · `Settings`<br>[`backend/app/agent/agent.py:51`](../../../backend/app/agent/agent.py#L51)<br>[`backend/app/agent/agent.py:302`](../../../backend/app/agent/agent.py#L302) · `_llm_reply`<br>[`backend/app/agent/orchestration.py:165-210`](../../../backend/app/agent/orchestration.py#L165-L210) · `plan_with_gemini`<br>[`backend/app/services/agent_service.py:218`](../../../backend/app/services/agent_service.py#L218) · `_reply_with_deadline`

- [ ] **A54 · 4.7.2 ¶700, 2.6.2 ¶504** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶700 “Máy chủ giới hạn phần kết quả lưu trong nhật ký của mỗi lần gọi ở 32.000 ký tự. Đối với kết quả dài, người kiểm tra cần dù…”  
  **Nội dung hiện tại**  
  Mỗi kết quả công cụ được lưu tối đa 32.000 ký tự.  
  **Đối chiếu**  
  Giới hạn áp cho danh sách kết quả đã tuần tự hóa. ToolCallDisplay có phần xem trước riêng.  
  **Cần làm**  
  Viết “tối đa 32.000 ký tự cho phần kết quả chung” và mô tả khả năng rút gọn.  
  **Căn cứ**  
  [`backend/app/services/agent_service.py:30-56`](../../../backend/app/services/agent_service.py#L30-L56) · `_persistable_tool_result`<br>[`frontend/src/components/agent/ToolCallDisplay.tsx:75`](../../../frontend/src/components/agent/ToolCallDisplay.tsx#L75) · `ToolItem`

- [ ] **A56 · 4.8.1 Bảng 4.4 ¶707, Hình 4.3 ¶709–710** — OUTDATED · MEDIUM  
  **Tìm trong Word**  
  ¶707 “Đánh giá chiến lược · Thẻ thứ nhất so sánh kết quả backtest trên một mã với phương án mua và giữ. Thẻ thứ hai trình bày ph…”  
  **Nội dung hiện tại**  
  Tên thành phần và bố cục mô phỏng theo giao diện cũ.  
  **Đối chiếu**  
  MarketData dùng CandlestickChart, DataTable, LineChart. Phân tích dùng PriceChart và IndicatorChart. ChatBox có ToolCallDisplay. Backtesting có ba thẻ.  
  **Cần làm**  
  Ghi tên theo import hoặc mô tả chức năng. Chụp lại phần thanh điều hướng nếu hình dùng để minh họa toàn bộ giao diện.  
  **Căn cứ**  
  [`frontend/src/pages/MarketData.tsx:502-723`](../../../frontend/src/pages/MarketData.tsx#L502-L723) · `MarketDataPage`<br>[`frontend/src/pages/TechnicalAnalysis.tsx:219-278`](../../../frontend/src/pages/TechnicalAnalysis.tsx#L219-L278) · `TechnicalAnalysisPage`<br>[`frontend/src/pages/AIAgent.tsx:1`](../../../frontend/src/pages/AIAgent.tsx#L1) · `AIAgentPage`<br>[`frontend/src/components/agent/ToolCallDisplay.tsx:75`](../../../frontend/src/components/agent/ToolCallDisplay.tsx#L75) · `ToolItem`<br>[`frontend/src/pages/Backtesting.tsx:15`](../../../frontend/src/pages/Backtesting.tsx#L15)<br>[`frontend/src/pages/Backtesting.tsx:44-60`](../../../frontend/src/pages/Backtesting.tsx#L44-L60) · `BacktestingPage`<br>[`frontend/src/pages/Backtesting.tsx:119`](../../../frontend/src/pages/Backtesting.tsx#L119) · `BacktestingPage`<br>[`frontend/src/pages/Backtesting.tsx:177`](../../../frontend/src/pages/Backtesting.tsx#L177) · `BacktestingPage`

- [ ] **A57 · 4.8.2 ¶712** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶712 “TanStack Query dùng mã cổ phiếu trong khóa truy vấn (query key) để lưu kết quả riêng cho từng mã. Sau khi huấn luyện, giao…”  
  **Nội dung hiện tại**  
  Mọi yêu cầu lỗi đều thử lại một lần.  
  **Đối chiếu**  
  queryKey tách theo ngữ cảnh. Một số truy vấn ghi đè retry hoặc tắt thử lại. Số lần phụ thuộc truy vấn và loại lỗi.  
  **Cần làm**  
  Nêu chính sách theo truy vấn. Bỏ khẳng định áp dụng cho mọi yêu cầu.  
  **Căn cứ**  
  [`frontend/src/pages/Backtesting.tsx:35`](../../../frontend/src/pages/Backtesting.tsx#L35) · `BacktestingPage`<br>[`frontend/src/pages/Dashboard.tsx:138`](../../../frontend/src/pages/Dashboard.tsx#L138) · `DashboardPage`<br>[`frontend/src/pages/Forecasting.tsx:34`](../../../frontend/src/pages/Forecasting.tsx#L34) · `ForecastingPage`

- [ ] **A61 · 4.2.2 ¶640** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶640 “Dấu hiệu thứ nhất là bước nhảy giá bất thường giữa hai phiên liền nhau. Dấu hiệu thứ hai là sự chênh lệch giữa giá trung v…”  
  **Nội dung hiện tại**  
  Tín hiệu đầu là một bước nhảy giữa hai phiên liền nhau.  
  **Đối chiếu**  
  detect_scale_discontinuity so sánh mức giá qua trung vị cửa sổ. detect_scale_span so sánh trung vị của một phần ba đầu và một phần ba cuối chuỗi. Thu thập được 14 ca test_scale_repair.  
  **Cần làm**  
  Ghi “thay đổi giữa các mức trung vị cục bộ” và “một phần ba đầu so với một phần ba cuối”.  
  **Căn cứ**  
  [`backend/app/lakehouse/scale_repair.py:197-250`](../../../backend/app/lakehouse/scale_repair.py#L197-L250) · `detect_scale_discontinuity`<br>[`backend/app/lakehouse/scale_repair.py:289-349`](../../../backend/app/lakehouse/scale_repair.py#L289-L349) · `detect_scale_span`<br>[`backend/tests/test_scale_repair.py:26-45`](../../../backend/tests/test_scale_repair.py#L26-L45) · `test_a_continuous_history_reports_no_break`

- [ ] **A70 · 5.3.1 ¶780** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶780 “Nếu có ngày nghỉ lễ, số phiên có thể giảm xuống 19, thấp hơn ngưỡng 20 phiên cần để đánh giá. Phiên bản cũ dừng khi gặp cử…”  
  **Nội dung hiện tại**  
  Cửa sổ 30 ngày có 19 phiên không đạt ngưỡng 20 phiên.  
  **Đối chiếu**  
  WalkForwardValidator điều chỉnh ngưỡng theo cấu hình, còn 18 với cửa sổ 30 ngày. Cửa sổ không đủ dữ liệu bị bỏ qua bằng continue.  
  **Cần làm**  
  Gắn ngưỡng 20 với phiên bản cũ nếu có log. Nêu ngưỡng thực theo cấu hình và cả điều kiện tập train.  
  **Căn cứ**  
  [`backend/app/backtesting/walk_forward.py:138-141`](../../../backend/app/backtesting/walk_forward.py#L138-L141) · `WalkForwardValidator`<br>[`backend/app/backtesting/walk_forward.py:460-471`](../../../backend/app/backtesting/walk_forward.py#L460-L471) · `_generate_windows`

- [ ] **A72 · 5.3.2 ¶785–787, Hình 5.4, 6.4.1 ¶839** — PARTIALLY IMPLEMENTED · MEDIUM  
  **Tìm trong Word**  
  ¶785 “Hình 5.4 minh họa cấu hình dùng cho kiểm định đa mã ở Chương 6. Sau mỗi lần kiểm tra 90 ngày, cửa sổ huấn luyện nhận thêm…”  
  **Nội dung hiện tại**  
  Cửa sổ 365/90 ngày trượt 90 ngày, hình biểu diễn các đoạn liên tiếp.  
  **Đối chiếu**  
  Mã đặt test_end bằng test_start cộng số ngày và lấy cả hai biên. Khi bước bằng chiều dài, hai kỳ kiểm tra có thể chung mốc biên nếu có quan sát tại đó.  
  **Cần làm**  
  Chú thích biên đóng và khả năng chung phiên. Không khẳng định các cửa sổ độc lập hoặc chắc chắn có phiên lặp.  
  **Căn cứ**  
  [`backend/app/backtesting/walk_forward.py:425-480`](../../../backend/app/backtesting/walk_forward.py#L425-L480) · `_generate_windows`<br>[`backend/app/backtesting/walk_forward.py:553-572`](../../../backend/app/backtesting/walk_forward.py#L553-L572) · `_test_on_window`

- [ ] **A75 · 6.1.1 ¶803–805, Bảng 6.1** — MISMATCH · MEDIUM  
  **Tìm trong Word**  
  ¶803 “Trong tổng số 2.465 trường hợp, 1.013 trường hợp kiểm tra khả năng nhận diện từng mã cổ phiếu trong câu hỏi và 462 trường…”  
  **Nội dung hiện tại**  
  Ba nhóm có 1.013, 462 và 990 ca.  
  **Đối chiếu**  
  Theo đúng phép tham số hóa từng mã và từng tệp, kiểm toán chạy được 966 và 465 ca. Phần còn lại là 1.034 trên tổng 2.465. Cả tệp test_agent_universe có 1.000 ca gồm các hành vi khác.  
  **Cần làm**  
  Công bố quy tắc đếm theo nodeid và ngày chốt. Nếu giữ cách gộp cũ, cần danh sách nodeid tương ứng.  
  **Căn cứ**  
  [`backend/tests/test_agent_universe.py:22-23`](../../../backend/tests/test_agent_universe.py#L22-L23) · `test_every_configured_ticker_survives_question_extraction`<br>[`backend/tests/test_no_missing_imports.py:162-163`](../../../backend/tests/test_no_missing_imports.py#L162-L163) · `test_no_stdlib_name_is_used_without_being_imported`

- [ ] **A82 · Kết luận ¶916–918, Bảng KL.1, 6.6 ¶872** — PARTIALLY IMPLEMENTED · MEDIUM  
  **Tìm trong Word**  
  ¶916 “đánh giá trợ lý trên bộ câu hỏi tiếng Việt có đáp án. Với dự báo, cần kiểm tra dữ liệu cùng nhóm trên nhiều giai đoạn và s…”  
  **Nội dung hiện tại**  
  Đánh giá Agent trên bộ câu hỏi tiếng Việt được xếp vào hướng phát triển.  
  **Đối chiếu**  
  Đã có script đánh giá, DAG và docs/audits/agent_2026-12-18.json cho bộ hồi quy và bộ giữ riêng. Chưa xác minh đó là phép đo Gemini thật trên câu hỏi tự nhiên.  
  **Cần làm**  
  Nêu phần đánh giá đã có và đặt mục tiêu mở rộng sang đo Gemini thật có đối chứng.  
  **Căn cứ**  
  [`backend/scripts/agent_quality.py:120`](../../../backend/scripts/agent_quality.py#L120) · `run`<br>[`orchestration/dags/lakehouse_daily.py:145-165`](../../../orchestration/dags/lakehouse_daily.py#L145-L165) · `anchor_agent_quality`<br>[`backend/tests/test_agent_hybrid.py:145-170`](../../../backend/tests/test_agent_hybrid.py#L145-L170) · `test_planner_and_generator_are_separate`

## LOW · 2 việc

- [ ] **A34 · 4.1.2 Bảng 4.2 ¶629, Phụ lục A ¶948** — OUTDATED · LOW  
  **Tìm trong Word**  
  ¶629 “app/services · Lớp nghiệp vụ điều phối giữa API và dữ liệu · market_service, backtest_service, forecast_service, agent_ser…”  
  **Nội dung hiện tại**  
  Bảng 4.2 dẫn deps/, forecast_service, technical_indicators và đặt alembic/ trong gói database.  
  **Đối chiếu**  
  Tệp thật là backend/app/api/dependencies.py, forecasting_service.py, technical_features.py và backend/alembic/. Trong app/core cũng không thấy cache.py và scheduler.py như bảng ghi. Phụ lục A đã ghi đúng technical_features.  
  **Cần làm**  
  Đổi đường dẫn theo tệp 03. Giữ phần bản đồ vẫn đúng.  
  **Căn cứ**  
  [`backend/app/api/dependencies.py:47-82`](../../../backend/app/api/dependencies.py#L47-L82) · `get_market_service`<br>[`backend/app/api/v1/router.py:12-24`](../../../backend/app/api/v1/router.py#L12-L24) · `include_router`<br>[`backend/app/services/forecasting_service.py:27-67`](../../../backend/app/services/forecasting_service.py#L27-L67) · `ForecastingService`<br>[`backend/app/features/technical_features.py:11`](../../../backend/app/features/technical_features.py#L11) · `add_technical_features`<br>[`backend/alembic/versions/0001_initial.py:24-93`](../../../backend/alembic/versions/0001_initial.py#L24-L93) · `upgrade`

- [ ] **A67 · 5.1.2 ¶746, câu cuối** — MISMATCH · LOW  
  **Tìm trong Word**  
  ¶746 “Trong thử nghiệm này, mô hình dùng chung còn có sai số cao nhất.”  
  **Nội dung hiện tại**  
  Mô hình dùng chung có sai số cao nhất trong thử nghiệm.  
  **Đối chiếu**  
  Trong ba phương pháp nêu ngay trước câu này, Global có sai số lớn nhất. Tệp benchmark.csv có sáu phương pháp, tuyến tính đạt khoảng 2,771 tại cùng T+5.  
  **Cần làm**  
  Giới hạn cụm “cao nhất” trong ba phương pháp trình bày, không xếp hạng toàn thí nghiệm.  
  **Căn cứ**  
  [`backend/app/forecasting/global_lstm.py:131-181`](../../../backend/app/forecasting/global_lstm.py#L131-L181) · `train`<br>[`backend/scripts/train_global_lstm.py:40-112`](../../../backend/scripts/train_global_lstm.py#L40-L112) · `evaluate`

## UNVERIFIABLE · 6 hồ sơ cần xác minh

Mức gắn ở đây chỉ thứ tự cần thu thập bằng chứng. Thiếu tệp chưa đủ kết luận số liệu sai. Trước khi nộp, chỉ giữ số liệu có nguồn trích hoặc giới hạn lại phát biểu.

- [ ] **A59 · 4.9 Bảng 4.5–4.6 ¶716–721, ¶550, 556, 661, 6.7 ¶874–875, kết luận ¶914** — UNVERIFIABLE · HIGH  
  **Tìm trong Word**  
  ¶716 “Sau khi tách nhóm tiến trình, thời gian kiểm định walk-forward trên một mã giảm từ 96 giây xuống khoảng 2 giây. Bảng 4.5 t…”  
  **Nội dung hiện tại**  
  Thời gian trước và sau tối ưu, cache dưới 0,1 giây và chi phí huấn luyện.  
  **Đối chiếu**  
  Có cơ chế cache và nhóm worker. Chưa tìm thấy nhật ký hai lần đo cùng cấu hình và cùng dữ liệu cho toàn bảng.  
  **Cần làm**  
  Xin log, commit, phần cứng, trạng thái cache, tập mã và số lần lặp. Nếu thiếu, bỏ mức cam kết tốc độ.  
  **Căn cứ**  
  [`backend/app/services/market_service.py:64-103`](../../../backend/app/services/market_service.py#L64-L103)<br>[`backend/app/core/heavy_worker.py:146-297`](../../../backend/app/core/heavy_worker.py#L146-L297) · `_affordable_workers`<br>[`backend/app/core/request_gate.py:1`](../../../backend/app/core/request_gate.py#L1)

- [ ] **A65 · 5.1.2 ¶743** — UNVERIFIABLE · HIGH  
  **Tìm trong Word**  
  ¶743 “Lúc 08 giờ 41 ngày 16/12/2026, hệ thống ghi 3.244 dự báo cho 811 trong 966 mã. Có 15 mã thiếu chuỗi liên tục và 140 mã đã…”  
  **Nội dung hiện tại**  
  Đúng 08 giờ 41 ngày 16/12 có 3.244 dự báo cho 811 mã, 15 mã thiếu chuỗi và 140 mã quá giờ.  
  **Đối chiếu**  
  Có nhánh global_forecast và tường thuật trong tài liệu. Tích 811 × 4 phù hợp, nhưng chưa có sổ công bố theo run_id xác nhận từng mã, giờ phát hành và lý do loại.  
  **Cần làm**  
  Đính kèm bản xuất đã lược thông tin riêng của lần chạy, hoặc chỉ giữ mô tả bốn kỳ hạn.  
  **Căn cứ**  
  [`orchestration/dags/lakehouse_daily.py:120-128`](../../../orchestration/dags/lakehouse_daily.py#L120-L128) · `lakehouse_daily`<br>[`backend/app/forecasting/global_lstm.py:131-181`](../../../backend/app/forecasting/global_lstm.py#L131-L181) · `train`

- [ ] **A71 · 5.3.1–2 ¶780–784, Bảng 5.2, Bảng 3.9 ¶617, ¶615, 691 và 693** — UNVERIFIABLE · HIGH  
  **Tìm trong Word**  
  ¶784 “180 / 30 · 159 · 0,0021 · 0,132 · 4,00 · 41 · ≈ 2…”  
  **Nội dung hiện tại**  
  199 cửa sổ, ba cấu hình 159/174/165 cửa sổ, 41/87/120 giao dịch và thời gian chạy.  
  **Đối chiếu**  
  Có thuật toán và script chạy đa mã. Chưa tìm thấy ba kết quả AAPL cùng kỳ, tham số, thời điểm và biên thời gian để tái lập. Tệp 102 mã là phép đo khác.  
  **Cần làm**  
  Cung cấp ba tệp kết quả, giải thích 199 thuộc lần nào. Hoãn kết luận định lượng cho đến khi xác minh.  
  **Căn cứ**  
  [`backend/app/backtesting/walk_forward.py:399-480`](../../../backend/app/backtesting/walk_forward.py#L399-L480) · `_generate_windows`<br>[`backend/app/backtesting/walk_forward.py:517-572`](../../../backend/app/backtesting/walk_forward.py#L517-L572) · `_test_on_window`<br>[`backend/scripts/run_multi_symbol_walkforward.py:69`](../../../backend/scripts/run_multi_symbol_walkforward.py#L69) · `main`

- [ ] **A76 · 6.1.1 ¶802, Phụ lục B ¶952** — UNVERIFIABLE · HIGH  
  **Tìm trong Word**  
  ¶802 “Trong lần chạy ngày 20/12/2026, pytest thu thập 2.465 trường hợp, trong đó 2.464 trường hợp đạt và 1 trường hợp được bỏ qu…”  
  **Nội dung hiện tại**  
  Ngày 20/12 có 2.464 ca đạt, một bỏ qua. Có 74 ca liên quan chất lượng.  
  **Đối chiếu**  
  Thiếu log đầy đủ ngày 20/12 và ánh xạ 74 ca. Tệp test_quality_gate có 16 ca, có thể còn tệp liên quan. Đợt kiểm toán chỉ chạy 1.473 ca backend đã chọn.  
  **Cần làm**  
  Đính kèm báo cáo pytest hoặc JUnit, lý do skip và cách nhóm. Không thay số liệu lịch sử bằng kết quả chạy một phần.  
  **Căn cứ**  
  [`.github/workflows/checks.yml:13-53`](../../../.github/workflows/checks.yml#L13-L53)<br>[`backend/app/core/quality_gate.py:44`](../../../backend/app/core/quality_gate.py#L44)<br>[`backend/tests/test_agent_universe.py:22-23`](../../../backend/tests/test_agent_universe.py#L22-L23) · `test_every_configured_ticker_survives_question_extraction`<br>[`backend/tests/test_no_missing_imports.py:162-163`](../../../backend/tests/test_no_missing_imports.py#L162-L163) · `test_no_stdlib_name_is_used_without_being_imported`

- [ ] **A69 · 5.2.2–3 ¶759–762, 2.4.2 ¶484–486, 4.4 ¶666 và 672, Bảng 3.9 ¶617** — UNVERIFIABLE · MEDIUM  
  **Tìm trong Word**  
  ¶759 “Bộ mô phỏng áp dụng dung sai tỷ lệ với số dư tiền mặt như mô tả ở mục 2.4.2. Sau điều chỉnh, số giao dịch ghi nhận trên cù…”  
  **Nội dung hiện tại**  
  Các sai số, số lệnh và chỉ số trước khi sửa thuật toán.  
  **Đối chiếu**  
  Có dung sai, sổ phí, chế độ dự báo tương đối và kiểm thử hiện tại. Các bản lưu sau sửa chưa xác nhận toàn bộ số liệu trước sửa.  
  **Cần làm**  
  Đính kèm commit trước và sau cùng log đầu vào. Giữ minh họa cơ chế nếu thiếu kết quả cũ.  
  **Căn cứ**  
  [`backend/app/backtesting/portfolio.py:64-152`](../../../backend/app/backtesting/portfolio.py#L64-L152) · `buy`<br>[`backend/tests/test_backtest_accounting.py:80-97`](../../../backend/tests/test_backtest_accounting.py#L80-L97) · `test_trade_pnl_reconciles_with_final_capital`<br>[`backend/app/forecasting/lstm.py:173-257`](../../../backend/app/forecasting/lstm.py#L173-L257) · `_fit_targets`<br>[`backend/app/forecasting/trainer.py:213-236`](../../../backend/app/forecasting/trainer.py#L213-L236) · `train_model`

- [ ] **A80 · 6.6 ¶870–872, 5.4.3 ¶797–798, tóm tắt ¶352** — UNVERIFIABLE · MEDIUM  
  **Tìm trong Word**  
  ¶870 “Trong lần chạy cục bộ, người thử gửi câu hỏi “RSI gần nhất của AAPL là bao nhiêu?” mà không truyền mã riêng. Công cụ query…”  
  **Nội dung hiện tại**  
  Hội thoại AAPL trả RSI 54,24 và ca giả lập bảy đề xuất chỉ thực hiện năm.  
  **Đối chiếu**  
  Có công cụ và logic lọc đề xuất. Chưa xác nhận đúng bản ghi hội thoại, snapshot, phản hồi giả lập và cấu hình của lần trong báo cáo. Không gửi câu hỏi ra Gemini khi kiểm toán.  
  **Cần làm**  
  Xin trace đã ẩn danh và test ID. Tách thử nghiệm giả lập khỏi độ chính xác của Gemini thực.  
  **Căn cứ**  
  [`backend/app/agent/tool_registry.py:75-79`](../../../backend/app/agent/tool_registry.py#L75-L79) · `TOOL_FUNCTIONS`<br>[`backend/app/agent/agent.py:291-358`](../../../backend/app/agent/agent.py#L291-L358) · `_llm_reply`<br>[`backend/tests/test_agent_hybrid.py:145-170`](../../../backend/tests/test_agent_hybrid.py#L145-L170) · `test_planner_and_generator_are_separate`

## Kiểm tra chung sau khi biên tập

Đối chiếu lại các lần xuất hiện trong nhiệm vụ đầu báo cáo, tóm tắt, danh mục bảng, danh mục hình, kết luận và Phụ lục A–B. Giữ nguyên tên đề tài. Gắn ngày đo, phiên bản và đơn vị ở từng bảng. Cập nhật các trường tham chiếu tự động trong bản Word biên tập khi có phê duyệt sửa. Dùng [tệp 05](05_noi-dung-de-xuat.md) cho câu chữ đề xuất và [tệp 02](02_doi-chieu-chi-tiet.md) cho nguồn số liệu.
