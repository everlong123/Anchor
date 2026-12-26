# REHEARSAL CHEAT SHEET — Tờ luyện nói nhanh

## 1. Mạch 5 phần

1. **Vấn đề:** dữ liệu nhiều nguồn → cần chuẩn hóa và truy vấn có căn cứ.
2. **Đường dữ liệu:** Bronze → Silver → Gold → quality → snapshot.
3. **Đường model:** Trainer → Registry → Predictor → MySQL ledger.
4. **Đường Agent:** intent → tool → service → evidence → response.
5. **Kết luận:** có trace, có test, có giới hạn; không hứa lợi nhuận.

## 2. Từ khóa từng slide

| Slide | Từ khóa bắt buộc | Số liệu / câu neo |
|---|---|---|
| 01 | đề tài, An, GVHD | 22110095 |
| 02 | ba thành phần, batch cuối phiên | realtime ≠ tick-level |
| 03 | Bronze/Silver/Gold, Registry, MySQL, Agent | ba đường đi |
| 04 | Silver rules, quarantine, FPT | Gold close 48.700 |
| 05 | Parquet, manifest, data_version | AAPL #57151 |
| 06 | 4 ingest, hội tụ, quality, commit | consumer sau snapshot |
| 07 | xử lý ≠ publication | 966/966, 961/966, PARA 14/74 |
| 08 | trainer, registry, predictor | request không retrain |
| 09 | cutoff, label_end | session 98 → label 103, cutoff 100 |
| 10 | baseline, linear, ARIMA, local/regional/global | sáu phương pháp |
| 11 | 20 × 38, masks, hidden 32 | 19 features + 19 masks |
| 12 | MAE return, scope, thận trọng | 1.176 vs 1.181; 0.005 pp |
| 13 | publication/settlement | 327.68; 327.8168; actual null |
| 14 | router, schema, tool, evidence | Gemini không phải nguồn giá |
| 15 | relative return, null | FPT 2.10%; VN 0.43%; +1.67 pp |
| 16 | verified ranking | 0 rows = chưa đủ evidence |
| 17 | holdout, local, LLM off | 149/150; 94/95; 79/80; 15/15 |
| 18 | market UI | AAPL 342.56; −1.90%; 80.45M |
| 19 | forecast UI | 342.33; −0.07%; ref 342.56 |
| 20 | ba đóng góp, giới hạn | không suy ra lợi nhuận |
| 21 | cảm ơn, dừng | mời câu hỏi |
| 22 | backtest | 365/90/90; fee 0.1%; slip 0.05% |
| 23 | lakehouse boundary | chưa full Iceberg/time travel |
| 24 | trace | model_version thiếu; actual null |
| 25 | quantile | P10–P90 ≠ CI 95% |

## 3. Bảy câu neo phải thuộc

1. “Thời gian thực trong đề tài là API tương tác trên dữ liệu cập nhật theo lô cuối phiên; chưa phải tick-level streaming.”
2. “961/966 là số mã đủ điều kiện publication, không phải accuracy.”
3. “Silver giữ lại lý do bản ghi lỗi trong quarantine thay vì silent drop.”
4. “Input ở session 98 có label ở 103 thì không được train nếu cutoff là 100.”
5. “Global LSTM có 20 phiên × 38 giá trị: 19 feature và 19 availability masks.”
6. “Publication khác settlement; AAPL #57151 có forecast nhưng actual_close còn null.”
7. “Agent lấy số từ tool/service, evidence kiểm tra, rồi mới trả lời; thiếu evidence thì không xếp hạng.”

## 4. Bộ số liệu không được nhầm

- FPT Gold close: **48.700 đồng**, session 15/12/2026.
- FPT relative return: **2,10%**.
- VN market return: **0,43%**.
- Relative gap: **+1,67 điểm phần trăm**.
- AAPL #57151 reference: **327,68 USD**.
- AAPL #57151 prediction: **327,8168 USD**.
- AAPL #57151 actual: **null**.
- Benchmark local LSTM T+1: **1,176**.
- Benchmark persistence T+1: **1,181**.
- Gap local vs baseline T+1: **0,005 điểm phần trăm**.
- Global LSTM T+1/T+5: **1,192 / 2,590**.
- Lakehouse: **966 processed / 961 publishable**.
- PARA: **14 rejected / 74 rows**.
- Agent: **149/150 routing; 94/95 evidence; 79/80 expected number; 15/15 unavailable**.

## 5. Ba cặp dễ bị hỏi

### Cặp 1 — 966/966 và 961/966

- 966/966: mã đã được xử lý trong Gold replay.
- 961/966: mã đủ điều kiện công bố.
- Không dùng hai số này để nói accuracy.

### Cặp 2 — Benchmark và verified ranking

- Benchmark: hồi cứu, bốn mã, hai fold, 202 forecast/model/horizon.
- Verified ranking: ledger forecast đã có actual close và cùng target dates.
- Không lấy cái này thay cái kia.

### Cặp 3 — Published và settled

- Published: đã tạo/lưu forecast.
- Settled: đã có actual close hợp lệ để tính error.
- #57151 published nhưng actual null.

## 6. Nhịp luyện 3 vòng

### Vòng 1 — Không nhìn giấy

Nói một câu chính cho mỗi slide. Không cố nhớ mọi số.

### Vòng 2 — Thêm bằng chứng

Mỗi slide chọn một function, một audit hoặc một test. Ví dụ: slide 04 dùng `silver.py`; slide 13 dùng `aapl_publication.json`; slide 16 dùng `global_screen.py`.

### Vòng 3 — Thêm giới hạn

Sau mỗi kết quả tốt, nói một câu giới hạn. Ví dụ: “Đây là coverage publication, không phải accuracy”; “Kết quả chỉ trong bốn mã”; “Holdout tắt LLM”.

## 7. Khi bị ngắt

- Dừng slide đang nói.
- Trả lời kết luận trong một câu.
- Nêu cơ chế hoặc con số.
- Nói phạm vi/giới hạn.
- Quay lại mạch bằng: “Em xin nối lại ở ý …”.

## 8. Khi không chắc

Nói:

> “Trong implementation hiện tại, em xác nhận được … Phần … chưa được audit/đo riêng nên em không muốn suy đoán. Để kết luận cần thêm …”

Không nói:

- “Chắc chắn là …” khi chưa có audit.
- “Tốt nhất toàn thị trường.”
- “Không bao giờ hallucinate.”
- “MAE thấp nên có lời.”
- “Parquet có time travel đầy đủ.”
