# CODE-TO-SLIDE MAPPING — Bản đồ căn cứ kỹ thuật

Mục tiêu của tài liệu này là giúp trả lời “con số hoặc behavior trên slide lấy từ đâu?” bằng một đường dẫn có thể mở lại. Không dùng mapping để đọc khi thuyết trình; dùng để kiểm tra trước khi bảo vệ.

## 1. Mapping tổng quát

| Slide | Claim cần bảo vệ | Code / audit chính | Bằng chứng cần nhớ | Ranh giới không được nói quá |
|---|---|---|---|---|
| 01 | Danh tính và đề tài | `KHOA_LUAN/KLTN_03.docx` | Phan Hoàng An, 22110095, GVHD ThS. Trần Quang Khải | Không biến bìa thành claim kỹ thuật |
| 02 | Ba phạm vi: Lakehouse, Forecasting, Agent; realtime theo batch cuối phiên | `docs/architecture.md:22-32, 93-115` | API tương tác sau batch | Không nói tick-level streaming |
| 03 | Ba đường đi dữ liệu, forecast, Agent | `docs/architecture.md:93-151`; `backend/app/api/v1/router.py`; `backend/app/agent/orchestration.py` | Gold → Predictor → MySQL; Agent → tools → evidence | Gemini không phải nguồn dữ liệu |
| 04 | Silver validate OHLCV, Gold close FPT | `backend/app/lakehouse/silver.py:295-383`; `docs/audits/settlement_2026-12-16/fpt_replay.json` | `invalid_ohlc`, `invalid_volume`, quarantine, 48.700 | Không tự ghép giá Bronze/Silver chưa audit |
| 05 | Parquet partition, manifest, data_version | `docs/lakehouse.md:21-35, 89-107`; `aapl_publication.json` | AAPL #57151 và data_version đầy đủ | Không gọi là full Iceberg time travel |
| 06 | Ingest song song, stage dependency, snapshot trước consumer | `orchestration/dags/lakehouse_daily.py:106-183`; `backend/app/services/batch_flow.py:25-79` | 4 ingest → Silver → Gold → gate → commit | Retry không biến failed quality thành pass |
| 07 | 966/966 xử lý, 961/966 publication, PARA 14/74 | `docs/audits/LAKEHOUSE_ACCEPTANCE.md:64-85`; managed pipeline tests | Coverage publication, không phải accuracy | Không nói mọi dòng đều sạch |
| 08 | Training/serving tách nhau, registry/predictor | `backend/app/forecasting/trainer.py`; `model_registry.py`; `predictor.py` | Artifact được lưu rồi Predictor nạp | Không nói request tự retrain |
| 09 | Cutoff theo label_end để ngăn leakage | `backend/app/forecasting/global_lstm.py:91-126`; `backend/scripts/train_global_lstm.py:40-106` | `prior.label_end < start`; ví dụ 98→103, cutoff 100 | Không nói mọi leakage đã được chứng minh tuyệt đối |
| 10 | Sáu phương pháp và phạm vi học | `backend/scripts/train_global_lstm.py:47-105`; `benchmark.csv` | random walk, linear, ARIMA, local, regional, global | Không gọi Global mặc định tốt nhất |
| 11 | 20 × 38; 19 features + 19 masks; hidden 32; multi-horizon | `backend/app/forecasting/global_lstm.py:8-13, 19-47` | `encode`, `GlobalLSTM`, direct horizons | Output phụ không phải horizon mới |
| 12 | MAE của return, phạm vi benchmark, local LSTM đứng đầu | `benchmark.csv`; `README.md:30-40` | 1.176 vs 1.181; 2.449 vs 2.557 | Không suy ra lợi nhuận hoặc toàn thị trường |
| 13 | Publication khác settlement; AAPL #57151 actual null | `aapl_publication.json`; `forecast_scoring.py`; publication tests | 327.68, 327.8168, `actual_close: null` | Không lấy actual từ row khác |
| 14 | Intent → tool → service → evidence → response | `orchestration.py`; `tool_registry.py`; `evidence.py`; `global_tools.py` | Pydantic và evidence gate | Không bảo đảm hallucination bằng 0 |
| 15 | Relative return FPT/VN; sector thiếu thì qualify | `global_tools.py:101-107`; `agent.json:266-298` | 2.10%, 0.43%, +1.67 pp, sector null | Không suy ra ngành |
| 16 | Verified ranking có thể rỗng | `global_screen.py:123-145`; `global_tools.py:85-96`; `agent.json:301-317` | actual close + cùng target dates | Không dùng benchmark để thay live verified rows |
| 17 | Holdout metrics có mẫu số riêng, LLM tắt | `agent_2026-12-18.json`; `test_agent_conversation.py` | 149/150, 94/95, 79/80, 15/15 | Không gọi 149/150 là Gemini accuracy |
| 18 | UI đọc market data | `frontend/logs/anchor-audit/desktop-vi-dashboard.png`; API router | AAPL 342.56, −1.90%, 80.45M | Screenshot không chứng minh live training |
| 19 | UI đọc published forecast | `desktop-vi-forecast.png`; publication audit tách riêng | 342.33, −0.07%, ref 342.56 | Không trộn với #57151 tháng 12 |
| 20 | Ba đóng góp và ba nhóm giới hạn | Các audit của Lakehouse, Global LSTM, Agent | 961/966; local LSTM; 149/150 | Không tuyên bố lợi nhuận |
| 21 | Kết thúc | `KLTN_03.docx` | Cảm ơn và mời phản biện | Dừng, không tự mở rộng |
| 22 | Backtest khác forecast MAE | `backend/app/backtesting/walk_forward.py`; `docs/NGHIEN_CUU_DA_MA_WALK_FORWARD.md` | 365/90/90, fee 0.1%, slippage 0.05%, T+1 execution | MAE thấp không đồng nghĩa PnL |
| 23 | Lakehouse capability và giới hạn | `docs/lakehouse.md:21-35, 89-107` | Parquet, lineage, manifest, không full Iceberg | Không tuyên bố transaction/time travel đầy đủ |
| 24 | Trace #57151 | `aapl_publication.json` | model_version thiếu, actual null | Trace không đồng nghĩa accuracy |
| 25 | Quantile interpretation | `docs/audits/forecast_upgrade_2026-12-17/README.md` | P10–P90 là 80% ở giữa theo quantile | Không gọi CI 95% nếu chưa calibration |

## 2. Code anchors quan trọng

### Silver

- `silver.py:299-303`: UTC normalization, numeric coercion, upper-case symbol.
- `silver.py:306-317`: missing, OHLC and volume masks.
- `silver.py:320-336`: `error_reason`, error parquet and warning log.
- `silver.py:338-356`: usable rows, exact duplicate, same-bar dedupe, daily canonicalization.
- `silver.py:358-383`: quality counters, quarantine path and status.

### Leakage và Global LSTM

- `global_lstm.py:19-27`: value matrix + availability mask; scale/clip.
- `global_lstm.py:31-47`: 38-dimensional input, hidden size 32, output heads.
- `global_lstm.py:71-87`: labels require every intervening confirmed bar.
- `global_lstm.py:103-115`: window eligibility, `origin`, `label_end` and metadata.
- `train_global_lstm.py:45-52`: fold dates, train prior and test origin.
- `train_global_lstm.py:50`: train only when `label_end < start`.
- `train_global_lstm.py:58-86`: common test windows and local LSTM temporal mask.

### Agent và verified ranking

- `global_tools.py:67-73`: tool registry, input schemas and tool descriptions.
- `global_tools.py:77-89`: empty/error rendering behavior.
- `global_tools.py:94-108`: ranking and relative-return formatting.
- `global_screen.py:123-145`: actual-close filter, finite price conditions and identical target-date requirement.

## 3. Audit anchors

- `docs/audits/settlement_2026-12-16/aapl_publication.json`: #57151, input Gold, publication and null actual.
- `docs/audits/settlement_2026-12-16/fpt_replay.json`: FPT Gold close 48.700 and version.
- `docs/audits/global_lstm_2026-12-16/README.md`: scope, 966 symbols, 811 complete four-horizon publications, 202 benchmark forecasts/model/horizon and limitations.
- `docs/audits/global_lstm_2026-12-16/agent.json`: FPT relative return, empty ranking and tool evidence.
- `docs/audits/agent_2026-12-18.json`: local holdout metrics with LLM disabled.

## 4. Callback map

| Callback | Câu nối khi nói |
|---|---|
| 04 ↔ 07 | “Silver kiểm tra từng dòng; quality gate quyết định phạm vi publication của cả mã/batch.” |
| 05 ↔ 13 | “data_version nối AAPL #57151 về Gold input; settlement vẫn đợi actual_close.” |
| 08 ↔ 19 | “Training tạo artifact; Predictor/serving biến artifact thành forecast người dùng nhìn thấy.” |
| 10 ↔ 12 | “Baseline đặt câu hỏi mô hình có tạo thêm giá trị; benchmark trả lời trong phạm vi mẫu.” |
| 11 ↔ 15 | “Mask phân biệt thiếu dữ liệu với số 0; Agent cũng giữ null sector thay vì biến thành 0.” |
| 12 ↔ 16 | “Benchmark là kết quả hồi cứu; ranking live chỉ dùng forecast đã verified và cùng ngày.” |
| 03 ↔ 20 | “Kiến trúc ba đường đi được tổng kết thành ba đóng góp có bằng chứng.” |
