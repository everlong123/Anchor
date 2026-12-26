# 05. Nội dung kỹ thuật đề xuất thay thế

> Các đoạn dưới đây được viết để có thể đưa vào báo cáo sau khi người viết xác nhận đúng snapshot/commit và số liệu thực nghiệm. Không đưa số benchmark mới ngoài những gì đã có bằng chứng trong báo cáo hoặc artifact tương ứng.

## 1. Phạm vi thời gian thực và kiến trúc triển khai

**Đoạn đề xuất – dùng thay cho mô tả dễ hiểu nhầm về streaming:**

> Trong phạm vi khóa luận, thuật ngữ “thời gian thực” được hiểu là khả năng cập nhật dữ liệu theo lịch hoặc theo yêu cầu và cung cấp kết quả sau mỗi đợt xử lý. Hệ thống hiện thu thập dữ liệu OHLCV theo ngày, không xử lý dữ liệu theo từng lần khớp lệnh và không sử dụng luồng Kafka/WebSocket trong phiên bản triển khai hiện tại. Vì vậy, độ trễ quan sát phụ thuộc vào lịch chạy, thời gian xử lý pipeline và khả năng cung cấp dữ liệu của nhà cung cấp bên ngoài.

## 2. Kiến trúc Lakehouse hiện tại

**Đoạn đề xuất – dùng cho Chương 2/3:**

> Anchor tổ chức dữ liệu giá theo kiến trúc Medallion gồm ba tầng Bronze, Silver và Gold. Tầng Bronze lưu dữ liệu OHLCV sau khi kiểm tra schema cơ bản, kèm thông tin nhà cung cấp và thời điểm tiếp nhận. Tầng Silver chuẩn hóa thời gian phiên, loại bản ghi trùng và ghi nhận các bản ghi không hợp lệ để phục vụ kiểm tra. Tầng Gold xây dựng các chỉ báo, đặc trưng phái sinh và biến mục tiêu cho các tác vụ dự báo, phân tích và mô phỏng giao dịch.
>
> Các tầng dữ liệu được lưu dưới dạng Parquet trên MinIO trong môi trường triển khai chuẩn; hệ thống có local filesystem backend để phát triển hoặc làm phương án dự phòng. Việc đọc lại dữ liệu theo phiên bản được thực hiện bằng manifest JSON, các khóa phân vùng bất biến và trường `data_version`. Apache Iceberg và Apache Kafka được khảo sát hoặc từng xuất hiện trong các phiên bản trước, nhưng không thuộc runtime của phiên bản được kiểm toán.

## 3. Nguồn dữ liệu và cơ chế fallback

**Đoạn đề xuất – thay cho câu “kết nối tám nhà cung cấp”:**

> Hệ thống cài đặt nhiều adapter nguồn dữ liệu gồm Yahoo HTTP, `yfinance`, Finnhub, Alpha Vantage, web scraper, SSI iBoard và một số adapter phụ trợ như Stooq, macro provider và fundamental provider. Với chuỗi OHLCV hằng ngày, `MultiSourceProvider` sử dụng một fallback chain có thứ tự. Các nguồn cần khóa API chỉ được đưa vào chain khi credential tương ứng đã được cấu hình; loại mã và loại thị trường cũng ảnh hưởng đến nguồn được thử. Khi nguồn trả lỗi cấu hình hoặc lỗi quota liên tiếp, circuit breaker tạm thời bỏ qua nguồn đó và cho phép thử lại sau thời gian cooldown.
>
> Do số lượng adapter cài đặt, số nguồn trong fallback chain và số nguồn thực tế được gọi trong một lần chạy là ba khái niệm khác nhau, báo cáo không gộp chúng thành một con số duy nhất nếu không nêu rõ phương pháp đếm.

## 4. Điều phối pipeline

**Đoạn đề xuất – dùng cho Chương 4.10:**

> Trong profile triển khai sử dụng Docker Compose, Apache Airflow điều phối DAG `lakehouse_daily`. DAG chạy theo lịch UTC `30 8,21 * * *`, giới hạn một lượt DAG hoạt động và thử lại task khi có lỗi. Luồng chính đi qua các bước khởi tạo, ingest theo nhóm thị trường, Silver, reconcile, freeze, Gold, quality gate và commit snapshot; sau đó các tác vụ tiêu thụ gồm công bố dự báo, dự báo toàn cục, settlement, serving và walk-forward có thể được kích hoạt theo quan hệ phụ thuộc đã định nghĩa.
>
> Airflow là lựa chọn điều phối của profile này, không phải cách chạy duy nhất của mã nguồn. Cấu hình còn hỗ trợ `inprocess` và `cron` cho môi trường standalone. Vì vậy, khi mô tả hệ thống cần phân biệt kiến trúc triển khai được dùng trong thực nghiệm với các phương án vận hành thay thế.

## 5. Backend API

**Đoạn đề xuất – dùng cho Chương 3.2:**

> Backend được xây dựng bằng FastAPI trên Python và tổ chức các route theo các module chức năng như health, dashboard, stocks, indicators, pipeline, forecasting, backtesting, agent, data, market, quality, admin và global forecasts. Tại thời điểm kiểm toán, source code có 81 route decorator thuộc 13 module endpoint. Con số này là số route hiện có trong source; không được diễn giải thành số route đã được kiểm thử đầy đủ nếu không có OpenAPI snapshot hoặc báo cáo smoke test tương ứng.

## 6. Frontend

**Đoạn đề xuất – dùng sau khi xác nhận phạm vi phiên bản:**

> Frontend là ứng dụng SPA sử dụng React, TypeScript và Vite. Dữ liệu máy chủ được quản lý qua TanStack Query, còn biểu đồ được xây dựng bằng Recharts. Source hiện có các route Dashboard, Market, Technical Analysis, Forecast, Screener, Verification, Backtesting, AI Agent và System Status. Trong đó Verification là route phụ liên quan đến Forecast, còn thanh điều hướng chính hiển thị các mục nghiệp vụ chính. Số lượng “trang” trong báo cáo cần được thống nhất theo quy ước đếm route hoặc mục điều hướng và theo đúng commit dùng để chụp giao diện.

## 7. Bộ dự báo

**Đoạn đề xuất – dùng cho Chương 4.4:**

> Bộ dự báo hiện gồm ba implementation chính. Linear Regression sử dụng các đặc trưng Gold và `StandardScaler`; bộ chuẩn hóa được hiệu chỉnh trên tập huấn luyện rồi dùng lại khi đánh giá và suy luận. ARIMA là mô hình đơn biến trên chuỗi giá đóng cửa, được đánh giá theo từng bước một trong đó quan sát thực tế được đưa trở lại trạng thái mô hình sau mỗi phiên. LSTM sử dụng các cửa sổ tuần tự của đặc trưng Gold, mạng hai tầng và cơ chế dừng sớm dựa trên tập kiểm định. Ở chế độ mặc định, LSTM học tỷ số giữa giá đóng cửa phiên kế tiếp và giá đóng cửa phiên hiện tại rồi khôi phục về mức giá.
>
> Dữ liệu được sắp xếp theo thời gian và chia thành tập huấn luyện, kiểm định và kiểm tra theo tỷ lệ cấu hình 70%, 15% và 15%. Các tham số chuẩn hóa không được ước lượng lại từ tập kiểm định hoặc tập kiểm tra. Mô hình và metadata được lưu trong filesystem registry, bao gồm danh sách đặc trưng, tham số, phạm vi dữ liệu và kết quả đánh giá.

## 8. Số feature LSTM

**Đoạn đề xuất – thay cho câu “mỗi phiên có chín biến” nếu chưa có model artifact:**

> Danh sách đặc trưng LSTM được cấu hình trong mã nguồn và được lọc theo các cột thực tế có trong bảng Gold. Danh sách hiện gồm giá đóng cửa, khối lượng, lợi suất, một số chỉ báo kỹ thuật, độ biến động và lợi suất thị trường; số cột thực tế có thể thay đổi khi một đặc trưng không có trong snapshot dữ liệu. Vì vậy, báo cáo chỉ nên ghi một số cụ thể khi có model registry hoặc log huấn luyện của đúng lần chạy.

## 9. Backtest và walk-forward

**Đoạn đề xuất – dùng cho Chương 3.5/4.5/4.6:**

> Bộ mô phỏng tạo tín hiệu sau khi kết thúc phiên và dịch lệnh sang phiên kế tiếp, ưu tiên giá mở cửa và dùng giá đóng cửa làm fallback khi thiếu giá mở cửa. Phí giao dịch và trượt giá được áp dụng trong quá trình mô phỏng. Hai chiến lược hiện được triển khai là giao cắt SMA và RSI; kết quả được đặt cạnh phương án mua và giữ trên cùng chuỗi phiên, cùng quy tắc chi phí.
>
> Walk-forward sử dụng các cửa sổ huấn luyện và kiểm tra dịch chuyển theo thời gian. Các phiên warm-up có thể được dùng để khởi tạo chỉ báo nhưng không sinh lệnh trong kỳ kiểm tra. Kết quả ngoài mẫu cần được trình bày cùng cấu hình cửa sổ, tập mã, snapshot dữ liệu và số cửa sổ hợp lệ; không dùng một số tổng hợp tách rời khỏi các điều kiện này.

## 10. AI Agent và tool calling

**Đoạn đề xuất – dùng cho Chương 2.6/3.6/4.7:**

> AI Agent của Anchor sử dụng một registry chung cho các công cụ dữ liệu, chỉ báo, dự báo, backtest, báo cáo tài chính, market data và metadata hệ thống. Registry hiện có 21 công cụ chính và được bổ sung 5 global tool, tổng cộng 26 tool. Trước khi thực thi, hệ thống kiểm tra tên công cụ, schema tham số, định dạng mã cổ phiếu và phạm vi mã được hỗ trợ.
>
> Với những câu hỏi đã có quy tắc, bộ định tuyến cục bộ có thể chọn công cụ mà không cần gọi mô hình ngôn ngữ. Khi Gemini được cấu hình, mô hình có thể lập kế hoạch lời gọi hàm; server chỉ thực thi các đề xuất đã qua kiểm tra và sử dụng kết quả tool làm nguồn bằng chứng. Phần diễn giải do mô hình tạo ra không thay thế dữ liệu do tool trả về.

## 11. Retrieval cục bộ của Agent

**Đoạn đề xuất – bổ sung vào mô tả Agent:**

> Ngoài function calling, Agent có một nhánh truy xuất tài liệu cho corpus hướng dẫn, tin tức và báo cáo. Nhánh này kết hợp tìm kiếm toàn văn và điểm tương đồng vector; embedding được chạy cục bộ qua ONNX khi model artifact sẵn sàng, còn SQLite/FTS5 và sqlite-vec được dùng để lập chỉ mục trong tiến trình. Corpus hướng dẫn lấy từ dữ liệu cục bộ; tin tức và báo cáo có thể được lấy từ nguồn bên ngoài. Cơ chế này không phải là một vector database phân tán và không thay thế việc truy vấn dữ liệu giá trong Bronze, Silver hoặc Gold. Khi dùng Gemini, một phần lịch sử hội thoại và bằng chứng cũng có thể được gửi cho mô hình để lập kế hoạch hoặc tạo diễn giải.

## 12. Technology stack dạng ngắn

**Bảng đề xuất:**

| Tầng | Công nghệ thực tế | Ghi chú phạm vi |
|---|---|---|
| API | Python, FastAPI, Pydantic, Uvicorn | REST backend |
| Metadata | MySQL, SQLAlchemy, Alembic | Metadata, run/prediction/conversation |
| Lakehouse | Parquet + MinIO/local storage + JSON manifest | Không dùng Iceberg runtime |
| Pipeline | Bronze–Silver–Gold, Airflow trong profile orchestration | OHLCV daily batch |
| ML/DL | scikit-learn, statsmodels ARIMA, PyTorch LSTM | Model registry filesystem |
| Backtest | Engine nội bộ, SMA crossover, RSI, buy-and-hold, walk-forward | Không giao dịch thật |
| Agent | Gemini tùy chọn + local tool router + 26 tools | Tool output là evidence |
| Retrieval | FTS5/BM25 + local vector/ONNX E5 + sqlite-vec | Chỉ cho corpus hỗ trợ |
| Frontend | React, TypeScript, Vite, TanStack Query, Recharts, TailwindCSS, Lucide | Route/page cần chốt theo snapshot |
| Runtime | Docker Compose, MySQL, MinIO, Airflow | FastAPI/Vite có thể chạy host hoặc container |

## 13. Câu kết luận an toàn về kết quả thực nghiệm

> Các số liệu trong chương đánh giá là kết quả của những lần chạy được ghi nhận trong quá trình thực hiện khóa luận. Do dữ liệu từ nhà cung cấp có thể được điều chỉnh và pipeline có cơ chế versioning, mỗi kết quả cần được đọc cùng thời điểm chạy, phạm vi mã, cấu hình mô hình/chiến lược và phiên bản dữ liệu đã sử dụng. Những số liệu chưa có artifact hoặc nhật ký tái lập tương ứng không được xem là benchmark hiện tại của mọi phiên bản hệ thống.
