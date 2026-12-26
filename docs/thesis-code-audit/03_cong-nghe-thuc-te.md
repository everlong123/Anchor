# 03. Technology stack thực tế của Anchor

## 1. Nguyên tắc phân loại

- **Đang sử dụng:** có implementation và được gọi trong runtime/config triển khai hiện tại.
- **Có implementation nhưng tùy chọn:** code tồn tại, chỉ chạy khi bật flag hoặc có credential.
- **Có trong dependency nhưng chưa đủ bằng chứng runtime:** không kết luận chỉ từ `requirements.txt`.
- **Đã gỡ/không còn runtime:** tài liệu/source lịch sử có thể còn nhắc, nhưng không được đưa vào kiến trúc hiện tại.

## 2. Bảng stack thực tế

| Thành phần | Công nghệ | Vai trò thực tế | Bằng chứng | Trạng thái |
|---|---|---|---|---|
| Backend API | Python 3.11, FastAPI, Uvicorn | REST API `/api/v1`, định tuyến và phục vụ nghiệp vụ | [`backend/requirements.txt:1-5`](../../backend/requirements.txt#L1), [`backend/app/api/v1/router.py:11-24`](../../backend/app/api/v1/router.py#L11) | Đang sử dụng |
| Validation/schema | Pydantic v2, pydantic-settings | Kiểm tra request/response và runtime settings | [`backend/requirements.txt:3-5`](../../backend/requirements.txt#L3), [`backend/app/core/config.py:21-26`](../../backend/app/core/config.py#L21) | Đang sử dụng |
| ORM/migration | SQLAlchemy 2, Alembic, PyMySQL | Metadata DB, repositories và version schema | [`backend/requirements.txt:7-16`](../../backend/requirements.txt#L7), [`backend/alembic/versions/`](../../backend/alembic/versions/) | Đang sử dụng |
| Metadata database | MySQL 8.4 | Lưu metadata pipeline/model/backtest/prediction/conversation và Airflow schema theo triển khai | [`docker-compose.yml:49-73`](../../docker-compose.yml#L49), [`backend/app/database/models/`](../../backend/app/database/models/) | Đang sử dụng |
| Object storage | MinIO S3-compatible | Lưu Bronze/Silver/Gold/model/backtest/quality objects | [`docker-compose.yml:75-103`](../../docker-compose.yml#L75), [`backend/app/lakehouse/minio_storage.py`](../../backend/app/lakehouse/minio_storage.py) | Đang sử dụng trong profile MinIO |
| Local storage | Filesystem local | Fallback khi `STORAGE_BACKEND=local` hoặc MinIO không khả dụng theo factory/service | [`backend/app/lakehouse/storage_factory.py`](../../backend/app/lakehouse/storage_factory.py), [`backend/app/lakehouse/local_storage.py`](../../backend/app/lakehouse/local_storage.py) | Đang sử dụng như fallback |
| Lakehouse format | Apache Parquet | Lưu OHLCV/features theo partition `symbol/year/month` | [`backend/app/lakehouse/bronze.py:27-39`](../../backend/app/lakehouse/bronze.py#L27), [`backend/app/lakehouse/parquet_manager.py`](../../backend/app/lakehouse/parquet_manager.py) | Đang sử dụng |
| Versioning | JSON manifest, `_versions`, `_committed`, `data_version` | Đọc lại phiên bản Gold và truy vết input ranges/Silver/Bronze | [`backend/app/lakehouse/gold.py:91-143`](../../backend/app/lakehouse/gold.py#L91), [`backend/app/lakehouse/versioning.py:24-42`](../../backend/app/lakehouse/versioning.py#L24) | Đang sử dụng |
| Medallion Bronze | `BronzeLayer` | Raw-ish OHLCV, schema validation, plausibility, dedupe, lineage | [`backend/app/lakehouse/bronze.py:79-107`](../../backend/app/lakehouse/bronze.py#L79) | Đang sử dụng |
| Medallion Silver | `SilverLayer` | Session/timezone normalization, cleaning, quality errors | [`backend/app/lakehouse/silver.py`](../../backend/app/lakehouse/silver.py) | Đang sử dụng |
| Medallion Gold | `GoldLayer` + feature engineering | Indicators, advanced features, macro context tùy chọn, targets | [`backend/app/lakehouse/gold.py:46-69`](../../backend/app/lakehouse/gold.py#L46), [`backend/app/features/feature_engineering.py:77-111`](../../backend/app/features/feature_engineering.py#L77) | Đang sử dụng |
| Data quality | Internal quality gate + provider comparison | Sáu check nội bộ và một check đối chiếu provider luân phiên; lưu snapshot | [`backend/app/core/quality_gate.py:1-7`](../../backend/app/core/quality_gate.py#L1), [`backend/app/services/quality_gate_service.py:152-210`](../../backend/app/services/quality_gate_service.py#L152) | Đang sử dụng |
| Orchestration | Apache Airflow + DockerOperator | Điều phối EOD batch, retry, task graph và các DAG nghiên cứu | [`orchestration/dags/lakehouse_daily.py:14-16`](../../orchestration/dags/lakehouse_daily.py#L14), [`orchestration/dags/lakehouse_daily.py:96-172`](../../orchestration/dags/lakehouse_daily.py#L96) | Đang sử dụng trong profile orchestration/app/all |
| Alternative scheduler | In-process auto refresh / cron | Phương án thay thế khi `ORCHESTRATOR` không phải Airflow | [`backend/app/core/config.py:163-170`](../../backend/app/core/config.py#L163), [`backend/app/services/auto_refresh.py`](../../backend/app/services/auto_refresh.py) | Có implementation, phụ thuộc config |
| ML – Linear Regression | scikit-learn `LinearRegression` + `StandardScaler` | Dự báo next close từ Gold features; scaler fit trên train | [`backend/app/forecasting/linear_regression.py:24-62`](../../backend/app/forecasting/linear_regression.py#L24), [`backend/app/forecasting/trainer.py:267-280`](../../backend/app/forecasting/trainer.py#L267) | Đang sử dụng |
| ML – ARIMA | statsmodels ARIMA | Univariate close model; walk-forward one-step evaluation | [`backend/app/forecasting/arima.py:22-67`](../../backend/app/forecasting/arima.py#L22), [`backend/app/forecasting/arima.py:89-171`](../../backend/app/forecasting/arima.py#L89) | Đang sử dụng |
| DL – LSTM | PyTorch 2-layer LSTM | Sequence forecasting, early stopping, ratio target mặc định | [`backend/app/forecasting/lstm_network.py:10-43`](../../backend/app/forecasting/lstm_network.py#L10), [`backend/app/forecasting/lstm.py:27-170`](../../backend/app/forecasting/lstm.py#L27) | Đang sử dụng khi PyTorch khởi tạo được |
| Forecast preprocessing | Chronological 70/15/15 split | Không shuffle; train/validation/test nối tiếp thời gian | [`backend/app/core/config.py:243-246`](../../backend/app/core/config.py#L243), [`backend/app/forecasting/preprocessing.py:25-63`](../../backend/app/forecasting/preprocessing.py#L25) | Đang sử dụng |
| Model registry | Filesystem JSON + model artifacts | Lưu model, scaler, metadata, evaluation model/version | [`backend/app/forecasting/model_registry.py:34-74`](../../backend/app/forecasting/model_registry.py#L34) | Đang sử dụng |
| Backtest engine | Code Python nội bộ | Engine event-driven, next-bar execution, fees/slippage, metrics | [`backend/app/backtesting/engine.py:55-157`](../../backend/app/backtesting/engine.py#L55) | Đang sử dụng |
| Backtest strategies | MA crossover, RSI | Hai strategy mẫu, buy-and-hold benchmark | [`backend/app/backtesting/strategies/`](../../backend/app/backtesting/strategies/), [`backend/app/backtesting/engine.py:125-133`](../../backend/app/backtesting/engine.py#L125) | Đang sử dụng |
| Walk-forward | Internal validator/report service | Rolling windows, warm-up, paired comparison với benchmark | [`backend/app/backtesting/walk_forward.py:106-141`](../../backend/app/backtesting/walk_forward.py#L106), [`backend/app/services/walk_forward_report_service.py`](../../backend/app/services/walk_forward_report_service.py) | Đang sử dụng |
| AI LLM | Gemini API tùy chọn | Lập kế hoạch tool và tổng hợp diễn giải; không phải nguồn dữ liệu gốc | [`backend/app/agent/orchestration.py:164-211`](../../backend/app/agent/orchestration.py#L164), [`backend/app/agent/llm_client.py:200-228`](../../backend/app/agent/llm_client.py#L200) | Có implementation, phụ thuộc API key/config |
| AI local fallback | Python rule router | Xử lý các yêu cầu đã biết khi không dùng Gemini | [`backend/app/agent/agent.py:460-480`](../../backend/app/agent/agent.py#L460), [`backend/app/core/config.py:208-211`](../../backend/app/core/config.py#L208) | Đang sử dụng |
| Tool calling | Function registry + Pydantic validation | 26 tool; kiểm tra tên, tham số, mã symbol trước thực thi | [`backend/app/agent/tool_registry.py:71-126`](../../backend/app/agent/tool_registry.py#L71), [`backend/app/agent/tool_registry.py:186-210`](../../backend/app/agent/tool_registry.py#L186) | Đang sử dụng |
| Retrieval | BM25/FTS5 + local latent vector + ONNX E5 + sqlite-vec | Hybrid retrieval cho guide/news/report corpus | [`backend/app/agent/retrieval.py:47-130`](../../backend/app/agent/retrieval.py#L47), [`backend/app/agent/semantic.py:19-59`](../../backend/app/agent/semantic.py#L19) | Đang sử dụng khi artifact E5 có mặt; có fallback lexical |
| Conversation memory | MySQL + Redis tùy chọn | Lưu tool trace/owner/session; Redis cache ngắn hạn nếu configured | [`backend/app/agent/memory.py:18-111`](../../backend/app/agent/memory.py#L18), [`backend/app/database/models/agent_conversation.py:15-50`](../../backend/app/database/models/agent_conversation.py#L15) | MySQL đang dùng; Redis tùy chọn |
| Frontend | React 18, Vite, TypeScript | SPA pages, lazy loading, client routing | [`frontend/src/App.tsx:1-50`](../../frontend/src/App.tsx#L1), [`frontend/package.json`](../../frontend/package.json) | Đang sử dụng |
| Frontend data/query | TanStack Query | Query cache/invalidation và gọi API | [`frontend/package.json`](../../frontend/package.json), `frontend/src/api/`, `frontend/src/hooks/` | Đang sử dụng |
| Frontend charts | Recharts | Price/forecast/backtest/quality visualizations | `frontend/src/components/charts/`, [`frontend/package.json`](../../frontend/package.json) | Đang sử dụng |
| Frontend styling/icons | TailwindCSS, Lucide | UI styling/iconography | [`frontend/package.json`](../../frontend/package.json), `frontend/src/components/` | Đang sử dụng |
| Container | Docker Compose | MySQL, MinIO, backend/frontend và Airflow profiles | [`docker-compose.yml:36-52`](../../docker-compose.yml#L36), [`docker-compose.yml:194-260`](../../docker-compose.yml#L194) | Đang sử dụng |
| Optional Spark | PySpark local session | Nhánh xử lý Silver/Gold khi `USE_SPARK=true`; mặc định Pandas | [`backend/app/lakehouse/spark_session.py:17-50`](../../backend/app/lakehouse/spark_session.py#L17), [`backend/app/core/config.py:125-128`](../../backend/app/core/config.py#L125) | Có implementation, opt-in; không phải mặc định |
| Kafka | Apache Kafka | Streaming broker theo thiết kế/lịch sử cũ | `docs/tech_stack_matrix.md:59-76` ghi đã xoá; không có runtime module hiện tại | Đã loại bỏ |
| Iceberg | Apache Iceberg | Table format theo khảo sát/lịch sử | [`docs/architecture.md:22-25`](../../docs/architecture.md#L22), [`docs/tech_stack_matrix.md:19`](../../docs/tech_stack_matrix.md#L19) | Đã loại bỏ khỏi runtime |
| Streaming/WebSocket | Finnhub WebSocket/Kafka stream | Luồng lịch sử từng thử nghiệm | `docs/tech_stack_matrix.md:59-76`; không có module runtime tương ứng trong source hiện tại | Đã loại bỏ |
| Apache Spark dependency | `pyspark` | Không nằm trong `backend/requirements.txt`; import lazy trong code | [`backend/requirements.txt:18-34`](../../backend/requirements.txt#L18), [`backend/app/lakehouse/spark_session.py:33-50`](../../backend/app/lakehouse/spark_session.py#L33) | Chưa xác minh runtime, chỉ opt-in |
| `sqlite-vec`, ONNX Runtime, tokenizers | Local retrieval implementation | Không chỉ dependency-only; được import/call trong retrieval/semantic | [`backend/app/agent/retrieval.py:12-18`](../../backend/app/agent/retrieval.py#L12), [`backend/app/agent/semantic.py:25-33`](../../backend/app/agent/semantic.py#L25) | Đang sử dụng cho retrieval nếu artifact/model sẵn sàng |

## 3. Provider matrix

### 3.1 Provider có implementation/factory

| Provider | File | Điều kiện/ghi chú |
|---|---|---|
| `yahoo_http` | [`backend/app/data_sources/yahoo_http_provider.py`](../../backend/app/data_sources/yahoo_http_provider.py) | HTTP chart API; nằm đầu daily fallback chain |
| `yfinance` | [`backend/app/data_sources/yfinance_python_provider.py`](../../backend/app/data_sources/yfinance_python_provider.py) | Package chính thức; keyless; chain fallback |
| `finnhub` | [`backend/app/data_sources/finnhub_provider.py`](../../backend/app/data_sources/finnhub_provider.py) | Cần `FINNHUB_API_KEY` để factory instantiate trong path explicit; optional trong chain |
| `alpha_vantage` | [`backend/app/data_sources/alpha_vantage_provider.py`](../../backend/app/data_sources/alpha_vantage_provider.py) | Cần API key; optional trong chain |
| `web_scraper` | [`backend/app/data_sources/web_scraper_provider.py`](../../backend/app/data_sources/web_scraper_provider.py) | HTTP scrape/fallback |
| `ssi_vn` | [`backend/app/data_sources/ssi_vn_provider.py`](../../backend/app/data_sources/ssi_vn_provider.py) | SSI iBoard cho VN; cuối chain và được chọn theo symbol |
| `stooq` | [`backend/app/data_sources/stooq_provider.py`](../../backend/app/data_sources/stooq_provider.py) | Có factory nhưng bị loại khỏi `DEFAULT_CHAINS["1d"]` theo comment multi-source |
| `macro_provider` | [`backend/app/data_sources/macro_provider.py`](../../backend/app/data_sources/macro_provider.py) | Dữ liệu macro/features phụ trợ, không phải provider OHLCV chính trong daily chain |
| `enhanced_fundamental_provider` | [`backend/app/data_sources/enhanced_fundamental_provider.py`](../../backend/app/data_sources/enhanced_fundamental_provider.py) | Fundamental statements/metrics, không nên gộp vào tám provider OHLCV |

### 3.2 Kết luận về “tám nhà cung cấp”

Code hiện không có một hằng số runtime duy nhất thể hiện “8 nhà cung cấp OHLCV đang luôn hoạt động”. Có ba khái niệm cần tách trong báo cáo:

1. Provider có class/factory.
2. Provider được đưa vào fallback chain daily.
3. Provider thực tế được gọi trong một run, phụ thuộc key, loại symbol và lỗi upstream.

Do đó, cụm “kết nối tám nhà cung cấp” trong Word cần được thay bằng mô tả có danh sách và điều kiện, hoặc ghi là phạm vi khảo sát/phiên bản trước nếu đó là dữ liệu lịch sử.
