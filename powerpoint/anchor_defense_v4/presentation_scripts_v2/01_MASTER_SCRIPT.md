# MASTER SCRIPT — Bản đào sâu để học và luyện bảo vệ

**Đề tài:** Xây dựng nền tảng Data Lakehouse phân tích và dự báo chứng khoán thời gian thực ứng dụng học sâu và AI Agent  
**Sinh viên:** Phan Hoàng An — 22110095  
**GVHD:** ThS. Trần Quang Khải  
**Deck áp dụng:** `Anchor_Defense_v4_2.pptx`, slide 01–21 và phụ lục 22–25  
**Mục tiêu thời lượng:** khoảng 20–25 phút nếu nói ở tốc độ tự nhiên, có dừng để chỉ sơ đồ và trả lời câu hỏi gợi mở.

> Đây là bản để hiểu hệ thống và luyện cách lập luận. Phần **Căn cứ kỹ thuật — không đọc khi thuyết trình** dùng để kiểm tra câu nói với code/audit; không đọc nguyên văn trước Hội đồng.

---

## Cách dùng bản Master

Mỗi slide đi theo bốn nhịp:

1. Nói thông điệp chính trước.
2. Giải thích quyết định kỹ thuật hoặc trade-off.
3. Đưa một ví dụ, một điều kiện lỗi hoặc một con số có phạm vi.
4. Nối sang slide kế tiếp bằng một câu hỏi tự nhiên.

Không cần đọc tất cả phần kỹ thuật. Khi thời gian ngắn, giữ phần **Lời nói** và dùng **Câu neo**; khi Hội đồng hỏi sâu, mở phần **Căn cứ kỹ thuật** hoặc phụ lục tương ứng.

---

## SLIDE 01 — Bìa

**Thời lượng gợi ý:** 35 giây

### Lời nói
“Kính thưa quý thầy cô trong Hội đồng. Em là Phan Hoàng An, mã số 22110095, giảng viên hướng dẫn là ThS. Trần Quang Khải.

Đề tài của em xây dựng một nền tảng chứ không chỉ một mô hình. Em trình bày đường đi của dữ liệu từ lúc nạp, kiểm tra, tạo Gold, đến lúc forecast được công bố và Agent trả lời dựa trên bằng chứng. Mục tiêu là khi nhìn một con số, mình biết nó đến từ phiên dữ liệu nào, trạng thái kiểm chứng ra sao và giới hạn diễn giải ở đâu.”

### Căn cứ kỹ thuật — không đọc

- Danh tính và tên đề tài: `KHOA_LUAN/KLTN_03.docx`.
- Deck chính thức có 25 slide; 21 slide đầu là mạch trình bày, 22–25 là phụ lục phản biện.

### Câu chuyển

“Trước hết, em xác định rõ hệ thống đang giải quyết bài toán nào và ‘thời gian thực’ được hiểu trong phạm vi nào.”

---

## SLIDE 02 — Bài toán và phạm vi

**Thời lượng gợi ý:** 1 phút

### Lời nói
“Bài toán của em gồm ba phần chính. Đầu tiên là dữ liệu chứng khoán đến từ nhiều thị trường và nguồn khác nhau, nên có sự khác biệt về múi giờ, lịch giao dịch và chất lượng dữ liệu. Nếu không xử lý kỹ mà đưa trực tiếp vào mô hình, những dữ liệu bị thiếu hoặc chưa hoàn tất phiên giao dịch có thể làm sai lệch kết quả dự báo.

Để giải quyết vấn đề này, Anchor sử dụng Data Lakehouse để thu thập, chuẩn hóa và xử lý dữ liệu qua các lớp, sau đó tạo ra dữ liệu Gold phục vụ phân tích. Tiếp theo, các mô hình Forecasting sử dụng dữ liệu Gold để thực hiện dự báo. Cuối cùng, AI Agent cho phép người dùng đặt câu hỏi bằng ngôn ngữ tự nhiên và truy xuất thông tin từ hệ thống, trong đó câu trả lời cần dựa trên dữ liệu và bằng chứng thực tế thay vì tự suy đoán.

Trong Anchor, dữ liệu được cập nhật theo batch sau mỗi phiên giao dịch, chứ chưa xử lý biến động giá theo từng tick. Sau khi dữ liệu được cập nhật và xử lý xong, người dùng có thể truy vấn thông qua API hoặc tương tác với AI Agent ngay. Nói cách khác, dữ liệu được làm mới theo chu kỳ của pipeline, còn API và Agent có thể phản hồi các yêu cầu của người dùng ngay khi dữ liệu đã sẵn sàng.”

### Câu hỏi tự kiểm tra

“Nếu dữ liệu chỉ cập nhật cuối phiên, tại sao vẫn cần API phản hồi ngay?”

“Vì freshness của dữ liệu và latency của truy vấn là hai vấn đề khác nhau. Batch quyết định khi nào dữ liệu mới được tạo; API quyết định sau đó người dùng đọc dữ liệu nhanh và nhất quán như thế nào.”

### Căn cứ kỹ thuật — không đọc

- `docs/architecture.md:22-32, 93-115`.
- Phạm vi hiện tại là batch cuối phiên, không phải tick-level streaming.

### Câu chuyển

“Với phạm vi đó, kiến trúc phải bảo đảm ba đường đi: dữ liệu được chuẩn hóa, forecast được lưu có nguồn, và Agent không tự bịa số liệu.”

---

## SLIDE 03 — Kiến trúc tổng thể của Anchor

**Thời lượng gợi ý:** 1 phút 20 giây

### Lời nói
“Trong Anchor, em chia kiến trúc thành ba luồng chính.

Luồng thứ nhất là xử lý dữ liệu. Dữ liệu được thu thập từ các nguồn, sau đó lần lượt đi qua ba lớp Bronze, Silver và Gold. Ở lớp Gold, dữ liệu đã được chuẩn hóa và bổ sung các đặc trưng phục vụ cho việc phân tích và dự báo.

Luồng thứ hai là dự báo chứng khoán. Trainer sử dụng dữ liệu Gold trong quá khứ để huấn luyện mô hình, sau đó lưu kết quả huấn luyện thành các model artifact trong Model Registry. Khi cần dự báo, Predictor sẽ sử dụng model đã được chọn cùng với dữ liệu Gold đã vượt qua kiểm tra chất lượng để tạo kết quả dự báo và lưu lại vào MySQL. Điểm cần lưu ý là khi người dùng mở trang xem dự báo, hệ thống chỉ truy xuất kết quả đã được tạo trước đó, chứ không huấn luyện lại mô hình mỗi lần có request.

Luồng thứ ba là AI Agent. Người dùng gửi câu hỏi từ giao diện React, backend tiếp nhận và định tuyến yêu cầu đến các tool hoặc service phù hợp. Sau khi thu thập thông tin và kiểm tra bằng chứng từ hệ thống, Agent mới tổng hợp thành câu trả lời. Gemini có thể hỗ trợ lập kế hoạch hoặc tạo câu trả lời, nhưng không trực tiếp cung cấp dữ liệu giá chứng khoán.

Về lưu trữ, Anchor sử dụng Parquet để lưu dữ liệu phân tích theo từng phân vùng, còn MySQL quản lý các bản ghi dự báo và trạng thái ứng dụng.

Việc tách thành ba luồng giúp em dễ xác định vấn đề xảy ra ở đâu, chẳng hạn như lỗi xử lý dữ liệu, lỗi mô hình, lỗi công bố dự báo hay lỗi trong quá trình Agent phản hồi.
### Căn cứ kỹ thuật — không đọc

- `docs/architecture.md:93-151`.
- `backend/app/api/v1/router.py`.
- `backend/app/agent/orchestration.py`.
- `backend/app/forecasting/model_registry.py`.
- Không tuyên bố Kafka/Iceberg là thành phần hiện hành.

### Câu hỏi tự kiểm tra

“Nếu bỏ Gemini, Agent còn là Agent không?”

“Vẫn còn local routing, tool registry, Pydantic validation, gọi service và evidence verification. Gemini là thành phần tùy chọn, không phải toàn bộ Agent.”

### Câu chuyển

“Để thấy ba lớp dữ liệu có ý nghĩa thực tế, em lấy một phiên giao dịch cụ thể làm ví dụ.”

---

## SLIDE 04 — Một phiên qua Bronze, Silver và Gold

**Thời lượng gợi ý:** 1 phút 20 giây

### Lời nói
Với ví dụ mã FPT ngày 15/12/2026, đầu tiên, dữ liệu được đưa vào lớp Bronze và lưu lại gần với dữ liệu từ nguồn ban đầu.

Tiếp theo, ở lớp Silver, hệ thống chuyển dữ liệu về đúng kiểu, thống nhất mã cổ phiếu và múi giờ, kiểm tra tính hợp lệ của các thông tin về giá và khối lượng giao dịch, loại bỏ những bản ghi trùng lặp và chuẩn hóa dữ liệu theo từng phiên giao dịch.

Sau đó, lớp Gold sử dụng dữ liệu đã được xử lý để tính toán các chỉ số như mức thay đổi giá, RSI, mức độ biến động và giá mục tiêu, phục vụ cho việc phân tích và dự báo.

Ở lớp Silver, hệ thống có những quy tắc kiểm tra cụ thể. Giá cao nhất phải lớn hơn hoặc bằng cả giá mở cửa và giá đóng cửa. Giá thấp nhất phải nhỏ hơn hoặc bằng hai giá trị này. Đồng thời, giá cao nhất không được thấp hơn giá thấp nhất. Các giá phải lớn hơn 0, còn khối lượng giao dịch không được âm hoặc có giá trị vô hạn.

Ví dụ, nếu giá mở cửa là 100 nhưng giá cao nhất chỉ là 98, hệ thống sẽ đánh dấu bản ghi này là `invalid_ohlc`. Nếu khối lượng giao dịch âm, bản ghi sẽ được đánh dấu là `invalid_volume`.

Những bản ghi không hợp lệ sẽ được ghi rõ nguyên nhân, lưu riêng vào khu vực `_errors` và thống kê trong báo cáo chất lượng dữ liệu. Chỉ những bản ghi vượt qua kiểm tra mới được chuyển sang bước tiếp theo.

Một điểm quan trọng trong cách xử lý là hệ thống kiểm tra tính hợp lệ trước khi loại bỏ các bản ghi trùng lặp. Điều này giúp tránh trường hợp một bản ghi sai được giữ lại và làm mất một bản ghi đúng có cùng thời điểm giao dịch. Sau khi loại bỏ dữ liệu không hợp lệ, hệ thống mới xử lý các bản ghi trùng và chuẩn hóa dữ liệu theo phiên.

Báo cáo chất lượng không chỉ cho biết còn lại bao nhiêu dòng dữ liệu, mà còn thống kê riêng dữ liệu bị thiếu, lỗi về giá, lỗi về khối lượng, bản ghi trùng thời điểm và số dòng dữ liệu trong ngày được gộp thành một phiên giao dịch.

Qua quá trình kiểm tra lại dữ liệu, em xác nhận giá đóng cửa của FPT trong lớp Gold vào ngày 15/12/2026 là 48.700 đồng. Kết quả này thuộc phiên bản dữ liệu bắt đầu bằng `20261215T092415Z`. Em không tự đối chiếu hoặc ghép giá giữa các lớp Bronze, Silver và Gold nếu chưa có bằng chứng cho thấy chúng thuộc cùng một bản ghi.

Như vậy, Silver không chỉ là bước chuẩn hóa dữ liệu, mà còn là bước kiểm tra và kiểm soát chất lượng trước khi dữ liệu được sử dụng cho phân tích và dự báo.
### Căn cứ kỹ thuật — không đọc

- `backend/app/lakehouse/silver.py:295-383`.
- `missing_mask`, `invalid_ohlc`, `invalid_volume`, `error_reason`, quarantine và `quality_status`.
- `docs/audits/settlement_2026-12-16/fpt_replay.json`.

### Câu neo

“Silver không làm dữ liệu biến mất không dấu vết; Silver biến bản ghi lỗi thành một đối tượng có thể kiểm tra.”

### Câu chuyển

“Khi Gold được tạo lại nhiều lần, câu hỏi tiếp theo là làm sao biết forecast đã dùng đúng phiên bản nào.”

---

## SLIDE 05 — Lưu trữ và truy xuất phiên bản Gold

**Thời lượng gợi ý:** 1 phút

### Lời nói
Dữ liệu Parquet được chia theo mã cổ phiếu, năm và tháng để thuận tiện cho việc lưu trữ và truy xuất. Mỗi lần ghi dữ liệu đều có thông tin về nguồn gốc và phiên bản. Trong đó, `data_version` giúp liên kết kết quả dự báo với phiên bản dữ liệu Gold đã sử dụng.

Ví dụ, dự báo AAPL #57151 cho ngày 16/12 có giá đóng cửa tham chiếu là 327,68 USD và sử dụng phiên bản dữ liệu `20261215T230704Z-40c4c11329e142cd9d86ebd8ce9f5663`.

Tuy nhiên, truy vết được phiên bản không có nghĩa là khôi phục được dữ liệu cũ. Nếu dữ liệu bị ghi đè mà không lưu bản sao, hệ thống không thể tái tạo lại kết quả ban đầu. Muốn làm được điều đó, cần lưu cả dữ liệu đầu vào, mã nguồn và cấu hình tương ứng. Đây là giới hạn hiện tại của Anchor để đổi lại việc vận hành đơn giản hơn.

### Căn cứ kỹ thuật — không đọc

- `docs/lakehouse.md:21-35, 89-107`.
- `docs/audits/settlement_2026-12-16/aapl_publication.json`.
- `data_version` không đồng nghĩa full time travel.

### Câu chuyển

“Phiên bản chỉ có ý nghĩa khi pipeline tạo ra nó theo đúng thứ tự và không công bố khi upstream chưa hoàn tất.”

---

## SLIDE 06 — Quy trình cập nhật cuối phiên

**Thời lượng gợi ý:** 1 phút 15 giây

### Lời nói
Trong Anchor, quy trình xử lý dữ liệu hằng ngày được chia thành nhiều công việc chạy song song, bao gồm thu thập dữ liệu từ thị trường Việt Nam, Mỹ, quốc tế và tiền mã hóa.

Sau khi các công việc thu thập cần thiết hoàn tất, hệ thống mới bắt đầu xử lý Silver. Tiếp theo là đối soát dữ liệu, cố định phiên bản đầu vào, tạo Gold, kiểm tra chất lượng và lưu lại phiên bản dữ liệu đã được xác nhận.

Các công việc như dự báo, cập nhật kết quả thực tế và phục vụ truy vấn chỉ được chạy sau khi dữ liệu đã được công bố. Nhờ vậy, chúng không sử dụng nhầm dữ liệu vẫn đang trong quá trình kiểm tra.

Mỗi công việc được chạy trong một môi trường Docker riêng. Hệ thống cũng giới hạn mỗi lần chỉ có một đợt xử lý tổng thể đang chạy để tránh hai đợt cùng thay đổi phiên bản dữ liệu.

Nếu xảy ra lỗi kết nối tạm thời, hệ thống có thể thử chạy lại. Tuy nhiên, nếu dữ liệu không đạt yêu cầu hoặc thiếu báo cáo kiểm tra bắt buộc, hệ thống vẫn phải đánh dấu thất bại, chứ không được xem là thành công chỉ vì chương trình chạy xong.

Các bài kiểm thử cũng xác nhận rằng nếu một đợt cập nhật không hợp lệ, phiên bản dữ liệu đã được công bố trước đó sẽ không bị thay thế. Như vậy, Anchor phân biệt rõ lỗi vận hành có thể thử lại và lỗi chất lượng dữ liệu cần được xử lý trước khi công bố.
### Căn cứ kỹ thuật — không đọc

- `orchestration/dags/lakehouse_daily.py:106-183`.
- `backend/app/services/batch_flow.py:25-79`.
- Retry: một lần, delay 10 phút, exponential backoff; lịch hiện tại 08:30 và 21:30 UTC.
- `backend/tests/test_managed_pipeline.py`: race, incomplete report, provider errors, atomic commit.

### Câu chuyển

“Sau pipeline, em không dùng một con số duy nhất để gọi dữ liệu là tốt; em tách phạm vi đã xử lý khỏi phạm vi đủ điều kiện công bố.”

---

## SLIDE 07 — Kiểm thử chất lượng dữ liệu

**Thời lượng gợi ý:** 1 phút

### Lời nói
Trong lần chạy kiểm tra, hệ thống đã xử lý đủ 966 trên tổng số 966 mã cổ phiếu ở lớp Gold. Tuy nhiên, chỉ có 961 mã đáp ứng đủ điều kiện để công bố và sử dụng ở các bước tiếp theo.

Cần phân biệt hai con số này: 966 mã là số mã hệ thống xử lý được, còn 961 mã là số mã vượt qua bước kiểm tra chất lượng để được công bố.

Ví dụ, với PARA, có 14 trên 74 dòng dữ liệu bị loại do giá OHLC bất thường. Thay vì tự điền những giá trị không có căn cứ, hệ thống giữ riêng dữ liệu lỗi, ghi nhận nguyên nhân và thống kê số lượng bị ảnh hưởng.

Do đó, tỷ lệ 961/966 chỉ phản ánh mức độ đáp ứng điều kiện công bố dữ liệu, không phải độ chính xác của giá hay kết quả dự báo của mô hình.

Ở bước Silver, hệ thống kiểm tra tính hợp lệ của từng dòng dữ liệu. Còn ở bước kiểm tra trước khi công bố, hệ thống đánh giá toàn bộ mã cổ phiếu hoặc đợt xử lý đã có đủ bằng chứng về chất lượng hay chưa.

Riêng việc xác nhận giá có chính xác với thị trường hay không vẫn cần những bước đối chiếu riêng về nguồn dữ liệu, thời điểm giao dịch và các sự kiện doanh nghiệp.

### Căn cứ kỹ thuật — không đọc

- `docs/audits/LAKEHOUSE_ACCEPTANCE.md:64-85`.
- `backend/tests/test_managed_pipeline.py` kiểm tra incomplete report và provider error không được publish toàn bộ.

### Câu chuyển

“Chỉ những Gold đã duyệt mới đi vào hai đường khác nhau: một đường huấn luyện và một đường suy luận phục vụ người dùng.”

---

## SLIDE 08 — Huấn luyện và sử dụng mô hình

**Thời lượng gợi ý:** 1 phút

### Lời nói
Đầu tiên, dữ liệu Gold trong quá khứ được chia theo thời gian để Trainer sử dụng làm dữ liệu huấn luyện và đánh giá mô hình bằng các chỉ số như MAE, RMSE hoặc độ chính xác dự báo xu hướng. Sau khi đáp ứng điều kiện, mô hình được lưu lại và quản lý trong Model Registry.

Khi cần dự báo, Predictor sẽ nạp mô hình đã được chọn, sử dụng dữ liệu Gold đã được kiểm tra và tạo ra kết quả dự báo. Kết quả này được lưu vào MySQL để API và AI Agent có thể truy xuất.

Việc tách riêng huấn luyện và dự báo giúp người dùng không phải chờ mô hình huấn luyện lại mỗi khi gửi yêu cầu. Đồng thời, mỗi kết quả dự báo đều có thể gắn với phiên bản mô hình, dữ liệu đầu vào và thời điểm công bố tương ứng.

Ngoài ra, hệ thống chỉ sử dụng mô hình đã được kích hoạt và dữ liệu đã được xác nhận. Mô hình mới chưa được chọn hoặc dữ liệu mới chưa được công bố sẽ không được sử dụng tùy ý.

### Căn cứ kỹ thuật — không đọc

- `backend/app/forecasting/trainer.py`.
- `backend/app/forecasting/model_registry.py`.
- `backend/app/forecasting/predictor.py`.
- Audit Global LSTM ghi checkpoint riêng, activation và khả năng phục hồi model cũ.

### Câu chuyển

“Vấn đề khó hơn việc tách training và inference là bảo đảm training không nhìn thấy điều chỉ biết ở tương lai.”

---

## SLIDE 09 — Ngăn rò rỉ dữ liệu khi huấn luyện

**Thời lượng gợi ý:** 1 phút 20 giây

### Lời nói
Trong quá trình huấn luyện và đánh giá mô hình, Anchor phải đảm bảo dữ liệu tại thời điểm dự báo không chứa thông tin của tương lai.

Ví dụ, một mẫu dữ liệu có đầu vào kết thúc ở phiên 98, nhưng cần dự báo đến phiên 103. Nếu giới hạn dữ liệu huấn luyện ở phiên 100 thì mẫu này phải bị loại, vì kết quả thực tế mà mô hình cần học vẫn nằm sau mốc giới hạn.

Vì vậy, hệ thống không chỉ kiểm tra ngày bắt đầu của mẫu mà còn kiểm tra cả thời điểm kết thúc của phần dữ liệu mục tiêu. Trong code, thông tin này được lưu qua `origin` và `label_end`. Khi chia dữ liệu để đánh giá, hệ thống chỉ chọn những mẫu huấn luyện có `label_end` nằm trước thời điểm bắt đầu của tập kiểm tra.

Với mô hình LSTM, hệ thống còn giới hạn dữ liệu lịch sử và chỉ lấy những đoạn liên tục để tránh ghép nhầm dữ liệu qua những khoảng thời gian bị gián đoạn.

Ngoài ra, khi đánh giá nhiều mốc dự báo, hệ thống sử dụng những mẫu có đầy đủ dữ liệu thực tế và cùng mốc bắt đầu dự báo để đảm bảo việc so sánh công bằng. Trong kiểm thử theo thời gian, ngày tạo tín hiệu cũng được tách riêng với ngày thực hiện giao dịch.

Những cách xử lý này giúp hạn chế việc mô hình vô tình sử dụng thông tin tương lai trong quá trình huấn luyện và đánh giá. Tuy nhiên, em chỉ khẳng định đây là những biện pháp chống rò rỉ dữ liệu đã được triển khai, chứ không khẳng định hệ thống đã loại bỏ hoàn toàn mọi khả năng rò rỉ.
### Căn cứ kỹ thuật — không đọc

- `backend/app/forecasting/global_lstm.py:91-126`: `Samples`, `label_end`, `batch`.
- `backend/scripts/train_global_lstm.py:40-106`: `evaluate`, `prior`, `test`, `meta.label_end < start`.
- `backend/app/features/target_features.py`, `backend/app/forecasting/preprocessing.py`.
- Ví dụ session 98 → label session 103 → train cutoff session 100.

### Câu chuyển

“Sau khi khóa cách chia thời gian, em cần một đối chứng đơn giản và nhiều phạm vi học để biết độ phức tạp có thực sự tạo lợi ích hay không.”

---

## SLIDE 10 — Các phương pháp dự báo và phạm vi học

**Thời lượng gợi ý:** 1 phút 15 giây

### Lời nói
Trong Anchor, em đưa sáu phương pháp dự báo vào cùng một bộ kiểm thử, gồm: Persistence, Linear Regression, ARIMA, Local LSTM, Regional LSTM và Global LSTM.

Trong đó, Persistence là phương pháp cơ sở, giả định mức thay đổi giá ở phiên tiếp theo bằng 0, tức giữ nguyên giá hiện tại. Phương pháp này không cần huấn luyện mô hình. Mục đích là dùng nó làm mốc so sánh để xem những mô hình phức tạp hơn có thực sự dự báo tốt hơn hay không.

Các phương pháp còn lại có cách sử dụng dữ liệu khác nhau. Linear Regression sử dụng các đặc trưng từ Gold, còn ARIMA dựa trực tiếp trên chuỗi giá đóng cửa. Local LSTM huấn luyện riêng cho từng mã cổ phiếu, Regional LSTM chia sẻ kiến thức giữa các mã trong cùng thị trường, còn Global LSTM học từ dữ liệu của nhiều mã và nhiều thị trường.

Việc dùng chung dữ liệu huấn luyện có thể giúp mô hình học được những xu hướng chung, nhưng cũng có rủi ro do đặc điểm giữa các mã và thị trường không giống nhau. Vì vậy, Global LSTM không mặc nhiên tốt hơn các mô hình khác.

Để so sánh công bằng, các mô hình phải được đánh giá trên cùng mốc dự báo, cùng khoảng thời gian dự báo và cùng chỉ số đánh giá.

### Căn cứ kỹ thuật — không đọc

- `backend/scripts/train_global_lstm.py:47-105`.
- Sáu dòng model trong `benchmark.csv`.
- Hợp đồng benchmark: FPT, VCB, AAPL, MSFT; hai fold; 202 forecast/model/horizon.

### Câu chuyển

“Global LSTM là mô hình có cấu trúc phức tạp nhất trong phần này, nên em giải thích đầu vào của nó thay vì chỉ nói tên mô hình.”

---

## SLIDE 11 — Global LSTM dự báo bốn kỳ hạn

**Thời lượng gợi ý:** 1 phút 30 giây

### Lời nói
Global LSTM sử dụng dữ liệu của 20 phiên gần nhất. Mỗi phiên có 19 đặc trưng và 19 giá trị đánh dấu tình trạng dữ liệu, tổng cộng 38 giá trị đầu vào.

Trước khi đưa vào mô hình, dữ liệu được chuyển sang dạng số, điều chỉnh thang đo và giới hạn các giá trị quá lớn. Sau đó, hệ thống ghép thêm các dấu đánh dấu dữ liệu. Nhờ vậy, mô hình phân biệt được trường hợp giá trị thực sự bằng 0 với trường hợp dữ liệu bị thiếu.

Mô hình sử dụng 38 đầu vào và 32 đơn vị ẩn. Phần đầu ra dự báo tại bốn mốc T+1, T+5, T+10 và T+20. Ngoài giá trị dự báo, mô hình còn ước lượng xu hướng, mức biến động, khoảng phân vị và mức tăng giảm thuận lợi hoặc bất lợi trong tương lai.

Một điểm đáng chú ý là hệ thống không tính kết quả chỉ dựa trên giá ở cuối mỗi khoảng dự báo. Nó còn kiểm tra toàn bộ diễn biến giá trong khoảng thời gian đó, bao gồm mức cao nhất và thấp nhất. Nhờ vậy, mô hình có thêm thông tin về những biến động xảy ra trên đường đi, thay vì chỉ quan tâm đến giá cuối cùng.

Trong quá trình huấn luyện, hàm mất mát kết hợp nhiều mục tiêu như sai số dự báo, phân vị, xu hướng và biến động. Vì vậy, đây là mô hình dự báo nhiều mục tiêu cùng lúc, chứ không đơn thuần chỉ dự báo một mức giá đóng cửa.

Về xử lý dữ liệu, hệ thống sử dụng cách điều chỉnh thang đo cố định cho một số biến tỷ lệ và giới hạn các giá trị cực đoan. Cách này giúp hạn chế ảnh hưởng của những giá trị bất thường, đồng thời tránh việc tính toán thang đo từ toàn bộ dữ liệu có chứa thông tin tương lai. Tuy nhiên, việc giới hạn giá trị cũng có thể làm mất bớt thông tin ở những biến động quá lớn.
### Căn cứ kỹ thuật — không đọc

- `backend/app/forecasting/global_lstm.py:8-13`: `HORIZONS`, `WINDOW`, `FEATURES`.
- `encode:19-27`, `GlobalLSTM:31-47`, `loss:52-67`, `targets:71-87`, `Samples:91-126`.
- Slide chỉ hiển thị phần trực tiếp; không nói auxiliary head là một horizon mới.

### Câu tự hỏi

“Nếu có 19 feature nhưng một feature thiếu ở ba phiên, model có biết thiếu ở đâu không?”

“Có, vì mask đi theo từng feature và từng phiên. Nó không chỉ là một cờ chung cho cả cửa sổ.”

### Câu chuyển

“Cấu trúc đó tạo ra một mô hình đáng để thử, nhưng mô hình tốt phải được so với baseline trên số liệu có phạm vi rõ.”

---

## SLIDE 12 — Sai số dự báo theo kỳ hạn

**Thời lượng gợi ý:** 1 phút 40 giây

### Lời nói
Trong bảng này, em sử dụng MAE để đo sai số dự báo mức thay đổi giá, đơn vị là điểm phần trăm. Giá trị càng thấp thì dự báo càng sát với thực tế.

Phạm vi đánh giá gồm bốn mã FPT, VCB, AAPL và MSFT, qua hai lần kiểm thử theo thời gian. Mỗi mô hình có 202 kết quả dự báo tại từng mốc T+1, T+5, T+10 và T+20.

Kết quả cho thấy Local LSTM có sai số thấp nhất ở cả bốn mốc, lần lượt là 1,176; 2,449; 3,655 và 6,693.

Tuy nhiên, ở T+1, Persistence đạt 1,181, chỉ cao hơn Local LSTM 0,005 điểm phần trăm. Chênh lệch này rất nhỏ và em chưa có kiểm định thống kê để khẳng định Local LSTM thực sự tốt hơn.

Đối với Global LSTM, sai số là 1,192 tại T+1 và 2,590 tại T+5, vẫn cao hơn phương pháp cơ sở Persistence ở hai mốc này. Vì vậy, việc sử dụng dữ liệu từ nhiều mã cổ phiếu không đồng nghĩa với kết quả dự báo sẽ tốt hơn.

Kết quả này chỉ phản ánh phạm vi bốn mã cổ phiếu và hai lần kiểm thử đã thực hiện. Ngoài ra, sai số dự báo thấp không đồng nghĩa với việc giao dịch sẽ có lợi nhuận, vì còn phụ thuộc vào hướng dự báo, chiến lược giao dịch và chi phí.
### Căn cứ kỹ thuật — không đọc

- `docs/audits/global_lstm_2026-12-16/benchmark.csv`.
- `README.md:30-40`.
- Các giá trị trên slide là trung bình theo mã và fold; MAE tính trên return, không phải USD.

### Câu neo

“Baseline không phải đối thủ phụ; baseline là điều kiện để biết model phức tạp có tạo thêm giá trị hay chỉ tạo thêm chi phí.”

### Câu chuyển

“Bảng benchmark cho biết trung bình của nhiều dự báo; em tiếp tục dùng một prediction cụ thể để phân biệt lúc công bố với lúc có thể chấm.”

---

## SLIDE 13 — Khi nào có thể chấm một dự báo?

**Thời lượng gợi ý:** 1 phút 20 giây

### Lời nói
Ví dụ với dự báo AAPL #57151, hệ thống đã tạo và công bố dự báo cho ngày 16/12 vào ngày 15/12 lúc 23:32:35 UTC. Giá đóng cửa tham chiếu là 327,68 USD, còn giá đóng cửa dự báo là 327,8168 USD. Kết quả này cũng được liên kết với phiên bản dữ liệu Gold đã sử dụng.

Tuy nhiên, tại thời điểm kiểm tra, trường `actual_close` vẫn chưa có giá trị. Điều đó có nghĩa là dự báo đã được lưu, nhưng chưa có đủ dữ liệu thực tế để tính sai số.

Khi đối chiếu, hệ thống không được lấy giá đóng cửa từ một bản ghi bất kỳ. Giá thực tế phải khớp với mã cổ phiếu, ngày cần đánh giá, thời điểm chốt dữ liệu và quy tắc tiếp nhận dữ liệu.

Như vậy, `data_version` giúp xác định dữ liệu đầu vào của dự báo, còn `actual_close` cho biết đã đủ điều kiện để đối chiếu và đánh giá kết quả hay chưa.

### Căn cứ kỹ thuật — không đọc

- `docs/audits/settlement_2026-12-16/aapl_publication.json`.
- `backend/app/services/forecast_scoring.py`.
- `backend/tests/test_publication_integrity.py` kiểm tra post-close observation, cutoff, pinned settlement window và provenance.

### Câu chuyển

“Khi người dùng không muốn mở từng bảng ledger, Agent làm nhiệm vụ biến truy vấn tự nhiên thành một chuỗi gọi dữ liệu có kiểm soát.”

---

## SLIDE 14 — Agent xử lý truy vấn số liệu

**Thời lượng gợi ý:** 1 phút 20 giây

### Lời nói
Khi người dùng đặt câu hỏi, AI Agent sẽ tiếp nhận và xác định cách xử lý. Hệ thống có thể tự xử lý bằng logic nội bộ hoặc sử dụng Gemini để hỗ trợ lập kế hoạch. Sau đó, Agent chọn công cụ phù hợp trong danh sách công cụ đã đăng ký và truyền các tham số cần thiết đến dịch vụ dữ liệu.

Trước khi trả lời, hệ thống kiểm tra lại thông tin nhận được, chẳng hạn như mã cổ phiếu, ngày giao dịch, giá trị dữ liệu, nguồn tham chiếu và khoảng thời gian dự báo. Nếu có dữ liệu mâu thuẫn hoặc thiếu thông tin, Agent phải xử lý theo đúng trạng thái đó thay vì tự suy đoán.

Một điểm quan trọng là Gemini chỉ đóng vai trò hỗ trợ xử lý câu hỏi, không phải nguồn cung cấp giá chứng khoán. Những bước định tuyến, kiểm tra tham số và đối chiếu dữ liệu vẫn được kiểm soát bằng logic của hệ thống.

Ví dụ, nếu người dùng hỏi về một mã cổ phiếu hoặc ngày giao dịch chưa rõ, Agent phải hỏi lại thay vì tự lấy mã đang được chọn trên giao diện. Nếu công cụ không trả về dữ liệu, câu trả lời cũng phải thể hiện rõ là chưa có thông tin.

Đặc biệt, khi người dùng chỉ định một ngày cụ thể, Agent phải giữ đúng ngày đó khi truy vấn, không tự chuyển sang ngày gần nhất có dữ liệu. Các bài kiểm thử cũng kiểm tra trường hợp dữ liệu của ngày sau có giá trị bất thường, nhằm phát hiện việc hệ thống vô tình lấy nhầm phiên mới nhất.

Bộ nhớ hội thoại có thể hỗ trợ khôi phục mã cổ phiếu hoặc ngày đã nhắc trước đó, nhưng không thể thay thế dữ liệu và bằng chứng mới từ hệ thống. Vì vậy, chất lượng của Agent không chỉ nằm ở việc chọn đúng công cụ, mà còn ở khả năng giữ đúng mã cổ phiếu, ngày giao dịch và phạm vi câu hỏi của người dùng.
### Căn cứ kỹ thuật — không đọc

- `backend/app/agent/orchestration.py`, `tool_registry.py`, `evidence.py`.
- `backend/app/agent/tools/global_tools.py:67-109`.
- `backend/tests/test_agent_conversation.py` kiểm tra unresolved instrument, date context, no unexpected LLM và không dùng latest sai ngày.

### Câu chuyển

“Em minh họa bằng một câu hỏi có ý định so sánh, trong đó câu trả lời đúng nằm ở phần Agent không kết luận quá mức.”

---

## SLIDE 15 — So sánh lợi suất FPT với thị trường

**Thời lượng gợi ý:** 1 phút 10 giây

### Lời nói
Ví dụ, khi gọi công cụ `compare_relative_return` với mã FPT, hệ thống ghi nhận mức tăng của FPT là 2,10%, trong khi thị trường VN tăng 0,43%. Như vậy, FPT cao hơn thị trường 1,67 điểm phần trăm trong phiên 15/12.

Tuy nhiên, dữ liệu về lợi suất ngành và số lượng mã trong ngành đều chưa có. Vì vậy, Agent chỉ kết luận FPT vượt thị trường chung, không tự suy ra rằng FPT đang vượt ngành công nghệ.

Trong code, `render_global()` tính mức chênh lệch dựa trên `return_1` và `market_return`. Nếu thiếu dữ liệu lợi suất, hệ thống sẽ thông báo chưa đủ dữ liệu. Tương tự, khi thông tin ngành là `null`, Agent phải nói rõ chưa thể đánh giá theo ngành.

Nguyên tắc ở đây giống với Lakehouse: dữ liệu bị thiếu phải được giữ đúng trạng thái, không tự chuyển thành số 0 để tạo ra một kết quả có vẻ hợp lệ.

### Căn cứ kỹ thuật — không đọc

- `backend/app/agent/tools/global_tools.py:101-107`.
- `docs/audits/global_lstm_2026-12-16/agent.json:266-298`.
- FPT 2,09643606%, VN 0,43078428%, gap 1,67 điểm phần trăm; sector null.

### Câu chuyển

“Trường hợp tiếp theo còn nghiêm ngặt hơn: tool không có row đủ điều kiện để xếp hạng.”

---

## SLIDE 16 — Khi bằng chứng chưa đủ, Agent không xếp hạng

**Thời lượng gợi ý:** 55 giây

### Lời nói
Công cụ `rank_verified_lstm()` có thể trả về danh sách rỗng nếu chưa đủ dữ liệu để xếp hạng. Lý do là hệ thống không chỉ cần kết quả dự báo, mà còn cần giá thực tế và dữ liệu tham chiếu hợp lệ để tính sai số.

Trong `quality()`, hệ thống lọc các bản ghi thiếu `actual_close`, giá hoặc reference không hợp lệ, sau đó tính sai số và đối chiếu các ngày dự báo giữa các mã.

Việc yêu cầu các mã phải có cùng tập ngày dự báo giúp đảm bảo so sánh công bằng. Ví dụ, nếu mã A có sai số trên năm ngày, còn mã B chỉ có sai số trên một ngày khác, thì không thể so sánh trực tiếp sai số trung bình của hai mã vì chúng được tính trên những tập dữ liệu khác nhau.

Trong code, `quality()` tạo danh sách sai số theo từng mã và ngày dự báo, rồi chỉ giữ lại những mã có cùng tập ngày. Nếu có ít hơn hai mã đáp ứng điều kiện, hàm trả về danh sách rỗng.

Vì vậy, Agent không lấy số liệu benchmark trong slide 12 để thay thế cho bảng xếp hạng thực tế, cũng không xếp hạng những dự báo chưa được đối chiếu với giá thực tế. Hệ thống chấp nhận không hiển thị kết quả nếu chưa đủ điều kiện, thay vì đưa ra một bảng xếp hạng thiếu công bằng.
### Căn cứ kỹ thuật — không đọc

- `backend/app/services/global_screen.py:123-145`.
- `backend/app/agent/tools/global_tools.py:85-96`.
- `agent.json:301-317`.

### Câu chuyển

“Để kiểm tra các behavior đó có tái lập được không, em tách holdout theo từng loại năng lực của Agent.”

---

## SLIDE 17 — Kết quả kiểm thử Agent

**Thời lượng gợi ý:** 1 phút

### Lời nói
Bộ kiểm thử Holdout được chạy hoàn toàn trên máy local, tắt LLM và sử dụng bộ dữ liệu kiểm thử riêng. Kết quả gồm: định tuyến đúng 149/150 trường hợp, kiểm tra bằng chứng đúng 94/95, trả về số liệu đúng 79/80 và xử lý đúng 15/15 trường hợp không có dữ liệu.

Các nhóm có số lượng mẫu khác nhau và kiểm tra những chức năng riêng biệt, nên không thể cộng lại thành một tỷ lệ chính xác chung.

Kết quả này cho thấy logic phía backend có thể xử lý tốt việc định tuyến, kiểm tra dữ liệu, trả về số liệu và nhận diện trường hợp thiếu bằng chứng trong môi trường kiểm soát.

Tuy nhiên, đây không phải kết quả đánh giá Gemini khi chạy thực tế. Muốn đánh giá Gemini, cần có một bộ kiểm thử riêng, xét thêm chất lượng phản hồi, prompt, kết nối mạng và tiêu chí chấm điểm.

### Căn cứ kỹ thuật — không đọc

- `docs/audits/agent_2026-12-18.json`.
- `orchestration/dags/lakehouse_daily.py` phần agent quality.
- `backend/tests/test_agent_conversation.py` kiểm tra local flow và không gọi LLM ngoài ý muốn.

### Câu chuyển

“Cuối cùng, em nối backend với hai bề mặt mà người dùng trực tiếp nhìn thấy: tra cứu thị trường và đọc forecast.”

---

## SLIDE 18 — Tra cứu dữ liệu thị trường

**Thời lượng gợi ý:** 40 giây

### Lời nói
Ví dụ minh họa trên giao diện AAPL ngày 20/11/2026 có giá đóng cửa 342,56 USD, giảm 1,90%, với khối lượng giao dịch khoảng 80,45 triệu cổ phiếu.

Đây là bằng chứng cho thấy lớp serving và API cung cấp dữ liệu ra giao diện, không có nghĩa là người dùng vừa huấn luyện mô hình ngay trên trình duyệt.

Em cũng tách riêng ví dụ tháng 11 này với dự báo AAPL #57151 trong tháng 12. Dù cùng một mã cổ phiếu, hai trường hợp có ngày mục tiêu và phiên bản dữ liệu đầu vào khác nhau, nên không thể xem là cùng một kết quả.

### Căn cứ kỹ thuật — không đọc

- `frontend/logs/anchor-audit/desktop-vi-dashboard.png`.
- `backend/app/api/v1/router.py`.

### Câu chuyển

“Cùng một nguyên tắc đó áp dụng khi đọc forecast: phải đọc giá dự báo cùng trạng thái chấm.”

---

## SLIDE 19 — Đọc một dự báo đã công bố

**Thời lượng gợi ý:** 45 giây

### Lời nói
Ví dụ trên giao diện là dự báo AAPL cho ngày 23/11 bằng Linear Regression. Mô hình dự báo giá đóng cửa là 342,33 USD, giảm 0,07% so với giá tham chiếu 342,56 USD.

Khi đọc một kết quả dự báo, cần xem đầy đủ tên mô hình, mã cổ phiếu, ngày dự báo, giá tham chiếu và trạng thái giá thực tế.

Điểm quan trọng là dự báo đã được công bố không có nghĩa là đã được đối chiếu với kết quả thực tế. Vì vậy, một con số hiển thị trên giao diện chưa đủ để kết luận mô hình dự báo chính xác đến đâu.

### Căn cứ kỹ thuật — không đọc

- `frontend/logs/anchor-audit/desktop-vi-forecast.png`.
- `docs/audits/settlement_2026-12-16/aapl_publication.json` chỉ dùng cho record 57151, không gán sang ảnh tháng 11.

### Câu chuyển

“Sau khi đi hết đường từ dữ liệu đến giao diện, em tổng kết đóng góp bằng capability và bằng chứng, không chỉ bằng tên công nghệ.”

---

## SLIDE 20 — Đóng góp, kết quả và giới hạn

**Thời lượng gợi ý:** 1 phút 30 giây

### Lời nói
Anchor có ba đóng góp chính.

Thứ nhất là nền tảng Lakehouse với ba lớp Bronze, Silver, Gold, kết hợp truy vết nguồn gốc dữ liệu, kiểm tra chất lượng và quản lý phiên bản.

Thứ hai là hệ thống dự báo, gồm huấn luyện mô hình, quản lý phiên bản mô hình, tạo dự báo, lưu kết quả và đối chiếu với giá thực tế.

Thứ ba là AI Agent, có khả năng định tuyến câu hỏi, gọi công cụ, kiểm tra dữ liệu và sử dụng bằng chứng trước khi trả lời.

Các kết quả kiểm thử tương ứng gồm 961/966 mã đủ điều kiện công bố dữ liệu, Local LSTM có sai số thấp nhất trong benchmark bốn mã nhưng chênh lệch tại T+1 rất nhỏ, và hệ thống định tuyến đúng 149/150 trường hợp trong bộ kiểm thử Agent.

Tuy nhiên, hệ thống vẫn có những giới hạn: dữ liệu được xử lý theo lô cuối phiên, chưa phải dữ liệu từng giao dịch; chưa hỗ trợ khôi phục toàn bộ lịch sử dữ liệu; phạm vi đánh giá mô hình còn hẹp; kiểm thử Agent chưa bật LLM thực tế; và sai số dự báo thấp không đồng nghĩa với giao dịch có lợi nhuận.

Điểm quan trọng trong thiết kế Anchor là các thành phần được liên kết bằng những điều kiện kiểm soát rõ ràng. Silver phải ghi nhận lý do dữ liệu lỗi để Gold không sử dụng dữ liệu không đáng tin cậy. Gold phải có phiên bản để kết quả dự báo xác định được dữ liệu đầu vào. Ledger phải phân biệt dự báo đã công bố với dự báo đã có giá thực tế để đánh giá. Cuối cùng, Agent phải giữ nguyên trạng thái dữ liệu thiếu và kiểm tra bằng chứng trước khi trả lời.

Vì vậy, đóng góp chính của Anchor không chỉ nằm ở số lượng mô hình hay chức năng, mà ở khả năng truy vết toàn bộ quá trình từ dữ liệu, phiên bản đầu vào, kết quả dự báo đến câu trả lời của Agent, đồng thời xác định rõ những trường hợp chưa đủ bằng chứng để đưa ra kết luận.
### Căn cứ kỹ thuật — không đọc

- `docs/audits/LAKEHOUSE_ACCEPTANCE.md`.
- `docs/audits/global_lstm_2026-12-16/README.md`.
- `docs/audits/agent_2026-12-18.json`.
- Callback: slide 03 kiến trúc → slide 20 đóng góp; slide 04 quality record → slide 07 publication gate; slide 12 benchmark → slide 16 verified ranking.

### Câu chuyển

“Em xin kết thúc phần trình bày chính bằng một câu ngắn gọn, sau đó xin phép tiếp nhận phản biện của Hội đồng.”

---

## SLIDE 21 — Kết thúc

**Thời lượng gợi ý:** 25 giây

### Lời nói
“Trên đây là phần trình bày của em về Data Lakehouse, hệ thống dự báo và AI Agent trong Anchor. Em xin trân trọng cảm ơn quý thầy cô trong Hội đồng đã lắng nghe. Em xin phép được tiếp nhận câu hỏi và góp ý.”

## SLIDE 22 — Kiểm định cuốn chiếu

**Tình huống:** Hội đồng hỏi forecast MAE khác backtest thế nào hoặc hỏi execution.

“Phụ lục này là walk-forward cho chiến lược, không phải bảng MAE ở slide 12. Hệ thống dùng 365 ngày tham chiếu, cửa sổ test 90 ngày và dịch 90 ngày. Tín hiệu xuất hiện ở T, lệnh được thực hiện ở giá mở cửa T+1; phí là 0,1% và slippage là 0,05%. Buy-and-hold dùng cùng các test bars. Em tách hai phép đo vì MAE đo sai số dự báo, còn backtest đo kết quả một quy tắc giao dịch dưới giả định execution. Sai số thấp không tự động tạo lợi nhuận.”

Nếu hỏi “vì sao không khớp ở T”: “Vì tại T có thể dùng thông tin chỉ biết sau khi phiên kết thúc. Tách signal date và execution date giúp giảm look-ahead, dù vẫn phải kiểm tra các giả định về lịch sàn và dữ liệu nhận trễ.”

**Căn cứ:** `backend/app/backtesting/walk_forward.py`, `docs/NGHIEN_CUU_DA_MA_WALK_FORWARD.md`.


# Bản tóm tắt 60 giây nếu Hội đồng yêu cầu nói lại

“Anchor giải quyết một đường đi khép kín. Dữ liệu nhiều thị trường đi qua Bronze, Silver và Gold; Silver kiểm tra OHLCV và giữ lại lý do của bản ghi lỗi. Gold được gắn version để forecast có thể truy về input. Trainer và Predictor tách nhau; benchmark đặt baseline giữ nguyên giá cạnh các mô hình học sâu và cho thấy local LSTM tốt nhất trong mẫu bốn mã, nhưng lợi thế T+1 rất nhỏ và chưa thể suy rộng. Agent không tự tạo số liệu: Agent gọi tool, validate tham số, kiểm tra evidence, và khi chưa đủ actual close thì không xếp hạng. Đóng góp chính của em là tích hợp các thành phần thành một hệ thống có thể lần theo; giới hạn là batch cuối phiên, chưa có time travel đầy đủ, benchmark hẹp và chưa kết luận về lợi nhuận.”
