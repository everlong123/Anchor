# 05 · Nội dung đề xuất cho báo cáo khóa luận

Anchor · KLTN_03.docx · 21/12/2026 · `c9e55f5`  
[Tổng quan](01_tong-quan.md) · [Đối chiếu](02_doi-chieu-chi-tiet.md) · [Công nghệ](03_cong-nghe-thuc-te.md) · [Checklist](04_danh-sach-can-sua.md) · **Đề xuất**

**Phạm vi biên tập**  
Giữ nguyên tên đề tài “Xây dựng nền tảng Data Lakehouse phân tích và dự báo chứng khoán thời gian thực ứng dụng học sâu và AI Agent”. Các tiêu đề dưới đây dùng để tra cứu, không thay đổi hệ thống đề mục hiện có. Mã A trỏ đến [bảng đối chiếu và bằng chứng](02_doi-chieu-chi-tiet.md). Ký hiệu ¶ chỉ vị trí trong thân Word theo [checklist](04_danh-sach-can-sua.md). Có thể sử dụng riêng các đoạn văn và bảng bên dưới tiêu đề. Những đoạn dành cho mục chưa đủ chứng cứ chủ động giới hạn kết luận ở phần xác định được.

## Phạm vi nghiên cứu và tương tác với người dùng

### Tóm tắt, 1.1–1.4 và kết luận · ¶352, 404, 418, 429–431, 879 · A03, A55

Trong phạm vi đề tài, tính thời gian thực được hiểu là khả năng truy vấn theo yêu cầu và cập nhật thông tin trên giao diện theo dữ liệu mới nhất mà hệ thống đã tiếp nhận hoặc công bố. Đơn vị quan sát của chuỗi giá mở cửa, cao nhất, thấp nhất, đóng cửa và khối lượng giao dịch (OHLCV) là phiên giao dịch ngày. Hệ thống cập nhật chuỗi này theo lô. Độ trễ phụ thuộc vào thời điểm nguồn cung cấp dữ liệu, lịch xử lý và kết quả kiểm tra chất lượng. Việc truy vấn sổ lệnh hoặc giao dịch gần đây qua HTTP có phạm vi riêng. Nghiên cứu chưa đánh giá khả năng xử lý liên tục từng giao dịch trên thị trường.

Khi phân tích chỉ báo sức mạnh tương đối (RSI), người dùng chọn mã chứng khoán, chỉ báo và chu kỳ tính. Giao diện gửi mã, các cờ lựa chọn chỉ báo và tham số `rsi_period` tới dịch vụ phân tích kỹ thuật. Chu kỳ xác định số phiên dùng để tính chỉ báo. Khoảng ngày dùng để hiển thị chuỗi giá là một lựa chọn khác.

## Kiến trúc và xử lý dữ liệu

### 2.1–2.2, 3.2.3 và 4.1.1 · ¶444–455, 557, 623 · A06, A07, A33

Anchor lưu dữ liệu thị trường ở định dạng Parquet, phân vùng theo mã, năm và tháng. Cấu trúc này hỗ trợ giới hạn các tệp cần truy cập khi truy vấn có điều kiện phù hợp. Trong đường đọc thông thường, dịch vụ nạp toàn bộ các cột của tệp được chọn vào khung dữ liệu. Mức giảm lượng dữ liệu đọc phụ thuộc vào điều kiện lọc và cách gọi hàm đọc tại từng mô-đun.

Hệ thống hỗ trợ kho đối tượng MinIO và hệ thống tệp cục bộ. Ở chế độ quản lý công bố bằng danh mục phiên bản (catalog), bộ khởi tạo kho lưu trữ ngăn việc tự chuyển từ MinIO sang hệ thống tệp cục bộ khi gặp lỗi. Quy tắc này giúp duy trì sự tương ứng giữa phiên bản được công bố và vị trí dữ liệu mà các dịch vụ truy cập.

### 3.1.1–3.1.2, Hình 3.1 và 4.1.3 · ¶524, 529–540, 631–633 · A17, A35

Trong cấu hình triển khai sử dụng Apache Airflow, quy trình `lakehouse_daily` được lập lịch lúc 08 giờ 30 và 21 giờ 30 UTC. Sau bước khởi tạo, hệ thống phân công việc tiếp nhận dữ liệu cho bốn nhóm gồm Việt Nam, Hoa Kỳ, các thị trường quốc tế khác và tài sản mã hóa. Danh sách thực sự được cập nhật phụ thuộc vào ngày chạy, phiên bản trước và tình trạng dữ liệu của từng mã. Người vận hành có thể kích hoạt quy trình qua Airflow hoặc thực hiện xử lý lại theo phạm vi của quy trình `lakehouse_replay`.

Yêu cầu `POST /api/v1/data/stocks/ingest` đăng ký tác vụ nạp dữ liệu để xử lý nền. Việc chấp nhận yêu cầu chưa xác nhận dữ liệu đã qua đầy đủ các tầng và được công bố. Khi `ANCHOR_CATALOG=1`, điểm cuối `POST /api/v1/pipeline/run` trả mã HTTP 409 và hướng người vận hành đến Airflow. Cấu hình khởi động ứng dụng đặt đồng thời `ORCHESTRATOR=airflow` và `ANCHOR_CATALOG=1`.

Đối với dữ liệu ngày, cấu hình mặc định của chế độ đa nguồn lần lượt xét sáu bộ kết nối Yahoo HTTP, yfinance, Finnhub, Alpha Vantage, web_scraper và SSI VN. Hai cách truy cập Yahoo có thể sử dụng chung nguồn dữ liệu gốc. Hệ thống bỏ qua nguồn thiếu khóa truy cập bắt buộc hoặc đang trong thời gian tạm ngừng sau lỗi. Với dữ liệu định giá bằng VND, hệ thống loại Finnhub, Alpha Vantage và cả Stooq nếu được cấu hình thêm. Bộ kết nối SSI VN chỉ được xét cho VND. Quá trình dừng khi nhận được khung dữ liệu có bản ghi và báo lỗi nếu không có nguồn phù hợp trả dữ liệu.

### 4.2–4.3 và Bảng 4.3 · ¶636–647, 654 · A07, A08, A38, A39, A61

Tại tầng Bronze, hệ thống ghi dữ liệu tiếp nhận vào vùng `_landing` trước khi kiểm tra. Bộ lọc xét các trường hợp thiếu thời điểm, thời điểm nằm trong tương lai và giá ngoài giới hạn cho phép. Dữ liệu được ép kiểu, xử lý trùng và tổ chức theo phân vùng. Thông tin nguồn và phiên bản trước, sau lần ghi được lưu để phục vụ truy vết.

Tại tầng Silver, hệ thống kiểm tra dữ liệu thiếu, quan hệ giữa các mức giá OHLC và điều kiện khối lượng không âm. Khóa loại trùng gồm mã và thời điểm quan sát. Tên nguồn phục vụ truy vết. Sau khi loại trùng, hệ thống chuẩn hóa dữ liệu theo phiên giao dịch. Các bản ghi bị loại có thể được lưu ở vùng `_errors`. Thống kê chất lượng gắn với lần xử lý tương ứng. Khi tổng hợp nhiều lần xử lý, cần xác định phạm vi các phiên và loại phần dữ liệu đã được xử lý lại để tránh đếm lặp.

Bộ phát hiện bất thường về thang giá so sánh các mức trung vị trên cửa sổ trượt và đối chiếu trung vị của một phần ba đầu chuỗi với một phần ba cuối chuỗi. Sự thay đổi lớn có thể dẫn tới việc loại chuỗi khỏi quá trình huấn luyện. Kết quả phát hiện chỉ cho biết dấu hiệu bất thường. Việc xác định một sự kiện chia tách cổ phiếu và hệ số điều chỉnh tương ứng đòi hỏi nguồn thông tin sự kiện bổ sung.

Sau khi đối soát dữ liệu Silver, hệ thống cố định dữ liệu tham chiếu, xây dựng hoặc tái sử dụng đặc trưng Gold và kiểm tra chất lượng tập ứng viên. Khi thỏa điều kiện công bố, hệ thống ghi nhận phiên bản dữ liệu nhất quán. Năm tác vụ dự báo theo từng mã, dự báo toàn cục, đối chiếu với giá thực tế, chuẩn bị dữ liệu phục vụ truy vấn và kiểm định cuốn chiếu cùng phụ thuộc vào bước công bố. Các tác vụ này có thể chạy độc lập sau khi điều kiện phụ thuộc được đáp ứng. Tác vụ dự báo theo từng mã dùng tùy chọn `--no-train`. Quy trình huấn luyện lại mô hình toàn cục có lịch riêng vào thứ Bảy đầu tiên của tháng.

## Thiết kế ứng dụng và cơ sở dữ liệu

### 3.2.1, Bảng 4.2 và Phụ lục A · ¶546, 629, 948 · A19, A34

Ứng dụng khách sử dụng React và TypeScript. Máy chủ FastAPI tổ chức các điểm cuối theo nhóm nghiệp vụ dưới tiền tố `/api/v1`. Phản hồi JSON theo cấu trúc chung gồm các trường `success`, `data` và `message`. Một số điểm cuối sử dụng lược đồ riêng. Chức năng xuất dữ liệu có thể trả tệp CSV, còn luồng hội thoại có thể trả từng đối tượng JSON phân cách bằng ký tự xuống dòng (NDJSON).

| Thành phần | Vị trí triển khai trong kho mã |
| --- | --- |
| Khai báo phụ thuộc và ghép bộ định tuyến | `backend/app/api/dependencies.py` và `backend/app/api/v1/router.py` |
| Điều phối nghiệp vụ dự báo | `backend/app/services/forecasting_service.py` |
| Tính đặc trưng kỹ thuật và tạo nhãn | `backend/app/features/technical_features.py` và `backend/app/features/target_features.py` |
| Bộ nhớ đệm dữ liệu | `backend/app/services/market_service.py` và `backend/app/lakehouse/frame_cache.py` |
| Lập lịch và thực thi theo lô | `orchestration/dags/lakehouse_daily.py` và `backend/app/services/batch_flow.py` |
| Quản lý phiên cơ sở dữ liệu và phiên bản lược đồ | `backend/app/database/session.py` và `backend/alembic/` |

### 3.3.2 · Bảng 3.2–3.4 · ¶565–573 · A22, A23, A24

Các bảng sau mô tả ánh xạ dữ liệu quan hệ trong SQLAlchemy. Những cột có cùng kiểu và ràng buộc được trình bày trên cùng một dòng. Các giá trị mặc định ở tầng ứng dụng được phân biệt với giá trị do máy chủ cơ sở dữ liệu tạo.

**Bảng 3.2. Tài khoản người dùng (users)**

| Cột | Kiểu | Cho phép NULL | Ràng buộc hoặc ý nghĩa |
| --- | --- | --- | --- |
| id | INTEGER | Không | Khóa chính, tự tăng |
| username | VARCHAR(64) | Không | Duy nhất, có chỉ mục |
| email | VARCHAR(255) | Không | Duy nhất, có chỉ mục |
| password_hash | VARCHAR(255) | Không | Giá trị băm của mật khẩu |
| role | VARCHAR(32) | Không | Ứng dụng mặc định là user |
| created_at | DATETIME | Không | Máy chủ đặt thời điểm tạo |
| updated_at | DATETIME | Không | Mặc định theo thời gian máy chủ, cập nhật qua ORM |

**Bảng 3.3. Thông tin lần chạy mô hình (model_runs)**

| Cột | Kiểu | Cho phép NULL | Ràng buộc hoặc ý nghĩa |
| --- | --- | --- | --- |
| id | INTEGER | Không | Khóa chính, tự tăng |
| symbol | VARCHAR(16) | Không | Có chỉ mục |
| model_name | VARCHAR(64) | Không | Có chỉ mục |
| train_start, train_end, validation_start, validation_end, test_start, test_end | DATETIME | Có | Biên thời gian từng tập |
| features, parameters | TEXT | Có | Danh sách đặc trưng và tham số dạng văn bản |
| mae, rmse, mape, directional_accuracy | FLOAT | Có | Chỉ số đánh giá |
| model_path | VARCHAR(512) | Có | Đường dẫn mô hình |
| created_at | DATETIME | Không | Máy chủ đặt thời điểm tạo |

**Bảng 3.4. Thông tin lần chạy mô phỏng (backtest_runs)**

| Cột | Kiểu | Cho phép NULL | Ràng buộc hoặc ý nghĩa |
| --- | --- | --- | --- |
| id | INTEGER | Không | Khóa chính, tự tăng |
| symbol | VARCHAR(16) | Không | Có chỉ mục |
| strategy | VARCHAR(64) | Không | Có chỉ mục |
| start_date, end_date | DATETIME | Có | Biên thời gian mô phỏng |
| initial_capital | FLOAT | Không | Ứng dụng mặc định là 10.000 |
| final_capital, total_return, win_rate, sharpe_ratio, maximum_drawdown, profit_factor | FLOAT | Có | Vốn cuối kỳ và chỉ số đánh giá |
| number_of_trades | INTEGER | Có | Số giao dịch |
| parameters | TEXT | Có | Tham số dạng văn bản |
| created_at | DATETIME | Không | Máy chủ đặt thời điểm tạo |

Ngoài lược đồ quan hệ, hệ thống sử dụng tệp `registry.json` để mô tả từng phiên bản mô hình. Việc xác định tập đặc trưng, giai đoạn đánh giá và kết quả của một phiên bản cụ thể cần căn cứ vào hồ sơ tương ứng với phiên bản đó.

### 3.1.1, 3.4.3, 3.7 và 4.8 · ¶518, 545, 589, 612–613, 676, 704–712 · A16, A28, A55, A56, A57

**Bảng 4.4. Chín tuyến giao diện của ứng dụng Anchor**

| Đường dẫn | Thành phần React | Chức năng chính |
| --- | --- | --- |
| `/` | `DashboardPage` | Tổng quan theo mã và số dự báo đã công bố |
| `/market` | `MarketDataPage` | Xem nến ngày, bảng giá, so sánh và xuất CSV |
| `/analysis` | `TechnicalAnalysisPage` | Xem chỉ báo và chọn chu kỳ RSI |
| `/forecast` | `ForecastingPage` | Xem giá gần nhất, so sánh dự báo đã công bố, xem lại đường dự báo |
| `/screener` | `StockScreener` | Lọc mã và xem ngữ cảnh theo thị trường |
| `/verification` | `GlobalForecasts verification` | Đối chiếu kết quả Global LSTM với giá thực khi có dữ liệu |
| `/backtesting` | `BacktestingPage` | Mô phỏng một mã, kiểm định theo cửa sổ và xem báo cáo đa mã |
| `/agent` | `AIAgentPage` | Hội thoại, lịch sử và phản hồi theo lượt |
| `/system` | `SystemStatusPage` | Theo dõi trạng thái dịch vụ và chất lượng dữ liệu |

Trang Dự báo và trang Tổng quan truy vấn các kết quả đã công bố. Khi người dùng chọn mã, dữ liệu hiển thị phụ thuộc vào các phiên bản dự báo sẵn có và trạng thái đối chiếu với giá thực tế. Việc mở trang không khởi tạo huấn luyện. Chức năng huấn luyện thuộc quy trình vận hành và được cung cấp qua API có kiểm tra quyền. Yêu cầu thiếu quyền có thể nhận HTTP 403. Suy luận theo yêu cầu và tra cứu kết quả đã công bố sử dụng các điểm cuối riêng.

Trang dữ liệu thị trường sử dụng các thành phần `CandlestickChart`, `DataTable` và `LineChart`. Trang phân tích kỹ thuật sử dụng `PriceChart` và `IndicatorChart`. Phần hội thoại cho phép xem thông tin gọi công cụ qua `ToolCallDisplay`. Trang kiểm định có ba thẻ phục vụ mô phỏng một mã, kiểm định cuốn chiếu và xem báo cáo đa mã. Giao diện phân biệt các truy vấn bằng khóa chứa ngữ cảnh tương ứng. Chính sách thử lại phụ thuộc vào truy vấn và loại lỗi, trong đó một số truy vấn tắt chức năng thử lại.

**Chú thích đề xuất cho Hình 4.3**  
Giao diện tra cứu dữ liệu thị trường theo mã tại thời điểm chụp. Danh sách đầy đủ các tuyến giao diện được trình bày trong Bảng 4.4.

## Mô hình dự báo và đánh giá thực nghiệm

### 3.4.1, Bảng 3.5, 4.4 và 5.1.1 · ¶580–582, 658–678, 736 · A26, A42, A43, A44, A45, A47

Tầng Gold cung cấp các đặc trưng có thể sử dụng trong dự báo. Tập đầu vào thực tế được xác định theo thuật toán, các cột khả dụng và hồ sơ của lần huấn luyện. Đối với các phiên bản AAPL ở Bảng 5.1, hồi quy tuyến tính sử dụng 21 biến, còn LSTM sử dụng 9 biến. Danh sách ứng viên của phiên bản phần mềm được khảo sát gồm 23 biến cho hồi quy và 10 biến cho LSTM. Phần bổ sung gồm lợi suất thị trường cho cả hai mô hình và lợi suất vượt trội cho hồi quy. Quy trình tạo đặc trưng thông thường chưa cấp chuỗi dữ liệu vĩ mô cho bộ tạo đặc trưng vĩ mô.

Ba mô hình riêng theo mã sử dụng cách chia theo thứ tự thời gian. Tỷ lệ mặc định dành cho huấn luyện, xác thực và kiểm tra lần lượt là 70%, 15% và 15%. Vai trò của tập xác thực tùy theo thuật toán. Các phép biến đổi có tham số được ước lượng trên tập huấn luyện trong quá trình đánh giá.

| Mô hình riêng theo mã | Dữ liệu và đại lượng dự báo | Cách đánh giá và lưu mô hình |
| --- | --- | --- |
| Hồi quy tuyến tính | Chuẩn hóa đầu vào bằng StandardScaler. Ước lượng giá đóng cửa phiên tiếp theo bằng bình phương tối thiểu. | Dùng lại bộ chuẩn hóa khi dự báo. Lưu mô hình và bộ chuẩn hóa trong model.joblib và scaler.joblib. |
| ARIMA(5,1,0) | Ước lượng trên chuỗi giá đóng cửa của tập huấn luyện, sau đó cập nhật trạng thái bằng các quan sát xác thực. | Ở mỗi bước kiểm tra, dự báo trước khi bổ sung giá quan sát. Không ước lượng lại toàn bộ tham số ở từng bước. Lưu trạng thái trong arima_result.pkl. |
| LSTM riêng theo mã | Bản AAPL sử dụng cửa sổ 60 phiên, chuẩn hóa MinMaxScaler cho đầu vào và đích. Đích tương đối là C(t+1)/C(t). | Tối ưu sai số bình phương trung bình bằng Adam. Sau phép biến đổi ngược, nhân tỷ số với C(t) để thu được giá dự báo. Lưu trọng số trong lstm.pt và bộ biến đổi trong scalers.joblib. |

Hệ thống lưu kết quả đánh giá ngoài mẫu theo phiên bản, gồm dự báo trên tập kiểm tra và các chỉ số sai số. Mô hình phục vụ suy luận có thể được huấn luyện lại trên tập dữ liệu sạch sau bước đánh giá. Khi báo cáo kết quả, cần gắn chỉ số với phiên bản đã tạo ra dự báo kiểm tra.

### 4.4.5, Hình 5.1 và 5.1.2 · ¶675–678, 743–746 · A46, A64, A65, A66, A67

Hồi quy tuyến tính và LSTM riêng theo mã có thể tạo chuỗi dự báo nhiều bước bằng cách sử dụng kết quả bước trước để cập nhật đầu vào bước sau. ARIMA tạo dự báo cho số bước xác định thông qua mô hình chuỗi thời gian. Dịch vụ ước lượng các phiên tương lai từ lịch sử quan sát và quy tắc thị trường. Khoảng cách giữa hai phiên liên tiếp có thể lớn hơn một ngày lịch.

Global LSTM học trên dữ liệu nhiều mã. Mỗi mẫu gồm 20 phiên, mỗi phiên có 19 biến kèm mặt nạ cho biết giá trị hợp lệ. Bộ mã hóa LSTM có 32 đơn vị ẩn. Với giá đóng cửa C(t), đích lợi suất tại kỳ hạn h là 100 ln[C(t+h)/C(t)], trong đó h nhận các giá trị 1, 5, 10 và 20 phiên. Mạng ước lượng trực tiếp các kỳ hạn này. Đầu ra lợi suất logarit z được chuyển thành lợi suất đơn theo phần trăm bằng 100 × [exp(z/100) − 1]. Các đầu ra bổ sung mô tả hướng biến động, độ biến động, phân vị và biên của đường giá.

Hồ sơ huấn luyện ngày 16/12/2026 ghi nhận 414.438 mẫu đủ điều kiện từ 964 mã và bốn vòng huấn luyện. Mỗi vòng sử dụng tối đa 60.000 vị trí được chọn. Số mã tham gia huấn luyện và số mã có đủ điều kiện công bố dự báo tại một thời điểm là hai đại lượng khác nhau. Việc xác định số dự báo đã phát hành theo từng lần chạy cần dựa trên bản ghi công bố của lần chạy tương ứng.

Phép đối chứng gồm sáu phương pháp trên bốn mã FPT, VCB, AAPL và MSFT qua hai đợt kiểm tra. Tại T+5, giá trị MAE lợi suất trung bình đồng trọng số theo cặp mã và đợt của Global LSTM là 2,590 điểm phần trăm, lớn hơn mốc giữ nguyên giá (2,557) và LSTM riêng trong phép đối chứng (2,449). Hồi quy tuyến tính trong cùng thí nghiệm đạt 2,771 điểm phần trăm. Mô hình LSTM riêng ở đây dùng cửa sổ 20 phiên và học riêng theo kỳ hạn. Bảng 5.1 trình bày kết quả của một cấu hình LSTM khác trên AAPL.

### Chú thích Bảng 5.1, Hình 5.2 và Hình 6.1 · A68

Các mẫu dự báo AAPL được tính theo ngày đích. Hồi quy tuyến tính có 375 mẫu từ 28/05/2025 đến 20/11/2026, ARIMA có 383 mẫu từ 13/05/2025 đến 18/11/2026 và LSTM có 320 mẫu từ 13/08/2025 đến 18/11/2026. Các chỉ số trong bảng mô tả từng tập kiểm tra riêng. Để so sánh trực tiếp giữa ba thuật toán trên cùng điều kiện thị trường, cần tính lại chỉ số trên giao các ngày đích hợp lệ.

### 5.1.2, 6.2 và Bảng 6.7 · ¶741–743, 820 · A62, A63, A81

Trong lần đối soát được lưu ngày 16/12/2026, hệ thống ghi nhận 1.448 dự báo đã được xác minh. Trong số 1.410 dự báo đủ điều kiện đánh giá hướng, 704 dự báo đúng hướng, tương ứng 49,93%. Khi rà soát 9.657 dự báo thuộc các mã có thể chọn, có 697 trường hợp trên 279 mã chênh lệch so với giá đủ điều kiện đối soát. Nếu đối chiếu với giá trực tiếp từ Gold, kết quả tương ứng là 698 trường hợp trên 280 mã. Hai cách đếm sử dụng tiêu chí chọn giá khác nhau.

Thí nghiệm bổ sung ngữ cảnh thị trường sử dụng hồi quy Ridge với hệ số điều chuẩn bằng 1. Đích dự báo là lợi suất phiên kế tiếp, sau đó được chuyển về mức giá. Trong giai đoạn kiểm tra năm 2026, việc bổ sung thông tin từ các mã cùng nhóm giúp giảm MAE ở bốn trong năm mã so với mô hình chỉ dùng thông tin riêng của mã đó. Có hai trong năm mã đạt MAE thấp hơn mốc giữ nguyên giá. Kết quả này áp dụng cho thí nghiệm Ridge và tập mã đã khảo sát.

## Kiểm định chiến lược

### 2.5.2, 4.5.1, 4.6, 5.3 và Hình 5.4 · ¶497, 682, 691–693, 771–787, 839 · A14, A49, A51, A70, A71, A72

Dịch vụ thị trường có thể tìm dữ liệu qua các tầng Gold, Silver và Bronze tùy theo điều kiện truy vấn. Khi truy vấn chỉ định phiên bản hoặc ảnh chụp dữ liệu, dịch vụ duy trì phạm vi đó để bảo toàn khả năng tái lập kết quả.

Trong kiểm định cuốn chiếu, mỗi cửa sổ gồm giai đoạn tham chiếu và giai đoạn kiểm tra kế tiếp. Hệ thống tính tín hiệu trên chuỗi nối hai giai đoạn, dịch tín hiệu một phiên rồi cắt theo khoảng kiểm tra để mô phỏng giao dịch. Vì vậy, tín hiệu tại phiên cuối giai đoạn tham chiếu có thể dẫn đến giao dịch ngay phiên đầu giai đoạn kiểm tra. Hoạt động khớp lệnh và đo lợi nhuận của cửa sổ được giới hạn trong giai đoạn kiểm tra.

Độ dài cửa sổ được quy định theo ngày lịch. Với cấu hình mặc định và độ dài kiểm tra d ngày, số phiên tối thiểu của giai đoạn kiểm tra là min(20, max(10, ⌊5d/7⌋ − 3)). Khi d bằng 30, ngưỡng này là 18 phiên. Với giai đoạn tham chiếu dài b ngày, ngưỡng mặc định tương ứng là min(60, max(20, ⌊5b/7⌋ − 5)). Nếu giai đoạn tham chiếu hoặc giai đoạn kiểm tra thiếu số phiên cần thiết, thuật toán bỏ qua cửa sổ và tiếp tục dịch chuyển. Ngày kết thúc dự kiến bằng ngày bắt đầu cộng d ngày và được giới hạn bởi ngày cuối có dữ liệu. Cả hai đầu mút đều được lấy. Khi bước dịch bằng d, hai giai đoạn kiểm tra kế tiếp có thể cùng chứa một phiên tại biên nếu ngày đó có giao dịch.

**Chú thích đề xuất cho Hình 5.4**  
Các cửa sổ kiểm định dịch chuyển theo ngày lịch. Điểm biên chung chỉ đóng góp quan sát cho cả hai cửa sổ khi có dữ liệu tại ngày đó. Số cửa sổ được sử dụng phụ thuộc vào độ dài giai đoạn tham chiếu, độ dài giai đoạn kiểm tra, bước dịch và số phiên hợp lệ.

## Trợ lý AI và phạm vi trao đổi dữ liệu

### 2.6.2, 4.7 và 5.4.2 · ¶504, 696–702, 793–795 · A15, A52, A53, A54

Máy chủ quản lý lịch sử theo phiên hội thoại và chủ sở hữu. Tùy theo nội dung yêu cầu và cấu hình, hệ thống có thể xử lý cục bộ, yêu cầu làm rõ hoặc sử dụng dịch vụ mô hình ngôn ngữ Gemini. Cấu hình mặc định chỉ định `gemini-3.5-flash-lite`. Trình khách còn có phương án dự phòng `gemini-3-flash-preview`. Tên mô hình thực sự phục vụ một lượt cần được xác định từ nhật ký của lượt đó.

Khi sử dụng Gemini để lập kế hoạch, ứng dụng có thể gửi câu hỏi, trạng thái công cụ và tối đa bốn lượt trao đổi gần nhất tới nhà cung cấp. Trong mỗi lượt lịch sử, nội dung của người dùng được giới hạn ở 1.200 ký tự và phần trả lời của trợ lý ở 1.800 ký tự. Bước rà soát có thể sử dụng các kết quả quan sát từ công cụ. Khi tổng hợp, hệ thống có thể gửi các đoạn bằng chứng được chọn, mỗi đoạn tối đa 1.100 ký tự. Do đó, việc lưu lịch sử trên máy chủ ứng dụng vẫn có thể đi kèm với việc xử lý một phần nội dung tại dịch vụ bên ngoài.

Bộ định tuyến có thể chuyển yêu cầu phân tích phức tạp đến bước lập kế hoạch trước khi sử dụng các luật dự phòng. Máy chủ kiểm tra tên công cụ, tham số và mã chứng khoán, bổ sung các lời gọi cần thiết và loại đề xuất trùng lặp. Giới hạn lấy sáu đề xuất đầu tại một bước áp dụng cho danh sách đề xuất ở bước đó. Hệ thống có thể thực thi song song các lời gọi phù hợp, ghi nhận kết quả hoặc lỗi và thực hiện tối đa một lượt rà soát bổ sung khi cần. Câu trả lời được xây dựng từ bằng chứng thu thập được. Khi thiếu dữ liệu hoặc hết thời gian, hệ thống có thể trả lời bằng xử lý cục bộ, thông báo giới hạn hoặc yêu cầu bổ sung thông tin.

Đối với dữ liệu có cấu trúc, các công cụ gọi lớp dịch vụ Python để truy vấn giá, tính chỉ báo hoặc đọc kết quả dự báo. Đối với tài liệu, công cụ `search_documents` sử dụng chỉ mục cục bộ trên SQLite trong bộ nhớ và sqlite-vec. Cơ chế truy xuất kết hợp kết quả từ BM25 và biểu diễn véc-tơ bằng phép hợp nhất thứ hạng nghịch đảo (RRF). Hệ thống hỗ trợ biểu diễn TF-IDF kết hợp TruncatedSVD. Việc sử dụng bộ mã hóa E5 qua ONNX Runtime phụ thuộc vào cấu hình và tệp mô hình. Bộ nhớ đệm Redis cũng là một lựa chọn theo cấu hình.

Trong cấu hình khảo sát, giới hạn thời gian lập kế hoạch là 5 giây và có thể được nâng lên 18 giây ở nhánh hội thoại. Bước sinh văn bản có giới hạn 6 giây. Mốc 45 giây áp dụng cho nhánh xử lý bằng mô hình ngôn ngữ, còn giới hạn của toàn bộ yêu cầu là 75 giây. Các giới hạn này có phạm vi lồng nhau. Đây là thông số điều khiển thực thi, chưa phải kết quả đo độ trễ.

Khi lưu nhật ký, ứng dụng tuần tự hóa danh sách kết quả công cụ và giữ tối đa 32.000 ký tự đầu của toàn bộ danh sách, kèm thông báo nếu nội dung bị cắt. Giao diện hiển thị bản xem trước theo giới hạn riêng. Việc tái lập một câu trả lời có thể cần thêm phiên bản dữ liệu và bản ghi chi tiết của lần xử lý.

**Chú thích đề xuất cho Hình 5.5**  
Luồng xử lý câu hỏi của trợ lý AI. Nhánh lập kế hoạch và tổng hợp có thể trao đổi dữ liệu với Gemini. Máy chủ kiểm tra kế hoạch trước khi thực thi công cụ, tập hợp bằng chứng, xử lý trường hợp thiếu dữ liệu và trả phản hồi theo phiên.

### 3.6 · Bổ sung vào Bảng 3.8 · ¶605–607 · A30

Danh mục đăng ký gồm 26 công cụ nghiệp vụ và truy xuất dữ liệu. Khả năng trả kết quả của từng công cụ phụ thuộc vào dữ liệu khả dụng tại thời điểm gọi. Các thao tác điều khiển hội thoại như yêu cầu làm rõ và chọn bước tiếp theo được xét riêng.

| Tên công cụ | Chức năng |
| --- | --- |
| `search_documents` | Tra cứu hướng dẫn, tin, báo cáo |
| `query_historical_price` | Tra giá tại phiên lịch sử |
| `market_news` | Tra cứu tin thị trường |
| `screen_prospects` | Sàng lọc theo kết quả dự báo |
| `compare_relative_return` | So sánh lợi suất tương đối |
| `rank_verified_lstm` | Xếp hạng theo sai số Global LSTM đã chấm |
| `screen_abnormal_volume` | Lọc khối lượng bất thường |

## Kiểm thử, giới hạn và hướng phát triển

### 4.5.3, 6.1.1, Bảng 6.1 và Phụ lục B · ¶686, 802–805, 952 · A50, A74, A75, A76

Tại phiên bản `c9e55f5` ngày 21/12/2026, pytest thu thập được 2.465 ca kiểm thử. Đơn vị đếm là một định danh kiểm thử sau khi mở rộng tham số. Trong đó, 966 ca kiểm tra việc trích xuất từng mã chứng khoán trong câu hỏi, 465 ca kiểm tra việc sử dụng tên chưa được nhập theo từng tệp và 1.034 ca thuộc các nội dung còn lại. Riêng ba tệp kiểm thử hạch toán, đối chứng mua và giữ, kiểm định cuốn chiếu lần lượt có 12, 6 và 7 ca.

Đợt kiểm tra chọn lọc ngày 21/12/2026 ghi nhận 1.473 ca phía máy chủ đạt yêu cầu và một cảnh báo. Bộ kiểm thử logic phía ứng dụng khách ghi nhận 16 ca đạt trên tổng số 16 ca. Phạm vi thực thi chọn lọc chưa cho phép kết luận về kết quả của toàn bộ 2.465 ca hoặc xác nhận lại lượt chạy ngày 20/12/2026.

### 4.9, Bảng 4.5–4.6, 6.7 và kết luận · ¶550, 556, 661, 716–721, 874–875, 914 · A59

Ứng dụng sử dụng bộ nhớ đệm để tái sử dụng dữ liệu đã đọc và phân phối một số công việc cho nhiều luồng xử lý. Thời gian đáp ứng phụ thuộc vào khối lượng dữ liệu, cấu hình phần cứng, tình trạng bộ nhớ đệm và nguồn dữ liệu. Việc định lượng mức cải thiện đòi hỏi phép đo lặp với cùng tập yêu cầu, phiên bản dữ liệu và điều kiện vận hành. Trong phạm vi hồ sơ hiện có, nghiên cứu chỉ mô tả cơ chế tối ưu.

### 2.4.2, 4.4, 5.2.2–5.2.3 và Bảng 3.9 · ¶484–486, 617, 666, 672, 759–762 · A69

Trong mô phỏng danh mục, hệ thống sử dụng dung sai khi so sánh các đại lượng dấu phẩy động và tính đến chi phí giao dịch khi đối soát vốn. Đối với LSTM theo mã, chế độ dự báo tương đối biểu diễn giá đích thông qua tỷ số với giá cơ sở. Kiểm thử hiện tại có thể kiểm tra các quy tắc này. Việc định lượng mức thay đổi do từng lần sửa cần dữ liệu đầu vào và kết quả của cả hai phiên bản trong cùng điều kiện.

### 5.3.1–5.3.2 và Bảng 5.2 · ¶780–784 · A71

Số cửa sổ hợp lệ của từng cấu hình được xác định sau khi kiểm tra số phiên thực tế và giới hạn ngày cuối của chuỗi. Để so sánh các cấu hình trên AAPL, mỗi lần chạy cần ghi nhận giai đoạn dữ liệu, tham số cửa sổ, chi phí giao dịch, số cửa sổ đủ điều kiện và số giao dịch. Báo cáo tổng hợp trên 102 mã có phạm vi khác với phép đánh giá riêng trên AAPL.

### Tóm tắt, 5.4.3, 6.6 và Bảng KL.1 · ¶352, 797–798, 870–872, 916–918 · A80, A82

Với yêu cầu tra cứu RSI của AAPL, trợ lý xác định mã, lựa chọn công cụ tính chỉ báo và sử dụng kết quả tương ứng với chuỗi giá và chu kỳ được chọn. Giá trị RSI phụ thuộc vào phiên dữ liệu. Kiểm thử bằng phản hồi giả lập cho phép kiểm tra quy tắc lựa chọn và lọc công cụ trong điều kiện kiểm soát.

Hệ thống đã có quy trình đánh giá ngoại tuyến cho trợ lý, gồm tập kiểm thử hồi quy và tập câu hỏi giữ riêng. Hướng phát triển tiếp theo là mở rộng tập câu hỏi tiếng Việt tự nhiên, đối chiếu kết quả khi dùng Gemini với phương án xử lý cục bộ trên cùng phiên bản dữ liệu và đánh giá riêng độ chính xác khi chọn công cụ, độ chính xác của số liệu và mức độ phù hợp giữa câu trả lời với bằng chứng.

---

**Ghi chú biên tập ngoài nội dung khóa luận**  
Khi thiếu hồ sơ cho A59, A65, A69, A71, A76 và A80, sử dụng các đoạn định tính tương ứng và tạm rút số liệu chưa xác minh ở cả bảng, hình, tóm tắt và kết luận. Chỉ đưa trở lại khi có tài liệu nêu trong [danh sách cần xác minh](04_danh-sach-can-sua.md). Các số đếm mới của ngày 21/12 phải giữ ngày và phạm vi kiểm tra riêng. Với Hình 4.3, nếu hình còn phản ánh thanh điều hướng cũ, cần chụp lại khi mô tả phiên bản hiện hành. Với Hình 5.5, cần thể hiện đường truyền ra bên ngoài và các nhánh xử lý có điều kiện trong chính sơ đồ.
