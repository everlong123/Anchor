# IMPROVISATION GUIDE — Ứng biến có kiểm soát trước Hội đồng

Mục tiêu không phải nói thêm thật nhiều. Mục tiêu là trả lời tự nhiên nhưng vẫn giữ ba thứ: **claim có phạm vi**, **số liệu có nguồn**, **giới hạn không bị che**.

## 1. Công thức trả lời 4 bước

1. **Kết luận ngắn:** trả lời trực tiếp câu hỏi trong một câu.
2. **Cơ chế:** chỉ ra code hoặc luồng xử lý làm điều đó.
3. **Ví dụ:** dùng FPT, AAPL #57151, PARA hoặc `rank_verified_lstm()`.
4. **Giới hạn:** nói điều chưa thể kết luận.

Ví dụ:

> “Agent không xếp hạng khi chưa đủ evidence. `quality()` lọc actual close và yêu cầu các mã có cùng target dates. Audit trả về zero rows cho câu hỏi đó. Vì vậy em kết luận là chưa đủ dữ liệu, không phải Global LSTM không bao giờ có thể được xếp hạng.”

## 2. Sáu câu hỏi kỹ thuật có thể tự đặt rồi tự trả lời

### Câu 1 — Nếu một bản ghi OHLC sai thì chuyện gì xảy ra?

“Ví dụ open 100 nhưng high 98. Silver đánh dấu `invalid_ohlc`, ghi error reason và lưu vùng quarantine. Dòng đó không đi vào phần usable để tạo Gold; quality report vẫn giữ số lượng lỗi. Như vậy loại dữ liệu không đồng nghĩa xóa không dấu vết.”

### Câu 2 — Nếu volume âm nhưng OHLC đúng thì sao?

“Dòng vẫn invalid vì volume có rule riêng. `invalid_mask` là hợp của missing, invalid OHLC và invalid volume. Quality report có `invalid_volume_count`, nên Hội đồng có thể phân biệt loại lỗi thay vì chỉ thấy một tổng số.”

### Câu 3 — Nếu Silver chạy xong trước một nhánh ingest?

“Dependency của DAG buộc Silver chờ các upstream ingest cần thiết. Song song chỉ dùng ở các nhánh độc lập; điểm hội tụ giữ cho bước chuẩn hóa có đủ input. Nếu upstream fail hoặc unavailable, quality/publication policy không được giả định toàn bộ batch passed.”

### Câu 4 — Nếu forecast đã có nhưng actual close chưa có?

“Record ở trạng thái published, chưa settled. AAPL #57151 có predicted close và data_version nhưng actual_close null. Scoring/ranking verified bỏ qua record này; Agent nói thiếu bằng chứng.”

### Câu 5 — Nếu giá 0 là tín hiệu thật hay missing?

“Global LSTM nối value với availability mask. Zero thật có mask 1; missing được fill zero có mask 0. Đây là lý do không dùng một giá trị điền đơn độc để đại diện cho hai trạng thái.”

### Câu 6 — Nếu Global LSTM nhiều feature hơn mà kết quả kém hơn?

“Feature nhiều hoặc phạm vi global rộng không bảo đảm tổng quát tốt hơn. Benchmark cho thấy local LSTM thấp hơn Global ở một số horizon. Em không khẳng định nguyên nhân nếu chưa chạy ablation; có thể cần kiểm tra phân phối mã, cửa sổ hiệu dụng, scale và hyperparameter.”

## 3. Cách xử lý câu hỏi “vì sao?”

### “Vì sao cần baseline?”

“Để biết model phức tạp có vượt cách đơn giản hay không. T+1 local LSTM là 1,176 còn persistence là 1,181, chênh khoảng 0,005 điểm phần trăm; vì vậy em không phóng đại lợi thế.”

### “Vì sao không dùng model tốt nhất luôn?”

“Vì ‘tốt nhất’ phụ thuộc horizon, mã, fold và metric. Hệ thống cần ghi model/data version và đánh giá theo cùng phạm vi; không chọn từ một con số không cùng điều kiện.”

### “Vì sao không xếp hạng từ benchmark?”

“Benchmark là kết quả thực nghiệm hồi cứu trên bốn mã và hai fold. Tool ranking live yêu cầu forecast đã settlement, actual close hợp lệ và cùng target dates. Hai nguồn có mục đích khác nhau.”

### “Vì sao tắt LLM khi test Agent?”

“Để cô lập routing, tool arguments, validation và unavailable behavior. Kết quả holdout không bị lẫn với provider, prompt hoặc network của Gemini. Đây không phải benchmark Gemini live.”

### “Vì sao dùng MySQL và Parquet cùng lúc?”

“Parquet phù hợp dữ liệu phân tích phân vùng; MySQL phù hợp ledger, metadata và trạng thái phục vụ API. Hai loại storage có vai trò khác nhau, không phải lưu trùng toàn bộ dữ liệu.”

## 4. Cách trả lời khi Hội đồng chỉ ra giới hạn

### “Lakehouse của em có thật sự là Lakehouse không?”

“Em dùng khái niệm theo capability đã triển khai: object storage, Parquet, Bronze–Silver–Gold, metadata, lineage và consumer phân tích. Em không tuyên bố đã có đầy đủ time travel, transaction table hay schema evolution như Iceberg. Đây là giới hạn được ghi trong phụ lục.”

### “Bốn mã có quá ít không?”

“Có, bốn mã không đủ để khái quát toàn thị trường. Vì vậy slide ghi rõ FPT, VCB, AAPL, MSFT qua hai fold và kết luận chỉ nằm trong mẫu đó. Mở rộng mã, giai đoạn và kiểm định thống kê là điều cần làm tiếp trong một nghiên cứu lớn hơn.”

### “MAE thấp có chứng minh kiếm được tiền không?”

“Không. MAE đo sai số; lợi nhuận còn phụ thuộc signal, execution, fee, slippage và position rule. Backtest được tách riêng, dùng T+1 execution và buy-and-hold trên cùng test bars.”

### “Agent có bảo đảm không hallucination không?”

“Không thể bảo đảm tuyệt đối cho mọi câu hỏi. Thiết kế hiện tại giảm rủi ro bằng tool calling, schema validation, evidence checking và qualify khi thiếu dữ liệu. Trường hợp không chắc chắn phải hỏi lại hoặc từ chối kết luận.”

## 5. Cách ứng biến theo slide

| Slide | Khi bị hỏi sâu | Câu trả lời neo |
|---|---|---|
| 02 | Realtime nghĩa là gì? | “API tương tác sau batch cuối phiên, chưa phải tick-level.” |
| 03 | Agent nằm ở đâu? | “Agent ở backend; React chỉ gửi request.” |
| 04 | Silver loại gì? | “OHLC quan hệ, giá dương, volume không âm, missing và duplicate.” |
| 05 | Có time travel không? | “Có lineage/data_version; chưa full time travel.” |
| 06 | Ingest lỗi? | “Retry xử lý lỗi tạm thời; gate không được pass từ check thiếu.” |
| 07 | 961/966 là accuracy? | “Không, đó là coverage publication.” |
| 08 | Request có train lại? | “Không; Predictor nạp artifact đã lưu.” |
| 09 | Leakage cụ thể? | “Input 98, label 103, cutoff 100: loại khỏi train.” |
| 10 | Vì sao sáu model? | “Để so baseline, thuật toán và phạm vi chia sẻ.” |
| 11 | Vì sao mask? | “Tách zero thật khỏi zero do missing.” |
| 12 | 1,176 vs 1,181? | “Gap 0,005 pp; chưa gọi cải thiện đáng kể.” |
| 13 | Khi nào chấm? | “Khi target close hợp lệ và đúng cutoff.” |
| 14 | Gemini làm gì? | “Planner/generator tùy chọn; không phải nguồn giá.” |
| 15 | Sector null? | “Không suy ra ngành khi tool không có evidence.” |
| 16 | Zero rows là lỗi? | “Không; là điều kiện verified chưa đủ.” |
| 17 | 149/150 là accuracy chung? | “Không; là routing holdout riêng khi tắt LLM.” |
| 18–19 | Screenshot có phải live demo? | “Là product evidence; behavior được chứng minh bởi code/audit.” |
| 20 | Đóng góp chính? | “Đường đi kiểm chứng từ data đến Agent response.” |
| 22 | MAE và backtest? | “Hai phép đo khác nhau.” |
| 23 | Vì sao không Iceberg? | “Trade-off prototype; thiếu time travel đầy đủ.” |
| 24 | #57151 đã đúng chưa? | “Chưa; actual_close null.” |
| 25 | P10–P90 là CI 95%? | “Không; chưa calibration coverage.” |

## 6. Khi không biết câu trả lời

Dùng cấu trúc ba câu:

1. “Trong implementation hiện tại, em xác nhận được …”
2. “Phần … chưa được đo hoặc chưa xuất hiện trong record nên em không muốn suy đoán.”
3. “Để kết luận phần đó cần thêm …”

Ví dụ về nguyên nhân Global LSTM chưa vượt baseline:

> “Trong kết quả hiện tại, em xác nhận Global LSTM chưa vượt baseline ở T+1 và T+5. Code và audit chưa có ablation đủ để tách nguyên nhân giữa phân phối mã, cách scale và cấu hình huấn luyện. Vì vậy em không chọn một nguyên nhân duy nhất; cần chạy thêm thí nghiệm kiểm soát.”

## 7. Những câu nên tránh

- “Dữ liệu chính xác 99,5%.” → Đổi thành “961/966 mã đủ điều kiện publication trong replay”.
- “Global LSTM tốt nhất vì học toàn thị trường.” → Đổi thành “Global LSTM có độ phủ rộng hơn; kết quả benchmark chưa cho thấy tốt hơn ở mọi horizon”.
- “Agent đạt accuracy 99,3%.” → Đổi thành “routing đúng 149/150 trong holdout local tắt LLM”.
- “Forecast này đã đúng.” → Đổi thành “forecast đã published; record này đã/ chưa có actual close”.
- “Parquet có time travel.” → Đổi thành “có data_version/lineage; chưa full time travel”.
- “MAE thấp nên sinh lời.” → Đổi thành “MAE và backtest là hai phép đo riêng”.
- “Gemini trả lời giá.” → Đổi thành “tool/service cung cấp số liệu; Gemini chỉ hỗ trợ planner/generator tùy cấu hình”.

## 8. Nhịp nói tự nhiên

- Mỗi slide chỉ cần một thông điệp chính.
- Sau một con số, nói ngay mẫu số và đơn vị.
- Sau một kết quả tốt, nói ngay giới hạn của kết quả đó.
- Khi chỉ vào code, chỉ nêu function và behavior, không đọc cả dòng lệnh.
- Khi bị ngắt, dừng ở câu hoàn chỉnh; trả lời câu hỏi trước rồi mới quay lại mạch chính.
