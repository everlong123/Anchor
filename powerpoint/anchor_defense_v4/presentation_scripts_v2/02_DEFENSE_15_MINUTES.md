# DEFENSE SCRIPT — Bản trình bày 14–15 phút

**Sinh viên:** Phan Hoàng An — 22110095  
**GVHD:** ThS. Trần Quang Khải  
**Deck:** `Anchor_Defense_v4_2.pptx`, slide 01–21  
**Mục tiêu:** nói tự nhiên trước Hội đồng, không đọc phần ghi chú kỹ thuật trên slide.

> Nhịp nói mục tiêu khoảng 125–135 từ/phút. Các đoạn trong ngoặc vuông là chỉ dẫn nhìn slide, không đọc.

---

## SLIDE 01 — 0:00–0:30

“Kính thưa quý thầy cô trong Hội đồng. Em là Phan Hoàng An, sinh viên ngành Công nghệ Thông tin, mã số 22110095. Giảng viên hướng dẫn của em là ThS. Trần Quang Khải.

Hôm nay em xin trình bày đề tài ‘Xây dựng nền tảng Data Lakehouse phân tích và dự báo chứng khoán thời gian thực ứng dụng học sâu và AI Agent’. Em sẽ đi theo một đường từ dữ liệu, qua dự báo, đến câu trả lời của Agent; đồng thời nói rõ những gì hệ thống đã chứng minh và những gì vẫn là giới hạn.”

## SLIDE 02 — 0:30–1:10

“Dữ liệu giá đến từ nhiều thị trường, khác nhau về nguồn, múi giờ, lịch giao dịch và chất lượng. Vì vậy Anchor cần chuẩn hóa dữ liệu thành Gold, dùng Gold cho dự báo, và cho Agent truy vấn bằng chứng thay vì tự đoán.

Trong đề tài, ‘thời gian thực’ không có nghĩa là xử lý từng tick. Giá được cập nhật theo lô cuối phiên. Sau khi batch hoàn tất, API và Agent phản hồi tương tác ngay. Em tách freshness của dữ liệu khỏi tốc độ truy vấn để không nói quá phạm vi hệ thống.”

## SLIDE 03 — 1:10–2:05

“Em xin đi theo ba đường đi. Dữ liệu từ nguồn vào Bronze, qua Silver để chuẩn hóa và kiểm tra, rồi tạo Gold. Gold đã duyệt đi vào Predictor; Predictor nạp model từ Model Registry, tạo forecast và ghi ledger vào MySQL.

Với người dùng, FastAPI và React phục vụ dữ liệu. Với Agent, câu hỏi đi vào backend, Agent chọn tool hoặc service, kiểm tra evidence rồi mới phản hồi. Gemini có thể hỗ trợ lập kế hoạch nhưng không phải nguồn giá. Parquet giữ dữ liệu phân tích; MySQL giữ ledger. Nhờ tách trách nhiệm, em có thể lần lỗi từ dữ liệu đến response.”

## SLIDE 04 — 2:05–2:55

“Ví dụ là FPT ngày 15 tháng 12 năm 2026. Bronze giữ dữ liệu gần nguồn; Silver chuẩn hóa UTC, kiểm tra OHLCV, loại trùng và quy về phiên; Gold tạo feature và target.

Trong Silver, high phải không thấp hơn open và close; low không cao hơn open và close; giá phải dương và volume không âm. Open 100 nhưng high 98 bị đánh dấu `invalid_ohlc`; volume âm bị đánh dấu `invalid_volume`. Hệ thống lưu error frame và lý do, không silent drop.

Replay đã xác minh Gold close FPT là 48.700 đồng, version bắt đầu `20261215T092415Z`. Em không ghép dữ liệu Bronze/Silver chưa được audit xác minh.”

## SLIDE 05 — 2:55–3:35

“Anchor lưu Parquet theo mã, năm và tháng. Manifest mô tả lần ghi; `data_version` nối forecast ledger với Gold input.

Với AAPL prediction 57151, record cho biết target ngày 16 tháng 12, reference close 327,68 USD và Gold version `20261215T230704Z-40c4c11329e142cd9d86ebd8ce9f5663`. Ta biết forecast đã dùng phiên bản nào.

Nhưng data_version không phải time travel đầy đủ. Nếu partition cũ bị ghi đè, muốn tái lập vẫn phải giữ snapshot, code và cấu hình. Đây là giới hạn em nói rõ thay vì gọi Parquet hiện tại là Iceberg.”

## SLIDE 06 — 3:35–4:25

“DAG `lakehouse_daily` nạp song song bốn nhóm: Việt Nam, Mỹ, quốc tế và crypto. Các nhánh hội tụ tại Silver; sau đó pipeline đi qua reconcile, freeze, Gold, quality gate và commit snapshot.

Chỉ sau snapshot được công bố, `universe_forecast`, `global_forecast`, `settle`, `serving` và `walk_forward` mới chạy. Task dùng DockerOperator; DAG giới hạn một active run và có retry cho lỗi tạm thời. Retry không biến quality failure thành pass: nếu check bắt buộc thiếu, batch không được suy ra là đạt.”

## SLIDE 07 — 4:25–5:05

“Trong replay, 966 trên 966 mã được xử lý ở Gold, nhưng 961 trên 966 mã đủ điều kiện công bố. Hai tỷ lệ này không giống nhau: một tỷ lệ nói về phạm vi xử lý, tỷ lệ kia nói về publication gate.

PARA bị loại 14 trong 74 dòng vì OHLC bất thường. Hệ thống giữ lại lý do và quarantine thay vì điền giá giả. Vì vậy 961/966 không phải độ chính xác của dữ liệu hay mô hình; đó là coverage của điều kiện công bố trong thử nghiệm này.

Ở slide 04, Silver trả lời ‘dòng này hợp lệ không’; ở đây quality gate trả lời ‘mã này có đủ điều kiện đưa ra consumer không’.”

## SLIDE 08 — 5:05–5:45

“Gold lịch sử được chia theo thời gian, đưa vào Trainer, đánh giá bằng MAE, RMSE hoặc hướng, rồi artifact đạt điều kiện được lưu vào Model Registry. Khi suy luận, Predictor nạp artifact và Gold đã duyệt, tạo forecast và ghi vào MySQL. API và Agent đọc ledger; request xem forecast không tự huấn luyện lại. Training và serving tách nhau để kết quả dễ tái lập hơn.”

## SLIDE 09 — 5:45–6:35

“Ở thời điểm T, input chỉ dùng thông tin đã có đến T. Nhãn T cộng h cần dữ liệu tương lai và không được đi vào input.

Ví dụ, mẫu kết thúc ở session 98 có nhãn T+5 tại session 103. Nếu cutoff train là session 100, mẫu đó không được đưa vào train vì label cần thông tin đến 103. Trong code, metadata có `origin` và `label_end`; `evaluate()` chỉ chọn prior với `label_end < start` của fold. Như vậy không chỉ input mà toàn bộ label cũng nằm trước test.

Validation và test giữ thứ tự thời gian. Walk-forward cũng tách signal date khỏi execution date. Đây là cách giảm look-ahead trong pipeline đã triển khai.”

## SLIDE 10 — 6:35–7:20

“Em so sánh sáu phương pháp: giữ nguyên giá, hồi quy tuyến tính, ARIMA, LSTM riêng từng mã, LSTM theo thị trường và Global LSTM.

Giữ nguyên giá là baseline không học tham số. Nếu model phức tạp không vượt baseline, em chưa thể nói độ phức tạp tạo thêm giá trị. Hồi quy tuyến tính dùng Gold features, ARIMA dùng close; các LSTM khác nhau ở phạm vi chia sẻ dữ liệu.”

## SLIDE 11 — 7:20–8:15

“Global LSTM nhận cửa sổ 20 phiên; mỗi phiên có 19 features và 19 availability masks, tổng 38 giá trị. `encode()` scale, clip và nối mask.

Mask phân biệt số 0 thật với số 0 do thiếu dữ liệu: return thật có mask 1, còn feature thiếu được fill 0 có mask 0. Model có 32 hidden units và tạo output trực tiếp T+1, T+5, T+10, T+20; code còn học hướng, volatility, quantile và excursion.”

## SLIDE 12 — 8:15–9:20

“Bảng dùng MAE lợi suất, đơn vị điểm phần trăm; thấp hơn là tốt hơn. Phạm vi gồm FPT, VCB, AAPL và MSFT qua hai đợt validation, mỗi model có 202 dự báo mỗi horizon.

LSTM riêng thấp nhất: 1,176; 2,449; 3,655 và 6,693. Nhưng baseline T+1 là 1,181, gap chỉ khoảng 0,005 điểm phần trăm; em chưa gọi đó là cải thiện đáng kể.

Global LSTM đạt 1,192 ở T+1 và 2,590 ở T+5, chưa vượt baseline ở hai kỳ hạn. Em chỉ kết luận trong mẫu bốn mã và hai fold, không suy rộng toàn thị trường hay suy ra lợi nhuận.”

## SLIDE 13 — 9:20–10:10

“AAPL #57151 minh họa ranh giới giữa publication và settlement. Forecast cho phiên 16 tháng 12 được phát hành ngày 15 tháng 12 lúc 23:32 UTC, dùng reference close 327,68 USD và dự báo 327,8168 USD.

Tại audit, `actual_close` của chính record này còn null. Nghĩa là forecast đã được công bố nhưng chưa thể tính sai số cuối cùng. Em không lấy giá từ một row khác để điền vào record này. Muốn settlement, giá phải khớp symbol, target session, cutoff và quy tắc receipt của publication.”

## SLIDE 14 — 10:10–11:00

“Agent nhận câu hỏi, phân tích intent, chọn tuyến local hoặc Gemini hỗ trợ lập kế hoạch. Tool registry kiểm tra schema rồi gọi service; evidence kiểm tra mã, phiên, giá trị và xung đột trước khi response được tạo.

Gemini không phải nguồn giá. Khi tắt Gemini, routing, validation và evidence vẫn kiểm thử được. Nếu mã hoặc ngày chưa rõ, Agent hỏi lại, không tự thay bằng mã trên giao diện.”

## SLIDE 15 — 11:00–11:45

“Với câu hỏi ‘FPT đang yếu hơn thị trường hay cả ngành công nghệ?’, tool trả về FPT tăng 2,10%, thị trường VN tăng 0,43%, chênh lệch +1,67 điểm phần trăm.

Nhưng `sector_return` và `sector_count` là null. Vì vậy Agent chỉ kết luận FPT cao hơn thị trường VN, không suy ra lợi suất ngành. Đây là behavior quan trọng: null không bị đổi thành 0, và câu hỏi có hai vế không bắt buộc phải được trả lời quá phạm vi evidence.”

## SLIDE 16 — 11:45–12:25

“Câu hỏi xếp hạng Global LSTM trong 100 phiên gần đây trả về 0 rows. `quality()` chỉ lấy forecast có actual close, giá dự báo và reference close hợp lệ; sau đó còn yêu cầu các mã có cùng tập ngày đích. Nếu chưa có đủ chuỗi ngày đồng nhất, hệ thống trả rỗng kèm note.

Agent không dùng bảng benchmark lịch sử để giả làm ranking verified live, cũng không xếp hạng forecast chưa settlement. Trong hệ thống số liệu, nói ‘chưa đủ bằng chứng’ là kết quả đúng.”

## SLIDE 17 — 12:25–13:00

“Holdout Agent chạy local, tắt LLM và dùng fixture riêng. Routing đúng 149 trên 150; evidence hợp lệ 94 trên 95; số kỳ vọng 79 trên 80; báo thiếu dữ liệu đúng 15 trên 15.

Các mẫu số khác nhau nên không cộng thành một accuracy duy nhất. Đây là bằng chứng cho logic backend trong điều kiện kiểm soát, không phải accuracy chung của Gemini live.”

## SLIDE 18 — 13:00–13:25

“Ảnh minh họa AAPL ngày 20 tháng 11 năm 2026: close 342,56 USD, giảm 1,90%, volume khoảng 80,45 triệu cổ phiếu. Đây là bằng chứng giao diện đọc dữ liệu backend qua API; trình duyệt không tự huấn luyện lại model. Ví dụ này là tháng 11, tách khỏi prediction 57151 của tháng 12.”

## SLIDE 19 — 13:25–13:55

“Ảnh forecast minh họa AAPL ngày 23 tháng 11: hồi quy tuyến tính dự báo 342,33 USD, giảm 0,07% so với reference 342,56 USD.

Khi đọc forecast, cần nhìn cùng model, target session, reference close và trạng thái actual close. Một forecast có thể đã published nhưng chưa settled. Vì vậy con số trên giao diện không tự nó là accuracy.”

## SLIDE 20 — 13:55–14:40

“Anchor có ba đóng góp. Lakehouse gồm Bronze–Silver–Gold, lineage, quality gate và commit snapshot; thử nghiệm có 961/966 mã đủ điều kiện công bố. Forecasting gồm trainer, registry, predictor, ledger và scoring; local LSTM thấp nhất trong benchmark bốn mã nhưng gap T+1 với baseline rất nhỏ. Agent gồm routing, tool calling, validation và evidence; holdout local có 149/150 routing đúng.

Giới hạn là batch cuối phiên, chưa tick-level; chưa có time travel đầy đủ; benchmark chỉ bốn mã qua hai fold; holdout tắt LLM; và MAE không chứng minh lợi nhuận. Tóm lại, Anchor tạo một đường đi có thể lần theo từ dữ liệu đến câu trả lời, đồng thời nói rõ nơi chưa đủ bằng chứng.”

## SLIDE 21 — 14:40–15:00

“Trên đây là phần trình bày của em về Data Lakehouse, hệ thống dự báo và AI Agent trong Anchor. Em xin trân trọng cảm ơn quý thầy cô trong Hội đồng đã lắng nghe. Em xin phép được tiếp nhận các câu hỏi và góp ý của Hội đồng.”

[Dừng. Mở phụ lục 22–25 khi được hỏi.]

---

## Các câu cần nhớ khi bị ngắt giữa chừng

- “961/966 là coverage đủ điều kiện publication, không phải accuracy.”
- “Global LSTM chưa thắng baseline trong mẫu này; em không suy ra nguyên nhân khi chưa có ablation.”
- “Publication khác settlement: có forecast chưa có actual close.”
- “Agent lấy số từ tool/service, evidence kiểm tra, rồi mới trả lời.”
- “MAE thấp không đồng nghĩa lợi nhuận; backtest là phép đo riêng.”
